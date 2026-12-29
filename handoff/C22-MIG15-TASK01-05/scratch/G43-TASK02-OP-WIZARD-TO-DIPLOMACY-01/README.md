# C22/MIG15/TASK02/G43/OP/WIZARD-TO-DIPLOMACY/01

## Use an existing page

`existing-page.cjs` exports `guideExistingPageToDiplomacy(existingPage, options)`. The caller must pass a page it already owns and has open at the game startup screen. The module does not launch or connect a browser, close the page, or manage its context.

```js
const { guideExistingPageToDiplomacy } = require('./existing-page.cjs');

const { page: livePage, report } = await guideExistingPageToDiplomacy(existingPage);
if (report.status !== 'TWO_HUMAN_DIPLOMACY_OPEN_BEFORE_OFFER') {
  // Keep the caller-owned page open. Check report.reason and report.lastObservedPhase.
}
```

Each wizard action first resolves one visible, enabled control, performs a Playwright `click({ trial: true })` hit test, then clicks that control. Visible headings govern each wizard transition. The start CTA itself opens the era step, so the module clicks only one next control to reach civilization choice. It chooses `Grecy` and `Rzymianie` by visible labels in the non-AI card grid, enables the human hotseat seat, picks `Blisko`, and checks that seat 1 is excluded and no AI card is selected.

After starting the game, it waits up to 120 seconds by default for the frozen generation overlay to disappear. It requires exactly one uncovered full-size canvas and visible `Tura N` text to remain stable for 750 ms. It samples three map points with read-only `elementFromPoint` checks and never clicks the map. A loading timeout, foreign modal/overlay, handoff overlay, covered canvas, absent canvas, or empty turn blocks with the last observed phase in the report.

The module then hit-tests and opens only `button[data-act="interhuman"]`, confirms the “Dyplomacja między fotelami” view, and performs a **trial-only** hit test on `.ihd-new-submit`. It never actually clicks the offer control and leaves `offerClicked` false.

## Offline wrapper tests

From this directory:

```powershell
node --check existing-page.cjs
node --check existing-page.test.cjs
node existing-page.test.cjs
node verify-frozen-source.cjs
```

The fake-page tests cover the complete wizard-to-diplomacy flow, action hit tests, a failed hit test blocking a click, AI seat 2, generation timeout, covered map, empty turn, foreign/handoff overlays, disabled offer control, same-page return, and no offer/map click. No Playwright browser, Chrome, host, or user save is used by these commands.

## Frozen source

Inputs are read from the clean Git tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. `verify-frozen-source.cjs` hashes raw `git cat-file` blob bytes and writes `source-verification.json`. The checked `gra/src/main.ts` blob SHA-256 is `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`.

Provenance caveat preserved: an earlier input-pins file claimed `mainTsSha256` `b7c6aef55c8afa97aa6499326e5851c4ba074ecd517baa8bf3353150222ada78`. It does not match the clean frozen blob hash above. No line-ending normalization is used here. The module relies on the verified raw source, and this caveat remains unresolved.
