# Karsa product requirements · 0.1

## Problem

A prototype can show a successful sale while the API assumes a different payment state. Discovering this after both teams finish creates avoidable rework. Karsa makes these discrepancies reviewable before implementation.

## Users and outcomes

| User | Decision supported | Evidence of success |
|---|---|---|
| Product owner | What is included in this release? | A scope boundary, assumptions and testable criteria |
| Designer | Can a user recover from an invalid action? | Accessible screens for each relevant state |
| Backend developer | Which transitions are legal? | Permission table, invariants and negative tests |
| Frontend developer | Can I integrate before the service exists? | A runnable mock and typed response examples |
| QA engineer | What could regress? | Stable requirement IDs linked to tests |

## Foundation requirements

| ID | Capability | Acceptance test |
|---|---|---|
| KA-01 | Guided discovery | A new feature records actor, outcome, non-goals and unresolved decisions |
| KA-02 | Visual review | Open a gallery offline and inspect a component, a screen and its interaction |
| KA-03 | Contract-first work | Exercise draft, credit, shipment and settlement against a local mock |
| KA-04 | Quality controls | A changed state or broken local document link fails a check |
| KA-05 | Session continuity | A new contributor can identify the active scope and next action from files alone |

## Scope

The foundation targets one team working in a Git repository. Inputs are text briefs and approved assets. Outputs are versioned Markdown, OpenAPI, examples and browser prototypes. Hosted collaboration, production identity, code generation, a visual editor and automatic agent orchestration are outside this milestone.

## Review

Measure time to first successful mock request, unresolved decisions at implementation start and contract discrepancies found during integration. Establish baselines during the first two independent project trials.
