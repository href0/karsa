"""Service Kos Beres: python3 api/server.py --port 4011 --db kos.db [--test] [--back]

Tanpa --test belum ada sistem akun (OQ-10), jadi semua orang menerima 401. Dengan --test orang berasal dari
spec/fixtures.json lewat X-Demo-User, dan POST /test/reset mengganti SEMUA data dengan benih.
Aturan: spec/PRD.md. Urutan pemeriksaan: spec/DOMAIN.md, Error mapping.
"""
import argparse
import base64
import json
import re
import sqlite3
import sys
import zlib
from contextlib import closing, contextmanager
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

LIMIT, PHOTO_MAX, BODY_MAX, DRAIN_MAX = 500_000, 1_000_000, 1_400_000, 32_000_000
WIB = timezone(timedelta(hours=7))
UUID = re.compile(r"[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}", re.IGNORECASE)
ROUTE = re.compile(r"/reports(?:/([0-9]{1,18})(?:/(photo|assign|decision|start|finish|confirm|decline))?)?")
ROLE = {"create": "tenant", "technicians": "manager", "assign": "manager", "decision": "owner", "start": "technician", "finish": "technician", "confirm": "tenant",
        "decline": "manager"}
FIELDS = {"create": {"request_key", "description", "photo"}, "assign": {"version", "technician_id", "estimate"}, "decision": {"version", "decision", "reason"},
          "start": {"version"}, "finish": {"version", "note"}, "confirm": {"version", "result", "note"}, "decline": {"version", "reason"}}
OUT = ("id", "house_name", "room", "reporter_name", "description", "reported_at", "work", "approval", "technician_id", "technician_name", "estimate",
       "reject_reason", "finish_note", "reopen_note", "decline_reason", "version")

COLUMNS = ("id, house_id, house_name, room, reporter_id, reporter_name, request_key, description, reported_at, work, approval, technician_id, technician_name, "
           "estimate, reject_reason, finish_note, reopen_note, version")


def report_table(name, declined):
    """Tabel report versi 1, atau versi 2 yang mengenal DECLINED (BR-10)."""
    return f"""
CREATE TABLE {name} (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  house_id TEXT NOT NULL, house_name TEXT NOT NULL, room TEXT NOT NULL,
  reporter_id TEXT NOT NULL, reporter_name TEXT NOT NULL, request_key TEXT NOT NULL,
  description TEXT NOT NULL, reported_at TEXT NOT NULL,
  work TEXT NOT NULL CHECK (work IN ('REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'DONE', 'CONFIRMED'{", 'DECLINED'" if declined else ""})),
  approval TEXT NOT NULL CHECK (approval IN ('NOT_REQUIRED', 'PENDING', 'APPROVED', 'REJECTED')),
  technician_id TEXT, technician_name TEXT, estimate INTEGER CHECK (estimate BETWEEN 0 AND 100000000),
  reject_reason TEXT, finish_note TEXT, reopen_note TEXT,
  version INTEGER NOT NULL CHECK (version >= 1),{" decline_reason TEXT," if declined else ""}
  CONSTRAINT inv_01 CHECK (work IN ('REPORTED', 'ASSIGNED'{", 'DECLINED'" if declined else ""}) OR approval IN ('NOT_REQUIRED', 'APPROVED')),
  CONSTRAINT inv_03 UNIQUE (reporter_id, request_key),
  CONSTRAINT inv_04 CHECK ((work = 'REPORTED') = (technician_id IS NULL) AND (work = 'REPORTED') = (estimate IS NULL)){""",
  CONSTRAINT inv_05 CHECK ((work = 'DECLINED') = (decline_reason IS NOT NULL) AND (work <> 'DECLINED' OR approval = 'REJECTED'))""" if declined else ""}
);"""


