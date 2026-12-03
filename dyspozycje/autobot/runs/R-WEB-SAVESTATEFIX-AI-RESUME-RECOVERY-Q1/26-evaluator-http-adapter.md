# SAVESTATEFIX HTTP getter adapter audit

Date: 2026-12-03 UTC

## Revision / source pin

- GitHub `refs/heads/codex/civ-savestate-followup` from `git ls-remote https://github.com/maciejsieracki/The-Game.git`: `0efe3dc0cbdd48fa3f5fdc307b2a023b35806147`.
- The local bare repo's HEAD is later (`c90908b6d1ef4b5832cd270ce58ae85bf91c4c60`); this audit uses the requested remote commit `0efe3dc...`.
- Instrumentation pins production source commit `1a2c5e1ee25a26c7da6dd485b8b7bd6f86382f09`. Production `gra/src/main.ts` SHA-256 is `1550ffd996a1b8368043ca0cca993b517477bdec35c0ea64705c6355bc937c76`; `gra/src/ui/preBattle.ts` is `f54cfca3f755e0431196da3df47b1b792aea1f88ba9bf9f1d87098ab2a1a7d53`. These match the manifest's base-source hashes. The instrumented hashes also match the manifest: main `8cce713024806dc2402015db5d4b503581f311e7f61b9252d1e419adf69b12e5`, preBattle `46ec5b5437dc3ddf71cddb43ef9cc425ded2e9cb66feadc776cb37b91b139602`.
- Prepared HTTP runner SHA-256: `2260626f7da26e12b7cb5c57cc48b207a002aac4f90bafcaaca179866dba22b2`. Manifest SHA-256 `8f287eafcd92c76c1ce7612919be887dcc526d46ebf1281065809dc8c75e29dc`; validator SHA-256 `9365331439df1c5e1cbdbd7615c11b230de4040c407b7f94b3d5160e81dbbeaa`.

## Getter and fixture source audit

`gra/src/game/civ-test-hooks.ts` defines the production `window.__civTest` API. It has no `getUnits()`, `getCities()`, or `hexesWithin()` API. Its typed available hooks include `around(q,r,radius,onlyInteresting?)`, `setWar(a,b)`, and `addUnit(ownerId,q,r,civilian?,typeId?)`. `around()` returns coordinates/layer records. `setWar()` sets the test fixture pair's relation to `wojna`; `addUnit()` clones a unit template (or a specified type), returns an ID, and syncs rendering.

The production `window.__detHarness.full()` (only under `?civTest=1`) returns a JSON string with the exact shape `{units, cities}`. Therefore the prepared runner's read `JSON.parse(window.__detHarness.full())`, followed by `units.find(ownerId===0)`, `cities.find(ownerId>0)`, and neighbor enumeration through `__civTest.around()` matches the pinned source contract. Its mutations use only the existing `setWar` and `addUnit` setup hooks; natural turn progression uses `__eraTestDebug.endTurn()`. It does not write `aiCmdResume` or battle state. Fixture reads should be gated by an explicit wait for a player unit and AI city in that full snapshot; the prepared script currently waits for `__aiTradeWiringTestDebug.foundFirstCity()`, which only proves/founds the human's first city and does not itself prove an AI city and player unit are available.

## Real save/load callback audit

The production incoming-AI-to-player prebattle path calls `showPreBattle(..., { onSave: () => doQuickSave(false) })`. `preBattle.ts` handles the real Save button and calls that callback. `doQuickSave(false)` persists to the real autosave slot through `persistSaveToSlot()` and `saveToLocal()`; the instrumented success event is emitted only after the production persistence result is successful. The observer also records the Save DOM listener, and the runner's trusted click observer is attached before page code.

After reload, the runner's intended production flow opens the actual “Wczytaj grę” UI, selects the autosave row, and confirms “Wczytaj”. The corresponding production `loadGameFromSlot()` restores the save and emits `production-load-success` on successful completion. This is a sound callback path statically, but no runtime trace reaches any of these callbacks in the saved attempts.

## Runtime evidence and qualification

The test-24 history records: (1) file URL blocked by Chromium `ERR_BLOCKED_BY_ADMINISTRATOR`; (2) HTTP served the app but fixture setup failed because `__civTest.getUnits` is not callable; (3) the final captured attempt exited 1 at fixture setup with `TypeError: Cannot read properties of undefined (reading 'find')`. No capture JSON, control/roundtrip pair, AI phase, prebattle, save, or load witness exists. These attempts are unqualified; underlying AI resume behavior is unknown.

Critically, `captures-final/paired-runtime.status` and `.log` timestamp to 00:47:09Z, while the prepared HTTP runner file timestamp is 00:48:52Z. The final log records only `natural-resume-runner.cjs:31:26`, not the runner SHA or manifest digest. The test-24 report says the getter-adapted runner using `__detHarness.full()` + `__civTest.around()` was “prepared, not executed.” Although the 0efe commit contains both the final log and the prepared runner SHA `2260626f...`, that shared commit does not prove the log came from that later runner. Thus the runner SHA for `captures-final` is **unknown**; do not attribute that `.find` failure to the prepared SHA-226 adapter. That adapter has no demonstrated runtime result.

No Chromium was started for this audit. No product source, WIP, branch, or remote was changed.

## Checks

- `node --check` passed for the prepared HTTP runner, validator, and prior false-pass fixture test.
- Existing test-24 preparation report records `npm run build` PASS and false-pass contract test PASS (4/4: accepted pair, regression classification, missing build identity rejection, missing trusted Save callback rejection). These are preparation/validator checks, not a paired runtime qualification.
- Validator qualification gates remain pinned. No control/roundtrip output exists, so classification must stay `UNQUALIFIED_ATTEMPT` / substantive result `UNKNOWN`.
