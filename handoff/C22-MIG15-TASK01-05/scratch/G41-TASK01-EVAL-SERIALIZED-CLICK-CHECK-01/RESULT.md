# C22/MIG15/TASK01/G41/EVAL/SERIALIZED-CLICK-CHECK/01

## Verdict: FAIL for target binding

The serialized argument repair works: invoking the actual exported `clickFresh` wrapper through a fresh VM context for each `Page.evaluate` call produced exactly one click for the exact fresh target. Five stale or invalid cases (active-player change, inbox ID substitution, diplomacy-row ID substitution, changed details, and a selector with no matching control) returned `BLOCK` and added zero clicks.

However, a valid substituted selector is not bound to the intended action. With the same fresh target and both enabled controls present, changing the requested selector from `.approve` to `.decline` returned `CLICKED` and added a second click. The callback validates that the caller-supplied selector resolves uniquely inside the matched row; it does not pin or otherwise prove which action was intended. Therefore the requirement “zero clicks for substituted targets” is not fully met. A caller that changes the selector can activate another row control while all freshness checks pass.

## Independent procedure and scope

- Copied the G40 operator module unchanged into this new isolated EVAL directory and verified its SHA against the source.
- Ran the actual `pair.clickFresh(...)` wrapper, not `clickFreshOfferButton` directly. The Page double executes the callback source in a fresh `node:vm` context and passes one structured-cloned argument, matching the relevant Playwright serialization boundary.
- Used a controlled DOM double for current/stale surfaces. The frozen build was independently pinned and checked for the inbox, incoming diplomacy row, active-player card, and action-related template strings. This establishes the selector contract in the build bytes; the controlled DOM is not a live page.
- Command: `node independent-eval.cjs` — exited 0 with the finding above. No Chrome or runtime was used; no product files were changed.

## Evidence pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `inbox-diplomacy-pair.cjs` (isolated copy) | 8,118 | `39be266affbe275350f1a42d5c1933c194a68241dd3a0309794cf36aa50df844` |
| `index.html` (frozen cfbe3ae0 build) | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `independent-eval.cjs` | 4,907 | `ea9c2e06dce6f593556c487b163adff88bc60fa3b9f6f2d633ee6f3347ba86ab` |
| Source operator `scratch/G40-TASK01-OP-SERIALIZED-CLICK-01/inbox-diplomacy-pair.cjs` | 8,118 | `39be266affbe275350f1a42d5c1933c194a68241dd3a0309794cf36aa50df844` |
| Operator `RESULT.md` | 1,839 | `25b8d52a186bc5f62aba011f84123ac59a334ef04be0949aba477d30dbea890f` |
| Operator `wrapper-regression.cjs` | 2,921 | `ee3894a7e3a1cc175f2a74098dda4b61b0a9a321b76729b523a83a37a48c817e` |

## Limits

This is offline wrapper evidence only. It does not show that a live page has a valid paired offer, that a real button is visible, or that a game action completes. The alternate-control case is a controlled wrapper-contract test showing selector substitution is accepted whenever that selector resolves to one enabled element inside the matched row.
