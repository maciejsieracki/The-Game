# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-03 — BLOCK

- Result UTC: 2026-12-28 19:33:41 UTC.
- Input evaluation seq 7796 per assignment. This execution's SQLite seq, session ID, and turn ID are UNKNOWN in this subagent workspace.
- City measurement gate: the exact page callback first reads the actual rendered `.civ-cs-drawer[role="dialog"] span#cname` element, requires exactly one visible title, and requires exact equality with the expected city. Only after these checks does it query queue rows and leader buttons.
- Bundle rule: the contract does not search for a `span#cname` literal in the pinned bundle. Absence of such a source string is not treated as absence from runtime DOM. The current source path is checked for its title template; only a host DOM callback can prove a rendered element exists.
- Offline tests: syntax PASS; contract PASS; exact callback serialization PASS with 13 negative controls. Missing, foreign, hidden, CSS-hidden, ambiguous, and heading-only title cases all reject before queue/leader selectors run. Previous queue/leader identity and swap safeguards remain passing.
- Runtime: BLOCK / NOT RUN. The approved host lock, CDP endpoint, and fixture variables are all absent in this environment. No Chrome, WSL, Codex subprocess, or product gameplay was used.

## Commands

- `node --check scratch/G30-TASK05-OP-PROBE-DEFENSE-03/probe.cjs` — PASS.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-03/probe.cjs --callback-test` — PASS; 13 negative controls rejected.
- `node scratch/G30-TASK05-OP-PROBE-DEFENSE-03/probe.cjs --contract-check` — PASS; build pins, public DOM tokens, and current source title template verified.
- Host command `node scratch\G30-TASK05-OP-PROBE-DEFENSE-03\probe.cjs --host-run` — NOT RUN; host lock, CDP endpoint, and A/B fixture variables were unavailable.

## Source and build pins

- Current source `The-Game/gra/src/ui/cityPanel.ts`: 649,023 bytes, SHA-256 `1d7aea797ed80ad4746db20e5715f40478fbf4b4223a2d671b8cef6d02878e2f`.
- Frozen build `index.html`: 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- Frozen build `audio-pack-1.js`: 39,803,262 bytes, SHA-256 `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`.
- Frozen build `audio-pack-2.js`: 39,999,512 bytes, SHA-256 `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`.
- Frozen build `audio-pack-3.js`: 11,556,324 bytes, SHA-256 `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`.

## Limits

These source and synthetic DOM checks do not prove that the rendered product has exactly one visible correct title or that A→B→A works in runtime. The host command remains the required product observation.
