"""Tiruan API Kos Beres di komputer ini saja. Satu permintaan pada satu waktu, data di memori, identitas dari X-Demo-User."""
import argparse
import base64
import binascii
import json
import re
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

FIXTURE = json.loads((Path(__file__).resolve().parent / "fixtures.json").read_text(encoding="utf-8"))
PEOPLE = FIXTURE["people"]
TECHNICIANS = sorted(({"id": p["technician_id"], "name": p["name"]} for p in PEOPLE.values() if p["role"] == "technician"), key=lambda t: t["name"])
LIMIT, PHOTO_MAX, BODY_MAX = 500000, 1000000, 1400000
ROLE = {"create": "tenant", "technicians": "manager", "assign": "manager", "decision": "owner", "start": "technician", "finish": "technician", "confirm": "tenant", "decline": "manager"}
COMMANDS = ("assign", "decision", "start", "finish", "confirm", "decline")


class Refused(Exception):
    def __init__(self, status, code):
        self.status, self.code = status, code


def visible(person, report):
    role = person["role"]
    return (role == "manager" or (role == "tenant" and report["reporter_name"] == person["name"])
            or (role == "owner" and report["house_name"] == person["house"])
            or (role == "technician" and report["technician_id"] == person["technician_id"]))


def text(value, low, high=500):
    return isinstance(value, str) and low <= len(value.strip()) <= high


def whole(value, low, high=10**9):
    return type(value) is int and low <= value <= high


def check(action, body):
    """Isian saja. True kalau sesuai skema permintaan dan aturan antar isian."""
    fields = {"create": {"request_key", "description", "photo"}, "assign": {"version", "technician_id", "estimate"}, "decision": {"version", "decision", "reason"},
              "start": {"version"}, "finish": {"version", "note"}, "confirm": {"version", "result", "note"}, "decline": {"version", "reason"}}[action]
    if not isinstance(body, dict) or set(body) != fields:
        return False
    if action == "create":
        photo = body["photo"]
        if not (isinstance(photo, dict) and set(photo) == {"media_type", "data"} and isinstance(photo["data"], str)):
            return False
        try:
            data = base64.b64decode(photo["data"], validate=True)
        except (binascii.Error, ValueError):
            return False
        if len(data) > PHOTO_MAX:
            raise Refused(413, "PHOTO_TOO_LARGE")
        start = {"image/png": b"\x89PNG\r\n\x1a\n", "image/jpeg": b"\xff\xd8\xff"}.get(photo["media_type"])
        return bool(start and data.startswith(start) and text(body["description"], 10)
                    and isinstance(body["request_key"], str) and re.fullmatch(r"[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}", body["request_key"]))
    if not whole(body["version"], 1):
        return False
    if action == "assign":
        return text(body["technician_id"], 1) and whole(body["estimate"], 0, 100000000)
    if action == "decision":
        return (body["decision"] == "APPROVE" and body["reason"] is None) or (body["decision"] == "REJECT" and text(body["reason"], 3))
    if action == "finish":
        return text(body["note"], 3)
    if action == "decline":
        return text(body["reason"], 3)
    if action == "confirm":
        return (body["result"] == "FIXED" and body["note"] is None) or (body["result"] == "NOT_FIXED" and text(body["note"], 3))
    return True


