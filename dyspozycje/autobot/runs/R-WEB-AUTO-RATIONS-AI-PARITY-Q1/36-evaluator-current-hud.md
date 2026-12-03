# Report 35 — static DOM selector/assertion review

- Reviewed report branch: `07e8847903b100d3ecd078966eed04a5901d3617` (`07e884790`), worktree clean.
- Product source SHA expected by runner: `2063cf0ae1e87626c52077f11bb9206df8cdee61`; runner asserts no `gra/` diff against it.
- Runner reviewed: `dyspozycje/autobot/runs/R-WEB-AUTO-RATIONS-AI-PARITY-Q1/35-dom-click-live-runner.cjs`.
- Scope: static source-to-selector check only. No Chromium/browser run, no test suite, and no repository/WIP edits.

## Verdict

The corrected runner selectors match the product DOM for the planned Spichlerz → save → OFF/diverge turn → load → ON/restore turn flow. I found no remaining selector that is statically dead. The old failed-run selector `button[data-act="end"]` is absent from the corrected runner; `.civ-bottom-bar button[data-end]` matches the actual bottom bar markup.

One assertion gap remains: opening the empire panel is checked with Playwright `visible`, but the product keeps `.civ-emp-panel` mounted while closed and moves it off-screen; `visible` does not prove the `.open` state. Add/assert `.civ-emp-panel.open` and `.civ-emp-backdrop.open` immediately after each Spichlerz HUD click (including after load), before reading/clicking the checkbox. The close path already explicitly checks removal of `.open` and is sound. This is a false-positive risk, not a dead-selector risk.

## Selector audit

| Runner target | Product DOM evidence | Assessment |
|---|---|---|
| `getByRole('button', {name:/Spichlerz/}).first()` | `hudChip6c.ts` renders actionable chips with `data-act`, `role="button"`, `tabindex="0"`; `hud.ts` gives the chip label `Spichlerz` and `act: 'spichlerz'`. | Valid. `.first()` intentionally disambiguates any duplicate matching role; helper then requires exactly one target. Click evidence logged in run reaches the span child, with bubbling to chip. |
| `getByRole('checkbox', {name:'Korzystaj z zapasów'})` | `empireDetailPanel.ts:278-279`: `<label><input type="checkbox" data-autofeed-stockpile... /> Korzystaj z zapasów</label>`. | Valid implicit label and checkbox role/name. |
| `.civ-emp-close[data-close]` | `empireDetailPanel.ts:4640` creates one close button; handler is wired at 4643. | Valid; unique per singleton panel. |
| `.civ-emp-panel`, `.civ-emp-backdrop`, `.open` checks | `empireDetailPanel.ts:4627-4645`, 4721-22, 4734-45: singleton nodes persist; open/close toggles class on both. | Selector valid. The explicit closed assertion is reliable; add symmetric open assertions as noted. |
| `.civ-bottom-bar button[data-end]` | `bottomBarHud.ts:188-189` root class; render emits `<button ... data-end>` at 260-264. | Valid and fixes old `button[data-act="end"]` dead selector. EOT state assertions independently check turn increment and progress completion. |
| `.civ-hud button[data-act="menu"]` | `hud.ts:1590-92` emits `button.b-menu[data-act="menu"]` when map chrome is active. | Valid for this in-game map setup. |
| `.civ-pause`, `.civ-pause [data-act="save|resume|load"]` | `gamePauseMenu.ts:131-35` creates `.civ-pause`; buttons emitted at 180+ with those data-act values. | Valid. Save handler leaves pause menu open; resume/load handlers close it. |
| `getByRole('dialog',{name:'Zapisz grę'/'Wczytaj grę'})` | `saveLoadDialog.ts:299-302` and 424-27 set role=dialog and exact aria-labels. | Valid. |
| `#civ-sl-name` | Save dialog creates input with `id='civ-sl-name'` at 312-15. | Valid. |
| `saveDialog.getByRole('button',{name:'Zapisz'})` | Save dialog creates button and sets text `Zapisz` at 334-39. | Valid. |
| `.civ-sl[aria-label="Zapisz grę"]` closure wait | Same save dialog root/aria-label above; `closeDialog()` removes active root. | Valid. |
| `.civ-sl-row` filtered by unique test label | Load list emits `.civ-sl-row`; `.civ-sl-row-title` contains escaped `s.label` (saveLoadDialog.ts:484-92). New page context starts fresh; generated label is unique to this run. | Valid. Row click sets `selectedId` synchronously before async rerender. |
| `loadDialog.getByRole('button').filter({hasText:/Wczytaj/})` | Load dialog creates cancel and `Wczytaj` buttons at 593-603. | Valid; only the confirm button has that text. |
| `.civ-sl[aria-label="Wczytaj grę"]` | Exact root aria-label set at 424-27. | Valid. |

## Assertion notes

- Save establishes `savedTurn = turn0 + 1`; the runner then requires a pre-load state at `savedTurn + 1`, waits for restoration to `savedTurn`, and asserts pre-load and loaded turns differ. This proves the intended one-turn rewind if load completes.
- OFF is checked immediately before the second EOT/load sequence; restored ON is read from the checkbox after opening Spichlerz.
- `pause.isVisible()` after save is supported by product behavior: save dialog is layered over pause and save does not close pause.
- The `visible` waits on `.civ-emp-panel` are insufficient by themselves because closed panel remains mounted. A click can still be programmatically dispatched to a hidden/offscreen checkbox, so add class-state checks to ensure the UI path actually opened.
- Run log is from the earlier failed attempt and records the stale `button[data-act="end"]`; it does not execute the corrected selector. It cannot validate the final runner. No static source mismatch found for the corrected selector.

## Test / blockage status

- Static checks: source grep/read plus exact selector-to-markup comparison.
- Runtime/browser tests: not run per instruction (Chromium prohibited).
- Blocker: none for selector validity. Assertion gap above should be fixed before claiming the next live run proves visible-panel interaction.
