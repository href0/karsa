# Session handoff

**Current baseline** · Foundation 0.1.0 on main. Use `git rev-parse HEAD` to identify the exact checkout.

**Decisions** · English documentation, Indonesian POS interface, portable skill folders, independent order and payment status. The studio is a standalone simulation. The API mock covers order operations only.

**Start here** · Read AGENTS.md, examples/raka-pos/TRACEABILITY.md and docs/ROADMAP.md. Run `python3 scripts/check.py`.

**Next slice** · Expand component states and test keyboard focus in the payment dialog. Record current behavior before changing it. Add a second domain after the review format is stable.

**Open decisions** · Project license, supported agent installation targets, API version policy and whether to connect the studio directly to the mock. No production deployment or real transactions are involved.
