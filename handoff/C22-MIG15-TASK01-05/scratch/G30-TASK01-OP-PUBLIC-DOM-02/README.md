# C22/MIG15/TASK01/G30/OP/PUBLIC-OFFER-DOM-PROBE/02

## Runtime probe

`probe.cjs --host-run` attaches to the already-running approved host Chrome using its CDP endpoint. It reads only visible public rows `.civ-ihd-item[data-id]` and `.sp-event[data-id]`, then requires the fixture ID to occur exactly once in each collection. It also reads visible `.sp-act-btn[data-sp-act]` labels and IDs as an excluded legacy action surface; it never clicks any control. No global observer, private game API, injected data, new browser, or product write is used.

Prepare an ordinary disposable game fixture through the supported UI. Make the same recorded offer ID visibly present once in the open diplomacy inbox and once in the side panel event list. Set `C22_EXPECTED_OFFER_ID` to that fixture-recorded ID. Missing rows, duplicate IDs, or a mismatch are FAIL/BLOCK; an old action button cannot substitute for either row.

## Host command

Run from the approved host while holding the shared C22 flock, with `playwright-core@1.56.1` available from this directory and the pinned v37 build at the default path (or set `C22_BUILD_DIR`):

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_EXPECTED_OFFER_ID = '<fixture-recorded-id>'
node .\scratch\G30-TASK01-OP-PUBLIC-DOM-02\probe.cjs --host-run
```

For offline contract check, run `node .\scratch\G30-TASK01-OP-PUBLIC-DOM-02\probe.cjs --contract-check`. It checks pinned build bytes and negative identity cases without launching or attaching to Chrome.

## Evidence boundary

The probe establishes only visible DOM identity agreement for a supplied disposable ID. It does not show that the offer was accepted, persisted, resolved, or that any action reached game state. Runtime remains host-only.
