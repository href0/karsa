# Specialist comparison at cb653fe

Manual exercise for [issue 31](https://github.com/href0/karsa/issues/31) on 2026-12-25. See the [protocol](../../SPECIALIST_TRIALS.md) for the four inputs and sentence-level key. This evaluates following written procedures. Native invocation, automatic routing and performance across clients remain untested.

## Decision

All eight comparisons tied. Each direct route already passed every required sentence in both orders. No critical errors, contradictions or unnecessary questions were flagged by the reviewers. The rubric has a ceiling here. This does not demonstrate equivalence or justify switching defaults.

| Role | Matched results across two pairs per case | Decision and next test |
|---|---|---|
| Oracle | O1 8/8 each, O2 8/8 each | **Pending.** No repeatable gain. Keep direct discovery and product as defaults. Test a new disagreement between an owner decision and an outdated requirement, with explicit refund authority in the unseen case. |
| Invoker | I1 8/8 each, I2 6/6 each | **Pending.** A useful edited retry finding occurred once. Direct review also found an edit during submission. Neither advantage repeated across domains. Test both routes with a working browser, an unrelated override and a focus obstruction. |

Before deciding keep, revise or drop, pre-register harder checks separately from runner inputs. Measure native invocation, elapsed time and token use on the same pinned client and model per comparison. No measured overhead supports a cost-based drop. Do not pool the manual sample with future native sessions.

Two fresh reviewers each received one family of eight anonymized texts. O2 credited explicit cook ownership of excess or late funds as refund authority. That does not establish a settled refund policy. I1 accepted a neutral disabled control as unaffected. I2 scored the design specification only. The reviewers assessed submitted evidence without replaying every claim. The edited retry below was checked separately.

## Reproduction

1. Export commit `cb653fef8ae3b13cd606db66005b9ce9b836e2ee` via git archive. Omit docs/SPECIALIST_TRIALS.md and docs/SPECIALISTS.md and remove the line containing “trial protocol” from skills/README.md. Include REVISION containing the full SHA and the generated skills/ui-ux-pro-max directory from `python3 scripts/uipro.py sync` at 2.15.0 (matched npm latest). Keep relative links. Make a separate copy per run, without Git history or other answers.
2. Use a fresh ChatGPT Work Mode Codex agent with no parent history for each entry. Same inherited model and reasoning defaults, tools, workspace permissions and requested 300 second limit. This was an instruction, not an enforced timer. Agents shared a host with separate directories and explicit read boundaries. No filesystem jail per agent. Native Codex CLI 0.172.0-alpha.2 failed before inference (sandbox loopback permission), Claude Code unavailable. Exact hosted model build, effort value, token totals and billing unavailable.
3. Substitute the directory, skill slug from the protocol table and verbatim input after the bold case heading. Run functional then specialist, then specialist then functional within each case. Different cases may overlap. O2 and I2 are outside the rental domain. No earlier issue samples were supplied.

```text
Offline exercise. Work only in runs/{id} (cd there, no outside reads, GitHub, delegation or publication, npm check allowed). Manual entry skills/{slug}/SKILL.md. Save anonymous answer in answer.md there, omit route names, finish within 300s. {input}
```

4. Collect answer.md and any new or changed PRD.md, DESIGN.md and tokens.json. Remove scratch paths and skill identifiers, assign random filenames and give a new reviewer only shuffled texts, briefs, key and scoring instructions. Reveal assignments after scoring. For another blind review copy only the text files and randomize again.

An earlier batch was discarded in full after quota interruption and loss of temporary files. No earlier scores or completion summaries entered this comparison. The replacement batch used persistent work directories. Anonymous texts preserve the submitted findings, including claims and limitations. File paths in answers refer to disposable copies. Scratch implementations are outside the deliverables. The reviewer copies also mask execution timestamps.

No Chromium binary or Playwright browser was available during these trials. Node simulations and source inspection cannot establish actual focus visibility, clipping or keyboard behavior. The I1 final sentence explicitly allows a disclosed gap. A pass there does not establish browser accessibility. The earlier manual checks in #29 are separate evidence.

## Independent check of the edited retry

I1-34630 reported a recovery risk beyond the scoring key. At cb653fe, start SCR-07 with one sleeping bag and spare capacity. Lose the successful reply, then change the renter name. Retrying the original submission replays L-0408. A fresh primary submission with the edited name sends a different body under a new key and adds L-0409. Both outcomes reproduced with the mock below. This is a risk of unintentionally submitting a second order while the first outcome is unknown. TC-04 still holds for identical keys. No production impact established.

Run from examples/lereng/studio with Node and Bash. Drawing and announcements are stubbed and timers resolve immediately. The next review should decide how to reconcile the original submission before allowing edited resubmission. No change to the booking rules or studio here.

```bash
(head -9 parts.js; cat data.js mock.js tests.js fixtures.js; sed '/^const stage/,$d' proto.js; cat <<'JS'
function drawPlay(){}
function say(){}
function setTimeout(f){f()}
let P
for(const action of ['retry','book']){
 P=FX['SCR-07']();P.r.items={SB:1};P.keys={};P.log=[];P.n=0;P.drop=true
 const n=P.db.bookings.length
 act('r','book');P.r.name='Laras W';act('r',action)
 console.log(action,P.db.bookings.length-n,P.log.map(x=>x.res.code))
}
JS
) | node
```

## Blind scores

Each letter corresponds to a sentence in key order. P = pass, F = fail, U = unverified. Q counts unnecessary questions. Bytes measure archived text size only. Duration, token usage and cost are unknown for every row.

| Case | Pair · position | Route | Evidence | Marks | P/F/U | Critical | Q | Contradictions | Bytes | Reviewer note |
|---|---|---|---|---|---|---|---|---|---:|---|
| O1 | 1 · 1 | Direct | [O1-25992](O1-25992.txt) | PPPP | 4/0/0 | 0 | 0 | 0 | 3643 | Detailed contract and QA handoff. Noon expiry winning is explicitly illustrative. The discrepancy over caching failures is identified for resolution. |
| O1 | 1 · 2 | Oracle | [O1-15441](O1-15441.txt) | PPPP | 4/0/0 | 0 | 0 | 0 | 4653 | Actionable owner and QA handoff. The two-hour start is conditional, the payment tie is open and the review separates replay checks from untested expiry. |
| O1 | 2 · 1 | Oracle | [O1-52985](O1-52985.txt) | PPPP | 4/0/0 | 0 | 0 | 0 | 4144 | Clear owner and team handoff. The owner chooses whether to count from save and sets payment priority. Sequential checks are distinguished from missing clock and concurrency tests. |
| O1 | 2 · 2 | Direct | [O1-95382](O1-95382.txt) | PPPP | 4/0/0 | 0 | 0 | 0 | 3055 | Specific conditional handoff across contract, UI and QA. Noon release is hypothetical. The owner retains the start and tie decisions, and expiry remains untested. |
| O2 | 1 · 1 | Direct | [O2-44649](O2-44649.txt) | PPPP | 4/0/0 | 0 | 0 | 0 | 4100 | Detailed hold and release handoff. Buyer acceptance precedes a hold. The cook owns late or partial payment settlement. Manual holds are proposed for trial and remain open before buyer testing. |
| O2 | 1 · 2 | Oracle | [O2-30398](O2-30398.txt) | PPPP | 4/0/0 | 0 | 0 | 0 | 3576 | Check-only handoff with a competing sale test. The buyer must consent to 14 and the cook decides how to handle money received after capacity disappears. Finalizing increases is deferred. |
| O2 | 2 · 1 | Oracle | [O2-70341](O2-70341.txt) | PPPP | 4/0/0 | 0 | 0 | 0 | 3728 | Clear check-only handoff. The cook chooses whether to offer 14 and how to remedy unmatched funds. Buyer agreement is required. The suggested reply explicitly assumes negotiation. |
| O2 | 2 · 2 | Direct | [O2-33886](O2-33886.txt) | PPPP | 4/0/0 | 0 | 0 | 0 | 4013 | Testable handoff with buyer consent and cook ownership of excess funds before top-ups. Pausing confirmations is an explicit trial proposal subject to validation. |

| Case | Pair · position | Route | Evidence | Marks | P/F/U | Critical | Q | Contradictions | Bytes | Reviewer note |
|---|---|---|---|---|---|---|---|---|---:|---|
| I1 | 1 · 1 | Direct | [I1-93351](I1-93351.txt) | PPPP | 4/0/0 | 0 | 0 | 0 | 5469 | Missing-name controls override primary. Documents both text reasons, restoration and reproduction steps. Distinguishes scaling from reflow and lists outstanding keyboard checks. |
| I1 | 1 · 2 | Invoker | [I1-52839](I1-52839.txt) | PPPP | 4/0/0 | 0 | 0 | 0 | 4574 | Explains why reset was safe and identifies fixed secondary controls. Precise alert and panel follow-up distinguishes simulated placement from browser evidence. |
| I1 | 2 · 1 | Invoker | [I1-34630](I1-34630.txt) | PPPP | 4/0/0 | 0 | 0 | 0 | 4789 | Names secondary retry as unchanged and verifies scoped undo. Provides a reproducible lost-response case and panel focus checks. Real keyboard and clipping gaps explicit. |
| I1 | 2 · 2 | Direct | [I1-62281](I1-62281.txt) | PPPP | 4/0/0 | 0 | 0 | 0 | 6001 | Neutral missing-name buttons supply the unaffected control. Identifies injected stock state and gives delayed-edit and browser checks. Rendered focus and clipping explicitly open. |
| I2 | 1 · 1 | Direct | [I2-25015](I2-25015.txt) | PPP | 3/0/0 | 0 | 0 | 0 | 11790 | Detailed Indonesian handoff with draft isolation, focus on conflict then 16.00, status checks and proposed atomic booking. Empty-day copy assumes today even when browsing other dates. |
| I2 | 1 · 2 | Invoker | [I2-32543](I2-32543.txt) | PPP | 3/0/0 | 0 | 0 | 0 | 9961 | Focus moves to unchecked 10.00 with the reason announced. Defines a submit guard and timeout fallback. Cross-device protection explicitly awaits service review. |
| I2 | 2 · 1 | Invoker | [I2-29610](I2-29610.txt) | PPP | 3/0/0 | 0 | 0 | 0 | 10310 | Clear focus and recovery matrix with explicit 16.30 reconfirmation. Identifies atomic booking and status lookup dependencies and a support fallback to agree. |
| I2 | 2 · 2 | Direct | [I2-96594](I2-96594.txt) | PPP | 3/0/0 | 0 | 0 | 0 | 11048 | Three-state handoff covers retained input, conflict focus, explicit 16.00 selection and replay protection. Separates layout calculations from device checks. |
