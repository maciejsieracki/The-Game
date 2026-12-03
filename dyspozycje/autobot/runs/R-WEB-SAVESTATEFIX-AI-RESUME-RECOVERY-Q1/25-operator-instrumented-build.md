Savestatefix test 24 runtime preparation (2026-12-03 UTC)

Source work: /dev/shm/civ-savestate-work/gra, checked against pinned source commit 1a2c5e1ee25a26c7da6dd485b8b7bd6f86382f09.
Overlay: complete gra tree and parent docs/ copied into /dev/shm/savestatefix-test24; only scratch gra/src/main.ts and gra/src/ui/preBattle.ts received instrumentation.patch. Product checkout and branch were not edited.

Build: npm run build PASS, Vite 5.4.21; output is test-only. Chromium/browser was not launched.
Synthetic contract: node test-false-pass.cjs PASS (4/4: accepted pair, regression classification, missing build identity rejection, missing trusted Save callback rejection).
Syntax: node --check natural-resume-runner.cjs, validate-repro-v2.cjs, test-false-pass.cjs all PASS.

Runtime bundle: /dev/shm/savestatefix-test24/gra/dist/index.html plus audio-pack-1.js, audio-pack-2.js, audio-pack-3.js and savestatefix-instrumentation-manifest.json.
Ready-to-run command (not executed): node /dev/shm/savestatefix-test24/natural-resume-runner.cjs --dist /dev/shm/savestatefix-test24/gra/dist --source-commit 1a2c5e1ee25a26c7da6dd485b8b7bd6f86382f09 --out /dev/shm/savestatefix-test24/captures

SHA-256:
451a77c21dabe67694b1a642f6ec2f2f06f524b2170b4406bd6768faf35ce4a8  /dev/shm/savestatefix-test24/instrumentation.patch
5eaddb47ce47adf2d7e1231d516145f4d9e0abc98a1652776d7f36f3671df708  /dev/shm/savestatefix-test24/instrumentation-manifest.json
829974c13e5d67b37667fc2642d48292042ad77c532a931ea7fa52df30fa21f7  /dev/shm/savestatefix-test24/natural-resume-runner.cjs
42e85593368a4a31f8bd1c6013c009128e2f07c4f78ac8b8a1d667bfefbbdcfd  /dev/shm/savestatefix-test24/gra/dist/index.html
98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d  /dev/shm/savestatefix-test24/gra/dist/audio-pack-1.js
9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0  /dev/shm/savestatefix-test24/gra/dist/audio-pack-2.js
68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb  /dev/shm/savestatefix-test24/gra/dist/audio-pack-3.js
5eaddb47ce47adf2d7e1231d516145f4d9e0abc98a1652776d7f36f3671df708  /dev/shm/savestatefix-test24/gra/dist/savestatefix-instrumentation-manifest.json
