"""Check project discovery aliases without installing either agent."""
from pathlib import Path
import os

ROOT = Path(__file__).resolve().parents[1]
LINKS = {
    "CLAUDE.md": "AGENTS.md",
    ".agents/skills": "../skills",
    ".claude/skills": "../skills",
    ".claude/rules": "../rules",
}


def check_links(root=ROOT):
    # A copy that cli/ set up in another project has a manifest. The project's agents find its skills without links.
    if (root / "manifest.json").is_file() and not (root / "AGENTS.md").exists():
        return
    for alias, target in LINKS.items():
        link = root / alias
        if not link.is_symlink() or os.readlink(link) != target:
            raise ValueError(f"Expected relative symlink {alias} -> {target}")
        source = root / Path(target).name
        if source.is_symlink() or not source.exists() or not link.samefile(source):
            raise ValueError(f"Missing or incorrect source for {alias}")
    if not (root / "rules/README.md").is_file():
        raise ValueError("Missing shared rule entry point")
    skills = sorted((root / "skills").glob("*/SKILL.md"))
    if not skills:
        raise ValueError("No shared skills found")
    for skill in skills:
        for agent in (".agents", ".claude"):
            alias = root / agent / skill.relative_to(root)
            if not alias.samefile(skill):
                raise ValueError(f"Skill mismatch for {alias}")
    print(f"{len(LINKS)} shared links and {len(skills)} skills verified")


if __name__ == "__main__":
    try:
        check_links()
    except (OSError, ValueError) as exc:
        raise SystemExit(f"Agent setup error: {exc}. See docs/AGENT_SETUP.md.") from exc
