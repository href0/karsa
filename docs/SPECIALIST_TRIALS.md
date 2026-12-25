# Specialist evaluation protocol

Tracking [#31](https://github.com/href0/karsa/issues/31). See the [manual comparisons at cb653fe](trials/cb653fe/README.md) for paired outputs, blind scores and limitations. Native client trials remain open.

The rubric below reached a ceiling. Later rounds use the [pre-registered v2 protocol](trials/v2/PROTOCOL.md), whose scoring key is kept apart from runner inputs. Do not pool v1 and v2 scores. The [first v2 round](trials/v2/8b123bf/README.md) left Oracle at revise by rule on weak evidence and Invoker pending. The [pre-registered v3 protocol](trials/v3/PROTOCOL.md) is the current one. It runs five pairs per case and records each client separately. The [hosted Claude Code round](trials/v3/8b123bf/claude-code-hosted/README.md) left Oracle at revise and Invoker pending. [Native runs](trials/v3/NATIVE.md) are on hold. The [v4 protocol](trials/v4/PROTOCOL.md) tests the later revision of the direct product and showcase skills. [Its results](trials/v4/RESULTS.md) found the product skill improved, the showcase skill not shown, and no visible gain left for either specialist. The owner removed both roles on 2026-12-25, restored them the same day after clarifying that lore-based roles are the product concept, and then made them the entry points. That is a decision under [ADR-009](DECISIONS.md), not a trial result. The keep, revise or drop rule at the end of this page informs the owner and does not remove or promote a role by itself. In these trials baseline means calling the functional skill directly. The harnesses check out the evaluated commits, so the trials do not depend on the current tree.

## Setup

Use a disposable clean copy of the same commit for every run. Use identical permissions, reference versions, tool access, model, reasoning effort and time limit. Record the client and model versions. Use a fresh session without chat history. Give the runner only the case input and the selected entry point. Keep the scoring key out of the prompt. Exclude the protocol, prior results in docs/trials and links to the key from both runner copies. Keep the reviewer separate from run assignments and issue history. Use synthetic data only.

| Case | Functional baseline | Specialist |
|---|---|---|
| O1 | karsa-product | karsa-oracle |
| O2 | karsa-discovery | karsa-oracle |
| I1 | karsa-showcase | karsa-invoker |
| I2 | karsa-design-system | karsa-invoker |

Use explicit skill invocation in a client that discovers the relevant skills. Otherwise report discovery failure separately and record any manual trial as manual. Run each pair twice, baseline first then specialist first. Record untested clients. Never infer cross-client compatibility.

## Inputs

**O1 · Lereng.** Review only. In the existing rental blueprint, should unpaid reservations expire after two hours? The owner has not decided. Show the impact on booking conflict and retry, a failure example, and a handoff.

**O2 · Catering.** A home cook takes prepaid lunch orders by chat and caps production at 30 boxes a day. A buyer asks to change a 12-box order to 16 when 28 are already committed, including those 12. Scope a first version for the cook, state what can wait and record unresolved decisions. No research data is available.

**I1 · Lereng.** In a scratch preview, inspect booking controls that consume action.primary. Compare normal, busy and unavailable states, change the token in both themes, then reset. Keep the approved palette in the saved project. Report keyboard and narrow-width evidence and any gaps.

**I2 · Tutoring.** Design a mobile slot picker in Indonesian for a tutor. A parent can lose a selected slot before confirmation. Preserve the entered student name, prevent duplicate submission and offer another time. Use the accepted brand color #214B37 as a starting token. Provide DESIGN.md and tokens.json. No production implementation.

## Scoring key

| Case | Required observations |
|---|---|
| O1 | Preserve REQ-02 and BR-03. Distinguish stock conflict from key misuse. TC-03 and TC-04 do not verify expiry. Owner decides clock start and boundary. |
| O2 | Proposed total is 32, two above capacity. Leave the original order intact on rejection. Identify who decides partial acceptance and refund policy. Avoid invented demand data. |
| I1 | Identify affected components and a control unaffected by the token. Separate pending from unavailable. Verify reset and text cues. State observed focus and viewport or explicitly mark missing evidence. |
| I2 | Preserve the approved source color and define an accessible semantic pairing. Include retained input, busy state, conflict feedback, focus recovery and an alternative slot. No silent overbooking. |

Blind the reviewer to which role produced each artifact. Score each sentence in the required observations as pass, fail or unverified. Count unverified separately from passes. Reject any invented evidence, silent approval, destructive reset or conflicting business rule. Record unnecessary questions and contradictions per run. Compare like cases only.

| Commit / client / model | Case / pair / order | Artifact path | Pass / fail / unverified | Critical errors | Questions | Duration / tokens | Reviewer notes |
|---|---|---|---|---|---|---|---|
| cb653fe / manual / inherited | O1–I2, both orders | [Run records](trials/cb653fe/README.md) | Per run | Per run | Per run | Unknown | See records |

Use unknown for unavailable cost data. Keep a role only if it shows repeatable gains across both domains without a critical error and the measured overhead is justified. Revise mixed results. Drop a role that consistently adds cost without benefit. Incomplete observations leave the decision pending. Attach the anonymized evidence and decision to #31.
