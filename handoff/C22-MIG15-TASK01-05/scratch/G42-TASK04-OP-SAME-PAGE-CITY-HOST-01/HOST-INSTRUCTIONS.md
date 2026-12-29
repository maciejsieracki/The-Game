# Host instructions: same-page city point review

This command is prepared for the authorized host only. The child did not run it. Do not copy placeholders as values. The host supplies its real flock-held state, disposable-copy ID, Playwright module path, and the reviewed build location if it differs from the default.

## Interactive human-gated run

From the migration-C22 workspace root, only after the authorized host holds the shared C22 flock:

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_DISPOSABLE_COPY_ID = '<host-issued disposable copy id>'
$env:C22_PLAYWRIGHT_MODULE = '<absolute host path to playwright-core/index.js>'
# Optional when the exact frozen build is elsewhere:
$env:C22_BUILD_DIR = '<absolute host path to the cfbe3ae0 build>'
# Optional bounded window; valid range is 5000–120000 milliseconds:
$env:C22_POINT_TIMEOUT_MS = '60000'
node scratch\G42-TASK04-OP-SAME-PAGE-CITY-HOST-01\same-page-city-host.cjs --host-run
```

The host launcher starts the pinned loopback build and isolated headless, muted Chrome. It keeps the same page open while it runs the pinned first-turn setup and public city-list step. The city-list step reads the public count and returns to the map; it does not wait for a city-count selector on the map. Only after that read does the command save `host-output/<attemptId>/map-review.png` and print the attempt ID and screenshot SHA-256. Inspect the PNG, type a chosen `x,y` point, then manually type the full approval tuple shown in the prompt’s syntax. The program does not choose coordinates, create a tuple with the live values, prefill approval, or log the entered tuple. A mismatch or any PNG/page change blocks with zero clicks. A valid approval permits at most one map click, followed by the pinned public city-list read on that same page.

## Diagnostic PNG only

```powershell
node scratch\G42-TASK04-OP-SAME-PAGE-CITY-HOST-01\same-page-city-host.cjs --host-run --diagnostic-png
```

This mode makes the pinned pre-PNG public city-list read, saves a PNG, and checks that the next PNG has the same SHA-256. It has no click or approval path; the result must say `DIAGNOSTIC_PNG_ONLY`, `stable: true`, and `clickCount: 0`.

## No-send boundary

The host runner serves the verified frozen build on dynamic loopback and routes browser requests only to that loopback origin. It has no message-send, diplomacy-send, or turn-advance step. The sole optional input is the one human-approved map coordinate. The city-list step uses public UI read/return controls and never clicks the map or city rows. Keep `STOP`, `P8 HOLD`, `LIVE false`, and `runtimeQualified false` in the resulting evidence.

## Exact upstream pins

The runner validates these bytes before starting Chrome:

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `scratch/host-8811-a.json` | 4658 | `4a5010bfd86323b020df308722d6fa2c65489aa3d2d4dc31b7828beb2b31d7fa` |
| G32 `cdp-buffer.cjs` | 12641 | `387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1` |
| UI14 `ui14-driver.cjs` | 1988 | `9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf` |
| event-8813 G41 `city-list-step.cjs` | 4815 | `9b5766b15926741c11a4a53ca649e7c4bd430bc9bdd375e7a6c339d83ed6f3a4` |
| G40 `founding-click-driver.cjs` | 8864 | `d5c67946f36f6696fca51ad850f2946b9b85570e740843935c994c6dd67d0f86` |
| frozen `index.html` | 21656369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| frozen `audio-pack-1.js` | 39803262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| frozen `audio-pack-2.js` | 39999512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| frozen `audio-pack-3.js` | 11556324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |

All new package output pins are recorded in [RESULT.md](RESULT.md). Never treat an offline strict-double pass as game-product qualification.
