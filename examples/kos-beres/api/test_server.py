"""Tes paket backend: python3 api/test_server.py

Butuh Node dan `npm ci --prefix tools/contract --ignore-scripts` untuk bagian yang memakai provider-cases.json.
"""
import base64
import json
import re
import signal
import sqlite3
import subprocess
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
import zlib
from pathlib import Path

sys.dont_write_bytecode = True
import server

ROOT = Path(__file__).resolve().parent.parent
FIXTURE = json.loads((ROOT / "spec" / "fixtures.json").read_text(encoding="utf-8"))
CHECK = 'if body["version"] != row["version"]:'
LOCK = 'mode="IMMEDIATE"'
WRITE = 'db.execute(f"UPDATE report SET'


def call(base, who, method, path, body=None, raw=None):
    data = raw if raw is not None else None if body is None else json.dumps(body).encode()
    request = urllib.request.Request(base + path, data, {"Content-Type": "application/json", **({"X-Demo-User": who} if who else {})}, method=method)
    try:
        with urllib.request.urlopen(request, timeout=20) as answer:
            text = answer.read()
            return answer.status, json.loads(text) if text else None
    except urllib.error.HTTPError as refused:
        text = refused.read()
        return refused.code, json.loads(text) if text else None


def seed(base, *names):
    status, _ = call(base, None, "POST", "/test/reset", {"now": FIXTURE["now"], "reports": [FIXTURE["reports"][n] for n in names]})
    assert status == 204, status


