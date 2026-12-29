# TASK02 public owner tab defense 04

This copy addresses EVAL 7865's default-hidden-tab objection. It preserves all earlier inputs and uses a visible public tab control before reading the owner badge.

## Host adapter path

`readHostPublicSnapshot(page, expectedCity)` finds exactly one visible `.civ-cs-drawer[role="dialog"][aria-label="Panel miasta"]` with the exact visible `#cname`. It locates exactly one visible public tab button `.civ-cs-tab[role="tab"][data-tab="miasto"]`, confirms its label is `Miasto`, and clicks it if it is not already selected. It then requires the owner badge to be uniquely present and visible before reading owner and treasury values. `validateHostPublicSnapshots()` feeds these reads into the pinned 7680 validator.

The production source initializes the selected tab to `plony`; it renders non-active panels with `hidden`, and the public tab button's click handler changes `activeDrawerTab` and rerenders the panel. The structural fixture reproduces that default and uses the public button click handler to make the Miasto panel visible. The test does not directly unhide the owner panel before the read.

## Tests

- `node --check scratch/G30-TASK02-OP-PROBE-DEFENSE-04/probe.cjs` — PASS.
- `node scratch/G30-TASK02-OP-PROBE-DEFENSE-04/probe.cjs --self-test` — PASS for source-shaped structural tree and Playwright-locator-shaped host adapter path. It observes one public tab click per before/accept/readback read and then validates balance `1,000 → 980 → 980`, owner `AI → Gracz → Gracz`.
- Expected blocks: hidden tab button, ambiguous tab button, owner still hidden after the public click, foreign city, hidden city, missing city name/owner badge, ambiguous owner, and duplicate city dialog. Wrong expected owner is rejected by the validator.
- Source and bundle pin hashes are checked. The source-to-bundle provenance and live runtime relationship are not established; no Chrome, WSL, product, or host session was used. Overall qualification remains BLOCK.

The fixture's DOM tree follows the source markup and click-state transition but is not a browser-rendered DOM. The host adapter functions are available for a future approved page object; this task did not call them against product Chrome.

Product session ID: `UNKNOWN`. Product turn ID: `UNKNOWN`.
