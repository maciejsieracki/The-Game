# C22/MIG15/TASK05/G30/EVAL/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-04 — BLOCK

- Result UTC: 2026-12-28 19:46:17 UTC.
- Session/turn/SQLite seq: unavailable in this subagent workspace; assignment identifies input seq7862.
- Evaluated `scratch/G30-TASK05-OP-PROBE-DEFENSE-04/probe.cjs`: 24,054 bytes, SHA-256 `717f9a3dd7b503a30a5fdbb641b6149f6c14a6d0469455a080db8def3ea28571` (matches assignment).

## Assessment

The revised callback queries the actual page DOM for every matching `.civ-cs-drawer[role="dialog"] span#cname` node, and requires exactly one match before visibility or queue/leader checks. This means a hidden duplicate also blocks. The single title then must have a nonempty layout box whose bounding rectangle intersects the viewport, must not carry `aria-hidden=true`, and must have visible/displayed/nonzero-opacity computed style on itself and every ancestor. It checks the exact expected city text before it queries queue or leader selectors. This addresses the prior hidden-duplicate, opacity-zero-parent, and off-viewport gaps in the callback implementation.

The callback tests serialize the exact callback into a fresh VM realm. The requested cases—title opacity zero, parent opacity zero, a title outside the viewport, and a hidden duplicate—are individually exercised and rejected before any queue/leader selector read. A visible duplicate, absent/foreign title, CSS `visibility:hidden`, and heading-only lookalike also reject. Queue order/identity and leader identity/swap negatives still reject.

The callback's visibility predicate checks the title's own rectangle against the viewport and each ancestor's `display`, `visibility`, and opacity, but it does not calculate clipping by ancestor overflow, clip-path, or masks. Thus a rect intersecting the viewport may still be visually clipped. The offline fixture models the specific predicate inputs; it is not browser layout or a real product DOM and cannot validate CSS rendering or actual selector existence.

The contract check verifies all four frozen build file hashes/byte counts and generic public queue/leader/city-list tokens. The host runner serves the locally pinned build itself from a static server and passes the serialized callback against the rendered DOM, so that would provide exact-build DOM evidence when run. No host/browser run occurred here; there is no evidence yet that the pinned build creates the title node or that the real title is visible. Current source evidence is not substituted for runtime.

## Offline verification

- `node --check .../probe.cjs` — PASS.
- `node .../probe.cjs --callback-test` — PASS, 17 negative controls rejected. Query log confirms invalid city cases read only the city-title selector; queue and leader selectors are untouched.
- `node .../probe.cjs --contract-check` — PASS for all four frozen build pins and generic public DOM tokens. It expressly does not assert city-title string presence in the bundle or runtime title existence.
- Runtime — BLOCK / NOT RUN. No Chrome, WSL, product, or replay was used. Therefore the exact pinned-build DOM gate remains unobserved.

## Frozen build pins verified

- `index.html`: 21,656,369 bytes, `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`
- `audio-pack-1.js`: 39,803,262 bytes, `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`
- `audio-pack-2.js`: 39,999,512 bytes, `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`
- `audio-pack-3.js`: 11,556,324 bytes, `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`

Verdict: callback implementation and offline regression checks PASS for requested visibility and duplicate cases; full evaluation/runtime BLOCK because the exact pinned build's rendered DOM has not been observed. The remaining noted limit is clipped content despite an intersecting bounding rectangle.
