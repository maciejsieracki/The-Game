# C22/MIG15/TASK01/G30/OP/HOTSEAT-RECIPIENT-SWITCH/01

## Host step

This step checks the order of public UI evidence: normal hotseat handoff, visible confirmation of the active recipient, then opening the inbox. It does not inspect offer IDs, compare inbox rows with diplomacy rows, create offers, or use private game APIs. It is separate from task 7697's offer-row identity scope.

`recipient-gate.cjs` validates a host-authored observation record. It does not observe the display or certify that entered labels came from the live game; the host must read and record the ordinary visible UI. Runtime product behavior remains unverified until a host supplies that observation from the isolated copy.

Use a **separate disposable copy** of the pinned `6d5853d1` build. Record a synthetic `copyId`, the prior seat label, and the expected recipient label from the disposable copy setup. Use the ordinary visible UI to change seats. Before opening the inbox, record the active seat label and which public UI element showed it (`visible-turn-banner`, `visible-seat-heading`, or `visible-player-card`). Open the inbox only after that visible label matches the expected recipient. Record the visible seat label at inbox open. Do not create or edit an offer. If the copy has no inbox item, this step still records only the order of seat proof and inbox open; it does not claim an offer identity result.

For the negative case, use a separate reset of the disposable copy. Leave the prior seat as the visibly active seat while the expected recipient is the other seat. The correct result is to stop before opening the inbox. Record that visible mismatch as a failed recipient gate; do not make an offer or click an inbox action. The offline negative tests below verify that this wrong-seat observation cannot be reported as a successful recipient switch.

Record only synthetic seat labels such as `Seat 1` and `Seat 2`; do not include saves, game-state dumps, screenshots, player names, or offer details. The observation JSON must contain `offerCreated: false` and a contiguous sequence of public UI observations:

```json
{
  "buildIndexSha256": "6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26",
  "copyId": "disposable-copy-synthetic-01",
  "previousSeat": "Seat 1",
  "expectedRecipient": "Seat 2",
  "offerCreated": false,
  "observations": [
    { "step": 1, "type": "normal-ui-handoff", "method": "normal-ui", "fromLabel": "Seat 1", "toLabel": "Seat 2" },
    { "step": 2, "type": "active-seat-proof", "source": "visible-turn-banner", "visibleLabel": "Seat 2" },
    { "step": 3, "type": "open-inbox", "method": "normal-ui", "visibleSeatLabel": "Seat 2" }
  ]
}
```

This JSON is a schema example, not runtime evidence. Do not submit the example values as a host result.

## Local checks

These commands use Node only; they do not open Chrome, WSL, Codex, or the game and do not call a game API.

```powershell
node --test .\recipient-gate.test.cjs
node .\recipient-gate.cjs --check .\host-observation.json
```

Exit codes: `0` PASS, `1` observed FAIL, `2` BLOCK/incomplete observation. Runtime PASS requires a host-created observation from the separate disposable copy. The test suite verifies that a still-active prior seat, opening the inbox before proof, offer creation, private proof source, or missing copy ID cannot pass.
