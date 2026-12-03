SAVESTATEFIX test 24 paired runtime handoff (2026-12-03 UTC)

Outcome: UNQUALIFIED ATTEMPTS; no control.json or roundtrip.json was produced, so no paired verdict is claimed.

Attempt 1: original file:// runner was blocked before app load with Chromium ERR_BLOCKED_BY_ADMINISTRATOR. Status/log: captures/paired-runtime.status and captures/paired-runtime.log.
Attempt 2: HTTP fallback served the bundle (index HTTP 200) and loaded the app, but stopped in fixture setup: getUnits was not a callable API. Status/log: http-fallback/captures/paired-runtime.status and paired-runtime.log.
Attempt 3: array-style read was also incompatible; the pinned __civTest API does not expose getUnits/getCities/hexesWithin. It stopped before calling endTurn; no AI phase or capture occurred. Status/log: http-fallback/captures-final/paired-runtime.status and paired-runtime.log.

Prepared adapter, not executed: HTTP localhost transport plus runner setup now reads units/cities from the existing read-only __detHarness.full() snapshot and adjacent hexes from __civTest.around(). The test still uses only existing __civTest.setWar/addUnit/endTurn fixture setup and never writes aiCmdResume or battle state. HTTP adapter changes only transport/resource hashing and these reads; validator qualification gates are unchanged, with exact manifest digest repinned.
Source interface verified statically: civ-test-hooks.ts defines around/addUnit/setWar/endTurn; main.ts exposes __detHarness.full() as JSON.stringify({units,cities}).

No Chromium process or HTTP server is left running. Product source, branch and remote were not modified.

Adapter SHA-256:
2260626f7da26e12b7cb5c57cc48b207a002aac4f90bafcaaca179866dba22b2  /dev/shm/savestatefix-test24/http-fallback/natural-resume-runner.cjs
8f287eafcd92c76c1ce7612919be887dcc526d46ebf1281065809dc8c75e29dc  /dev/shm/savestatefix-test24/http-fallback/instrumentation-manifest.json
9365331439df1c5e1cbdbd7615c11b230de4040c407b7f94b3d5160e81dbbeaa  /dev/shm/savestatefix-test24/http-fallback/validate-repro-v2.cjs

Bundle SHA-256:
42e85593368a4a31f8bd1c6013c009128e2f07c4f78ac8b8a1d667bfefbbdcfd  /dev/shm/savestatefix-test24/gra/dist/index.html
98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d  /dev/shm/savestatefix-test24/gra/dist/audio-pack-1.js
9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0  /dev/shm/savestatefix-test24/gra/dist/audio-pack-2.js
68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb  /dev/shm/savestatefix-test24/gra/dist/audio-pack-3.js
