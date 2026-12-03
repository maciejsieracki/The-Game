# The-Game #241 — Final Control evidence-only review

**Candidate:** `codex/civ-save241-followup` at `32b50677f2bd091eaa31f890f3ee5c0d7975e2b5`; supplied `main` `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4`.

**Verdict: PASS-WITH-NOTES for integration of the explicitly allowlisted evidence/reproduction files only. Deploy: N/A (no product or runtime change).** This does not qualify the full SAVEMAT matrix.

## Scope allowed by this review

- `2afd9fec98def912fbd6286ce480a95e9bef10ba`: its 11 additions only — operator report, `result.json`, four save screenshots, four load screenshots, and capital-before-progression screenshot.
- `32b50677f2bd091eaa31f890f3ee5c0d7975e2b5`: `20-evaluator-live-pass.md` and `reproduction-fala949.md` only.
- `d91b882e72edde3f1e95b34471ca7faeb4b5f17c`: `retry-menu-test-recovered.cjs` only. Exclude the adjacent recovery checkpoint unless separately requested.

Do not merge the topic branch wholesale. GitHub compare (`0cdf93d0` → `32b50677`) says the refs diverge (branch ahead 6, behind 24; merge base `b6e86da1de42c81195bbaddede6d403653ea1f42`) and lists 30 additions including prior T3/T10 history and earlier recovery artifacts. The isolated 2afd diff itself is exactly 11 added evidence/report paths; it has no game/runtime files. The compare response did not show product source or bundle changes, so the evaluator's broader warning about source/bundle changes is not corroborated by this comparison; the divergence and unrelated artifacts still make whole-branch integration unsuitable.

## Evidence reviewed

- Historical #241 Final Control covers the earlier T3/T10 named-slot save/load scope, not the complete matrix. Follow-up history records T16 success, T20 save, the earlier blocker at the end-turn gate, the UI rejection of the Greek offer, and the T20→T21 turn; prior runner/menu timeouts are preserved rather than treated as product failures.
- Current result JSON parses and its SHA-256 is `e5d6508c4e9dddc1e213aeeb45b6685840ac40f98efc7bededf9381e6213b998`, matching the evaluator report. The recorded run is pinned to FALA949 bundle SHA-256 `52220645faf63cf9edb24ff585494d9e12d4a35715203b3d1dfbb234ea3d57d1`.
- The evaluator reports saves and loads at T16/T20/T25/T30, each after a real engine turn; five state fields agree at all checkpoints (20/20), with zero page errors and unexpected 404s. It identifies the production menu as the save/load path, but state reading and end-turn are test-hook assisted.
- The evaluator inspected the archived screenshots, trace, and runner. This Final Control did not relaunch Chromium. `node --check /dev/shm/q241-recovery/retry-menu-test.cjs` passed; its SHA-256 is the expected `00754781575fe347f2b8cb27ecce71f3f0c453dcf7fd0de07ee36b6b78fb9e28`.

## Notes and gaps

- This is one Romans / small Continents / seed 4242 scenario. It does not cover the full SAVEMAT matrix or starvation/food-resilience scenarios; do not describe it as complete SAVEMAT qualification.
- Turn advancement is actual engine progression but runner-triggered through a debug hook, and state capture uses debug hooks. UI save/load and the Greek offer decision are visible production controls. Preserve this boundary in any integration note.
- Reproducing the exact FALA949 run requires environment overrides documented in `reproduction-fala949.md`; the runner's archived defaults point to FALA947 and another bundle hash.
- No `00-dispatch.md` for `R-WEB-SAVE241-RECOVERY-Q1` was found at the candidate ref. The previous T3/T10 Final Control and follow-up history exist, but the current follow-up's original GOAL/allowlist cannot be checked from a dispatch artifact. The scope here therefore relies on the explicit narrow allowlist in this control request.

**Tests/checks:** read-only commit/path inspection; GitHub compare; result JSON parse and SHA-256; runner syntax check. No Chromium run, repository edits, integration, deploy, or push.
