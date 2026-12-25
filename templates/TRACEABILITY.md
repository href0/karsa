# Traceability

This table decides which IDs belong together. Every requirement, rule, screen, operation and test appears here at least once. The meaning of each ID stays in its own file.

One requirement per row. Use a new row when a rule touches other screens, operations or tests than the rest. Remove a column when nothing in this scope has such an ID, and write – in a cell when nothing applies. While something is not decided or written yet, leave the cell as a prompt in angle brackets. The check then calls the table unfinished, not wrong.

| Requirement | Business rule | Screen | Operation | Fixture | Test | Owner | Evidence |
|---|---|---|---|---|---|---|---|
| REQ-01 | BR-01 | SCR-01 | <operationId> | <file#/pointer> | TC-01, TC-02 | <role> | <path or pending> |

## Left out on purpose

IDs that are defined but belong in no row, each with its reason. Remove this section when it is empty.

| ID | Reason |
|---|---|
| <ID> | <why nothing can be linked, and how it is reviewed instead> |
