# R-AUTOBOT-TECHNICAL-BLOCKER-SELF-RESOLUTION-Q1 — dispatch

STATUS: Checkpoint 2026-12-13 01:58:02 UTC (FC r1 start): Evaluator r2 PASS; independent Defense r1 PASS (7/11); FC entered stage 8/11, then returned FAIL on stale dispatch status per `50-final-control-r1.md`
STAGE: 4/11 (historical completed Operator checkpoint before Evaluator r1; later chronology/status: Evaluator r1, Operator response `21-operator-response-r1.md`, Evaluator r2, Defense `30-defense-r1.md`/`30-defense-r2.md`, and Final Control `50-final-control-r1.md`/`50-final-control-r2.md`)
DOMAIN: PROCESS
TEMAT: R-AUTOBOT-TECHNICAL-BLOCKER-SELF-RESOLUTION-Q1
RUNDA: 1/5
DATA: 2026-12-13
MODEL + EFFORT: Operator gpt-6-luna/high; Evaluator gpt-6-luna/high; Final Control gpt-6-luna/high; Defense only for specific Evaluator objections
ŚCIEŻKA: B (prompt; no authorized Workflow is available in this task)

## WYZWALACZ

Owner instruction (2026-12-13): technical questions about how to resolve a blocker are the agent's responsibility; ask the owner about gameplay, not technical implementation choices. This refines C-064, pushed on `autobot/R-AUTOBOT-BLOCK-TO-READY-CONTINUITY-Q1` (latest commit `28a58a23a364d05dfa493facabbed3035d42d996`), which already requires BLOCK → CONTINUE.

## GOAL

Add an active AutoBot rule that makes agents autonomously solve technical blockers within existing permissions, tools, resources, and task scope; they must not ask the owner to select a technical method/tool. Ask the owner only for a gameplay/design/balance decision, an explicitly missing owner approval, or a permission/cost that cannot be inferred from prior authorization. When such approval is needed, present the exact action and consequence; never ask an open-ended “how should I do this technically?” question. Record the technical approaches tried and evidence, then follow C-064.

## KRYTERIA KOŃCA — binarne

- PRAWDA: new C-065 is in `playbook.md` with 0/0 counters and has semantically consistent short forms in the canonical process, AutoBot skill, always-applied Cursor rule, and top-12 README; `playbook.json` is generated only by the approved generator and no-write verification shows zero drift.
- PRAWDA: the rule separates technical decisions the agent owns from gameplay/design decisions and actions requiring explicit approval; it does not bypass permission, security, cost, release, or gameplay gates.
- PRAWDA: this request is registered in `dyspozycje/REJESTR-PROSB-I-ZADAN.md`; correct the previous C-064 entry's stale status to its actual Evaluator r2 PASS, Final Control PASS WITH NOTES, separate-branch push/readback, and no main integration/deploy.
- PRAWDA: only process entrypoints, registry, and this run directory change; no game source/data, workflow, or release files change.
- PRAWDA: independent Evaluator and separate Final Control review the exact candidate; process-doc audit, generator dry-run, scope review, and diff checks pass.
- PRAWDA: current product queue is not marked yellow without first-action evidence. This documentation task does not claim a product stage advance.

## ALLOWLISTA — nic poza tym

`README.md`; `docs/decyzje/R-PROC-AUTOBOT.md`; `.claude/skills/civ-autobot/SKILL.md`; `.cursor/rules/autobot-evaluator-operator.mdc`; `playbook.md`; `dyspozycje/autobot/playbook.json` (approved generator only); `dyspozycje/REJESTR-PROSB-I-ZADAN.md`; this run directory.

Forbidden: all game source/data, `gra-robocza/**`, `gra-kanon/**`, generated game assets, workflow/CI files, changing permissions or costs, merging to main, Robocza deploy, manual playbook JSON edits, other topics/runs, or retrying completed technical audits.

## IZOLACJA

Base is fresh `origin/main` F997 `ee777dd0572c854eb2c9e2dc4aafd64777fbc5c9`, fast-forwarded with the already reviewed C-064 branch through commit `28a58a23a364d05dfa493facabbed3035d42d996`; worktree `/workspace/scratch/autobot-technical-blocker-self-resolution`, branch `autobot/R-AUTOBOT-TECHNICAL-BLOCKER-SELF-RESOLUTION-Q1`. Docs/process only. Stage header records the pre-Evaluator completion point; stage 5 is the Evaluator r1 FAIL, stage 6 the Defense response, stage 7 its independent recheck, and stage 8 Final Control only after PASS.

## OBIEG

Operator → independent Evaluator → [conditional Defense] → independent Final Control → separate-branch commit/push and remote readback if authorized. Process-only deploy to Robocza is N/A with reason. No merge to main.

## STOP / NO FAKE START

A technical obstacle is not a reason to stop at the first failed attempt or ask the owner how to implement a workaround. Investigate existing authorized tools/resources, choose the safest suitable option, and record exact attempts/results. Do not invent READY, claim activity before an artifact, bypass permission/security/cost gates, or turn a technical choice into a gameplay question. If a necessary permission or paid resource is absent, request that specific approval only after exhausting permitted no-cost alternatives. If multiple gameplay outcomes materially differ and the source does not settle them, ask the owner with concise options and evidence.
