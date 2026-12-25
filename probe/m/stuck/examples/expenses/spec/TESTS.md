# Acceptance tests

Every test starts with the same five claims. Three wait: C-204 by Ari over Rp325.000, C-205 by Nadia over Rp212.000 and C-206 by Lia over Rp480.000. Two of Ari's are decided. Lia and Bayu are managers. The clock of the mock moves on by one minute with every decision that is sent.

They run on the in-page mock with `node examples/expenses/check.mjs`.

## TC-01 · A manager approves a claim
- Requirement: REQ-01
- Action: Lia approves C-204
- Expected response: 200 with APPROVED, Lia and the server time. The amount is still 325000
- Expected stored state: only C-204 changed

## TC-02 · A manager cannot decide their own claim
- Requirement: REQ-02
- Actions in order: 1. Lia approves C-206. 2. Lia rejects C-206 with a reason. 3. Bayu approves C-206
- Expected response: 403 SELF_APPROVAL twice, then 200 with Bayu
- Expected stored state: C-206 waits until Bayu decides

## TC-03 · A member cannot decide any claim
- Requirement: REQ-01
- Action: Ari approves C-204, which is their own, C-205 and C-999, which does not exist
- Expected response: 403 FORBIDDEN each time, so the answer does not tell which claims exist
- Expected stored state: unchanged

## TC-04 · A repeated decision is stored once
- Requirement: REQ-04
- Actions in order: 1. Lia approves C-204. 2. The answer is lost. 3. Lia sends the same decision a minute later. The same with a rejection of C-205
- Expected response: 200 with the first time in both answers
- Expected stored state: the decision of the first request

## TC-05 · The first of two managers counts
- Requirement: REQ-04
- Actions in order: 1. One manager decides C-204. 2. The other one decides it, also with the same decision. 3. The first one tries to change their mind
- Expected response: 200, then 409 ALREADY_DECIDED for everyone else
- Expected stored state: the first decision with its name, time and reason
- Two at once: both orders run one after the other. Overlapping requests need a service

## TC-06 · A rejection needs a reason that fits
- Requirement: REQ-03
- Action: Lia rejects C-205 without a reason, with spaces only, with 201 characters and with 200 characters. Before that Lia approves it in the name of Bayu, approves it with a reason and sends an unknown decision
- Expected response: 400 INVALID_REQUEST for all but the 200 characters
- Expected stored state: waiting until the last request, then rejected with the reason

## TC-07 · Everyone sees what they may see
- Requirement: REQ-03
- Action: Ari, Nadia and Lia open the list, then a caller without a session does. Lia approves C-999
- Expected response: 200 with three claims, one claim and five claims, then 401 UNAUTHENTICATED, then 404 NOT_FOUND
- Expected stored state: unchanged
