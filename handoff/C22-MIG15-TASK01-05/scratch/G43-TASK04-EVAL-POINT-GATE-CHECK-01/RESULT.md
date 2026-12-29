# C22/MIG15/TASK04/G43/EVAL/POINT-GATE-CHECK/01 — BLOCK

**EVAL scope verdict: BLOCK.** The offline point/approval guards work in the tested paths, and no operator bytes were changed. The evidence does not establish a safe, fully diagnosable offline-ready host workflow: if the single map click is dispatched but its promise rejects, the runner reports `clickCount: 0`. The test reproduced one dispatched click followed by that misleading zero. This leaves action outcome unknown and prevents the report from being used as a reliable point-gate result. The host-output parent-directory failure is a separate fail-closed operational defect.

No Chrome, host, WSL, product, LIVE, approval, click, or P8 action was run by this evaluator. No runtime/product qualification or approval is granted.

## Independent checks

- Recomputed SQLite events 9021–9031 as recorded, including 9026 for the exact OP source; the bytes at that path still match the 9026 pin.
- Recomputed G42 source/test/upstream API pins, event-8811 baseline, all four frozen build pins, and the actual `scratch/host-same42-b.json` SHA-256 requested by the coordinator.
- Re-ran the existing strict-double test: `PASS_OFFLINE_STRICT_DOUBLE`.
- Ran this independent harness: `PASS_OFFLINE_EVAL_TESTS: 8 cases`. It checks a successful exact-tuple case, page/navigation and URL substitution, substituted approval point, absent approval, PNG changes before and after approval, and no same-run retry after a dispatched click's acknowledgement rejects.
- The negative substitutions block before a click. A valid tuple permits exactly one `mouse.click(... clickCount: 1 ...)` invocation. If that promise rejects after dispatch, the runner catch path falls back to `report.clickCount || 0`; I observed one invocation and a resulting count of zero.

## Host artifacts and the 9026 boundary

`scratch/host-same42-b.json` is **6,521 bytes**, SHA-256 `0fae40c60880993eb35b1fd6b83b7188b7376f564f0b90066ed34cc3900b3646`, matching the requested value. It records diagnostic PNG mode, `clickCount: 0`, stable equal PNG hashes, pre-click public city count 0, return to map, unchanged turn 1, and the four frozen build pins. It also says `chromeLaunched: true`, `chromeHeadless: true`, and `audioMuted: true`; therefore it is reported host diagnostic evidence, not an offline-only run. It does not exercise point input or the human approval gate, and it does not qualify game runtime/product behavior.

`scratch/host-same42-a.json` is **457 bytes**, SHA-256 `f05f33c7a95993f190c0971f880b6c0d322d094e24d02fccb2c1b5af1bdf7f28`. It records a fail-closed `ENOENT` creating the attempt directory because its `host-output` parent was absent, with `clickCount: 0`. `runHost` creates only the child directory with `recursive: false`; it never creates the parent. This failure occurs before point input or click. The later B artifact demonstrates the parent existed on that separate attempt, but does not erase A's defect.

SQLite seq 9029 states that the operator child ran no Chrome/host/approval/click. The later B artifact states Chrome was launched for diagnostic mode. These are distinguishable runs; 9029 must not be used as evidence that B was offline. The exact upstream pins and artifact records for seq 9021–31 are preserved in SQLite; no historical rows were changed.

## Remaining gaps

- A click dispatch followed by rejected acknowledgement can have taken effect while the returned result says zero clicks. There is no retry in this code path, but the result is not trustworthy enough to distinguish “not dispatched” from “dispatched, acknowledgement lost.”
- The existing and independent doubles prove stable identity for the page object passed into `runPageSequence`; page/navigation and URL substitutions are rejected. They cannot establish that the real host selected or retained the intended page throughout Chrome execution, and the B diagnostic never ran the interactive gate.
- Map bytes are checked immediately before click, but a screenshot check and the later CDP click are separate awaited operations; this is not an atomic screenshot-to-click guarantee.
- The `host-output` parent-directory precondition is undocumented as a setup requirement and is not created by the runner. A missing parent makes the host attempt fail after browser startup.

## Frozen source inspection

The named tree object exists in `The-Game`: `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`; its `gra/src` tree is `fa48f4cad9ee345819df5bf6f790a10f09df7502`. Inspection was pinned to that object, not HEAD. The app source includes map/canvas click handling and city-founding operations; this evaluator did not infer actual city founding from the PNG diagnostic report.

## Evaluator artifacts

| File | Bytes | SHA-256 |
|---|---:|---|
| `point-gate-eval.test.cjs` | see pinned manifest | see pinned manifest |
| `inspect-sequences.py` | see pinned manifest | see pinned manifest |
| `RESULT.md` | self excluded | self excluded |

The final exact byte sizes and hashes are in `MANIFEST.sha256`.