def rebuilt(declined):
    """SQLite tidak bisa mengubah CHECK, jadi tabelnya disalin. Id terakhir tetap, supaya id tidak dipakai dua kali."""
    return f"""{report_table("report_new", declined)}
INSERT INTO report_new ({COLUMNS}) SELECT {COLUMNS} FROM report;
UPDATE sqlite_sequence SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'report') WHERE name = 'report_new';
INSERT INTO sqlite_sequence (name, seq) SELECT 'report_new', seq FROM sqlite_sequence WHERE name = 'report' AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'report_new');
DROP TABLE report;
ALTER TABLE report_new RENAME TO report;{INDEXES}"""


INDEXES = """
CREATE INDEX report_reporter ON report (reporter_id, id);
CREATE INDEX report_technician ON report (technician_id, id);
CREATE INDEX report_house ON report (house_id, id);"""

# Versi 1. Pembatalan selama belum ada data sungguhan: DROP TABLE photo; DROP TABLE report; PRAGMA user_version = 0.
MIGRATION_1 = f"""{report_table("report", False)}
CREATE TABLE photo (report_id INTEGER PRIMARY KEY REFERENCES report (id), media_type TEXT NOT NULL, data BLOB NOT NULL CHECK (length(data) <= 1000000));{INDEXES}
INSERT INTO sqlite_sequence (name, seq) VALUES ('report', 100);
PRAGMA user_version = 1;
"""
# Versi 2 menambah DECLINED dan decline_reason.
MIGRATION_2 = f"""{rebuilt(True)}
PRAGMA user_version = 2;
"""
# Kembali ke versi 1 untuk service lama: --back. Service lama tidak mengenal DECLINED, jadi laporan itu kembali menunggu pilihan pengelola,
# dengan version baru. Alasannya pindah ke tabel declined_note, yang tidak dibaca siapa pun, supaya tidak hilang.
BACK_TO_1 = f"""
CREATE TABLE IF NOT EXISTS declined_note (report_id INTEGER NOT NULL, reason TEXT NOT NULL);
INSERT INTO declined_note SELECT id, decline_reason FROM report WHERE work = 'DECLINED';
UPDATE report SET work = 'ASSIGNED', decline_reason = NULL, version = version + 1 WHERE work = 'DECLINED';{rebuilt(False)}
PRAGMA user_version = 1;
"""


class Refused(Exception):
    def __init__(self, status, code):
        super().__init__(code)
        self.status, self.code = status, code


INVALID = (422, "INVALID_INPUT")


# --- Isian ---------------------------------------------------------------------------------------------------------

def text(value, low, high=500):
    """Teks tanpa spasi tepi, atau ditolak."""
    if not isinstance(value, str) or not low <= len(value.strip()) <= high or re.search("[\ud800-\udfff]", value):
        raise Refused(*INVALID)
    return value.strip()


def whole(value, low, high=None):
    if type(value) is not int or value < low or (high is not None and value > high):
        raise Refused(*INVALID)
    return value


def is_png(data):
    at, kind = 8, None
    if not data.startswith(b"\x89PNG\r\n\x1a\n"):
        return False
    while kind != b"IEND":
        size, first = int.from_bytes(data[at:at + 4], "big"), kind is None
        kind, end = data[at + 4:at + 8], at + 12 + size
        if end > len(data) or first != (kind == b"IHDR") or zlib.crc32(data[at + 4:end - 4]) != int.from_bytes(data[end - 4:end], "big"):
            return False
        at = end
    return True


def is_jpeg(data):
    at, frame = 2, False
    if not data.startswith(b"\xff\xd8"):
        return False
    while at + 4 <= len(data) and data[at] == 0xFF:
        marker, size = data[at + 1], int.from_bytes(data[at + 2:at + 4], "big")
        if marker == 0xFF:  # byte pengisi
            at += 1
            continue
        if size < 2:
            return False
        frame = frame or (0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC))
        at += 2 + size
        if marker == 0xDA:
            return frame and data.find(b"\xff\xd9", at) > 0
    return False


