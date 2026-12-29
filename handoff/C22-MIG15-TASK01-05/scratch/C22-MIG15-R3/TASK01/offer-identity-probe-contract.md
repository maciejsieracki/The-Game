# C22/MIG15/TASK01/OP/MIG15-R3 — #43 offer identity probe contract

## Purpose and evidence boundary

This contract checks that a selected pending offer keeps its identity when acted on from the ordinary pending-offer surface, legacy modal buttons, and the two-human hotseat diplomacy surface. It is an executable host runbook, not evidence that the game was run. No browser was launched or attached during preparation; no product state or source was changed.

Base requested by dispatch: `0168941e3d084207402bd8fc4c21457764b3f703`. The local `The-Game` checkout resolved to that exact HEAD and was clean at inspection. Source anchors read at that point:

| File | Bytes | SHA-256 |
|---|---:|---|
| `The-Game/gra/src/ui/interHumanDiplomacyHud.ts` | 14,541 | `f48b6d382c00118ee3d7fc3180ab765627e4b49d297af50878f9b15f1f28d32d` |
| `The-Game/gra/src/ui/diplomacyPendingHud.ts` | 3,264 | `56aa1f85274ac2b6b4cde5a3da5a83014bf51db76bdf6dc7886d41e61cef2c81` |
| `The-Game/gra/src/main.ts` | 3,088,749 | `46c900a54981cc3e07e23c248e32025474d0b75a4561bc742bfc5b97b7edfe7e` |

These hashes pin review inputs only. They are not runtime evidence. Re-run the commands below immediately before any host attempt; if HEAD or any source hash differs, use the new exact identity in the run record and do not claim this contract ran against the listed bytes.

## Identity model and observable rules

1. Treat the regular pending-decision collection and the inter-human hotseat proposal collection as separate namespaces and record the surface/type with every ID. Do not expect an AI pending ID to equal an inter-human proposal ID merely because the title or parties look similar.
2. Within one collection, each live offer must have one stable ID. A row/modal action must resolve the ID represented by that row/modal, once, and must leave every sibling ID and payload unchanged.
3. For the legacy modal, the DOM exposes title/detail and accept/reject controls but no offer ID. Therefore pair the modal screenshot/title/detail with the fixture's unique payload marker, and prove the target ID by comparing the before/after list of live IDs and markers. A screenshot of the button click alone cannot prove identity.
4. For hotseat rows, record each `.civ-ihd-item[data-id]` and `data-kind`. The action applies only to the ID on that selected row. Addressing is owner-specific: the active seat sees and can resolve only proposals addressed to that seat. Handoff must not transfer another seat's private action rights.
5. Never infer persistence from a rendered row disappearing. Where the host supports save/readback for the fixture, compare IDs, sender/recipient, kind, payload marker, and pending status after reload. If it does not, mark persistence BLOCK and report only the observed UI transition.

## Required host setup

The host operator uses an already-running, approved Chrome session and a disposable build/save. Do not launch Chrome, enable remote debugging, change browser flags, inject scripts, edit DOM, or seed live state with DevTools. Normal UI actions only. Use separate reset copies for each case.

Fixture requirements:

- Exact build/revision identifier and save/fixture ID recorded before actions.
- Regular pending-decision inbox: at least two simultaneously live offers for the same recipient with distinct IDs and visibly distinct titles/details plus unique fixture-recorded payload markers (`A`, `B`). Keep sender/owner and terms revision recorded.
- Hotseat: two human seats, with at least two distinct live proposals addressed to seat 1 and at least one proposal addressed to seat 2. Record `fromOwnerId`, `toOwnerId`, kind, ID, and unique payload marker from the fixture record.
- A reset copy for every accept, reject, next-item, counter, and handoff case. Never reuse a consumed offer as evidence for another branch.
- If a compatible save supports readback, keep a pristine before-save copy and one disposable working copy.

If fixture IDs or distinct payload markers cannot be established from the fixture record, BLOCK the affected case; do not make up IDs by parsing labels.

## Exact preflight commands (PowerShell)

Run from the migration workspace before the host attempt. These commands do not start a browser or modify `The-Game`.

```powershell
$repo = (Resolve-Path '.\The-Game').Path
git -C $repo rev-parse HEAD
git -C $repo status --short
Get-FileHash (Join-Path $repo 'gra/src/ui/interHumanDiplomacyHud.ts'), (Join-Path $repo 'gra/src/ui/diplomacyPendingHud.ts'), (Join-Path $repo 'gra/src/main.ts') -Algorithm SHA256 | Format-Table Path,Hash -AutoSize
Get-Item (Join-Path $repo 'gra/src/ui/interHumanDiplomacyHud.ts'), (Join-Path $repo 'gra/src/ui/diplomacyPendingHud.ts'), (Join-Path $repo 'gra/src/main.ts') | Format-Table FullName,Length -AutoSize
```

