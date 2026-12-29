# C22/MIG15/TASK05/G30/EVAL/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-03 — BLOCK

- Result UTC: 2026-12-28 19:36:44 UTC.
- Session/turn/SQLite seq: unavailable in this subagent workspace; assignment identifies input seq7829.
- Evaluated input: `scratch/G30-TASK05-OP-PROBE-DEFENSE-03/probe.cjs`, 22,549 bytes, SHA-256 `5a72f17abdd6d3e4d5cbda9dfb8e7e50ebb89596cacf482a73cb648faecc95ef` (matches assigned pin).

## Findings

The callback does gate measurement on the rendered drawer title. It queries `.civ-cs-drawer[role="dialog"] span#cname`, filters visible elements, requires exactly one nonempty title, and requires exact equality with the expected city before reading either queue rows or leader buttons. A missing, foreign, CSS-hidden, or multiple visible title blocks in the exercised cases. Queue row and selected leader identity/order checks remain in the callback and are exercised offline.

The city gate has a meaningful gap in its visibility predicate: it checks the element's own client rect, `aria-hidden` on that element, and computed `visibility`/`display` on that element. It does not check computed opacity or whether the title is in the viewport. The fixture labels one case “CSS-hidden” but models `display:none`/`visibility:hidden`; it does not exercise opacity zero or offscreen geometry. Also, the callback filters hidden matches before counting: a visible matching title plus an additional hidden duplicate is accepted. If “ambiguous” is intended to mean duplicate DOM identity regardless of visibility, that case is not rejected; if it means multiple visible titles, behavior matches that narrower rule.

The exact frozen build file pins all verify. However, the contract check's title-shape evidence is from the current `The-Game/gra` source tree, currently at `0168941e3d084207402bd8fc4c21457764b3f703` and source SHA-256 `1d7aea797ed80ad4746db20e5715f40478fbf4b4223a2d671b8cef6d02878e2f`. The script does not pin or establish that this source revision produced the pinned build. It deliberately omits title-token presence from the bundle checks. Therefore current-source markup is not sufficient evidence that the pinned bundle renders this selector. Runtime DOM observation would answer that question, but was not run and is prohibited in this assignment. Exact-build compatibility of the title gate remains unproven.

## Offline verification

- `node --check .../probe.cjs` — PASS (syntax).
- `node .../probe.cjs --callback-test` — PASS. Serialized callback runs in a fresh VM realm with zero closure dependencies. Thirteen negative controls reject, including missing/foreign/hidden/CSS-hidden/ambiguous title, title mismatch before queue/leader reads, queue order and identity failures, and leader identity failures. The tests use synthetic DOM fixtures, not a browser or product.
- `node .../probe.cjs --contract-check` — PASS. Confirms all four frozen build hashes/byte counts, generic public queue/general/city-list tokens, and current-source title template. It does not prove title markup in the pinned build or rendered title availability.
- Host runtime — NOT RUN / BLOCK. No approved Chrome/CDP runtime or real A/B fixture was used. No live city transition, rendered title uniqueness, or pinned-build DOM evidence is claimed.

## Frozen build pins verified

- `index.html`: 21,656,369 bytes, `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`
- `audio-pack-1.js`: 39,803,262 bytes, `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`
- `audio-pack-2.js`: 39,999,512 bytes, `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`
- `audio-pack-3.js`: 11,556,324 bytes, `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`

Verdict is BLOCK for exact pinned-build city-title compatibility and runtime. Offline callback logic and its exercised missing/foreign/hidden/visible-duplicate negatives pass. A source tree hash and generic build pins do not bridge current source to generated build output; no product PASS is justified.
