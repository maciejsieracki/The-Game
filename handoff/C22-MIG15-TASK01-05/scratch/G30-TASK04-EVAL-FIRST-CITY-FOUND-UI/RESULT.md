# C22/MIG15/TASK04/G30/EVAL/FIRST-CITY-FOUND-UI/01

- Evaluation UTC: 2026-12-28 19:16:35 UTC.
- Input: separate copy `scratch/G30-TASK04-OP-FIRST-CITY-FOUND-UI/runner.cjs`; assignment identifies runner SHA `24d31ef74db99285e4f82f158eab75dfafd78aea85b18f67da7f326a2fe788e4` (verified below).
- Verdict: `BLOCK` for city-found product evidence. Offline point/stage checks pass; no runtime or city placement was performed.
- Session/turn IDs: `UNKNOWN`.

## Independent checks

- `node --check runner.cjs`: PASS.
- `node runner.cjs --contract-check`: PASS for prompt regex, viewport-bounds arithmetic, malformed coordinates, outside coordinates, and wrong-screen rejection. This is synthetic logic only.
- Actual canvas: host code requires exactly one `canvas:visible` and a positive `boundingBox()`. This is a useful fail-closed count/bounds guard, but it does not identify a map canvas by selector/role or prove the canvas is the highlighted-hex field. A different lone visible canvas would be accepted. The 08 capture records visible text/buttons only; it has no canvas count, bounding box, screenshot, or highlighted-hex coordinates.
- Scaling/coordinates: the code prints the canvas bounding box in viewport CSS pixels, takes manually entered `x,y`, checks those coordinates against the box, and passes them to `page.mouse.click`, also in viewport coordinates. It does not derive a point from the highlight or define conversion from a physical screenshot/device-pixel coordinate; manual inspection and confirmation are the only mapping evidence. Bounds are inclusive at right/bottom edges, where the effective hit-test area may be exclusive.
- Overlay/wrong field refusal: not implemented. A visible overlay could cover the canvas while leaving the prompt text and one visible canvas in the page; the runner does not check topmost hit target or overlay state before clicking. It only rejects a point outside the canvas rectangle, not a wrong hex inside the rectangle.
- City-found proof: weak. After the click it waits 1.2 seconds, prompts the operator for a city name, and accepts when that string is a substring of the entire post-click `body.innerText`. It does not compare pre-click and post-click state, require a screen/phase transition, verify the name belongs to a newly created city, or ensure the name was absent before the click. Existing visible text could satisfy the check. The 08 diagnostic JSON is `diagnosticOnly:true` and records the pre-action `ZAŁÓŻ MIASTO` prompt; it does not show a city name or successful placement.
- Pins/dependency: the new copy contains no game build pins or hash check and does not check `playwright-core` version. It imports `../../../gpu-check/node_modules/playwright-core`; that dependency lies outside the readable workspace in this evaluation, so its availability/version could not be verified. The older `G30-host-ui-08.cjs` does carry the four build pins and verifies them, but the new runner does not call it or verify its source evidence. `G30-host-ui-08.json` records only the index SHA for its diagnostic capture.
- Runtime: BLOCK / NOT RUN, per assignment. No Chrome/WSL/Codex subprocess was opened, no host page was attached, no click was made, and no UI state was created.

## Artifact identity

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| new `runner.cjs` | 5744 | `24D31EF74DB99285E4F82F158EAB75DFAFD78AEA85B18F67DA7F326A2FE788E4` |
| new `README.md` | 1881 | `3E48D58C26416B7255C665326D0DC899D60C0A113B9C284A3324D1B8D5C2BCF1` |
| `scratch/G30-host-ui-08.json` | 8313 | `244DF1294D51C2A58D435799E40422352C4BC21869E32308967689292F4CF409` |
| `scratch/G30-host-ui-08.cjs` | 3407 | `2FEE58816A266CAD0922A3F512124B6BAD40A1BB273DBA83F8D3B74CFE6517D1` |

The 08 evidence JSON and runner were read-only inputs. The build hashes embedded in the older 08 runner are `index.html=6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`, `audio-pack-1.js=98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`, `audio-pack-2.js=9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`, and `audio-pack-3.js=68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`; the new runner verifies none of them.

## Keyed result

`C22/MIG15/TASK04/G30/EVAL/FIRST-CITY-FOUND-UI/01 RESULT/BLOCK 2026-12-28 19:16:35 UTC; session=UNKNOWN; turn=UNKNOWN; runner/README and 08 evidence pins listed above; tests: syntax PASS, offline stage/bounds contract PASS; canvas identity and scaling only partially constrained, overlay/wrong-hex refusal absent, post-click city proof can match pre-existing text, new runner lacks product/dependency pins; runtime BLOCK; limits: static inspection only, no Chrome/WSL/Codex/product action.`
