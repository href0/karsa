"""Run repository integrity and HTTP smoke tests from a clean process."""
import json
import re
import subprocess
from pathlib import Path
from threading import Thread
from urllib.request import Request, urlopen
from urllib.error import HTTPError

from mock import ROOT, FIXTURE, server

POS = ROOT / "examples/raka-pos"


def check_docs():
    for path in ROOT.rglob("*.md"):
        if path.is_relative_to(ROOT / "skills/ui-ux-pro-max") or "node_modules" in path.parts:
            continue
        text = path.read_text()
        for link in re.findall(r"\]\(([^)]+)\)", text):
            if "://" not in link:
                assert (path.parent / link.split("#")[0]).exists(), (path, link)
    skills = list((ROOT / "skills").glob("karsa-*/SKILL.md"))
    assert skills
    for path in skills:
        content = path.read_text()
        assert content.startswith("---\nname: " + path.parent.name + "\ndescription: ")
        assert "## Completion check" in content
    for path in (ROOT / "examples").rglob("*.json"):
        json.loads(path.read_text())
    for html in (ROOT / "examples").rglob("*.html"):
        text = html.read_text()
        for src in re.findall(r'(?:href|src)="([^"]+)"', text):
            assert (html.parent / src).is_file(), src
        for body in re.findall(r"<script>(.*?)</script>", text, re.S):
            subprocess.run(["node", "--check"], input=body, text=True, check=True)
    subprocess.run(["node", "--check", str(POS / "studio/icons.js")], check=True)
    print(len(skills), "skills and local references checked")


def check_examples():
    subprocess.run(["node", str(ROOT / "scripts/check_studio.mjs")], check=True)
    subprocess.run(["node", str(ROOT / "scripts/check_studio_text.mjs")], check=True)
    for path in sorted((ROOT / "examples").glob("*/check.mjs")):
        subprocess.run(["node", str(path)], check=True)


def check_contracts():
    tool = ROOT / "tools/contract"
    if subprocess.run(["node", str(tool / "contract.mjs"), "check", "examples", "templates"], cwd=ROOT).returncode:
        raise SystemExit("Contract check failed, see the message above")
    subprocess.run(["node", str(tool / "test.mjs")], check=True)


def check_traces():
    tool = ROOT / "tools/trace"
    if subprocess.run(["node", str(tool / "trace.mjs"), "check", "examples"], cwd=ROOT).returncode:
        raise SystemExit("Trace check failed, see the message above")
    subprocess.run(["node", str(tool / "test.mjs")], check=True)
    # Every Raka test in TESTS.md is a step in check_orders below, and the reverse.
    written = set(re.findall(r"^\| (TC-\d+) \|", (POS / "TESTS.md").read_text(), re.M))
    run = set(re.findall(r"^ +# (TC-\d+)", Path(__file__).read_text(), re.M))
    assert written == run, ("Raka tests differ between TESTS.md and check.py", sorted(written ^ run))


def check_client():
    subprocess.run(["node", str(ROOT / "tools/client/client.mjs"), "examples/raka-pos", "examples/raka-pos/client", "--global", "RakaApi", "--check"], cwd=ROOT, check=True)
    subprocess.run(["node", str(ROOT / "tools/client/test.mjs")], check=True)
    subprocess.run(["node", str(POS / "client/test.mjs")], check=True)


def check_cli():
    subprocess.run(["node", str(ROOT / "cli/test.mjs")], check=True)
    subprocess.run(["node", str(ROOT / "scripts/test_removal.mjs")], check=True)


def check_orders():
    with server(0) as app:
        worker = Thread(target=app.serve_forever, daemon=True)
        worker.start()
        url = f"http://127.0.0.1:{app.server_port}/orders/1049"

        def call(action="", role="cashier", body=None, expected=200, code=None):
            before = app.order.copy()
            data = None if body is None else json.dumps(body).encode()
            request = Request(url + action, data=data, method="POST" if action else "GET",
                              headers={"X-Demo-Role": role, "Content-Type": "application/json"})
            try:
                result = urlopen(request, timeout=3)
            except HTTPError as error:
                result = error
            with result:
                payload = json.load(result)
                assert result.status == expected, (action, result.status, payload)
                if code:
                    assert payload == {"code": code} and before == app.order
                return payload

        try:
            # TC-01
            assert call() == FIXTURE["order"]
            assert call()["total"] == 74000 + 36500 * 2 + 17500
            call("/ship", "warehouse", None, 409, "INVALID_STATE")
            # TC-02
            credit = FIXTURE["credit"]
            call("/confirm", "cashier", dict(credit, due_date=FIXTURE["business_date"]),
                 422, "INVALID_PAYMENT")
            confirmed = call("/confirm", body=credit)
            assert confirmed["payment"] == "CREDIT" and confirmed["due_date"] == credit["due_date"]
            # TC-03
            call("/ship", "cashier", None, 403, "FORBIDDEN")
            sent = call("/ship", "warehouse")
            assert sent == dict(confirmed, status="SHIPPED")
            # TC-04
            cash = FIXTURE["cash"]
            call("/settle", "warehouse", cash, 403, "FORBIDDEN")
            paid = call("/settle", "owner", cash)
            assert paid == dict(sent, change=35500, payment="PAID", due_date=None,
                                paid_by="demo-owner", paid_at=FIXTURE["now"])
            call("/settle", "owner", cash, 409, "INVALID_STATE")
            # TC-05
            app.order = FIXTURE["order"].copy()
            call("/confirm", "cashier", dict(cash, received=1), 422, "INVALID_PAYMENT")
            exact = call("/confirm", body=dict(cash, received=164500))
            assert exact["payment"] == "PAID" and exact["change"] == 0
            # TC-06
            app.order = dict(FIXTURE["order"], customer_id=None)
            call("/confirm", "cashier", credit, 422, "INVALID_PAYMENT")
            unnamed = call("/confirm", body=cash)
            assert unnamed["payment"] == "PAID" and unnamed["customer_id"] is None
            assert unnamed["paid_by"] == "demo-cashier"
            # TC-07
            app.order = FIXTURE["order"].copy()
            call("/confirm", body=credit)
            early = call("/settle", body=cash)
            assert (early["status"], early["payment"]) == ("PROCESSING", "PAID")
            assert call("/ship", "warehouse") == dict(early, status="SHIPPED")
            # TC-08: 401, 403, 404, 400, 409, 422. Each request also has the failures that come later
            stored, url = url, url.replace("1049", "1")
            call("/settle", "visitor", {}, 401, "UNAUTHENTICATED")
            call("/settle", "warehouse", {}, 403, "FORBIDDEN")
            call("/settle", "owner", {}, 404, "NOT_FOUND")
            url = stored
            for body in ({}, dict(cash, received="200000"), dict(cash, total=1), credit):
                call("/settle", "owner", body, 400, "INVALID_REQUEST")
            call("/settle", "owner", dict(cash, received=1), 409, "INVALID_STATE")
            print("TC-01 through TC-08 passed")
        finally:
            app.shutdown()
            worker.join()


if __name__ == "__main__":
    import sys
    subprocess.run([sys.executable, str(ROOT / "scripts/next.py")], check=True)
    subprocess.run([sys.executable, str(ROOT / "scripts/check_agent_links.py")], check=True)
    subprocess.run([sys.executable, str(ROOT / "scripts/check_skills.py")], check=True)
    subprocess.run([sys.executable, str(ROOT / "scripts/test_uipro.py")], check=True)
    check_docs()
    check_examples()
    check_contracts()
    check_traces()
    check_client()
    check_cli()
    check_orders()