def decode(photo):
    """Isi foto, atau None kalau bukan base64. Ukuran diperiksa sebelum isian lain."""
    try:
        data = base64.b64decode(photo["data"], validate=True)
    except (TypeError, KeyError, ValueError):
        return None
    if len(data) > PHOTO_MAX:
        raise Refused(413, "PHOTO_TOO_LARGE")
    return data


def read_input(action, raw):
    """Isian yang sudah diperiksa. raw None berarti kiriman terlalu besar."""
    if raw is None:
        raise Refused(*((413, "PHOTO_TOO_LARGE") if action == "create" else INVALID))
    try:
        body = json.loads(raw)
    except (ValueError, RecursionError):
        raise Refused(*INVALID) from None
    if not isinstance(body, dict):
        raise Refused(*INVALID)
    data = decode(body.get("photo")) if action == "create" else None
    if set(body) != FIELDS[action]:
        raise Refused(*INVALID)
    if action == "create":
        photo, key = body["photo"], body["request_key"]
        valid = {"image/png": is_png, "image/jpeg": is_jpeg}
        if data is None or set(photo) != {"media_type", "data"} or not isinstance(photo["media_type"], str) or photo["media_type"] not in valid or not valid[photo["media_type"]](data):
            raise Refused(*INVALID)
        if not isinstance(key, str) or not UUID.fullmatch(key):
            raise Refused(*INVALID)
        return {"key": key.lower(), "description": text(body["description"], 10), "media_type": photo["media_type"], "data": data}
    clean = {"version": whole(body["version"], 1)}
    if action == "assign":
        if not isinstance(body["technician_id"], str) or not body["technician_id"]:
            raise Refused(*INVALID)
        clean.update(technician_id=body["technician_id"], estimate=whole(body["estimate"], 0, 100_000_000))
    elif action == "finish":
        clean["note"] = text(body["note"], 3)
    elif action == "decline":
        clean["reason"] = text(body["reason"], 3)
    elif action in ("decision", "confirm"):
        choice, words, plain, explained = ("decision", "reason", "APPROVE", "REJECT") if action == "decision" else ("result", "note", "FIXED", "NOT_FIXED")
        if body[choice] not in (plain, explained) or (body[choice] == plain and body[words] is not None):
            raise Refused(*INVALID)
        clean.update({choice: body[choice], words: None if body[choice] == plain else text(body[words], 3)})
    return clean


# --- Penyimpanan ---------------------------------------------------------------------------------------------------

def connect(path):
    db = sqlite3.connect(path, timeout=10, isolation_level=None)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    return db


@contextmanager
def transaction(db, mode="IMMEDIATE"):
    """IMMEDIATE memegang kunci tulis sejak sebelum laporan dibaca, jadi pemeriksaan dan tulisan tidak terpisah."""
    db.execute(f"BEGIN {mode}")
    try:
        yield
        db.execute("COMMIT")
    except BaseException:
        if db.in_transaction:
            db.execute("ROLLBACK")
        raise


def migrate(db, script):
    """Satu langkah: selesai semua atau tidak sama sekali. Kunci asing dimatikan, karena tabel report diganti di bawah tabel photo."""
    db.execute("PRAGMA foreign_keys = OFF")
    try:
        db.executescript(f"BEGIN IMMEDIATE; {script} COMMIT;")
    except BaseException:
        if db.in_transaction:
            db.execute("ROLLBACK")
        raise
    if db.execute("PRAGMA foreign_key_check").fetchone():
        raise SystemExit("Foto tanpa laporan setelah migrasi.")
    db.execute("PRAGMA foreign_keys = ON")


def go_back(path):
    with closing(connect(path)) as db:
        if db.execute("PRAGMA user_version").fetchone()[0] != 2:
            raise SystemExit("Berkas --db bukan versi 2.")
        moved = db.execute("SELECT count(*) FROM report WHERE work = 'DECLINED'").fetchone()[0]
        migrate(db, BACK_TO_1)
    return moved


