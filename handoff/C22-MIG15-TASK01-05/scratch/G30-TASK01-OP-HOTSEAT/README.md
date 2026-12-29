# C22/MIG15/TASK01/G30/OP/HOTSEAT-OFFER-IDENTITY/01

This is a host-run probe for offer identity across the normal inbox and hotseat diplomacy surfaces. It checks that both surfaces keep their own recorded IDs and that an inbox reject button left open across a normal seat handoff cannot resolve or mutate an offer under the other seat.

## Safety and scope

- Uses an already-running approved host Chrome through CDP. The script never launches Chrome, changes browser flags, injects a probe, dispatches synthetic events, seeds a save, or writes game state except for the single intentional click on the stale visible reject button.
- Requires the host's read-only `window.__CFBE_OFFER_IDENTITY_OBSERVER__` and a disposable synthetic `I-IDENTITY` fixture. It BLOCKs if those are unavailable. Do not install an observer into the build or infer IDs from labels.
- Projects only fixture IDs, opaque markers, status, active seat, and resolver event IDs into `result.json`; it does not save offer terms, player names, screenshots, save contents, or broad console logs.
- Does not test slot inventory, save integration, acceptance/settlement, payload mutation details, or persistence.
- The run is a candidate for the pinned four-file CFBE build. The checkout base observed during preparation was `0168941e3d084207402bd8fc4c21457764b3f703`; these source inputs were read from that checkout:

  | Source | Bytes | SHA-256 |
  | --- | ---: | --- |
  | `gra/src/ui/interHumanDiplomacyHud.ts` | 14,541 | `f48b6d382c00118ee3d7fc3180ab765627e4b49d297af50878f9b15f1f28d32d` |
  | `gra/src/ui/diplomacyPendingHud.ts` | 3,264 | `56aa1f85274ac2b6b4cde5a3da5a83014bf51db76bdf6dc7886d41e61cef2c81` |
  | `gra/src/main.ts` | 3,088,749 | `46c900a54981cc3e07e23c248c32025474d0b75a4561bc742bfc5b97b7edfe7e` |

  These identify reviewed source files only. The runtime contract is the four pinned build files listed in `runner.cjs`; a host run is still required.

## Required host fixture

Prepare this on a disposable fixture using the supported game UI before running the probe:

- A regular inbox offer addressed to the first hotseat seat, with fixture-recorded ID and opaque marker.
- At least one separate negotiation proposal shown in the hotseat diplomacy surface, with its own fixture-recorded ID and marker. IDs are compared only within each collection; no equality between the two namespaces is assumed.
- Normal seat sequence `[inbox recipient, other human seat, inbox recipient]` and a selector for the real handoff control.
- The selected inbox offer open in its normal modal with the reject control visible. If not, the runner opens it by clicking the recorded inbox row.
- A read-only observer snapshot with `activeSeat`, `fixture`, `pendingDiplomacyInbox`, and `negotiations`; `events()` returns append-only production resolver events `{type:'resolve', id}`. Each recorded offer has `{id, surface, marker, visibleMarker, to}`. `visibleMarker` is a synthetic unique fragment shown in the modal text; it pairs the modal with its fixture record because the legacy modal itself has no offer-ID attribute.
- At least one diplomacy proposal addressed to each seat, so the runner can verify that the diplomacy row ID follows the normal seat handoff.

The host must provide a visible disposable build, the precise observer described above, and a synthetic fixture. Missing any item is BLOCK. The observer must already be part of the approved host setup; the runner will not add or inject one.

## Commands

Run the offline file-pin and manifest check from this directory:

```powershell
node .\runner.cjs --contract-check
```

On the approved host only, while holding the shared C22 flock, use the existing Chrome CDP endpoint and the pinned build directory:

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
# Optional only if the pinned build is in another approved location:
$env:C22_BUILD_DIR = 'C:\path\to\host-task14-cfbe3ae0-02'
node .\runner.cjs --host-run
```

The runner creates a new `runs/<UTC>-<random>/result.json` directory for each attempt. Exit code `0` is PASS, `1` is an observed FAIL, and `2` is BLOCK. The normal host run is not performed by this preparation task.

## PASS criteria

The runner sees the exact inbox and diplomacy IDs on their separate visible rows, pairs the selected inbox modal with its synthetic unique fixture marker, switches seats through the recorded normal control, and clicks the still-visible old reject button. PASS requires the active seat and projected ID/marker/status lists to remain unchanged by that stale attempt, with no resolver event. If the stale control disappears, fixture identity cannot be read, or resolver evidence is unavailable, the run is BLOCK.
