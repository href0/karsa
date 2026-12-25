"""Stateful order mock, one request at a time. Test identities are supplied by the caller."""
import argparse
import json
from datetime import date, datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = json.loads((ROOT / "examples/raka-pos/fixtures.json").read_text())
ROLES = {
    "": ("cashier", "warehouse", "owner"),
    "confirm": ("cashier", "owner"),
    "ship": ("warehouse", "owner"),
    "settle": ("cashier", "owner"),
}
FROM = {"confirm": "DRAFT", "ship": "PROCESSING"}
JAKARTA = timezone(timedelta(hours=7))


class Handler(BaseHTTPRequestHandler):
    def respond(self, status, value):
        data = json.dumps(value).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def reject(self, status, code):
        self.respond(status, {"code": code})

    def body(self):
        """The request body, or None if its length is unknown or above 4096 bytes. Read before any answer, or a client may lose the answer."""
        length = self.headers.get("Content-Length", "0")
        if "Transfer-Encoding" in self.headers or not re.fullmatch("[0-9]{1,9}", length):
            return None
        data = self.rfile.read(min(int(length), 65536))
        return data if len(data) <= 4096 else None

    def do_GET(self):
        self.dispatch("")

    def do_POST(self):
        if (self.path, self.headers.get("Content-Type")) == ("/test/reset", "application/json"):
            return self.reset()
        match = re.fullmatch(r"/orders/[0-9]+/(confirm|ship|settle)", self.path)
        if not match:
            return self.reject(404, "NOT_FOUND")
        self.dispatch(match[1])

    def reset(self):
        """Replace all records and the clock by those of a test. It is no part of the contract."""
        try:
            seed = json.loads(self.body())
            datetime.fromisoformat(seed["now"])
            self.server.now, self.server.orders = seed["now"], {order["id"]: dict(order) for order in seed["orders"]}
        except (ValueError, TypeError, KeyError):
            return self.reject(400, "INVALID_REQUEST")
        self.send_response(204)
        self.end_headers()

    def dispatch(self, action):
        # The order of these checks is part of the contract. The first failure wins.
        raw = self.body()
        role = self.headers.get("X-Demo-Role")
        if role not in ROLES[""]:
            return self.reject(401, "UNAUTHENTICATED")
        if role not in ROLES[action]:
            return self.reject(403, "FORBIDDEN")
        order = next((o for o in self.server.orders.values() if self.path == f"/orders/{o['id']}" + ("/" + action if action else "")), None)
        if not order:
            return self.reject(404, "NOT_FOUND")
        if not action:
            return self.respond(200, order)
        try:
            body = {} if raw == b"" else json.loads(raw)
        except (ValueError, TypeError, RecursionError):
            return self.reject(400, "INVALID_REQUEST")
        if not well_formed(action, body):
            return self.reject(400, "INVALID_REQUEST")
        if not (order["payment"] == "CREDIT" if action == "settle" else order["status"] == FROM[action]):
            return self.reject(409, "INVALID_STATE")

        if action == "ship":
            order["status"] = "SHIPPED"
        elif body["method"] == "CREDIT":
            today = datetime.fromisoformat(self.server.now).astimezone(JAKARTA).date().isoformat()
            if body["due_date"] <= today or not order["customer_id"]:
                return self.reject(422, "INVALID_PAYMENT")
            order.update(status="PROCESSING", payment="CREDIT", due_date=body["due_date"])
        else:
            if body["received"] < order["total"]:
                return self.reject(422, "INVALID_PAYMENT")
            order.update(payment="PAID", change=body["received"] - order["total"], due_date=None,
                         paid_by="demo-" + role, paid_at=self.server.now)
            if action == "confirm":
                order["status"] = "PROCESSING"
        self.respond(200, order)


def well_formed(action, body):
    """True when the body matches the request schema of the action."""
    if action == "ship" or not isinstance(body, dict):
        return body == {}
    if action == "confirm" and body.get("method") == "CREDIT":
        try:
            return set(body) == {"method", "due_date"} and date.fromisoformat(body["due_date"]).isoformat() == body["due_date"]
        except (KeyError, ValueError, TypeError):
            return False
    return (set(body) == {"method", "received"} and body["method"] == "CASH"
            and type(body["received"]) is int and 0 <= body["received"] <= 1000000000)


def server(port=4010):
    instance = HTTPServer(("127.0.0.1", port), Handler)
    instance.now, instance.orders = FIXTURE["now"], {FIXTURE["order"]["id"]: dict(FIXTURE["order"])}
    return instance


if __name__ == "__main__":
    options = argparse.ArgumentParser(description="Raka mock, on this computer only")
    options.add_argument("--port", type=int, default=4010)
    with server(options.parse_args().port) as app:
        print(f"Raka mock on http://127.0.0.1:{app.server_port} · restart or POST /test/reset to reset", flush=True)
        app.serve_forever()
