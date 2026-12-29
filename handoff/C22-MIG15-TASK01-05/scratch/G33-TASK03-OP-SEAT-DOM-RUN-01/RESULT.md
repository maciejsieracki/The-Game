# RESULT — TASK03 SEAT-DOM-RUN

Key: `C22/MIG15/TASK03/G33/OP/SEAT-DOM-RUN/01`
Status: `RESULT_OFFLINE`; launcher prepared. Host run was not performed.

## Evidence and selectors

`G30-host-ui-14.json` contains the captured creator's second-seat heading and checked “add second player” state, plus the production entry `data-sp-open="prod-empty-city0"` and its `Produkcja: Ateny` text. The copied G30 UI14 flow clicks `.civ-newgame .civ-grid .card:not(.disabled)` for the first civilization and then the “add second player” toggle. The recovered `newGameFlow.ts` source renders each selected civilization with `.card.sel` and `.cn`, and renders the second-seat heading “Fotel 2 — Drugi Gracz”. The launcher uses these DOM selectors to capture the first and second selected civilization labels, then requires exactly two distinct identities.

After city founding, the launcher requires exactly one `button[data-sp-open^="prod-empty-city"]`, reads the city from its `Produkcja:` text, opens that city, selects the Palace build control, and checks that the post-production DOM still contains the city, `Pałac`, and `Zebrana Praca`.

## Offline checks

- `node offline-test.cjs`: PASS. Accepts two distinct players; rejects one player and duplicate identities; requires a production city label.
- `node --check` on the launcher, contract, and test files: PASS.
- Launcher was not executed. No Chrome, WSL, Codex, POST, or live test was used. This result proves offline contract behavior only, not host DOM compatibility or runtime behavior.

## Artifacts

- `seat-dom-run.cjs` — 7,241 bytes — SHA-256 `CB8F67D3FACC18864349AB6AF1B7BB3717FDAE4ED1CF58A4E31EA1CD16175837`
- `seat-dom-contract.cjs` — 1,046 bytes — SHA-256 `DC539A9F166F8802C9BA9726CD93D26AB48025E0E28B5421D9DA223D944B9EA6`
- `offline-test.cjs` — 710 bytes — SHA-256 `6E482926E5C345D946EBD9419D759578133109D1CFF643030993076B47852047`

Source input references: `scratch/G30-host-ui-14.cjs`, `scratch/G30-host-ui-14.json`, and `audit-civ6/c22/restart/seat3/recovered-r2/gra/src/ui/newGameFlow.ts`.

