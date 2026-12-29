# C22/MIG15/TASK02/G43/OP/HOTSEAT-PAGE-SESSION/01 RESULT

## Result

Created an offline integration adapter that accepts a caller-owned Playwright `page`, follows the visible wizard from the startup screen, selects Greek seat 1 and Roman seat 2 as humans by visible civilization-card labels, starts the two-human game, and parks in the frozen interhuman diplomacy overlay before an offer. The exact same page is returned and is not closed.

The adapter follows headings after the configuration CTA and each step. The CTA already enters the era screen, so only one next control advances to civilization choice. It checks seat 2 is selected in the regular player grid, Grecy is unavailable as the duplicate first seat, and no AI-grid card is selected. Before opening diplomacy it requires a single full-size uncovered map canvas, visible `Tura N` text, and no visible hotseat handoff overlay. It opens only `button[data-act="interhuman"]`; the “Wyślij propozycję” control is inspected but never clicked. Explicit action guards reject map, end-turn, send, commit, accept, reject, and counterproposal selectors.

## Offline verification

- `node --check adapter.cjs`: passed.
- `node --check adapter.test.cjs`: passed.
- `node adapter.test.cjs`: `PASS_OFFLINE_NEGATIVE_TESTS`.
- Negative cases cover start readiness without a click, caller-page preservation, wrong or AI seat 2, missing seat exclusion, covered or missing map, empty or malformed turn evidence, visible hotseat overlay, and blocked map/turn/send/commit/proposal action targets.
- No Playwright browser, Chrome, host transport, host, or product action was used. No offer or game-state commit was made. This is not UI qualification.

## Frozen inputs and scope

Source review used `The-Game` frozen tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`, `gra/src` subtree `fa48f4cad9ee345819df5bf6f790a10f09df7502`, `newGameFlow.ts` blob `a525d3571bae5a39ead76a4204015fa9111f1459`, and `gra/data/e-start-params.json` blob `2186f87f102275eb2b72c2f95d6c413018fec6a7`. Relevant frozen event wiring and overlay markup were inspected in `main.ts` and the qualified original build. Exact source/build references are recorded in `input-pins.json`.

Original TASK02 input seq9144–9149 was used. Independent EVAL seq9185 and seq9217–9222 was `PASS_OFFLINE_PACKAGE_ONLY / UI UNQUALIFIED`; its caveats are covered by the map, turn, hotseat-overlay, no-send and no-commit checks above. Held defense 9234 was explicitly excluded and not used.
