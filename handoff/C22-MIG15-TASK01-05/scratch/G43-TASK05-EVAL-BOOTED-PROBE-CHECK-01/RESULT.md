# C22/MIG15/TASK05/G43/EVAL/BOOTED-PROBE-CHECK/01

## Result

**BLOCK for any product or P8 qualification.** The offline wrapper contract checks pass, and the adversarial cases below correctly stop with `BLOCK`. They do not establish that the real game page has run the probe.

## Exact OP package pins

Recomputed from current bytes and matched to SQLite `event` rows seq9747–9750:

| Seq | File | Bytes | SHA-256 |
|---:|---|---:|---|
| 9747 | `scratch/G43-TASK05-OP-BOOTED-QUEUE-PROBE-01/queue-roundtrip-probe.cjs` | 26,584 | `e8e571b3ef5e9a7446a6210d3c9510d0b3d6a0fec451d87a82a657cf96d115ec` |
| 9748 | `scratch/G43-TASK05-OP-BOOTED-QUEUE-PROBE-01/queue-roundtrip-probe.test.cjs` | 7,782 | `130988d69b194183f556cf61958b477942cfc4370f829dcc943f1c6237b2dcf6` |
| 9749 | `scratch/G43-TASK05-OP-BOOTED-QUEUE-PROBE-01/README.md` | 2,573 | `ee87b15e726528022a9e14e2248395ddf44066c707655b895557ebd4e42cbee5` |
| 9750 | `scratch/G43-TASK05-OP-BOOTED-QUEUE-PROBE-01/RESULT.md` | 2,745 | `a71e2db8b373f9e7b55519d52a7d97c47201310a501e171082b54b73a26f5a31` |

## Wrapper and API contract

The wrapper requires a caller-owned existing Playwright `Page`, the exact `?civTest=1` profile, a pinned host index, and the frozen test hooks. `runExistingPage` does not create, navigate, close, or reconnect a page; it is one-shot per page object. The in-page probe calls the live hook surface for readiness, owner city IDs, leaders, queue, selection, queue intent readback, rally units, save/load, and end-turn advancement. The setup hooks shown by the host but excluded by the probe (`ensureAndSelectGeneral`, `setResources`, `clearQueues`, `cloneCityForTest`, and `spawn`) are not used by the wrapper.

The pinned host index is 21,656,369 bytes with SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`; it contains the `__empireRecruitTestDebug` gate. The available `queueIntents()` objects expose `id`, `followGeneral`, and `rallyGeneralId`; the `id` is the unit type ID. There is no separate queue-entry ID. `rallyUnits()` exposes unit `id`, `rally`, `q`, `r`, and `march`, but no produced `typeId`. Those two values remain unavailable; this evaluation does not infer either.

A diagnostic success status is `DIAGNOSTIC_BASELINE_COMPLETE`, not `PASS`. The offline command's `OFFLINE_WRAPPER_PASS` describes only its static guard checks.

## Independent adversarial checks

`node --check` succeeded for the OP module, OP test, and independent EVAL test. The OP's own offline suite passed 11/11 and `--offline-test` returned `OFFLINE_WRAPPER_PASS`. The independent harness ran the actual `runExistingPage` wrapper against local fake Page/API surfaces and passed 5/5 assertions:

- One leader: `BLOCK / TWO_EXISTING_LEADERS_REQUIRED`, with no select, order, save, load, or queue-clear calls.
- Wrong delivered leader binding: `BLOCK / SINGLE_QUEUE_ENTRY_NOT_BOUND_TO_FIRST_LEADER`; no save or load follows.
- Existing probe slot: `BLOCK / PROBE_SLOT_ALREADY_EXISTS`; the key remains unchanged and there are no select/order/save/load/clear calls.
- Missing required queue-intent hook: `BLOCK / RECRUIT_TEST_ENTRY_UNAVAILABLE`, with no side effects.
- Source contract: no `PASS` status assignment, diagnostic success remains `DIAGNOSTIC_BASELINE_COMPLETE`, and queue-entry ID/produced type readbacks are explicitly unavailable.

No host page, browser, install, product runtime, or real save was accessed. The fake Page and APIs exist only in the independent offline harness. The package is a diagnostic probe definition, not an observed live result.

## EVAL artifacts

`eval.test.cjs`, `eval-test.log`, `op-package-tests.log`, and `op-offline-test.log` are pinned in `manifest.sha256`. The manifest's own bytes and SHA-256 are reported in the keyed parent message.