def prepare(path, test):
    """Berkas mode uji dan berkas biasa tidak saling tertukar, karena /test/reset menghapus semuanya."""
    mark = 0x4B4F5354 if test else 0x4B4F5352
    with closing(connect(path)) as db:
        state = db.execute("PRAGMA user_version").fetchone()[0]
        if state == 0:
            if db.execute("SELECT count(*) FROM sqlite_master").fetchone()[0]:
                raise SystemExit("Berkas --db berisi data lain.")
            migrate(db, f"{MIGRATION_1} PRAGMA application_id = {mark};")
        elif state > 2 or db.execute("PRAGMA application_id").fetchone()[0] != mark:
            raise SystemExit("Berkas --db dibuat dengan mode lain (--test atau tanpa --test) atau versi lain.")
        if state < 2:
            migrate(db, MIGRATION_2)


def scope(person):
    """BR-08 sebagai syarat SQL."""
    return {"tenant": ("reporter_id = ?", (person["id"],)), "owner": ("house_id = ?", (person["house_id"],)),
            "technician": ("technician_id = ?", (person["technician_id"],)), "manager": ("1 = 1", ())}[person["role"]]


def find(db, person, number):
    where, values = scope(person)
    row = db.execute(f"SELECT * FROM report WHERE id = ? AND {where}", (number, *values)).fetchone()
    if not row:
        raise Refused(404, "NOT_FOUND")
    return row


def shown(row):
    return {**{name: row[name] for name in OUT}, "approval_limit": LIMIT}


def insert(db, report, media_type, data):
    names = ", ".join(report)
    number = db.execute(f"INSERT INTO report ({names}) VALUES ({', '.join('?' * len(report))})", tuple(report.values())).lastrowid
    db.execute("INSERT INTO photo VALUES (?, ?, ?)", (number, media_type, data))
    return number


def change(action, row, body, technicians):
    """Status, persetujuan dan teknisi. Dijalankan di dalam transaksi, setelah versi diperiksa."""
    fits = {"assign": row["work"] in ("REPORTED", "ASSIGNED"), "decision": row["work"] == "ASSIGNED" and row["approval"] == "PENDING",
            "start": row["work"] == "ASSIGNED", "finish": row["work"] == "IN_PROGRESS", "confirm": row["work"] == "DONE",
            "decline": row["work"] == "ASSIGNED" and row["approval"] == "REJECTED"}
    if not fits[action]:
        raise Refused(409, "INVALID_STATE")
    if action == "assign":
        if body["technician_id"] not in technicians:
            raise Refused(422, "UNKNOWN_TECHNICIAN")
        return {"work": "ASSIGNED", "approval": "PENDING" if body["estimate"] > LIMIT else "NOT_REQUIRED", "technician_id": body["technician_id"],
                "technician_name": technicians[body["technician_id"]], "estimate": body["estimate"], "reject_reason": None}
    if action == "decision":
        return {"approval": "APPROVED" if body["decision"] == "APPROVE" else "REJECTED", "reject_reason": body["reason"]}
    if action == "start":
        if row["approval"] in ("PENDING", "REJECTED"):
            raise Refused(409, "APPROVAL_REQUIRED")
        return {"work": "IN_PROGRESS"}
    if action == "finish":
        return {"work": "DONE", "finish_note": body["note"], "reopen_note": None}
    if action == "decline":
        return {"work": "DECLINED", "decline_reason": body["reason"]}
    return {"work": "CONFIRMED"} if body["result"] == "FIXED" else {"work": "ASSIGNED", "reopen_note": body["note"]}


