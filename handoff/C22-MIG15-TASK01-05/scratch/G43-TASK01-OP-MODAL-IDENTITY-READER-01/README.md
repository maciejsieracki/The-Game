# C22/MIG15/TASK01/G43/OP/MODAL-IDENTITY-READER/01

## Scope and verdict

Offline-only, read-only Playwright adapter for inspecting an already-open decision window. It does not navigate, open a window, click, dispatch, or inspect app globals. Contract check against the pinned frozen build returns **BLOCK_STABLE_MODAL_ID_ABSENT**. No real browser or host session was used.

The frozen inbox row template `$Tt(n)` renders `data-inbox-id` and `data-inbox-open` from the row's `n.id`. The decision-window template `t8t(n,e,a,t)` creates `.civ-dip-pend` and renders only `n.title` and `n.detail` in its heading and paragraph. It does not carry the inbox ID, a turn key, or a separately structured amount field. The detail can show an amount as text, but that text is not an identity key. A modal cannot therefore be bound to the selected inbox row from visible DOM evidence in this build. The reader fails closed when the modal ID is absent.

## Offline checks

From the migration root:

```powershell
node scratch/G43-TASK01-OP-MODAL-IDENTITY-READER-01/modal-identity-reader.cjs --contract-check
node scratch/G43-TASK01-OP-MODAL-IDENTITY-READER-01/negative-tests.cjs
node --check scratch/G43-TASK01-OP-MODAL-IDENTITY-READER-01/modal-identity-reader.cjs
node --check scratch/G43-TASK01-OP-MODAL-IDENTITY-READER-01/negative-tests.cjs
```

The negative suite checks the real frozen template shape, absent modal ID, player substitution, amount/detail substitution, wrong ID, duplicate page/row, and ambiguous turn. It has a positive validator control showing what complete, explicitly ID-linked visible evidence would require; that control is not evidence that the frozen template supports it.

## Approved-host integration instructions

Only a separate approved host wrapper may supply a Playwright `browser` object already attached to the intended session. Keep the existing browser and page open. Do not call `goto`, reload, click, dispatch, evaluate app globals, or close the browser. Confirm `VISIBLE_TURN_SELECTOR` and `VISIBLE_PLAYER_SELECTOR` against visible page elements before use; each must yield exactly one visible value. If either is missing or ambiguous, the result must remain BLOCK.

Call the exported reader from that wrapper:

```js
const reader = require('./scratch/G43-TASK01-OP-MODAL-IDENTITY-READER-01/modal-identity-reader.cjs');
const result = await reader.inspectAlreadyOpenPages({
  browser, // existing Playwright browser supplied by the approved wrapper
  selectedInboxId, // exact ID read from the visible selected row's data-inbox-id
  turnSelector: VISIBLE_TURN_SELECTOR,
  playerSelector: VISIBLE_PLAYER_SELECTOR,
});
```

The adapter only queries visible DOM, page URL/title, the selected row ID, modal ID, visible player labels, visible turn, and row/modal text. Under the pinned template, the modal ID check returns BLOCK before any text comparison can qualify the item. Do not treat matching player or amount text as a substitute for the missing ID.

## Frozen input pin

| Input | Bytes | SHA-256 |
|---|---:|---|
| `scratch/host-task14-cfbe3ae0-02/index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |

This is the supplied cfbe3ae0 frozen build artifact. No HEAD source was used.
