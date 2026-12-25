# Acceptance tests

Each test starts at 08:30 with the choices of Bram and Citra already stored.

## TC-01 · A new choice replaces the earlier one
- Action: Dewi sends soto, then pecel
- Expected response: 200 with pecel
- Expected stored state: three choices, one of them for Dewi

## TC-02 · The closing time is refused to the second
- Action: Dewi sends a choice at 09:59:59 and another one at 10:00:00
- Expected response: 200, then 409 DAY_CLOSED
- Expected stored state: the choice from 09:59:59

## TC-03 · A member cannot read the whole list
- Action: Dewi and then Bram open the list
- Expected response: 403 FORBIDDEN, then 200 with the totals per meal
- Expected stored state: unchanged
