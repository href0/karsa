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


if __name__ == "__main__":
    try:
        check_skills()
    except ValueError as exc:
        raise SystemExit(f"Skill check failed\n{exc}") from exc
