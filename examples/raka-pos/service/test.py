"""Replay the shared cases and the journeys on the mock and the service, and prove that they notice a server that is broken on purpose."""
import json
import re
import subprocess
import sys
import tempfile
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing, contextmanager
from pathlib import Path
from threading import Barrier, Event, Thread, Timer, get_ident
from urllib.error import HTTPError
from urllib.request import Request, urlopen

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path[:0] = [str(HERE), str(ROOT / "scripts")]
import mock  # noqa: E402
import server as service  # noqa: E402

for handler in (mock.Handler, service.Handler):
    handler.log_message = lambda *_: None
service.traceback.print_exc = lambda: None  # the broken services fail with 500 on purpose


class Slow(service.Orders):
    """The locked service with a pause between check and write, to exercise contention."""

    def check(self, *args):
        super().check(*args)
        time.sleep(0.03)


class Race:
    """Two successful checks of the old state, followed by two ordered commands."""

    def __init__(self, case):
        self.case = case
        self.checked = Barrier(2, timeout=5)
        self.finished = Event()
        self.first = None
        self.arrived, self.completed = [], []
        self.timed_out = False

    def after_check(self, action):
        self.arrived.append(action)
        index = self.checked.wait()
        # To expose the stale shipment write, settlement must finish first.
        first = action == "settle" if self.case == "TC-11" else index == 0
        if first:
            self.first = get_ident()
        elif not self.finished.wait(5):
            self.timed_out = True
            raise AssertionError(f"{self.case}: first command did not finish")

    def after_command(self, action):
        self.completed.append(action)
        if self.first == get_ident():
            self.finished.set()

    def verify(self):
        # Handler turns exceptions into HTTP 500; a broken rendezvous must not
        # be mistaken for the business fault the negative control should catch.
        assert not self.checked.broken and not self.timed_out, self.case
        assert len(self.arrived) == len(self.completed) == 2 and self.finished.is_set(), self.case
        if self.case == "TC-11":
            assert self.completed == ["settle", "ship"], self.completed


class NoLock(service.Orders):
    """Broken: checks the state without the lock, and every statement commits alone."""

    def __init__(self, path):
        super().__init__(path)
        self.race, self.races = None, []

    def reset(self, seed):
        super().reset(seed)
        self.race = Race(seed["negative_control_race"]) if "negative_control_race" in seed else None
        if self.race:
            self.races.append(self.race)

    def check(self, action, *args):
        super().check(action, *args)
        if self.race:
            self.race.after_check(action)

    def command(self, action, *args):
        try:
            return super().command(action, *args)
        finally:
            if self.race:
                self.race.after_command(action)

    @contextmanager
    def transaction(self):
        with closing(self.connect()) as db:
            yield db


class NoLockNoKey(NoLock):
    """Broken: also lost the key that allows one payment for each order."""

    def __init__(self, path):
        super().__init__(path)
        with closing(self.connect()) as db:
            db.executescript("drop table payments; create table payments (order_id, received, recorded_by, recorded_at)")


class WholeOrder(NoLock):
    """Broken: saves every column as it was read earlier."""

    def store(self, db, action, order, body, staff, now):
        super().store(db, action, order, body, staff, now)
        if action == "ship":
            db.execute("update orders set payment = :payment, change = :change, due_date = :due_date where id = :id", order)


class WrongChange(service.Orders):
    """Broken: gives 500 rupiah too much."""

    def store(self, db, action, order, body, staff, now):
        super().store(db, action, order, body, staff, now)
        if body.get("method") == "CASH":
            db.execute("update orders set change = change + 500 where id = ?", (order["id"],))


class PaysTwice(service.Orders):
    """Broken: a second payment replaces the first one."""

    def check(self, action, order, body, today):
        super().check(action, dict(order, payment="CREDIT") if action == "settle" else order, body, today)

    def record(self, db, number, received, by, at):
        db.execute("delete from payments where order_id = ?", (number,))
        super().record(db, number, received, by, at)


class PaymentShips(service.Orders):
    """Broken: a settlement also marks the order as shipped. No journey says anything about that."""

    def store(self, db, action, order, body, staff, now):
        super().store(db, action, order, body, staff, now)
        if action == "settle":
            db.execute("update orders set status = 'SHIPPED' where id = ?", (order["id"],))


class OtherRefusal(mock.Handler):
    """Broken: a mock that answers a conflict like a wrong amount."""

    def reject(self, status, code):
        super().reject(*((422, "INVALID_PAYMENT") if status == 409 else (status, code)))


@contextmanager
def serving(app):
    """The address of a server while it answers."""
    worker = Thread(target=app.serve_forever, daemon=True)
    worker.start()
    try:
        yield f"http://127.0.0.1:{app.server_port}"
    finally:
        app.shutdown()
        worker.join()


def replay(app, *options, spec=HERE.parent):
    """Run the shared cases against a server and return their results by ID."""
    with serving(app) as url:
        done = subprocess.run(["node", str(ROOT / "tools/provider/provider.mjs"), str(spec), "--json", "--url", url, *options], capture_output=True, text=True)
        result = json.loads(done.stdout or "{}")
        assert done.returncode in (0, 1) and "cases" in result, (done.returncode, result, done.stderr)
        return {case["id"]: case for case in result["cases"]}