class Service:
    def __init__(self, path, test=False):
        self.path, self.test, self.clock, self.people = path, test, None, {}
        prepare(path, test)
        if test:
            fixture = json.loads((Path(__file__).resolve().parent.parent / "spec" / "fixtures.json").read_text(encoding="utf-8"))
            # Data uji tidak punya house_id, jadi nama rumah kos dipakai sebagai id.
            self.people = {key: {"id": key, "house_id": p.get("house"), "technician_id": None, **p} for key, p in fixture["people"].items()}
            self.photo = fixture["photo"]
        self.technicians = {p["technician_id"]: p["name"] for p in self.people.values() if p["role"] == "technician"}

    def now(self):
        return self.clock or datetime.now(WIB).isoformat(timespec="seconds")

    def list(self, person):
        where, values = scope(person)
        with closing(connect(self.path)) as db, transaction(db, "DEFERRED"):
            total = db.execute(f"SELECT count(*) FROM report WHERE {where}", values).fetchone()[0]
            rows = db.execute(f"SELECT * FROM report WHERE {where} ORDER BY work IN ('CONFIRMED', 'DECLINED'), id DESC LIMIT 50", values).fetchall()
        return 200, {"total": total, "reports": [shown(r) for r in rows]}

    def read(self, person, number, photo):
        with closing(connect(self.path)) as db:
            row = find(db, person, number)
            if not photo:
                return 200, shown(row)
            stored = db.execute("SELECT media_type, data FROM photo WHERE report_id = ?", (number,)).fetchone()
        return 200, {"media_type": stored["media_type"], "data": base64.b64encode(stored["data"]).decode()}

    def create(self, person, body):
        with closing(connect(self.path)) as db, transaction(db):
            known = db.execute("SELECT * FROM report JOIN photo ON report_id = id WHERE reporter_id = ? AND request_key = ?", (person["id"], body["key"])).fetchone()
            if known:
                if any(known[name] != body[name] for name in ("description", "media_type", "data")):
                    raise Refused(409, "KEY_REUSED")
                return 200, shown(known)
            number = insert(db, {"house_id": person["house_id"], "house_name": person["house"], "room": person["room"], "reporter_id": person["id"],
                                 "reporter_name": person["name"], "request_key": body["key"], "description": body["description"], "reported_at": self.now(),
                                 "work": "REPORTED", "approval": "NOT_REQUIRED", "version": 1}, body["media_type"], body["data"])
            return 201, shown(find(db, person, number))

    def command(self, action, person, number, body):
        with closing(connect(self.path)) as db, transaction(db):
            row = find(db, person, number)
            if body["version"] != row["version"]:
                raise Refused(409, "STALE_VERSION")
            new = {**change(action, row, body, self.technicians), "version": row["version"] + 1}
            db.execute(f"UPDATE report SET {', '.join(f'{name} = ?' for name in new)} WHERE id = ?", (*new.values(), number))
            return 200, shown({**dict(row), **new})

    def reset(self, seed):
        """Hanya mode uji. Benih menyebut nama pelapor, jadi orangnya dicari dari nama itu."""
        by_name = {p["name"]: p for p in self.people.values()}
        photo = base64.b64decode(self.photo["data"])
        with closing(connect(self.path)) as db, transaction(db):
            db.execute("DELETE FROM photo")
            db.execute("DELETE FROM report")
            db.execute("UPDATE sqlite_sequence SET seq = 100 WHERE name = 'report'")
            for r in seed["reports"]:
                person = by_name[r["reporter_name"]]
                insert(db, {**{name: r[name] for name in OUT}, "house_id": r["house_name"], "reporter_id": person["id"], "request_key": f"seed-{r['id']}"},
                       self.photo["media_type"], photo)
        self.clock = seed["now"]


# --- HTTP ----------------------------------------------------------------------------------------------------------

