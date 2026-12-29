# C22/MIG15/TASK01/G42/EVAL/PACKAGE-BAR-CHECK/01

## Verdict: BLOCK overall; controlled offline safety checks PASS

I evaluated the G41 package action-bar defense (`package-action-bound-click.cjs`) from its pinned frozen `cfbe3ae0` input. The supplied task identifier `8749` is recorded as the evaluation case label; the workspace did not contain a 8749-specific fixture or captured live page state, so I cannot claim this was an actual offer numbered 8749.

The frozen `index.html` bytes matched 21,656,369 bytes and SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`. Static inspection confirmed the package-wide `.da-negot-actionbar.da-negot-actionbar--package`, `.acc`/`accept-package`, `.rej`/`reject-package`, and incoming negotiation-row markers. The operator wrapper's selectors correspond to those template markers.

I reproduced the exported `clickFresh` entry point using a fresh `node:vm` context and `structuredClone(arg)` for every `Page.evaluate` callback. The two positive controls (fresh accept and decline) each clicked once. The required negative cases all blocked and added zero clicks: changed active player; inbox ID substitution; diplomacy-row ID substitution; accept-to-reject action selector substitution; reject-to-accept action selector substitution; and multiple incoming offers. The multi-offer case fails closed because the public actionbar has no offer ID and the wrapper refuses to infer which row it controls.

The first unmet criterion is live/fixture attribution: no 8749 fixture or captured public-page state is available, and offline VM serialization plus static HTML inspection do not establish Playwright or live DOM behavior. Overall verdict is BLOCK because “against the real frozen template and serialization” was only established from frozen template bytes and a serialization-boundary simulation, not an actual rendered offer. No Chrome or host was used; no product state was changed; no fixes were made.

## Reproduction

Run from this directory: `node independent-eval.cjs` (exit 0). It writes `eval-output.json`. Result summary: 8 cases, 0 assertion failures, 2 positive-control clicks total; all six negative cases add zero clicks.

## Inputs and outputs

All paths below are workspace-relative. SHA-256 values identify the exact bytes used or produced.

| Role | Path | Bytes | SHA-256 |
|---|---|---:|---|
| Input, G41 wrapper source | `scratch/G41-TASK01-DEFENSE-PACKAGE-ACTION-BAR-01/package-action-bound-click.cjs` | 6,962 | `9a842464142c958035554cddc7ec4c30acc7848f801a878c07f5ba09aca4547b` |
| Input, isolated wrapper copy | `scratch/G42-TASK01-EVAL-PACKAGE-BAR-CHECK-01/package-action-bound-click.cjs` | 6,962 | `9a842464142c958035554cddc7ec4c30acc7848f801a878c07f5ba09aca4547b` |
| Input, baseline dependency copy | `scratch/G42-TASK01-EVAL-PACKAGE-BAR-CHECK-01/baseline-source.cjs` | 8,118 | `39be266affbe275350f1a42d5c1933c194a68241dd3a0309794cf36aa50df844` |
| Input, frozen build copy (`cfbe3ae0`) | `scratch/G42-TASK01-EVAL-PACKAGE-BAR-CHECK-01/index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| Output, independent harness | `scratch/G42-TASK01-EVAL-PACKAGE-BAR-CHECK-01/independent-eval.cjs` | 5,982 | `d4c9453aae7ef24b26fdd822940f6d6f13e8e518ea65ebf18f63f32c74f87e3b` |
| Output, case ledger | `scratch/G42-TASK01-EVAL-PACKAGE-BAR-CHECK-01/eval-output.json` | 1,890 | `20dfe95a4aa7e22563a11680c157f851ccfd1d48e04fcdb4809e5e410ecccc7f` |
| Output, this report | `scratch/G42-TASK01-EVAL-PACKAGE-BAR-CHECK-01/RESULT.md` | not self-hashed | not applicable |

The run exercised copied wrapper bytes and frozen build bytes. It did not use the earlier G41 test harness or output.
