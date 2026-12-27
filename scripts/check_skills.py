"""Check what each skill declares: its sections, its links with headings, and the files it reads and writes.

Every file that a skill names under Inputs or Deliverables needs a row in the table "Who writes what" in
templates/README.md. Every skill in that table has to name the file of its row under Deliverables.
"""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SECTIONS = ["Inputs", "Procedure", "Deliverables", "Completion check"]
FILE = r"(?<![\w./-])(?:blueprint/)?[\w-]+(?:\.[\w-]+)*\.(?:md|yaml|json|js|py|html)\b"


def anchors(path):
    """Heading anchors the way GitHub writes them."""
    text = re.sub(r"^```.*?^```", "", path.read_text(), flags=re.S | re.M)
    titles = [re.sub(r"\]\([^)]*\)|[`*\[]", "", t) for t in re.findall(r"^#+ (.+)$", text, re.M)]
    return {re.sub(r"[^\w\- ]", "", t.strip().lower()).replace(" ", "-") for t in titles}


def files(text):
    return set(re.findall(FILE, re.sub(r"\]\([^)]*\)", "]", text)))


def check_skills(root=ROOT):
    problems, skills = [], {}
    for path in sorted((root / "skills").glob("karsa-*/SKILL.md")):
        name, text = path.parent.name, path.read_text()
        head = re.match(r"---\nname: (.+)\ndescription: (.+)\n---\n", text)
        # 1024 characters is the limit of the shared skill format.
        if not head or head[1] != name or len(head[2]) > 1024:
            problems.append(f"{name}: the name has to match the folder, with a description of up to 1024 characters")
        parts = re.split(r"^## (.+)\n", text, flags=re.M)
        body = {title: content.strip() for title, content in zip(parts[1::2], parts[2::2])}
        if [t for t in body if t in SECTIONS] != SECTIONS or not all(body.values()):
            problems.append(f"{name}: needs the sections {', '.join(SECTIONS)} in this order, none of them empty")
        for link in re.findall(r"\]\(([^)\s]+)\)", text):
            if "://" in link:
                continue
            place, _, anchor = link.partition("#")
            goal = path.parent / place if place else path
            if not goal.exists() or anchor and anchor not in anchors(goal):
                problems.append(f"{name}: the link {link} leads nowhere")
        skills[name] = body

    table = (root / "templates/README.md").read_text().split("## Who writes what", 1)[1].split("\n## ", 1)[0]
    known = set()
    for row in re.findall(r"^\| (?!Output|---)(.+) \|$", table, re.M):
        _, output, writers, readers = row.split(" | ")
        known |= files(output)
        for name in re.findall(r"\[(karsa-[a-z-]+)\]", writers):
            for missing in sorted(files(output) - files(skills.get(name, {}).get("Deliverables", ""))):
                problems.append(f"{name}: templates/README.md says it writes {missing}, its Deliverables do not")
        for reader in readers.split(", "):
            if reader not in ("whoever resumes", "whoever made the change") and f"karsa-{reader}" not in skills:
                problems.append(f"templates/README.md: no skill called {reader}")
    for name, body in skills.items():
        for section in ("Inputs", "Deliverables"):
            for stray in sorted(files(body.get(section, "")) - known):
                problems.append(f"{name}: {section} names {stray}, which has no row in templates/README.md")
    if problems:
        raise ValueError("\n".join(problems))
    print(f"{len(skills)} skills declare known files, {len(known)} files have a writer")

def check_assistant_profiles(root=ROOT):
    # Accepted entry inventory and selective role links, not model behavior.
    assistant = root / "skills/karsa-assistant"
    index = (assistant / "ROLES.md").read_text()
    entries = re.findall(r"^\| \[([^]]+)\]\(([^)]+)\) \|", index, re.M)
    # Acceptance fixture: exact names in the owner-approved roster, not a routing source.
    expected = {
        "Oracle": ("Foresight", "Product Vision Brief", ["Product Discovery", "Contextual Research", "Product Strategy"]),
        "Rubick": ("Arcane Insight", "Design Synthesis", ["Reference Analysis", "Design Intelligence"]),
        "Invoker": ("Mastery", "Visual Blueprint", ["Art Direction", "Design Systems", "Component Design"]),
        "Morphling": ("Adaptability", "Living Prototype", ["User Journey Design", "Interaction Design", "State & Recovery Design"]),
        "Elder Titan": ("Structural Integrity", "Architectural Blueprint", ["Domain Modeling", "System Architecture", "API Design"]),
        "Tinker": ("Engineering Discipline", "Simulation Environment", ["Mock Engineering", "Synthetic Data Simulation"]),
        "Bane": ("Failure Anticipation", "Failure Coverage", ["Functional Testing", "Failure & Negative Testing", "Regression Testing"]),
        "Arc Warden": ("Impartiality", "Readiness Assessment", ["UX Audit", "Consistency Audit", "Technical Readiness Review"]),
        "Weaver": ("Continuity", "Continuity Package", ["Traceability", "Session Recovery", "Handoff & Context Transfer"]),
        "Dark Seer": ("Strategic Awareness", "Parallel Delivery Plan", ["Implementation Planning", "Dependency Management", "Work Allocation"]),
    }
    assert len(entries) == 10 and {name for name, _ in entries} == set(expected), entries
    assert len(list((root / "skills").glob("karsa-*/SKILL.md"))) == 17
    profiles, competencies = set(), 0
    functional = {p.parent.name for p in (root / "skills").glob("karsa-*/SKILL.md")} - {
        "karsa-assistant", "karsa-oracle", "karsa-invoker"
    }
    mapped = set()
    for name, link in entries:
        path = (assistant / link).resolve()
        assert path.is_file() and path not in profiles, (name, path)
        profiles.add(path)
        body = path.read_text()
        passive, ultimate, names = expected[name]
        assert f"**{passive}** (scoped passive)" in body and f"**{ultimate}**" in body, name
        assert "Counterexample" in body and "Authority" in body, name
        if name not in {"Oracle", "Invoker"}:
            assert body.startswith(f"# {name} · "), name
            for section in ("Trigger and inputs", "Decision rule", "Competencies", "Optional outcome", "Authority", "Counterexample", "Handoff", "Stop and check"):
                assert f"## {section}\n" in body, (name, section)
        rows = re.findall(r"^- \*\*([^*]+)\*\* → (.+)$", body, re.M)
        assert [label for label, _ in rows] == names, (name, rows)
        competencies += len(rows)
        for _, row in rows:
            links = re.findall(r"\]\(([^)]+/SKILL\.md)\)", row)
            assert links, (name, row)
            for link in links:
                procedure = (path.parent / link).resolve()
                assert procedure.is_file() and procedure.parent.name in functional, (name, link)
                mapped.add(procedure.parent.name)
    assert competencies == 28 and mapped == functional, (competencies, mapped)
    assert len(list((assistant / "roles").glob("*.md"))) == 8
    assert all(len(path.read_text().split()) <= 600 for path in profiles), "Role profile exceeds pilot budget"
    print("17 canonical entries, 10 distinct profiles and 28 competencies mapped to 14 procedures checked")


if __name__ == "__main__":
    try:
        check_skills()
        check_assistant_profiles()
    except (ValueError, AssertionError) as exc:
        raise SystemExit(f"Skill check failed\n{exc}") from exc