def travel(handler=mock.Handler, kind=service.Orders):
    """Follow the journeys of the client page on a mock and a service. Returns what failed and which fields differ without being recorded."""
    with mock.server(0) as one, service.server(0, kind=kind) as two:
        one.RequestHandlerClass = handler
        with serving(one) as first, serving(two) as second:
            done = subprocess.run(["node", str(ROOT / "tools/journey/journey.mjs"), str(HERE.parent), "--json", "--server", f"mock={first}", "--server", f"service={second}"], capture_output=True, text=True)
    result = json.loads(done.stdout or "{}")
    assert done.returncode == (0 if result.get("ok") else 1) and "servers" in result, (done.returncode, done.stdout[-500:], done.stderr)
    return {(f["server"], f["journey"]) for f in result["failures"]}, {(d["journey"], d["field"]) for d in result["differences"] if "recorded" not in d}


def failures(results):
    return {name: case["message"] for name, case in results.items() if not case["ok"]}


def on_mock():
    with mock.server(0) as app:
        return replay(app)


@contextmanager
def negative_spec():
    """Mark only the concurrent rounds in a disposable copy of the shared cases."""
    cases = json.loads((HERE.parent / "provider-cases.json").read_text())
    with tempfile.TemporaryDirectory() as folder:
        spec = Path(folder)
        for name in ("openapi.yaml", "fixtures.json"):
            (spec / name).write_bytes((HERE.parent / name).read_bytes())
        for case in cases["cases"]:
            if any("together" in step for step in case["steps"]):
                assert len(case["steps"]) == 1 and len(case["steps"][0]["together"]) == 2, case["id"]
                seed = "negative-control-" + case["id"]
                assert seed not in cases["seeds"], seed
                cases["seeds"][seed] = dict(cases["seeds"][case["seed"]], negative_control_race=case["id"])
                case["seed"] = seed
        (spec / "provider-cases.json").write_text(json.dumps(cases))
        yield spec


def on(kind, *options):
    with service.server(0, kind=kind) as app:
        if isinstance(app.orders, NoLock):
            with negative_spec() as spec:
                results = replay(app, *options, spec=spec)
            for race in app.orders.races:
                race.verify()
            expected_rounds = {case["id"]: results[case["id"]]["round"]
                               for case in cases["cases"] if case["id"] in results
                               and any("together" in step for step in case["steps"])}
            actual_rounds = Counter(race.case for race in app.orders.races)
            assert actual_rounds == expected_rounds, (actual_rounds, expected_rounds)
        else:
            results = replay(app, *options)
        with closing(app.orders.connect()) as db:
            return results, [tuple(row) for row in db.execute("select order_id, received, recorded_by from payments")]


def call(url, role="owner", body=None):
    request = Request(url, headers={"X-Demo-Role": role, "Content-Type": "application/json"}, data=None if body is None else json.dumps(body).encode(), method="GET" if body is None else "POST")
    try:
        answer = urlopen(request, timeout=10)
    except HTTPError as error:
        answer = error
    with answer:
        return answer.status, json.loads(answer.read() or "null")


