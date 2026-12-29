# EVAL result — C22/MIG15/TASK03/G38/EVAL/TWO-HUMAN-BOOT/01

Verdict: **FAIL (static selector gap)**. This evaluation is offline only. No Chrome/CDP endpoint, host command, game runtime, WSL, or Codex CLI was invoked; it makes no runtime PASS claim. No OP or prior evidence was edited.

## Scope and pins

Evaluated G37 seq8333–8336 from `scratch/C22-MIGRATION-20261227.sqlite`, the assigned runner bytes, `scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/two-human-boot.test.cjs`, and the built game at `scratch/host-task14-cfbe3ae0-02/index.html`.

SQLite seq8333–8336 point to the runner (10,356 bytes, SHA-256 `2c906182e83b7a05618849cc35dab76dcaa17ce6bc9486b746eccb91ffc14b2b`), test (823 bytes, `f5a246a8472c7de4b441414aa9037cebc10f9573f9cac5f1008c64e6cf1d90da`), README (1,901 bytes, `c086e65da9bfe71dc6f3b42c5f1ba0229e8f42ec9bca39528adb2268bd39eac4`), and RESULT (2,707 bytes, `fc9a72819c3f0ac1078445a9b0bc144b931ecc52a9e1cab228b2e41b08650ed4`). SQLite's recorded key, thread, bytes, and hashes agree with the files.

The built-game input has 21,656,369 bytes and SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`, matching the G37 result pin.

## Findings

- Selector agreement is partial. `.civ-newgame`, `.seat2-toggle-btn`, `.epoch-navhint`, `.hot-seat-handoff-overlay`, `.hsh-from`, `.hsh-to`, `.hsh-btn`, `.civ-ihd-overlay`, `.ihd-new-type`, and `.ihd-new-submit` all occur in the pinned build. The visible second-seat text and “Rozpocznij grę” text also occur.
- **Blocking mismatch:** `publicActiveSeat()` probes `[data-active-player]`, `.active-player-name`, `#active-player-name`, and `.civ-hud-player-name`. None occurs in the pinned build. The runner requires `initialActive` to identify seat 1 and `secondActive` to identify seat 2, so the static build gives no evidence those checks can succeed. Host runtime remains untested.
- Callback serialization: both callbacks passed to `page.evaluate` are closed arrow functions with no outer-scope captures; their bodies use `document` and local declarations only. Serialization appears valid by static inspection.
- Missing-second-human negative: pure helper tests reject one human seat and duplicate labels, which supports the configuration-level case. The runner explicitly checks the public second-human control's `.on` class after clicking. However, the supplied tests do not simulate a click that fails to switch the control, so that negative is not independently exercised.
- CDP isolation is incomplete for multiple open game tabs: `pages.find(candidate => /\/gra\//.test(candidate.url()))` chooses the first matching page without proving uniqueness. It only acts on that page, but the code does not reject ambiguity. `browser.close()` runs in `finally`; this evaluation does not establish its host-side effect for the configured CDP connection. No CDP connection was made.

## Offline checks

Executed using local Node only:

```powershell
node --test scratch/G38-TASK03-EVAL-TWO-HUMAN-BOOT-01/independent-check.test.cjs
```

Result: 7 passed, 0 failed. Checks cover build and runner pins, public selector presence, the active-seat selector mismatch, first-tab ambiguity, switch-negative coverage gap, and callback serialization. These are source/build checks, not browser behavior tests.

## Exact host command from G37 README

```powershell
$env:C22_PLAYWRIGHT_MODULE = '<absolute host-provided path to playwright-core>'
$env:C22_CDP_ENDPOINT = '<host-owned CDP endpoint>'
$env:C22_TWO_HUMAN_BOOT_OUTPUT = 'scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/host-result-<unique>.json'
node scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01/two-human-boot.cjs --host-run
```

Not run. The active-seat selector gap should be resolved and independently reevaluated before any host runtime attempt.


## Evaluation artifact pins

- independent-check.test.cjs: 3,043 bytes, SHA-256 BCDD887CFE3070D686C0ECA5456ECEE0EFDE197DFD8F0C478A8D041F5B143320.
- RESULT.md: see keyed RESULT message for final byte count and SHA-256.

