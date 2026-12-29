C22/MIG15/TASK03/G43/OP/REFUSAL-PUBLIC-ENTRY/01

Verdict: BLOCK — no authentic real offer ID can be obtained from the supplied host evidence.

Scope is a read-only public-entry determination against pinned cfbe source evidence (seq13859–13861) and host smoke evidence (seq13947). No Chrome/CDP was used, no UI was clicked, no turn was advanced, and no product or save was changed. No synthetic offer ID was supplied. No IndexedDB evidence or work was used.

## First missing prerequisite

The host smoke is `TWO_HUMAN_DIPLOMACY_OPEN_BEFORE_OFFER`, turn `TURA 1 · 4000 P.N.E.`, and its public inbox text explicitly says that no offers are awaiting a response. Therefore the required first prerequisite is absent: an authentic visible incoming truce-end offer, tied to a genuine inbox ID, in an eligible live game state. Without that row there is nothing public to open or refuse, and no authentic ID to report.

## What the pinned source establishes

The pinned source contains a normal public route once such a valid row exists:

1. A valid truce-end inbox row is included in the public diplomacy audience data only when its inbox ID matches its pair metadata and its sender/recipient match the active seat (`main.ts` around 30410–30420).
2. Opening the row by its actual ID validates the same metadata (`main.ts` around 24757–24771).
3. The displayed modal's refusal callback calls `resolvePendingDiplomacy(p.id, false, ...)` (`main.ts` around 24799–24807). The exact refusal branch returns that pair to war and records the receipt for the same inbox ID (`main.ts` around 24729–24735).

The runtime proof executes this branch in an isolated harness. It does not show how to reach a qualifying live offer from the public game, nor establish that a real offer is present in the host smoke. The other offline public transition proof explicitly says that the visible public contract has no offer-linked refusal event; disappearance alone cannot prove refusal.

## Host path after the prerequisite is supplied

At an authorized host, start from an eligible genuine game state and use only visible diplomacy controls. Advance by the normal in-game turn control only as required by that game state. Stop as soon as the public inbox exposes a truce-end row. Capture the visible turn, counterparty and exact row ID from the pinned public snapshot reader; verify one matching row and matching counterparty. Open that visible row and choose its visible refusal control. Capture the same public fields again and retain the host screenshot/receipt. If a valid row never appears, stop with BLOCK. Do not synthesize an ID, call private game functions, or use console/CDP evaluation to manufacture the state.

This path is conditional host guidance only; it is not evidence that the current smoke has the prerequisite or that refusal was performed. No host refusal pass is claimed. Workflow: STOP. P8: HOLD.

## Evidence pins

- Source evidence baseline reported by the runtime EVAL: `scratch/G43-TASK03-OP-RECEIPT-TRANSITION-RUNTIME-01/after-copy/gra/src/main.ts`, 3,120,181 bytes, SHA-256 `bfe79cbb55c7bb3d0ca7f2708be0b5c743c6f38fe842fc4038b8fe120dcb7998` (cfbe source after the isolated corrected refusal receipt patch). Runtime result: `runtime-output.txt`, 3,397 bytes, SHA-256 `3068c9c4b4e8dec10d4520a8f913367b03a5a9ccbdd2e5395cf95f4e4ee3f4d6`.
- EVAL report: `scratch/G43-TASK03-EVAL-TRANSITION-RUNTIME-CHECK-01/REPORT.md` (source-runtime scope and no-boot limit; read only).
- Host smoke seq13947: `scratch/host-13859-smoke/result.json`, 338 bytes, SHA-256 `b0eaeb1e9ef3630d3fd0af28a031aa32905935fa5c2c770be21b731a41eec0dc`.
- Public expiry/refusal classifier result: `scratch/G43-TASK03-OP-WAR-TRANSITION-PROOF-01/RESULT.md`, 1,374 bytes, SHA-256 `7989967c5587020973d152ce5cf9435f3352cece786d22407bcb3a031d74e251`.

No existing EVAL result was modified. This BLOCK is the only result of this operation.