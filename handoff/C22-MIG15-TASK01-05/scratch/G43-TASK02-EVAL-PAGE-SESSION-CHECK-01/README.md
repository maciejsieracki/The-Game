# C22/MIG15/TASK02/G43/OP/HOTSEAT-PAGE-SESSION/01

Offline Playwright-page adapter for establishing two visible human seats and parking at the interhuman diplomacy overlay before an offer. The integration receives a `page` the caller already owns and returns that identical, still-open page with a report. It does not launch a browser, connect to a host, or take ownership of the page lifecycle.

## Integration

The host or other authorized caller supplies a page already displaying the frozen game’s startup screen:

```js
const { establishTwoHumanDiplomacySession } = require('./adapter.cjs');

const { page: livePage, report } = await establishTwoHumanDiplomacySession(existingPage);
if (report.status !== 'TWO_HUMAN_DIPLOMACY_PARKED_BEFORE_OFFER') {
  // Keep the page available for diagnosis; report.reason and report.diagnostics explain the block.
}
// livePage is the same page object; this adapter did not close it.
```

Run the independent startup readiness check without clicking its control with:

```js
const { page: livePage, report } = await establishTwoHumanDiplomacySession(existingPage, { startOnly: true });
```

The adapter follows visible wizard headings at each transition. The “Rozpocznij konfigurację” CTA itself enters the era screen; it clicks exactly one next control to reach civilization choice. Seat 1 is explicitly selected by the visible `.cn` label `Grecy`. The settings screen enables the second human seat, then the adapter explicitly selects `Rzymianie` from the regular player grid by visible `.cn` label and chooses visible `Blisko`. It rejects an AI-grid seat, mismatched selection, unavailable heading/control, covered map, empty or malformed turn evidence, and a visible hotseat overlay.

At the map, the adapter checks a single full-size canvas, samples its visible center region without clicking, requires visible `Tura N` evidence, and rejects `#hot-seat-handoff` / `.hot-seat-handoff-overlay`. It then clicks only the frozen toolbar control `button[data-act="interhuman"]`, checks for `.civ-ihd-overlay` and the “Dyplomacja między fotelami” heading, and confirms the new proposal button exists. It does not fill or click the proposal form. It never clicks the map, end turn, send, commit, accept, reject, or counterproposal actions, and never invokes `page.close()`.

## Offline checks

From this directory:

```powershell
node --check adapter.cjs
node --check adapter.test.cjs
node adapter.test.cjs
```

Tests use a small fake page object. They do not start Playwright, Chrome, a host transport, or the game. Cases cover separate start readiness, preservation of caller page ownership, wrong civilization, AI seat 2, incomplete human seat evidence, covered/missing map, empty/invalid turn, hotseat overlay, and blocked map/turn/send/commit/proposal action targets.

## Frozen basis and qualification

Selector review used the frozen public tree `The-Game` tree `cfbe3ae0` (`gra/src` subtree `fa48f4cad9ee345819df5bf6f790a10f09df7502`) and the exact pinned build inputs recorded by the qualified original TASK02 operator package at `scratch/G43-TASK02-OP-TWO-HUMAN-BOOT-HOST-01/artifact-pins.json` (seq9144–9149). The interhuman toolbar callback and overlay markup were checked in frozen `gra/src/main.ts` and pinned `index.html`.

This is an offline package and mocked negative-test result only. It is not a host run, browser run, UI qualification, product action, offer, or game-state commit. It does not import or rely on held follow-up defense 9234.
