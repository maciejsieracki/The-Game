# SAVESTATEFIX natural pre-battle save/load operator note

Date: 2026-12-02
Source baseline: `origin/main` = `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4`; evaluator note commit `80b8af18764cb22b7cec3b101b36b13ad92c1f3a`; dispatch `435131764a3f28ca3c3d464ca4407a2336969171`.

## Existing harness and fixture audit

- `gra/tools/pre-battle-save-test.cjs`: verifies the pre-battle Save button callback and toast using a mocked callback. It does not persist a production slot or reload.
- `gra/tools/determinism-save-load-resume-live.cjs`: runs seeded continuation/resume digests but does not wait for an AI attack or perform the player-facing save/load path.
- `gra/tools/save-load-continuity-live.cjs`: has seeded A/B continuity and production pause-load logic; its standard max configuration sets `battleAlwaysManual: false`, and it saves at a turn boundary, not during an incoming AI attack.
- `gra/tools/ai-general-war-campaign-live-test.cjs`: seeded live production executor can issue attack orders, but its scenarios start a war campaign and prepare/relocate units through a test runtime. It does not prove a naturally incoming attack with the pre-battle Save control or use production load UI. This is not a qualifying fixture for the dispatch's natural-path claim.
- `gra/tools/forced-war-player-target-live-test.cjs`: expressly forces a pending war and is separately labeled; it cannot substitute for an organic attack fixture.

The local repository is on an unrelated working branch, with `origin/main` at the stated baseline. The requested `codex/civ-savestate-followup` ref is not present locally; evaluator text reports its commit as `63584e7bc0e4879e1f7932380584acb63f5d9852`.

## Prepared tool

`validate-repro.cjs` checks a pair of capture JSON files, control (no save) and roundtrip (visible pre-battle save + production load UI). It rejects forced-state runs, mismatched fixture seed/ID, missing real AI attack/resume tuple, non-UI save/load, pre-load digest mismatch, divergent traces, and duplicate command IDs. The expected JSON keys are documented by the validator's checks; use one stable `commandId` per AI command.

Invocation:

```sh
node /dev/shm/savestatefix-operator-2026-12-02/validate-repro.cjs control.json ui-roundtrip.json
```

This is an evidence validator, not a game runner. No qualifying natural fixture is currently identified, so no browser run was attempted and no PASS result is claimed. Chromium #241 remained untouched as instructed. No product files, checkout contents, branch, or remote were changed.

## Qualification gate for the eventual live run

1. Pin a deterministic fixture/seed with standard manual pre-battle choice enabled. Do not write `aiCmdResume`, turn blockers, or a battle directly.
2. Require a real production AI `attack` command against owner 0, an open `.pb-overlay`, and a non-null resume tuple before clicking anything.
3. Record the visible Save control, click it through the pre-battle UI, and require production save success.
4. In the control run, resolve that same natural attack without saving. In roundtrip, reload and use the normal production load UI.
5. Capture AI command IDs/digests and subsequent command outcomes in both runs. Require the loaded pre-battle world digest to equal the control's pre-battle digest and the remaining AI trace to match exactly once.
6. Record failures as failures; do not reinterpret a forced setup or save/load of a turn-boundary snapshot as the requested case.
