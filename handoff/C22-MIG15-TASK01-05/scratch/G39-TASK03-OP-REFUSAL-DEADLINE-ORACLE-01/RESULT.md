# G39 TASK03 — refusal and deadline oracle

**Key:** `C22/MIG15/TASK03/G39/OP/REFUSAL-DEADLINE-ORACLE/01`

**Verdict:** `OFFLINE_PASS` for the local oracle logic and negative cases. Host runtime status: `NOT RUN`; this is not a game or product PASS.

## What the stage does

The module consumes only visible diplomacy UI on a host-supplied, already-open Playwright page. It binds a single incoming offer by exact visible `data-negot-id`, exact visible counterparty name, public turn, and deadline text. It blocks when multiple incoming offers exist because the product's visible `Odrzuć` control rejects the entire package.

For refusal it clicks that public control and rereads the visible UI. `OBSERVED` requires the exact offer to disappear while the public turn and visible war text remain unchanged. For expiry, the host captures public UI just before and after a real one-turn UI advance; `compareExpiry` requires exactly one turn advance, the same recipient, unchanged war text, and disappearance of the offer. The oracle does not advance turns and does not infer expiry from wall-clock delay.

## Offline checks

`node refusal-deadline-oracle.cjs --offline-test` completed successfully: synthetic refusal and one-boundary expiry accepted; wrong offer turn, wrong recipient, collective multi-offer case, changed war text, changed turn, still-present offer, incorrect expiry turn, and changed war text across expiry all blocked. No browser was used.

## Source contract inspected

Frozen build: `scratch/host-task14-cfbe3ae0-02/index.html`, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` (matches the G37 host capture manifest). Source reviewed in `The-Game/gra/src/ui/diplomacyAudience.ts`: incoming rows expose `.da-negot.incoming[data-negot-id]`, deadline metadata `.da-meta`, collective rejection button `[data-negot-act="reject-package"]`, and its callback is `onRejectNegotiationPackage`. This confirms that a single-offer gate is necessary to bind a refusal to one offer.

## Limitations

The public visible turn and war text are deliberately fail-closed; if the host page does not display text matching the current `Tura N` format or a war/peace label in the counterparty card, the oracle blocks. Expiry is only an observation across a host-operated turn boundary; this adapter does not prove internal expiry bookkeeping. Host execution, actual offer creation, real refusal, and real expiry remain unverified. G37 boot FAIL 8394 was not touched or reproduced. P8 remains HOLD; STOP workflow remains.

## Artifact pins

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `refusal-deadline-oracle.cjs` | 9780 | `ee1b7fcc16ea51e9cae2d4996061988a9f4d70cac75a109146a6679e6ecfbd40` |
| `HOST.md` | 1894 | `f28daaee3c4294078ac769297565379747240e5456acf77d59bcf9fb201ec945` |
