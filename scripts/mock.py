"""Stateful order mock. Test identities are supplied by the caller."""
import json
from datetime import date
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

    def do_GET(self):
        self.dispatch("")

    def do_POST(self):
        match = re.fullmatch(r"/orders/[0-9]+/(confirm|ship|settle)", self.path)
        if not match:
            return self.reject(404, "NOT_FOUND")
        self.dispatch(match[1])

    def dispatch(self, action):
        # The order of these checks is part of the contract. The first failure wins.
        order = self.server.order
        role = self.headers.get("X-Demo-Role")
        if role not in ROLES[""]:
            return self.reject(401, "UNAUTHENTICATED")
        if role not in ROLES[action]:
            return self.reject(403, "FORBIDDEN")
        path = f"/orders/{order['id']}" + ("/" + action if action else "")
        if self.path != path:
            return self.reject(404, "NOT_FOUND")
        if not action:
            return self.respond(200, order)
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 <= size <= 4096:
                raise ValueError()
            body = json.loads(self.rfile.read(size)) if size else {}
        except (ValueError, RecursionError):
            return self.reject(400, "INVALID_REQUEST")
        if not well_formed(action, body):
            return self.reject(400, "INVALID_REQUEST")
        if not (order["payment"] == "CREDIT" if action == "settle" else order["status"] == FROM[action]):
            return self.reject(409, "INVALID_STATE")

        if action == "ship":
            order["status"] = "SHIPPED"
        elif body["method"] == "CREDIT":
            if body["due_date"] <= FIXTURE["business_date"] or not order["customer_id"]:
                return self.reject(422, "INVALID_PAYMENT")
            order.update(status="PROCESSING", payment="CREDIT", due_date=body["due_date"])
        else:
            if body["received"] < order["total"]:
                return self.reject(422, "INVALID_PAYMENT")
            order.update(payment="PAID", change=body["received"] - order["total"], due_date=None,
                         paid_by="demo-" + role, paid_at=FIXTURE["now"])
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
    instance.order = FIXTURE["order"].copy()
    return instance


if __name__ == "__main__":
    with server() as app:
        print("Raka mock on http://127.0.0.1:4010 · restart to reset")
        app.serve_forever()
