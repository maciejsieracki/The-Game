# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-04 — BLOCK

- Result UTC: 2026-12-28 19:41:52 UTC.
- Input evaluation seq 7836 per assignment; the prior OP input is seq 7829 per EVAL. This execution's SQLite seq, session ID, and turn ID are UNKNOWN in this subagent workspace.
- Visibility gate: the exact serialized callback first queries the pinned build's rendered public DOM for all `.civ-cs-drawer[role="dialog"] span#cname` nodes. It blocks on zero or multiple nodes, including a hidden duplicate. It requires the sole node to have a layout box intersecting the viewport and to remain visible across its ancestor chain: no `aria-hidden`, `display:none`, hidden visibility, or opacity `0`. It then checks a nonempty exact expected city label before any queue or leader selector is read.
- Negative callback controls: PASS, 17 rejected cases, including city title outside the viewport, opacity `0` on the title, opacity `0` on a parent, visible duplicate and hidden duplicate. All invalid city cases verified that only the city-title selector was read; queue/leader measurement did not start.
- Earlier safeguards: empty/ambiguous queue labels, ambiguous/missing leader, missing selected leader, wrong city, queue-order swap and city/leader swaps remain rejected.
- Contract: PASS for four build byte/SHA pins and public queue/leader/city-list tokens. No title source or bundle literal is used to infer runtime DOM presence.
- Runtime: BLOCK / NOT OBSERVED. This task forbids Chrome, WSL, Codex subprocess, and product runtime. Host lock, CDP endpoint, and fixture values were also absent. Thus no actual visible `span#cname` observation on the pinned build exists; no runtime PASS is claimed.

## Commands

- `node --check scratch/G30-TASK05-OP-PROBE-DEFENSE-04/probe.cjs` — PASS.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-04/probe.cjs --callback-test` — PASS; 17 negative controls rejected.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-04/probe.cjs --contract-check` — PASS; pinned build files and public queue/leader/city-list tokens verified.
- Host command `node scratch\G30-TASK05-OP-PROBE-DEFENSE-04\probe.cjs --host-run` — NOT RUN by task scope; actual DOM observation remains BLOCK.

## Artifact identity

Hashes and byte counts are reported in the keyed completion message. Build pin results:

- `index.html`: 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- `audio-pack-1.js`: 39,803,262 bytes, SHA-256 `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`.
- `audio-pack-2.js`: 39,999,512 bytes, SHA-256 `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`.
- `audio-pack-3.js`: 11,556,324 bytes, SHA-256 `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`.
