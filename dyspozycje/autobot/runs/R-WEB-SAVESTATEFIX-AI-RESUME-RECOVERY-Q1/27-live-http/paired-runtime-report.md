# SAVESTATEFIX test24 live attempt 26

Date: 2026-12-03 UTC
Remote evaluator commit: `24a8d93e53cf5d940b2c1fd2736ea967c74c394f` (report 26)
Pinned source commit: `1a2c5e1ee25a26c7da6dd485b8b7bd6f86382f09`

## Result

`UNQUALIFIED_ATTEMPT`; no control/roundtrip pair or capture JSON was produced. One live runner invocation reached the app over `http://127.0.0.1:18765/index.html` in system `/usr/bin/chromium`, seed 4242, then exited 1 during fixture setup before calling `endTurn()`. Exact error:

```
page.evaluate: Error: fixture lacks player unit/AI city
  at one (/dev/shm/savestatefix-test24/http-fallback/natural-resume-runner.cjs:31:26)
```

The runner's condition is `if (!def || !enemy) throw ...`, where `def` is the first `units.find(ownerId === 0)` and `enemy` is first `cities.find(ownerId > 0)` from `JSON.parse(__detHarness.full())`. Therefore this log cannot distinguish whether the player unit was missing, the AI city was missing, or both. The two observations are separate predicates in the runner but were collapsed into one error; neither counts nor snapshot were persisted. No AI turn, attack, prebattle, UI save/load, or trace comparison occurred. This is a fixture/setup failure, not evidence about save-state behavior.

## Static checks

- Getter path matches the pinned source API: `__detHarness.full()` returns the `{units,cities}` snapshot; neighbor enumeration uses `__civTest.around()`. Legacy `getUnits`, `getCities`, and `hexesWithin` calls are absent.
- Fixture mutations are `setWar()` and `addUnit()`; `endTurn()` is called only after the fixture is found. Runner text contains no assignment to `aiCmdResume` or `battleState`.
- `node --check` passed for runner and validator.
- Evaluation 26's caveat remains material: the runner waits only for `foundFirstCity()` before reading the fixture, which does not establish that both required records exist.

## Runtime setup and evidence

- Chromium executable: `/usr/bin/chromium` (`CHROME_PATH` set); local HTTP server served the test dist (index response 200, 15,059,659 bytes).
- `TMPDIR=/dev/shm/savestatefix-test24/tmp`. Playwright launched an ephemeral profile under this directory; this attempt ended before a second browser/profile for roundtrip could start.
- At preflight: 5.7 GiB RAM available, 1.8 GiB `/dev/shm` available. Existing PID 11548/profile was not touched.
- Test-only dist manifest was synchronized from the pinned HTTP-fallback manifest because the copied `gra/dist` originally carried runner SHA `829974...` while this runner is `226062...`. No product source or bundled JS was modified.
- Runtime log: `runner.log` in this directory. No control/roundtrip JSON exists; validator was not run against absent captures.

## Smallest fixture correction for a future cycle

Before fixture mutation, wait for and record the two predicates independently: a player unit (`units.some(ownerId === 0)`) and an AI city (`cities.some(ownerId > 0)`). Persist the counts/first matching IDs and fail with a distinct reason for each missing predicate. Only proceed to `setWar`/`addUnit` after both are present. This keeps the setup on the existing fixture APIs and does not write `aiCmdResume` or battle state.

## SHA-256

- runner `natural-resume-runner.cjs`: `2260626f7da26e12b7cb5c57cc48b207a002aac4f90bafcaaca179866dba22b2`
- instrumentation manifest: `8f287eafcd92c76c1ce7612919be887dcc526d46ebf1281065809dc8c75e29dc`
- validator `validate-repro-v2.cjs`: `9365331439df1c5e1cbdbd7615c11b230de4040c407b7f94b3d5160e81dbbeaa`
- loaded test bundle `index.html`: `42e85593368a4a31f8bd1c6013c009128e2f07c4f78ac8b8a1d667bfefbbdcfd`
- `audio-pack-1.js`: `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`
- `audio-pack-2.js`: `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e`
- `audio-pack-3.js`: `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`
- copied manifest in test dist: `8f287eafcd92c76c1ce7612919be887dcc526d46ebf1281065809dc8c75e29dc`

No product changes or push.
