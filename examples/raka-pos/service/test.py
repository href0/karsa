"""Replay the shared cases on the mock and the service, and prove that they notice a service that is broken on purpose."""
import json
import re
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing, contextmanager
from pathlib import Path
from threading import Thread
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
    """The service itself with a pause between check and write, so that two requests are sure to meet there."""

    def check(self, *args):
        super().check(*args)
        time.sleep(0.03)


class NoLock(Slow):
    """Broken: checks the state without the lock, and every statement commits alone."""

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


def replay(app, *options):
    """Run the shared cases against a server and return their results by ID."""
    worker = Thread(target=app.serve_forever, daemon=True)
    worker.start()
    try:
        done = subprocess.run(["node", str(ROOT / "tools/provider/provider.mjs"), str(HERE.parent), "--json", "--url", f"http://127.0.0.1:{app.server_port}", *options], capture_output=True, text=True)
        result = json.loads(done.stdout or "{}")
        assert done.returncode in (0, 1) and "cases" in result, (done.returncode, result, done.stderr)
        return {case["id"]: case for case in result["cases"]}
    finally:
        app.shutdown()
        worker.join()


def failures(results):
    return {name: case["message"] for name, case in results.items() if not case["ok"]}


def on_mock():
    with mock.server(0) as app:
        return replay(app)


def on(kind, *options):
    with service.server(0, kind=kind) as app:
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
                                          (on, Slow, "--only", "TC-09"), (on, NoLockNoKey, "--only", "TC-09"), (check_restart,), (check_storage,))]
    mocked, (served, _), (slow, _), (no_lock, _), (no_key, _), (whole, _), (_, once), (_, twice), _, _ = (job.result() for job in jobs)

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
    assert set(failures(results)) == expected[name], (name, failures(results))
assert len(once) == 1 and len(twice) == 2, (once, twice)
print("Broken on purpose: " + ", ".join(f"{name} fails {' '.join(sorted(expected[name]))}" for name in broken))
print("Two collections at once leave 1 payment, or 2 without lock and key. TC-15 and TC-16 passed on the service")
