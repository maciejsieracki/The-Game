# C22/MIG15/TASK01/G30/OP/HOTSEAT-RECIPIENT-EXECUTOR/01

## Host adapter

`adapter.cjs --host-run` attaches to the already-running approved host Chrome with Playwright CDP. It does not launch Chrome, open a tab, inject page code, call game/private APIs, create an offer, or change any offer. On the separate disposable copy it performs one normal public `Zakończ turę` action to trigger hotseat handoff, reads the public handoff screen's previous and target seat labels, and only continues when the exact expected recipient is visible. It then clicks the normal handoff `Kontynuuj` button, opens the public hotseat diplomacy toolbar, and checks the inbox heading plus the publicly shown opposite-seat label.

The inbox cannot open unless all three gates pass: visible handoff is a different seat, its `Przekazanie kontroli: …` label matches the expected recipient, and the handoff overlay is closed with the public inbox control visible. If the end-turn action does not change seats, no overlay appears, the overlay names the previous/wrong seat, or the overlay stays open, the adapter records BLOCK and never clicks the inbox control. A mismatch in the inbox's public opposite-seat label after opening is FAIL.

The emitted `observation.json` is a keyed follow-up to 7769. It records only the two seat labels, turn handoff text, inbox headings, offer row count, timestamps, build pins, and verdict; it does not record offer IDs or details. The adapter does not infer a runtime PASS from an offline test.

## Source and build pins

Reviewed source checkout: F1020, commit `0168941e3d084207402bd8fc4c21457764b3f703`.

Public UI selectors and roles:

- `gra/src/ui/bottomBarHud.ts`: `button.end-turn[data-end]`, normal end-turn control.
- `gra/src/ui/hotSeatHandoff.ts`: `.hot-seat-handoff-overlay`, `.hsh-from`, `.hsh-to`, `.hsh-btn`.
- `gra/src/ui/mapToolbarHud.ts`: `button.tb.inter-human[data-act="interhuman"]`.
- `gra/src/ui/interHumanDiplomacyHud.ts`: `.civ-ihd-overlay`, `Skrzynka propozycji`, and the visible `Złóż nową propozycję do <other seat>` heading.

In `main.ts`, production seat advancement calls `switchActiveHuman(...)` before `showHotSeatVeilOnSeatChange(...)`; the handoff overlay therefore renders after the active seat transition. The adapter requires the visible target label to match the configured recipient before clicking Continue. After it opens the inbox, it also checks that the public opposite-seat heading names the previous seat. A missing/no-change/wrong-recipient handoff cannot reach the inbox click.

The runner verifies all four local CFBE build files before attaching. The host must also point `C22_GAME_URL` at the loopback tab serving this pinned build. The local pin check does not by itself prove what the attached tab is serving.

## Host command

Only run on the approved host, while holding the shared C22 flock, with the separate disposable copy already open in its existing Chrome tab and Playwright Core 1.56.1 installed on the host. Do not `npm install` or launch a browser for this step.

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_GAME_URL = 'http://127.0.0.1:<port>/index.html'
$env:C22_DISPOSABLE_COPY_ID = '<opaque disposable copy id>'
$env:C22_EXPECTED_PREVIOUS_LABEL = '<visible previous seat label>'
$env:C22_EXPECTED_RECIPIENT_LABEL = '<visible expected recipient label>'
# Optional when the existing host module is not resolvable by Node:
$env:C22_PLAYWRIGHT_MODULE = '<path to already installed playwright-core>'
node .\scratch\G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-01\adapter.cjs --host-run
```

Each host attempt writes a fresh `runs/<UTC>-<random>/observation.json`. Exit codes: `0` PASS, `1` FAIL after the inbox opened, `2` BLOCK before inbox or on missing prerequisites. The adapter uses only one end-turn click and one inbox open. It does not click any offer, counteroffer, or proposal submit control.

## Offline checks

```powershell
node --check .\scratch\G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-01\adapter.cjs
node --check .\scratch\G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-01\adapter.test.cjs
node --test .\scratch\G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-01\adapter.test.cjs
node .\scratch\G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-01\adapter.cjs --contract-check
```

The test simulates missing/no-change/wrong-recipient handoff cases and asserts that none can continue to or open the inbox. These offline checks do not attach to Chrome and are not runtime evidence.