class Handler(BaseHTTPRequestHandler):
    timeout = 30

    def log_message(self, *_):
        """Baris permintaan bisa memuat apa saja, jadi hanya note() yang menulis log."""

    def note(self, what, status):
        print(f"{datetime.now(WIB).isoformat(timespec='seconds')} {what} {status}", file=sys.stderr, flush=True)

    def respond(self, status, value=None):
        data = b"" if value is None else json.dumps(value).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def body(self):
        """Byte kiriman, atau None kalau terlalu besar. Sisanya dibuang supaya jawaban tetap sampai."""
        length = self.headers.get("Content-Length", "0")
        if "Transfer-Encoding" in self.headers or not re.fullmatch("[0-9]{1,12}", length):
            return b""
        length = int(length)
        if length <= BODY_MAX:
            data = self.rfile.read(length)
            if len(data) < length:
                raise ConnectionError
            return data
        left = min(length, DRAIN_MAX)
        while left > 0 and (part := self.rfile.read(min(left, 65536))):
            left -= len(part)
        return None

    def do_GET(self):
        self.answer("GET")

    def do_POST(self):
        self.answer("POST")

    def answer(self, method):
        what = method
        try:
            raw = self.body()
            path, service = self.path.split("?")[0], self.server.service
            if service.test and (method, path) == ("POST", "/test/reset"):
                service.reset(json.loads(raw))
                return self.respond(204)
            route = ROUTE.fullmatch(path)
            action = "technicians" if path == "/technicians" else route and (route[2] or ("read" if route[1] else "list" if method == "GET" else "create"))
            if not action or (method == "GET") != (action in ("technicians", "list", "read", "photo")):
                raise Refused(404, "NOT_FOUND")
            number = int(route[1]) if route and route[1] else None
            what = f"{method} {action}{f' {number}' if number is not None else ''}"
            status, value = self.dispatch(service, action, number, raw)
        except Refused as no:
            status, value = no.status, {"code": no.code}
        except OSError:  # koneksi putus atau terlalu lambat saat kiriman dibaca: tidak ada yang dijalankan
            return self.note(what, "putus")
        except Exception as fault:  # Kontrak tidak punya jawaban untuk ini. Isi kesalahan tidak ditulis, karena bisa memuat data orang
            self.note(what, f"500 {type(fault).__name__}")
            return self.respond(500)
        self.note(what, f"{status} {value['code']}" if status >= 400 else status)
        self.respond(status, value)

    def dispatch(self, service, action, number, raw):
        person = service.people.get(self.headers.get("X-Demo-User"))  # people kosong tanpa --test
        if not person:
            raise Refused(401, "UNAUTHENTICATED")
        if action in ROLE and person["role"] != ROLE[action]:
            raise Refused(403, "FORBIDDEN")
        if action == "technicians":
            return 200, {"technicians": [{"id": i, "name": n} for i, n in sorted(service.technicians.items(), key=lambda t: t[1])]}
        if action == "list":
            return service.list(person)
        if action in ("read", "photo"):
            return service.read(person, number, action == "photo")
        body = read_input(action, raw)
        return service.create(person, body) if action == "create" else service.command(action, person, number, body)


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, *_):
        """Orangnya pergi sebelum jawaban selesai ditulis. Jejaknya tidak dicetak."""


if __name__ == "__main__":
    options = argparse.ArgumentParser(description="Service Kos Beres")
    options.add_argument("--port", type=int, default=4011)
    options.add_argument("--db", required=True)
    options.add_argument("--test", action="store_true", help="orang buatan dan /test/reset, untuk data uji saja")
    options.add_argument("--back", action="store_true", help="kembalikan berkas --db ke versi 1 untuk service lama, lalu berhenti")
    chosen = options.parse_args()
    if chosen.back:
        print(f"Berkas kembali ke versi 1. {go_back(chosen.db)} laporan yang ditutup kembali menunggu pengelola.")
        raise SystemExit
    with Server(("127.0.0.1", chosen.port), Handler) as app:
        app.service = Service(chosen.db, chosen.test)
        print(f"Service Kos Beres di http://127.0.0.1:{app.server_port}{' (mode uji)' if chosen.test else ''}", flush=True)
        app.serve_forever()