Expected HEAD is the dispatch base above and `git status --short` is empty for this reviewed checkout. A different HEAD or dirty source is not an automatic failure; it is a different candidate. Record the new bytes and evaluate only that candidate. Do not reset or clean it.

Create a run evidence directory (replace the run token with a unique UTC value, e.g. `20261228T120000Z`; this command only creates the evidence directory):

```powershell
$run = '20261228T120000Z'
$evidence = Join-Path (Resolve-Path '.\scratch\C22-MIG15-R3\TASK01').Path (Join-Path 'evidence' $run)
New-Item -ItemType Directory -Force -Path $evidence | Out-Null
Start-Transcript -Path (Join-Path $evidence 'operator-transcript.txt')
```

At the end, stop the transcript with `Stop-Transcript`, then inventory and hash the evidence:

```powershell
Get-ChildItem -LiteralPath $evidence -File | Sort-Object Name | Select-Object Name,Length
Get-ChildItem -LiteralPath $evidence -File | Sort-Object Name | Get-FileHash -Algorithm SHA256 | Format-Table Path,Hash -AutoSize
```

Do not put private save contents or unrelated console/session logs in this directory. Screenshots must show only the test UI/fixture context needed to distinguish the offers.

## Case 1 — regular inbox item and legacy accept/reject buttons

Run two independent resets, one reject and one accept.

1. Record fixture IDs and markers for A and B in `run.log`; both are pending for the same active recipient.
2. Open the regular pending offer UI. Capture `01-before.png` showing both distinguishable items where possible. Record the displayed title/detail for A and B and the collection/surface name.
3. Open A in the legacy pending modal. Capture `01-A-modal-before.png`. Confirm its title/detail match marker A from the fixture record. The modal's `.civ-dip-pend` container and `.civ-dip-acc` / `.civ-dip-rej` controls can be recorded from visible UI/Elements; do not run a page script.
4. In reject reset, click the visible `Odrzuć` button. In accept reset, open B and click visible `Akceptuj`. Capture the after screen and reopen the same ordinary pending list through normal UI.
5. Compare the live IDs and markers against the recorded fixture list. Record which ID was consumed/resolved and the exact surviving sibling state.

PASS per branch requires exactly the selected ID to resolve with the expected accept/reject outcome, and the sibling ID plus payload to remain pending and unchanged. FAIL if the sibling changes, both resolve, the selected ID remains actionable after a claimed resolution, the outcome is attached to a different ID, or a console exception is observed. BLOCK if the fixture or post-action IDs/status cannot be observed. The click itself is not evidence.

## Case 2 — legacy modal next-item binding

This replaces the previous suggestion to reorder the inbox behind an open modal, which may be impossible because the modal overlays the underlying UI.

1. Reset. Open A in the legacy modal and capture `02-A-modal.png`; verify its title/detail marker.
2. If the modal visibly offers `Następne`, click that normal UI button once. Capture `02-B-modal.png` and confirm the displayed marker has changed to B. If `Następne` is absent, mark this case BLOCK; do not simulate it by dispatching DOM events.
3. Click the visible legacy `Akceptuj` button. Reopen the ordinary list and compare exact fixture IDs/status/payloads.

PASS requires B alone to resolve and A to remain pending and unchanged. FAIL if A resolves, both resolve, or neither resolves while the UI reports success. BLOCK if the UI cannot advance to a second offer or the result cannot be attributed to fixture IDs. This tests that the old button callback follows the currently displayed modal item after its supported next-item transition.

## Case 3 — hotseat row scoping, ownership, and handoff

Use distinct reset runs for accept, reject, counter, and seat handoff.

