# Evaluator — R-WEB-STONE-ERA-WAR-TURN-60-Q1

Candidate: `4e65dbcc1f3141556d8abe7bacbed3612de5f78b` (base `a063997827f7bed2082529a408fa369f571c8442`), reviewed in `/dev/shm/civ-stone-war-restore`, HEAD `ea056ba524138c625b36499a538298b561f26eae`. Scope reviewed: product diff (11 files) and routing report 33; process rules `R-PROC-AUTOBOT.md` §§1a and 3c.

## Zarzuty

[]

## Uwaga nieblokująca

`gra/tools/forced-war-reguly-multi-turn-simulation-test.cjs` K5 still says Bronze starts 25 turns after era entry, while current JSON sets Bronze to 0 and the suite/log confirms start at era entry. This stale comment is not a failure of the T60 goal, but should be corrected in a separate in-scope cleanup if desired.

## Niezależnie sprawdzone bramki

Rerun from `gra/`; all seven commands exited 0: `stone-war-turn-60-test.cjs` 17/17; `era-war-delays-test.cjs` 56/56; `era-war-start-at-entry-test.cjs` 35/35; `wojna-wymuszona-prog-tury-gracz-test.cjs` 15/15; `era-war-bronze-player-target-test.cjs` 45/45; `forced-war-stone-test.cjs` 34/34; `forced-war-reguly-multi-turn-simulation-test.cjs` 53/53. Total 255/255. `./node_modules/.bin/tsc --noEmit` exited 0. `git diff --check` passed. Worktree remained clean after checks.

Reviewed code confirms the configured Stone threshold is 60; the AI eligibility and target gates use it, and the player pool chooses t60 only in Stone while preserving the general R1 floor t40 for Bronze/Iron. Tests cover inclusive T59/T60 boundary and legacy pending/active save state. No unaddressed functional or scope defect found.