def together(*jobs):
    gate, answers = threading.Barrier(len(jobs)), [None] * len(jobs)

    def go(i, job):
        gate.wait()
        answers[i] = job()
    threads = [threading.Thread(target=go, args=pair) for pair in enumerate(jobs)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    return answers


def png(size):
    """PNG yang sah dan tepat sebesar size byte."""
    small = base64.b64decode(FIXTURE["photo"]["data"])
    content = b"prVt" + bytes(size - len(small) - 12)
    return small[:33] + (len(content) - 4).to_bytes(4, "big") + content + zlib.crc32(content).to_bytes(4, "big") + small[33:]


def new(key=1, description="Keran kamar mandi bocor terus", data=None, media_type="image/png"):
    data = base64.b64decode(FIXTURE["photo"]["data"]) if data is None else data
    return {"request_key": f"00000000-0000-4000-8000-{key:012}", "description": description, "photo": {"media_type": media_type, "data": base64.b64encode(data).decode()}}


class Case(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        self.db = self.folder / "kos.db"

    def start(self, *options, program=ROOT / "api" / "server.py"):
        """Service sebagai proses sendiri pada port bebas. Mengembalikan proses dan alamatnya."""
        self.log = open(self.folder / "log.txt", "a+", encoding="utf-8")
        self.addCleanup(self.log.close)
        process = subprocess.Popen([sys.executable, "-B", program, "--port", "0", "--db", self.db, *options], stdout=subprocess.PIPE, stderr=self.log, text=True)
        self.addCleanup(process.stdout.close)
        self.addCleanup(process.wait)
        self.addCleanup(process.kill)
        return process, re.search(r"http://\S+", process.stdout.readline())[0]

    def copy(self, *changes):
        """Salinan service dengan perubahan, hanya untuk tes ini."""
        code = (ROOT / "api" / "server.py").read_text(encoding="utf-8")
        for old, changed in changes:
            self.assertEqual(code.count(old), 1, old)
            code = code.replace(old, changed)
        (self.folder / "api").mkdir()
        (self.folder / "spec").symlink_to(ROOT / "spec")
        program = self.folder / "api" / "server.py"
        program.write_text(code, encoding="utf-8")
        return self.start("--test", program=program)[1]

    def cases(self, base, *options):
        return subprocess.run(["node", ROOT.parent.parent / "tools/provider/provider.mjs", ROOT / "spec", "--url", base, *options], capture_output=True, text=True, timeout=60)


class Provider(Case):
    PAUSE = (WRITE, f"import time; time.sleep(0.05); {WRITE}")

    def test_all_cases(self):
        run = self.cases(self.start("--test")[1])
        self.assertEqual(run.returncode, 0, run.stderr)

    def test_tc09_with_a_pause_before_the_write(self):
        run = self.cases(self.copy(self.PAUSE), "--only", "TC-09")
        self.assertEqual(run.returncode, 0, run.stderr)

    def test_tc09_fails_without_the_version_check(self):
        run = self.cases(self.copy((CHECK, "if False:")), "--only", "TC-09")
        self.assertEqual(run.returncode, 1, run.stdout + run.stderr)
        self.assertIn("TC-09 failed", run.stderr)

    def test_tc09_fails_without_the_lock(self):
        run = self.cases(self.copy(self.PAUSE, (LOCK, 'mode="DEFERRED"'), ('db.execute(f"BEGIN {mode}")', "pass"), ('db.execute("COMMIT")', "pass")), "--only", "TC-09")
        self.assertEqual(run.returncode, 1, run.stdout + run.stderr)
        self.assertIn("TC-09 failed", run.stderr)


class Overlap(Case):
    """TC-09 dengan dua koneksi yang terbukti bertumpuk: yang pertama menunggu di antara pemeriksaan dan tulisan
    sampai yang kedua sudah meminta kunci."""

    def test_second_connection_waits_and_is_refused(self):
        app = server.Server(("127.0.0.1", 0), server.Handler)
        app.service = server.Service(str(self.db), test=True)
        threading.Thread(target=app.serve_forever, daemon=True).start()
        self.addCleanup(app.server_close)
        self.addCleanup(app.shutdown)
        base = f"http://127.0.0.1:{app.server_port}"
        change, transaction, note = server.change, server.transaction, server.Handler.note
        self.addCleanup(lambda: (setattr(server, "change", change), setattr(server, "transaction", transaction), setattr(server.Handler, "note", note)))
        server.Handler.note = lambda *_: None
        for _ in range(5):
            seed(base, "pending")
            asked, both, overlapped = [], threading.Event(), []

            def counted(db, mode="IMMEDIATE"):
                asked.append(1)
                if len(asked) == 2:
                    both.set()
                return transaction(db, mode)

            def slow(*args):
                overlapped.append(both.wait(5))
                threading.Event().wait(0.05)
                return change(*args)
            server.transaction, server.change = counted, slow
            answers = together(lambda: call(base, "wati", "POST", "/reports/101/decision", {"version": 2, "decision": "APPROVE", "reason": None}),
                               lambda: call(base, "sari", "POST", "/reports/101/assign", {"version": 2, "technician_id": "tek-anton", "estimate": 900000}))
            server.transaction, server.change = transaction, change
            self.assertEqual(overlapped, [True])  # yang kedua tidak pernah sampai ke change()
            self.assertEqual(sorted(a[0] for a in answers), [200, 409])
            self.assertIn({"code": "STALE_VERSION"}, [a[1] for a in answers])
            stored = call(base, "sari", "GET", "/reports/101")[1]
            self.assertIn((stored["version"], stored["estimate"], stored["approval"]), [(3, 750000, "APPROVED"), (3, 900000, "PENDING")])

    def test_same_key_at_once_makes_one_report(self):
        base = self.start("--test")[1]
        for _ in range(5):
            seed(base)
            answers = together(*[lambda: call(base, "rani", "POST", "/reports", new())] * 4)
            self.assertEqual(sorted(a[0] for a in answers), [200, 200, 200, 201])
            self.assertEqual({a[1]["id"] for a in answers}, {101})
            self.assertEqual(call(base, "rani", "GET", "/reports")[1]["total"], 1)


class Input(Case):
    def test_photo_limit_and_kind(self):
        base = self.start("--test")[1]
        seed(base)
        self.assertEqual(len(png(1_000_000)), 1_000_000)
        exact = new(1, data=png(1_000_000))
        self.assertEqual(call(base, "rani", "POST", "/reports", exact)[0], 201)
        self.assertEqual(call(base, "rani", "GET", "/reports/101/photo"), (200, exact["photo"]))
        jpeg = b"\xff\xd8" + b"\xff\xe0\x00\x04ab" + b"\xff\xc0\x00\x0b" + bytes(9) + b"\xff\xda\x00\x04ab" + b"isi" + b"\xff\xd9"
        self.assertEqual(call(base, "rani", "POST", "/reports", new(2, data=jpeg, media_type="image/jpeg"))[0], 201)
        refused = {"satu byte lebih": (new(3, data=png(1_000_001)), 413), "satu byte lebih, isian lain juga salah": (new(3, "pendek", png(1_000_001)), 413),
                   "hanya awalan PNG": (new(3, data=b"\x89PNG\r\n\x1a\n" + bytes(50)), 422), "hanya awalan JPEG": (new(3, data=b"\xff\xd8\xff" + bytes(50)), 422),
                   "tipe tertukar": (new(3, data=jpeg), 422), "pengganti tunggal": (new(3, "Keran bocor \ud800 terus"), 422), "501 karakter": (new(3, "a" * 501), 422)}
        for name, (body, status) in refused.items():
            with self.subTest(name):
                self.assertEqual(call(base, "rani", "POST", "/reports", body), (status, {"code": "PHOTO_TOO_LARGE" if status == 413 else "INVALID_INPUT"}))
        self.assertEqual(call(base, "rani", "POST", "/reports", raw=b" " * 6_000_000), (413, {"code": "PHOTO_TOO_LARGE"}))
        self.assertEqual(call(base, "rani", "GET", "/reports")[1]["total"], 2)
        self.assertEqual(call(base, "rani", "POST", "/reports", new(4, "  " + "a" * 500 + "  "))[1]["description"], "a" * 500)

    def test_list_order_and_limit(self):
        base = self.start("--test")[1]
        done = {**FIXTURE["reports"]["done"], "work": "CONFIRMED"}
        reports = [{**(done if i % 2 else FIXTURE["reports"]["reported"]), "id": 200 + i} for i in range(60)]
        call(base, None, "POST", "/test/reset", {"now": FIXTURE["now"], "reports": reports})
        answer = call(base, "sari", "GET", "/reports")[1]
        ids = [r["id"] for r in answer["reports"]]
        self.assertEqual((answer["total"], len(ids)), (60, 50))
        self.assertEqual(ids, [*range(258, 199, -2), *range(259, 219, -2)])


class Storage(Case):
    def test_data_survives_a_killed_process(self):
        process, base = self.start("--test")
        seed(base)
        self.assertEqual(call(base, "rani", "POST", "/reports", new())[0], 201)
        self.assertEqual(call(base, "sari", "POST", "/reports/101/assign", {"version": 1, "technician_id": "tek-anton", "estimate": 750000})[0], 200)
        before = call(base, "sari", "GET", "/reports/101"), call(base, "sari", "GET", "/reports/101/photo")
        process.send_signal(signal.SIGKILL)
        process.wait()
        base = self.start("--test")[1]
        self.assertEqual((call(base, "sari", "GET", "/reports/101"), call(base, "sari", "GET", "/reports/101/photo")), before)
        self.assertEqual(call(base, "rani", "POST", "/reports", new())[0], 200)

    def test_constraints_hold_without_the_service(self):
        base = self.start("--test")[1]
        seed(base, "pending", "other")
        db = sqlite3.connect(self.db)
        self.addCleanup(db.close)
        for change in ("work = 'IN_PROGRESS' WHERE id = 101", "work = 'REPORTED' WHERE id = 101", "estimate = NULL WHERE id = 101", "technician_id = 'tek-budi' WHERE id = 102", "work = 'DECLINED' WHERE id = 101", "decline_reason = 'x' WHERE id = 101",
                       "reporter_id = 'rani', request_key = 'seed-101' WHERE id = 102"):
            with self.subTest(change), self.assertRaises(sqlite3.IntegrityError):
                db.execute(f"UPDATE report SET {change}")

    def test_migration_forward_and_back(self):
        """Berkas versi 1 dengan data, maju ke versi 2, menutup laporan, lalu mundur untuk service lama."""
        base = self.start("--test")[1]
        rejected, old = FIXTURE["reports"]["rejected"], {**FIXTURE["reports"]["pending"], "id": 107}
        call(base, None, "POST", "/test/reset", {"now": FIXTURE["now"], "reports": [rejected, FIXTURE["reports"]["other"], old]})
        shape = lambda db: db.execute("SELECT type, name, replace(sql, '\"', '') FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name <> 'declined_note' ORDER BY name").fetchall()
        fresh = sqlite3.connect(":memory:")
        fresh.executescript(server.MIGRATION_1)
        self.addCleanup(fresh.close)
        db = sqlite3.connect(self.db)
        self.addCleanup(db.close)
        whole = shape(db), db.execute("SELECT * FROM report ORDER BY id").fetchall(), db.execute("SELECT * FROM photo ORDER BY report_id").fetchall()

        self.assertEqual(server.go_back(self.db), 0)
        self.assertEqual((shape(db), db.execute("PRAGMA user_version").fetchone()[0]), (shape(fresh), 1))
        server.prepare(self.db, True)
        self.assertEqual((shape(db), db.execute("SELECT * FROM report ORDER BY id").fetchall(), db.execute("SELECT * FROM photo ORDER BY report_id").fetchall()), whole)

        self.assertEqual(call(base, "sari", "POST", "/reports/101/decline", {"version": 3, "reason": "Lemari diganti"})[0], 200)
        self.assertEqual(server.go_back(self.db), 1)
        self.assertEqual(db.execute("SELECT work, approval, reject_reason, version FROM report WHERE id = 101").fetchone(), ("ASSIGNED", "REJECTED", "Terlalu mahal", 5))
        self.assertEqual(db.execute("SELECT * FROM declined_note").fetchall(), [(101, "Lemari diganti")])
        self.assertEqual(db.execute("SELECT count(*) FROM photo").fetchone()[0], 3)
        base = self.start("--test")[1]  # maju sekali lagi, dan id tidak dipakai ulang
        self.assertEqual(call(base, "rani", "POST", "/reports", new())[1]["id"], 108)

    def test_without_test_mode_nobody_gets_in(self):
        process, base = self.start()
        self.assertEqual(call(base, "sari", "GET", "/reports"), (401, {"code": "UNAUTHENTICATED"}))
        self.assertEqual(call(base, "rani", "POST", "/reports", new()), (401, {"code": "UNAUTHENTICATED"}))
        self.assertEqual(call(base, None, "POST", "/test/reset", {"now": FIXTURE["now"], "reports": []})[0], 404)
        process.kill()
        process.wait()
        other = subprocess.run([sys.executable, "-B", ROOT / "api" / "server.py", "--port", "0", "--db", self.db, "--test"], capture_output=True, text=True, timeout=20)
        self.assertNotEqual(other.returncode, 0)

    def test_log_holds_no_personal_data(self):
        base = self.start("--test")[1]
        seed(base)
        call(base, "rani", "POST", "/reports", new())
        call(base, "rani", "POST", "/reports", new(1, "Keran lain Rani"))
        call(base, "rani", "POST", "/reports", new(2, "pendek"))
        call(base, "rani", "GET", "/reports/101/photo?nama=Rani")
        call(base, None, "POST", "/test/reset", {"reports": [{"reporter_name": "Rani"}]})
        self.log.seek(0)
        log = self.log.read()
        for expected in ("POST create 201", "409 KEY_REUSED", "GET photo 101 200", "500 KeyError"):
            self.assertIn(expected, log)
        for private in ("rani", "keran", "pendek", "melati", FIXTURE["photo"]["data"][:12].lower()):
            self.assertNotIn(private, log.lower())


if __name__ == "__main__":
    unittest.main()
