# C22/MIG15/TASK01/G41/EVAL/ACTION-BOUND-CHECK/01

## Verdict: controlled-DOM action binding PASS; public-template compatibility FAIL

I independently exercised the copied, pinned operator wrapper through its exported `clickFresh` entry point. The fake `Page.evaluate` structured-clones the argument and evaluates the serialized callback in a fresh VM context for every case.

- Correct `accept` and `decline` intent: exactly the corresponding one click each.
- Substituting `.decline` for `accept`, or `.approve` for `decline`: `BLOCK`, zero clicks.
- Placing either action outside the matched diplomacy row: `BLOCK`, zero clicks.
- Duplicate accept/decline buttons inside the matched row: `BLOCK`, zero clicks.
- Duplicate matching diplomacy rows: `BLOCK`, zero clicks.
- All nine cases confirmed argument structured cloning at the `Page.evaluate` boundary.

The frozen public build does not match the operator's button selectors. Its public package action template contains buttons with classes `acc` and `rej`, action attributes `data-negot-act="accept-package"` and `data-negot-act="reject-package"`, inside `.da-negot-actionbar.da-negot-actionbar--package`. The operator instead searches for `.approve` or `.decline` inside the one matched `.da-negot[data-negot-id]` row. The frozen build has no `.approve` or `.decline` action class strings. Thus the controlled-DOM wrapper checks pass, but these results do not show that the intended actions can be reached in the pinned public UI. This incompatibility prevents an overall PASS.

## Procedure and scope

Command: `node independent-action-bound-check.cjs` (exit 0; detailed output is in `offline-test-output.json`). The independent harness did not reuse the earlier EVAL harness or output. The public-template check was a static inspection of the pinned `index.html` bytes, including the actual package action template around byte offset 17,619,369. No Chrome, host/runtime, or product files were used or changed. No runtime qualification is claimed.

## Artifact pins

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `action-bound-click.cjs` (pinned OP copy) | 5,458 | `c255677f0b14a0e56fe1eb0f3e810f1ed14dd60245ea58c04d4b3fd76500acff` |
| `baseline-source.cjs` (pinned OP dependency copy) | 8,118 | `39be266affbe275350f1a42d5c1933c194a68241dd3a0309794cf36aa50df844` |
| `index.html` (frozen `cfbe3ae0` build) | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `independent-action-bound-check.cjs` | 7,406 | `8e5ceb03aefb6bb90d24a3332d73e8ca2f4e2c3ae4f16e5044bf772ac1309ce4` |
| `offline-test-output.json` | 2,137 | `f285d115364e896f8b0eddf0ca8c06d50ab6620371b692032baf13564af8fd2d` |

`RESULT.md` is not self-hashed.
