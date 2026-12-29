# C22/MIG15/TASK05/G42/OP/QUEUE-PUBLIC-INPUT/01

**Result:** BLOCK — the frozen public template does not expose a stable queued-order ID or per-order queue intent.

**Recorded:** 2026-12-29 08:55:26 UTC

## Scope and evidence

The probe reads public DOM attributes and visible text only. It can read the selected recruiter ID from the selected `button[data-erp="gen"][data-gen]` and current basket drafts from `[data-unit]` / `[data-erp="qty"]`. The basket IDs and quantities describe draft inputs, not paid queue orders.

The frozen city queue renderer exposes `data-recruit-idx`, a rendered unit label, cost, and ETA. It does not render a stable queue order ID, `followGeneral`, or `rallyGeneralId`. The current selected general cannot prove intent on an already queued order because the selection can change after purchase. The probe therefore returns BLOCK whenever stable order ID or per-order intent is missing.

Frozen source tree object: `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. Pinned build files and exact source-tree snapshots are in `SHA256SUMS.txt`.

## Test evidence

Offline checks passed:

- `node --check` for `queue-public-input.cjs` and `test.cjs`.
- `node test.cjs`: six checks passed, covering four frozen build file pins, exact frozen-source bytes/template contract, selected leader plus basket draft extraction with required queue BLOCK, missing selected leader BLOCK, missing queue BLOCK, and self-contained public-DOM-only host snippet syntax.
- The host snippet output parsed as JavaScript (4,439 bytes).
- All seven pre-result artifact entries in the manifest were recomputed and matched before this result was added.

The offline DOM fixture verifies the public selector contract and expected BLOCK path. No browser or live-game run occurred.

## Host step and limitations

Host not run. After host authorization, open the pinned build in the already-running approved Chrome, make the recruitment section and a city recruitment queue visible, then follow the exact DevTools Console step in `README.md`. The expected outcome against the current template remains BLOCK until public per-order IDs and intent fields are present.

No Chrome, WSL, network, Codex host, product write, purchase, or turn action was used. This result does not verify queue persistence, save/load, or production behavior.

## Artifact pins before RESULT.md

These seven files were verified before adding this result; their bytes are unchanged:

| File | Bytes | SHA-256 |
|---|---:|---|
| `README.md` | 2916 | `5ed31222a9e32157a8593f798264ac763bb63e898cd0f908315b0c1c0de925ed` |
| `frozen-cityPanel.ts` | 659001 | `96810ea146d9064e12ba03169f1a74e09ddd6af1b1fbd3c5b99bb2055500e9c1` |
| `frozen-empireRecruitPanel.ts` | 30087 | `4d078ffbcd9acd73a9fa7b854aad8c0cc0c51c5c2faaad2da15d1e263e516e7a` |
| `frozen-recruit-general.ts` | 2770 | `c8e80367f88b21145071aed7bf599a3236068b94d8b7e9bc61c0c5eabb07e616` |
| `offline-test.log` | 856 | `ec94b6b61fddd757266ba0d2968673b2a6d0c3e00684b764c41eeae021bca4eb` |
| `queue-public-input.cjs` | 5118 | `fb5ee24382902d9c8cc39d564df48f7d01379b0235f5ee2ddd4b079311d0fdd9` |
| `test.cjs` | 6584 | `a435da38c51ac888de9a11cb8a6878e8b84c6387b91d1f9cddd0a2e3fd42d6a5` |
