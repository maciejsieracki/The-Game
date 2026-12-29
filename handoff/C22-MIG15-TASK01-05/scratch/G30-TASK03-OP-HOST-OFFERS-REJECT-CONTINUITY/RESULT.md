C22/MIG15/TASK03/G30/OP/HOST-OFFERS-REJECT-CONTINUITY/01 RESULT/BLOCK 2026-12-28 20:01:48 UTC

Status: BLOCK. This is a ready-to-run host continuity gate, not a live refusal observation.

Reason: the earlier two-offer preparation directory contains no saved `prepare.cjs` JSON output and no contemporaneous page/build context receipt. The preparation runner did not capture page URL/build stamp. The continuity gate therefore refuses to invent a pairing or replay preparation/handoff. A host run needs the original saved output and contemporaneous context; otherwise identity across preparation and refusal cannot be established.

Host command (requires the host-owned CDP endpoint and the original contemporaneous artifacts):
```powershell
$env:C22_CDP_ENDPOINT='<host-owned CDP endpoint>'
$env:C22_BUILD_ID='6d5853d1'
$env:C22_PREP_CONTEXT_PATH='<contemporaneous preparation context JSON>'
node scratch/G30-TASK03-OP-HOST-OFFERS-REJECT-CONTINUITY/capture-context.cjs '<saved prepare-output.json>' > scratch/G30-TASK03-OP-HOST-OFFERS-REJECT-CONTINUITY/continuity-receipt.json
$env:C22_REFUSE_KIND='zaproponuj_pakt'
node scratch/G30-TASK03-OP-HOST-OFFERS-REJECT-CONTINUITY/continuity.cjs scratch/G30-TASK03-OP-HOST-OFFERS-REJECT-CONTINUITY/continuity-receipt.json
```

The driver binds the same build, page, recipient, tag and two unique IDs; it verifies the public pair state and recipient inbox before refusing one exact row, then requires the other prepared offer to remain unchanged. It has negative gates for ID substitution/duplication, both offers disappearing, recipient seat change, page/build mismatch, and target persistence. It does not hand off a turn.

Tests: `node --test scratch/G30-TASK03-OP-HOST-OFFERS-REJECT-CONTINUITY/continuity.test.cjs` — 7 passed, 0 failed. `node --check` passed for `continuity.cjs` and `capture-context.cjs`. No browser was opened and no product files were changed. The no-argument host drivers returned the expected keyed BLOCKs for missing receipt and missing saved prep output.

Host session: `01a2bdf8-29e9-7f53-aef7-c95ee6e0cb4e`. Latest native metadata turn for this worker: `01a2be31-b6ef-7e53-ac87-bdbb320bc2b8`. Metadata snapshot timestamp: `2026-12-28T19:59:00.717898+00:00`.

Artifacts (bytes; SHA-256):
- `capture-context.cjs` — 5047; `C1CD67F2043E7E454AAB23CA4EAB8194B21438F7084E8F8F384D796C4F433BB5`
- `continuity-lib.cjs` — 6225; `E62E579DEB1C43DB86CBBDC4C458ABFD92EECCAD3B619830FE69E6B99383E423`
- `continuity.cjs` — 11576; `C0B3EF78410CD6A28C3F0508C02E8FF610DB04ACE5328DBFAA01524CD1BFC532`
- `continuity.test.cjs` — 5564; `9B13153F844C6447EEC07E93D03D94CED37C9023A05E1603ACEE8E826AFCC1CA`
- `README.md` — 3522; `808EFB45B4710CD308E620EA997D3353B752BB7A5A9DA42238EF093C5B61C3DD`
- `RESULT.md` — see directory SHA from final verification.
