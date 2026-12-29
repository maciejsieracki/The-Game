# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-02 — BLOCK

- Result UTC: 2026-12-28 19:17:05 UTC.
- Input evaluation: EVAL seq 7756 as given in the assignment. This execution's SQLite seq, session ID, and turn ID are UNKNOWN in this subagent workspace.
- Active-city correction: query `.civ-cs-drawer[role="dialog"] span#cname`, matching the public city drawer title emitted by `The-Game/gra-robocza/srcKopiaMaster/ui/cityPanel.ts` as `<span id="cname">${city.name}</span>`. The previous heading-only selector was removed.
- Faithful callback fixture: drawer dialog → header → `span#cname`; the exact page callback runs in a fresh VM realm. It accepts correct city A/B fixture panels and rejects missing title, two matching titles, a wrong `span#cname` value, and heading-only lookalikes.
- Preserved safeguards: empty queue label, duplicate queue identity, ambiguous leader identity, missing selected leader, swapped city expectations, swapped queue order, and swapped leader checks all still reject.
- Runtime: `BLOCK / NOT RUN` by task scope. No Chrome, WSL, Codex subprocess, or product gameplay command was run. There is no host command result because host execution was prohibited for this defense.

## Commands

- `node --check scratch/G30-TASK05-OP-PROBE-DEFENSE-02/probe.cjs` — PASS.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-02/probe.cjs --callback-test` — PASS; 11 negative controls rejected.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-02/probe.cjs --contract-check` — PASS; four pinned build files, public DOM tokens, and source city-title markup verified.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-02/probe.cjs --host-run` — NOT RUN; excluded by task scope.

## Source and build pins

- `The-Game/gra-robocza/srcKopiaMaster/ui/cityPanel.ts`: 320,813 bytes, SHA-256 `798c3a3031344220cb8131438bcf3e2877e7c82a4e9f63b637867569b61b6eab`.
- Frozen build `index.html`: 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- Frozen build `audio-pack-1.js`: 39,803,262 bytes, SHA-256 `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`.
- Frozen build `audio-pack-2.js`: 39,999,512 bytes, SHA-256 `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`.
- Frozen build `audio-pack-3.js`: 11,556,324 bytes, SHA-256 `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`.

## Limits

Static source and synthetic DOM tests establish the selector/validator behavior only. They do not prove that the rendered product DOM contains exactly one visible title or that city A→B→A works in runtime.