class Store:
    def __init__(self, seed):
        self.now = seed["now"]
        self.reports = {r["id"]: dict(r) for r in seed["reports"]}
        self.photos = {i: FIXTURE["photo"] for i in self.reports}
        self.keys = {}

    def create(self, who, person, body):
        key, content = (who, body["request_key"].lower()), (body["description"].strip(), body["photo"])
        if key in self.keys:
            known, earlier = self.keys[key]
            if earlier != content:
                raise Refused(409, "KEY_REUSED")
            return 200, self.reports[known]
        new = max(self.reports, default=100) + 1
        self.reports[new] = {"id": new, "house_name": person["house"], "room": person["room"], "reporter_name": person["name"], "description": content[0],
                             "reported_at": self.now, "work": "REPORTED", "approval": "NOT_REQUIRED", "technician_id": None, "technician_name": None, "estimate": None,
                             "approval_limit": LIMIT, "reject_reason": None, "finish_note": None, "reopen_note": None, "decline_reason": None, "version": 1}
        self.photos[new], self.keys[key] = body["photo"], (new, content)
        return 201, self.reports[new]

    def find(self, person, number):
        report = self.reports.get(number)
        if not report or not visible(person, report):
            raise Refused(404, "NOT_FOUND")
        return report

    def command(self, action, person, number, body):
        report = self.find(person, number)
        if body["version"] != report["version"]:
            raise Refused(409, "STALE_VERSION")
        fits = {"assign": report["work"] in ("REPORTED", "ASSIGNED"), "decision": report["approval"] == "PENDING", "start": report["work"] == "ASSIGNED",
                "finish": report["work"] == "IN_PROGRESS", "confirm": report["work"] == "DONE",
                "decline": report["work"] == "ASSIGNED" and report["approval"] == "REJECTED"}[action]
        if not fits:
            raise Refused(409, "INVALID_STATE")
        if action == "assign":
            chosen = next((t for t in TECHNICIANS if t["id"] == body["technician_id"]), None)
            if not chosen:
                raise Refused(422, "UNKNOWN_TECHNICIAN")
            change = {"work": "ASSIGNED", "approval": "PENDING" if body["estimate"] > LIMIT else "NOT_REQUIRED", "technician_id": chosen["id"],
                      "technician_name": chosen["name"], "estimate": body["estimate"], "reject_reason": None}
        elif action == "decision":
            change = {"approval": "APPROVED"} if body["decision"] == "APPROVE" else {"approval": "REJECTED", "reject_reason": body["reason"].strip()}
        elif action == "start":
            if report["approval"] in ("PENDING", "REJECTED"):
                raise Refused(409, "APPROVAL_REQUIRED")
            change = {"work": "IN_PROGRESS"}
        elif action == "finish":
            change = {"work": "DONE", "finish_note": body["note"].strip(), "reopen_note": None}
        elif action == "decline":
            change = {"work": "DECLINED", "decline_reason": body["reason"].strip()}
        else:
            change = {"work": "CONFIRMED"} if body["result"] == "FIXED" else {"work": "ASSIGNED", "reopen_note": body["note"].strip()}
        report.update(change, version=report["version"] + 1)
        return report


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def respond(self, status, value=None):
        data = b"" if value is None else json.dumps(value).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def body(self):
        length = self.headers.get("Content-Length", "0")
        if "Transfer-Encoding" in self.headers or not re.fullmatch("[0-9]{1,9}", length):
            return None
        data = self.rfile.read(min(int(length), BODY_MAX + 65536))
        return data if len(data) <= BODY_MAX else None

    def do_GET(self):
        self.answer("GET")

    def do_POST(self):
        self.answer("POST")

    def answer(self, method):
        raw = self.body()
        try:
            if (method, self.path) == ("POST", "/test/reset"):
                self.server.store = Store(json.loads(raw))
                return self.respond(204)
            self.respond(*self.dispatch(method, raw))
        except Refused as no:
            self.respond(no.status, {"code": no.code})

    def dispatch(self, method, raw):
        # Urutan pemeriksaan ini bagian dari kontrak: DOMAIN.md, Error mapping.
        store, who = self.server.store, self.headers.get("X-Demo-User")
        person = PEOPLE.get(who)
        if not person:
            raise Refused(401, "UNAUTHENTICATED")
        match = re.fullmatch(r"/reports(?:/([0-9]{1,9})(?:/([a-z]+))?)?", self.path)
        number, part = (int(match[1]) if match and match[1] else None), (match[2] if match else None)
        if method == "GET":
            if self.path == "/technicians":
                if person["role"] != ROLE["technicians"]:
                    raise Refused(403, "FORBIDDEN")
                return 200, {"technicians": TECHNICIANS}
            if match and number is None:
                mine = sorted((r for r in store.reports.values() if visible(person, r)), key=lambda r: (r["work"] in ("CONFIRMED", "DECLINED"), -r["id"]))
                return 200, {"total": len(mine), "reports": mine[:50]}
            if match and part in (None, "photo"):
                report = store.find(person, number)
                return 200, store.photos[number] if part else report
            raise Refused(404, "NOT_FOUND")
        action = "create" if match and number is None else part if part in COMMANDS else None
        if not action:
            raise Refused(404, "NOT_FOUND")
        if person["role"] != ROLE[action]:
            raise Refused(403, "FORBIDDEN")
        if raw is None and action == "create":
            raise Refused(413, "PHOTO_TOO_LARGE")
        try:
            body = json.loads(raw)
        except (ValueError, TypeError, RecursionError):
            raise Refused(422, "INVALID_INPUT") from None
        if not check(action, body):
            raise Refused(422, "INVALID_INPUT")
        if action == "create":
            return store.create(who, person, body)
        return 200, store.command(action, person, number, body)


if __name__ == "__main__":
    options = argparse.ArgumentParser(description="Tiruan Kos Beres")
    options.add_argument("--port", type=int, default=4010)
    with HTTPServer(("127.0.0.1", options.parse_args().port), Handler) as app:
        app.store = Store({"now": FIXTURE["now"], "reports": [FIXTURE["reports"]["pending"], FIXTURE["reports"]["other"]]})
        print(f"Tiruan Kos Beres di http://127.0.0.1:{app.server_port}", flush=True)
        app.serve_forever()
