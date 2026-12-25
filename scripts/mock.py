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
        order = self.server.order
        if self.headers.get("X-Demo-Role") not in ROLES[action]:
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
            if not isinstance(body, dict):
                raise ValueError()
        except (ValueError, RecursionError):
            return self.reject(400, "INVALID_REQUEST")

        if action == "ship":
            if body:
                return self.reject(400, "INVALID_REQUEST")
            if order["status"] != "PROCESSING":
                return self.reject(409, "INVALID_STATE")
            order["status"] = "SHIPPED"
        else:
            if action == "confirm" and order["status"] != "DRAFT":
                return self.reject(409, "INVALID_STATE")
            if action == "settle" and order["payment"] != "CREDIT":
                return self.reject(409, "INVALID_STATE")
            if action == "confirm" and body.get("method") == "CREDIT":
                try:
                    due = body["due_date"]
                    if set(body) != {"method", "due_date"} or date.fromisoformat(due).isoformat() != due:
                        raise ValueError()
                    if due <= FIXTURE["business_date"] or not order["customer_id"]:
                        raise ValueError()
                except (KeyError, ValueError, TypeError):
                    return self.reject(422, "INVALID_PAYMENT")
                order.update(payment="CREDIT", due_date=due)
            else:
                amount = body.get("received")
                if (set(body) != {"method", "received"} or body.get("method") != "CASH"
                        or type(amount) is not int or not order["total"] <= amount <= 1000000000):
                    return self.reject(422, "INVALID_PAYMENT")
                order.update(payment="PAID", change=amount - order["total"], due_date=None)
            if action == "confirm":
                order["status"] = "PROCESSING"
        self.respond(200, order)


def server(port=4010):
    instance = HTTPServer(("127.0.0.1", port), Handler)
    instance.order = FIXTURE["order"].copy()
    return instance


if __name__ == "__main__":
    with server() as app:
        print("Raka mock on http://127.0.0.1:4010 · restart to reset")
        app.serve_forever()
