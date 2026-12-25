"""Reference order service. Built apart from scripts/mock.py, for tests on this computer only.

python3 examples/raka-pos/service/server.py                 a new database with the fixture, and POST /test/reset
python3 examples/raka-pos/service/server.py --db orders.db  keeps its orders, uses today's date, has no reset
"""
import argparse
import json
import re
import signal
import sqlite3
import sys
import tempfile
import traceback
from contextlib import closing, contextmanager, nullcontext
from datetime import date, datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Condition

CONTRACT = "0.2.0"  # the accepted version this service was built against
HERE = Path(__file__).resolve().parent
FIXTURE = json.loads((HERE.parent / "fixtures.json").read_text())
SEED = {"now": FIXTURE["now"], "customers": [FIXTURE["order"]["customer_id"]], "orders": [FIXTURE["order"]]}
JAKARTA = timezone(timedelta(hours=7))  # one offset all year
MOST_BYTES, MOST_RUPIAH = 4096, 1_000_000_000

# Test identities. A real service takes person and role from a verified sign-in, never from a header like this one.
STAFF = {role: {"id": "demo-" + role, "role": role} for role in ("cashier", "warehouse", "owner")}
ALLOWED = {"read": STAFF.keys(), "confirm": {"cashier", "owner"}, "ship": {"warehouse", "owner"}, "settle": {"cashier", "owner"}}


class Refused(Exception):
    def __init__(self, status, code):
        super().__init__(code)
        self.status, self.code = status, code