def check_restart():
    # TC-15
    with tempfile.TemporaryDirectory() as folder:
        def start():
            process = subprocess.Popen([sys.executable, str(HERE / "server.py"), "--port", "0", "--db", str(Path(folder) / "orders.db")], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
            return process, re.search(r"http://[\d.:]+", process.stdout.readline())[0]

        process, url = start()
        try:
            status, paid = call(f"{url}/orders/1049/confirm", "cashier", service.FIXTURE["cash"])
            process.kill()  # no chance to tidy up after the answer
            process.communicate()
            assert (status, paid["payment"], paid["change"]) == (200, "PAID", 35500), paid
            process, url = start()
            assert call(f"{url}/orders/1049") == (200, paid)
            assert call(f"{url}/orders/1049/confirm", "cashier", service.FIXTURE["cash"]) == (409, {"code": "INVALID_STATE"})
            assert call(f"{url}/test/reset", body=service.SEED)[0] == 404 and call(f"{url}/orders/1049") == (200, paid)
        finally:
            process.kill()
            process.communicate()


def check_stop():
    """A service that is stopped while it stores a payment finishes that first and leaves no database behind."""
    entered, go = Event(), Event()

    class Held(service.Orders):
        def store(self, *args):
            entered.set()
            assert go.wait(10)
            super().store(*args)

    with ThreadPoolExecutor() as pool:
        with service.server(0, kind=Held) as app:
            folder = Path(app.orders.path).parent
            Thread(target=app.serve_forever, daemon=True).start()
            answer = pool.submit(call, f"http://127.0.0.1:{app.server_port}/orders/1049/confirm", "owner", service.FIXTURE["cash"])
            assert entered.wait(10)
            app.shutdown()
            Timer(0.3, go.set).start()
        assert go.is_set(), "the service did not wait for the request"
        assert not folder.exists(), "the temporary database is still there"
        assert answer.result()[0] == 200


def check_storage():
    # TC-16
    order = service.FIXTURE["order"]
    refused = {
        "unknown customer": {"customer_id": "nobody-knows"},
        "credit without a customer": {"status": "PROCESSING", "payment": "CREDIT", "due_date": "2027-01-08", "customer_id": None},
        "credit without a date": {"status": "PROCESSING", "payment": "CREDIT"},
        "a day that does not exist": {"status": "PROCESSING", "payment": "CREDIT", "due_date": "2027-02-30"},
        "unpaid order with a due date": {"due_date": "2027-01-08"},
        "change without a payment": {"change": 1},
        "shipped draft": {"status": "SHIPPED"},
        "paid draft": {"payment": "PAID", "paid_by": "demo-owner", "paid_at": service.FIXTURE["now"]},
        "half a rupiah": {"total": 0.5},
        "total above the limit": {"total": 1_000_000_001},
    }
    with service.server(0) as app:
        for name, change in refused.items():
            try:
                app.orders.reset(dict(service.SEED, orders=[dict(order, **change)]))
            except service.sqlite3.IntegrityError:
                assert app.orders.read(1049) == order, name
            else:
                raise AssertionError(f"The database accepted: {name}")


accepted = re.search(r"^  version: (\S+)$", (HERE.parent / "openapi.accepted.yaml").read_text(), re.M)[1]
assert accepted == service.CONTRACT, f"The service was built against {service.CONTRACT}, but {accepted} is accepted"

# Allowed or denied, every test identity has a step for every operation.
cases = json.loads((HERE.parent / "provider-cases.json").read_text())
steps = [r for case in cases["cases"] for step in case["steps"] for r in step.get("together", [step])] + list(cases["read"].values())
operations = re.findall(r"operationId: (\w+)", (HERE.parent / "openapi.accepted.yaml").read_text())
untested = {(who, call) for who in cases["identities"] for call in operations} - {(r["as"], r["call"]) for r in steps}
assert not untested, f"No case for {sorted(untested)}"

with ThreadPoolExecutor() as pool:
    jobs = [pool.submit(*job) for job in ((on_mock,), (on, service.Orders), (on, Slow), (on, NoLock), (on, NoLockNoKey), (on, WholeOrder),
                                          (on, Slow, "--only", "TC-09"), (on, NoLockNoKey, "--only", "TC-09"), (check_restart,), (check_storage,), (check_stop,),
                                          (travel,), (travel, mock.Handler, WrongChange), (travel, mock.Handler, PaysTwice), (travel, mock.Handler, PaymentShips), (travel, OtherRefusal))]
    mocked, (served, _), (slow, _), (no_lock, _), (no_key, _), (whole, _), (_, once), (_, twice), _, _, _, sound, wrong_change, pays_twice, payment_ships, other_refusal = (job.result() for job in jobs)

for name, results in (("mock", mocked), ("service", served), ("service with a pause", slow)):
    assert not failures(results), (name, failures(results))
alone = [name for name, case in served.items() if case["round"] == 1]  # with two requests at once either may win
for name in alone:
    assert mocked[name]["log"] == served[name]["log"], f"{name}: the mock and the service answer differently"
print(f"{len(served)} shared cases passed on the mock, the service and the service with a pause between check and write")
print(f"Every answer and stored order of the {len(alone)} cases without a race is the same on both")

broken = {"no lock": no_lock, "no lock and no payment key": no_key, "no lock and whole orders saved": whole}
expected = {"no lock": {"TC-09", "TC-10", "TC-12"}, "no lock and no payment key": {"TC-09", "TC-10", "TC-12"}, "no lock and whole orders saved": {"TC-09", "TC-10", "TC-11", "TC-12"}}
for name, results in broken.items():
    assert results.keys() == served.keys(), (name, results.keys())
    assert set(failures(results)) == expected[name], (name, failures(results))
assert whole["TC-11"]["round"] == 1 and whole["TC-11"]["message"].startswith(
    'stored order.payment is "CREDIT", expected "PAID"'), whole["TC-11"]
assert len(once) == 1 and len(twice) == 2, (once, twice)
print("Broken on purpose: " + ", ".join(f"{name} fails {' '.join(sorted(expected[name]))}" for name in broken))
print("Two collections at once leave 1 payment, or 2 without lock and key. TC-15 and TC-16 passed on the service")

assert sound == (set(), set()), sound
for name, (failed, differs), where, field in (
    ("500 rupiah too much", wrong_change, "service", "body.change"),
    ("a second payment", pays_twice, "service", "status"),
    ("a mock with another refusal", other_refusal, "mock", "body.code"),
):
    assert (where, "TC-22") in failed and ("TC-22", field) in differs, (name, failed, differs)
    assert {server for server, _ in failed} == {where}, (name, failed)
# No journey says that a payment leaves the shipment alone. Only the comparison notices it.
failed, differs = payment_ships
assert not failed and {("TC-20", "body.status"), ("TC-20", "stored.order.status")} <= differs, payment_ships
print("The journeys of the client page notice 500 rupiah too much, a second payment, a mock with another refusal, and a payment that also ships")