1. As seat 1, open `Dyplomacja między fotelami`. Capture `03-seat1-before.png`. In DevTools Elements (inspection only), record each visible `.civ-ihd-item[data-id]` attribute `data-id`, `data-kind`, displayed sender, and detail marker. Do not execute console snippets or alter the page.
2. Select a row by the recorded visible ID/marker, then click only that row's `Akceptuj`, `Odrzuć`, or `Kontrpropozycja` action as applicable. Capture the row list afterward. For counter, also record the new counter-offer ID and reverse direction if the UI displays it after handoff.
3. PASS per action requires the selected ID alone to resolve or be replaced by exactly the expected counter-offer, and all sibling IDs/payloads to remain unchanged. FAIL on wrong-row action, duplicate resolution, ID collision among simultaneously live proposals, or a counteroffer with incorrect parties/kind/payload.
4. End-turn/handoff using normal UI. As seat 2, capture `03-seat2.png`. Confirm seat 2 can act only on proposals addressed to seat 2; seat 1's addressed pending items remain pending and unavailable for action. Return to seat 1 and capture `03-seat1-return.png` to verify its own pending items and IDs remain stable.
5. If the fixture permits save/readback, save, reload the disposable copy, and compare the fixture's identity/status ledger with the UI after reload. Capture `03-readback.png` and record the readback result. Without real save/readback, mark only this subcheck BLOCK; do not promote UI-only identity evidence into persistence evidence.

PASS requires all configured action branches and seat ownership checks to meet these conditions. FAIL for cross-seat action/visibility leakage or a wrong ID transition. BLOCK when the two-seat fixture, exact directed IDs, safe normal handoff, or observed results are unavailable.

## Evidence record

Keep these host-produced artifacts under `evidence/<run-token>/`:

- `run.log`: operator, UTC start/end, exact build ID/HEAD, all three source paths with bytes/SHA, fixture/save ID, seat mapping, per-surface IDs and markers, action, expected and observed ID/status deltas, and per-case verdict.
- `01-before.png`, `01-A-modal-before.png`, `01-reject-after.png`, `01-accept-before.png`, `01-accept-after.png`.
- `02-A-modal.png`, `02-B-modal.png`, `02-after.png` (or a precise BLOCK entry if Next is unsupported).
- `03-seat1-before.png`, `03-seat1-after.png`, `03-seat2.png`, `03-seat1-return.png`, optional `03-readback.png`.
- `console.txt`: console output scoped to each reset, including literal `none` where empty; do not export unrelated/private session logs.
- `verdict.json`: case IDs, PASS/FAIL/BLOCK, observed counts, evidence paths, and an overall verdict.

`run.log` should contain a compact ledger, for example:

```text
CASE=01-REJECT surface=pending-decision fixture=<id> build=<id>
BEFORE pending=[<A-id>:<A-marker>,<B-id>:<B-marker>]
ACTION modal-marker=<A-marker> button=reject
AFTER resolved=[<A-id>] pending=[<B-id>:<B-marker>]
RESULT=PASS|FAIL|BLOCK reason=<specific fact>
```

The words in angle brackets are placeholders to replace with observed values, never literal evidence. Never claim a result from a plan, screenshot without state deltas, or source inspection.

## Separate #43 deadline / economy fixture gate

The R6 result called out that a rejection/expiry fixture used offer deadline 40 while the expected boundary was 33, and lacked NAP plus economy data. Do not reuse that fixture for an identity PASS. For any future timeout/settlement extension, first require a corrected fixture manifest with explicit independent clocks and complete state:

- offer identity and deadline: one exact offer ID, created turn `T`, answerable at `T`, expired only at `T+1`;
- deal expiry: a separate deal ID with expiry turn 33 and checks at 32, 33, and 34 (do not use it as the offer deadline);
- pair relation/war state, active NAP/treaty IDs and unrelated control treaty IDs;
- both owners, gold/resources before each tick, per-turn payment/delivery markers, and one expected mutation ledger;
- save/readback identity ledger and the exact persistence adapter exercised.

If any item is missing, timeout/settlement status is BLOCK. Do not import a nominal 40 into the 33 boundary or infer economy/treaty outcomes from offer identity.

## Overall verdict

- **PASS:** all three identity cases pass on one pinned candidate; each has the required IDs/markers and before/after evidence. Report save/readback separately; identity PASS does not imply persistence PASS. A separately requested timeout/settlement extension must also pass its corrected fixture gate before claiming that larger scope.
- **FAIL:** any executed identity assertion contradicts the conditions above. Preserve failing screenshots, ledger, console output, and exact candidate hashes. Do not convert an observed failure to BLOCK because it is inconvenient.
- **BLOCK:** no approved attached Chrome/host fixture, no exact build identity, missing/non-distinguishable offer IDs, unsupported normal next/handoff flow, unreadable resulting state, incomplete save adapter for persistence, or incomplete deadline/economy fixture for timeout claims. List completed cases and the exact blocked assertion.

This preparation has not executed any case. Runtime verdict remains **BLOCK / not run** until a host operator supplies the evidence above.