def parse(action, raw):
    """The request body, if it matches the schema of the action. Everything else is refused before the state is judged."""
    unreadable = Refused(400, "INVALID_REQUEST")
    try:
        body = json.loads(raw) if raw else {}
    except (ValueError, TypeError, RecursionError):
        raise unreadable from None
    if raw is None or not isinstance(body, dict):
        raise unreadable
    fields = set(body)
    if action == "ship":
        if fields:
            raise unreadable
    elif body.get("method") == "CASH" and fields == {"method", "received"}:
        if type(body["received"]) is not int or not 0 <= body["received"] <= MOST_RUPIAH:
            raise unreadable
    elif body.get("method") == "CREDIT" and fields == {"method", "due_date"} and action == "confirm":
        if not isinstance(body["due_date"], str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", body["due_date"]):
            raise unreadable
        try:
            date.fromisoformat(body["due_date"])
        except ValueError:
            raise unreadable from None
    else:
        raise unreadable
    return body


class Orders:
    """Orders in one SQLite file. Each command is one transaction that holds the write lock before it reads the state."""

    def __init__(self, path):
        self.path = str(path)
        self.clock = lambda: datetime.now(JAKARTA)
        with closing(self.connect()) as db:
            db.executescript((HERE / "schema.sql").read_text())

    def connect(self):
        db = sqlite3.connect(self.path, timeout=10, isolation_level=None)
        db.row_factory = sqlite3.Row
        db.execute("pragma foreign_keys = on")
        db.execute("pragma synchronous = full")
        return db

    @contextmanager
    def transaction(self):
        with closing(self.connect()) as db:
            db.execute("begin immediate")  # a second command waits here, then reads what the first one stored
            try:
                yield db
            except BaseException:
                db.execute("rollback")
                raise
            db.execute("commit")

    def load(self, db, number):
        row = db.execute(
            "select id, customer_id, status, payment, total, change, due_date, recorded_by as paid_by, recorded_at as paid_at"
            " from orders left join payments on order_id = id where id = ?", (number,)).fetchone()
        if not row:
            raise Refused(404, "NOT_FOUND")
        return dict(row)

    def read(self, number):
        with closing(self.connect()) as db:
            return self.load(db, number)

    def command(self, action, number, staff, raw):
        """Answers with the stored order, and only after the commit."""
        with self.transaction() as db:
            order = self.load(db, number)
            body = parse(action, raw)
            now = self.clock().astimezone(JAKARTA)
            self.check(action, order, body, now.date())
            self.store(db, action, order, body, staff, now)
            order = self.load(db, number)
        return order

    def check(self, action, order, body, today):
        if not {"confirm": order["status"] == "DRAFT", "ship": order["status"] == "PROCESSING", "settle": order["payment"] == "CREDIT"}[action]:
            raise Refused(409, "INVALID_STATE")
        if body.get("method") == "CASH" and body["received"] < order["total"]:
            raise Refused(422, "INVALID_PAYMENT")
        # The foreign key makes sure that a customer_id, where there is one, is registered.
        if body.get("method") == "CREDIT" and (order["customer_id"] is None or date.fromisoformat(body["due_date"]) <= today):
            raise Refused(422, "INVALID_PAYMENT")

    def store(self, db, action, order, body, staff, now):
        """Writes only the columns of the action, so that shipping never touches a payment and the reverse."""
        number = order["id"]
        if action == "ship":
            db.execute("update orders set status = 'SHIPPED' where id = ?", (number,))
        elif body["method"] == "CREDIT":
            db.execute("update orders set status = 'PROCESSING', payment = 'CREDIT', due_date = ? where id = ?", (body["due_date"], number))
        else:
            db.execute("update orders set status = case status when 'DRAFT' then 'PROCESSING' else status end,"
                       " payment = 'PAID', change = ? - total, due_date = null where id = ?", (body["received"], number))
            self.record(db, number, body["received"], staff["id"], now.isoformat(timespec="seconds"))

    def record(self, db, number, received, by, at):
        db.execute("insert into payments (order_id, received, recorded_by, recorded_at) values (?, ?, ?, ?)", (number, received, by, at))

    def reset(self, seed):
        """Replace everything by these records and stop the clock at their time. For tests only."""
        now = datetime.fromisoformat(seed["now"])
        if now.tzinfo is None:
            raise ValueError("now needs an offset")
        with self.transaction() as db:
            for table in ("payments", "orders", "customers"):
                db.execute("delete from " + table)
            db.executemany("insert into customers (id) values (?)", [(name,) for name in seed["customers"]])
            for order in seed["orders"]:
                db.execute("insert into orders (id, customer_id, status, payment, total, change, due_date)"
                           " values (:id, :customer_id, :status, :payment, :total, :change, :due_date)", order)
                if order["payment"] == "PAID":
                    self.record(db, order["id"], order["total"] + order["change"], order["paid_by"], order["paid_at"])
        self.clock = lambda: now


class Handler(BaseHTTPRequestHandler):
    timeout = 10

    def do_GET(self):
        self.answer("GET")

    def do_POST(self):
        self.answer("POST")

    def body(self):
        """The body as bytes, or None when it is too long or its length is unknown."""
        length = self.headers.get("Content-Length", "0")
        if "Transfer-Encoding" in self.headers or not re.fullmatch(r"[0-9]{1,9}", length):
            return None
        if int(length) > MOST_BYTES:
            self.rfile.read(min(int(length), 16 * MOST_BYTES))  # otherwise the client may lose the answer
            return None
        return self.rfile.read(int(length))

    def answer(self, method):
        raw = self.body()
        with self.server.working() as admitted:
            if admitted:
                self.reply(method, raw)

    def reply(self, method, raw):
        try:
            status, value = self.route(method, raw)
        except Refused as refusal:
            status, value = refusal.status, {"code": refusal.code}
        except Exception:  # not in the contract. The transaction is rolled back and the client learns nothing about the cause
            traceback.print_exc()
            status, value = 500, None
        data = b"" if value is None else json.dumps(value).encode()
        self.send_response(status)
        if data:
            self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def route(self, method, raw):
        """401, 403, 404, 400, 409, 422. The contract fixes this order."""
        orders = self.server.orders
        # A web page cannot send this content type to another address without asking first, and is never allowed to.
        if (method, self.path) == ("POST", "/test/reset") and self.server.resettable and self.headers.get("Content-Type") == "application/json":
            try:
                orders.reset(json.loads(raw))
            except (ValueError, TypeError, KeyError, sqlite3.Error) as error:
                self.log_message("seed refused: %s", error)
                raise Refused(400, "INVALID_REQUEST") from None
            return 204, None
        match = re.fullmatch(r"/orders/(0|[1-9][0-9]{0,17})(?:/(confirm|ship|settle))?", self.path)
        if not match or (method == "POST") != bool(match[2]):
            raise Refused(404, "NOT_FOUND")
        number, action = int(match[1]), match[2] or "read"
        staff = STAFF.get(self.headers.get("X-Demo-Role"))
        if not staff:
            raise Refused(401, "UNAUTHENTICATED")
        if staff["role"] not in ALLOWED[action]:
            raise Refused(403, "FORBIDDEN")
        return 200, orders.read(number) if action == "read" else orders.command(action, number, staff, raw)


class Server(ThreadingHTTPServer):
    daemon_threads = True  # a connection that never asks anything does not hold up the end
    request_queue_size = 64

    def __init__(self, *args):
        self.requests, self.closing, self.change = 0, False, Condition()
        super().__init__(*args)

    @contextmanager
    def working(self):
        """Counts a request that may use the database. False once the service is closing."""
        with self.change:
            admitted = not self.closing
            self.requests += admitted
        try:
            yield admitted
        finally:
            with self.change:
                self.requests -= admitted
                self.change.notify_all()

    def server_close(self):
        """Ends the running requests before the caller takes the database away."""
        super().server_close()
        with self.change:
            self.closing = True
            self.change.wait_for(lambda: not self.requests)


@contextmanager
def server(port=4011, path=None, kind=Orders):
    """A server on loopback. Without a path it works on a temporary database that can be reset."""
    with nullcontext() if path else tempfile.TemporaryDirectory() as folder, Server(("127.0.0.1", port), Handler) as app:
        app.orders, app.resettable = kind(path or Path(folder) / "orders.db"), path is None
        if app.resettable:
            app.orders.reset(SEED)
        yield app


if __name__ == "__main__":
    options = argparse.ArgumentParser(description="Raka reference service, on this computer only")
    options.add_argument("--port", type=int, default=4011)
    options.add_argument("--db", metavar="FILE", help="keep the orders in this file. Without it they are gone when the service stops")
    chosen = options.parse_args()
    signal.signal(signal.SIGTERM, lambda *_: sys.exit())  # a stopped service still removes its temporary database
    fresh = chosen.db and not Path(chosen.db).exists()
    with server(chosen.port, chosen.db) as app:
        if fresh:
            clock = app.orders.clock
            app.orders.reset(SEED)
            app.orders.clock = clock
        print(f"Raka service on http://127.0.0.1:{app.server_port} · " + (f"orders in {chosen.db}" if chosen.db else "POST /test/reset is on"), flush=True)
        try:
            app.serve_forever()
        except KeyboardInterrupt:
            pass
