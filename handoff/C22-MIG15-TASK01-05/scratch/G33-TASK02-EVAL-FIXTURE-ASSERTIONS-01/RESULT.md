# C22/MIG15/TASK02/G33/EVAL/FIXTURE-ASSERTIONS/01

**Verdict: FAIL (offline evaluator).** The pinned validator does reject `scratch/host-8166-b/report.json` as BLOCK and rejects a forged PASS made by changing only that report's status. However, it admits PASS-shaped data with unusable Chrome evidence and invalid timestamps, and it rejects the report shape actually emitted by the 8089 host launcher because the launcher does not serialize the fixture text that the validator requires.

## Exact input pins

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G33-TASK02-OP-FIXTURE-ASSERTIONS-01/fixture-assertions.cjs` | 3689 | `e6bc2be8fef1353976bcafad058d74ccd4741368b4c9154d9ecd84a9d1566e36` |
| `scratch/G33-TASK02-OP-FIXTURE-ASSERTIONS-01/test.cjs` | 2161 | `fe40e15b0f508c1228ebea7f79a56d0f5174f95fae9b9ff5a86ecb9b26bae232` |
| `scratch/G33-TASK02-OP-FIXTURE-ASSERTIONS-01/RESULT.md` | 1648 | `59051ba738876bc199b065641fd228e4bfe44775026af2970d5de262d8fe089d` |
| `scratch/G32-TASK02-OP-FIXTURE-HOST-01/launcher.cjs` (8089 contract) | 14025 | `c4c31f401dab65332c70b415d0b6b94b7944a38afa2004c8f53247d2680602da` |
| `scratch/host-8166-b/report.json` | 809 | `e5e5dbe8412af34a9774ea3ababe78e5340dfaace6960cfbb0dd97af36c12319` |

## Independent checks

- `node --check` on the pinned validator: PASS.
- Pinned OP `test.cjs`: PASS, six reported cases. Its valid case is a hand-built synthetic object; it does not match the host launcher report shape.
- Independent offline `eval.cjs`: PASS as a test program. A complete synthetic valid record is accepted. A derivative with `hostChrome.commandLine=[]`, `remoteDebuggingPort="unmeasured"`, and both timestamps unparsable is also accepted as PASS. An invalid `startedUtc` alone is accepted as PASS.
- Supplied `host-8166-b/report.json`: correctly BLOCK because status is BLOCK and the required Chrome and fixture measurements are null. Forging just its status to `PASS_HOST_ISOLATED_FIXTURE` is also BLOCK with contradictions.

## Contract assessment

The 8089 `hostRun()` implementation checks the fixture element's text in the live page, but serializes `report.fixture` with `id`, `url`, `status`, and `productOrigin` only. The validator requires `fixture.text === "isolated fixture"`; therefore the 8089 implementation's own otherwise successful report shape cannot pass this validator. This is a material mismatch with the pinned scenario contract.

The validator only checks that commandLine is an array, and only rejects `remoteDebuggingPort === 9222`; it does not require command-line entries, validate a numeric allocated port, confirm the required command line against the report, or parse timestamps before comparing them. JavaScript `Date.parse()` yields NaN for malformed values, making the current less-than check false. Thus contradictory/unmeasured fields can coexist with PASS.

The OP evidence supports only its six specific assertions and the synthetic input they construct. It does not establish a valid 8089 host report or robust rejection of contradictory/malformed host measurements. No source was edited and no host/browser runtime was assessed.

## Output pins

- `scratch/G33-TASK02-EVAL-FIXTURE-ASSERTIONS-01/eval.cjs`: 2624 bytes, SHA-256 `1b5c39069d17a4610323ed8686c58df282bb4221df12899ae586c5d6b72014ef`.
- `scratch/G33-TASK02-EVAL-FIXTURE-ASSERTIONS-01/RESULT.md`: this EVAL record.
