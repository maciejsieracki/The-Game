# R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1
STATUS: REGISTERED — OPERATOR WAITING FOR COORDINATOR CONFIRMATION
DOMAIN: GAME / AUDIT
BASE: `main` FALA 948, commit `b6e86da1d` (expected); intake ref `codex/auto-infra-roads-frontier-intake`. Current checkout at dispatch preparation is `fc-road-tooltip-report` @ `1fde7d3dd`; do not treat it as the work base. Verify the actual base before any investigation.

## GOAL
Independently verify and diagnostically reproduce why a player cannot recruit a second general in the Iron Age. Inspect existing evidence first, then trace barracks eligibility, required technology, recruitment queue behavior, general limit/cap, and the player-facing denial or disabled-state message. Record whether behavior is intended, a real defect, or remains unmeasured; do not propose or implement a gameplay rule change without evidence and owner authorization.

## ACCEPTANCE CRITERIA
- Reconcile relevant registry/queue entries and prior run evidence; cite exact paths and commits.
- Establish the Iron Age setup and reproducible steps from an existing save/harness where possible; distinguish city, empire, and global general counts and queued versus spawned units.
- Trace the full UI-to-command-to-queue-to-spawn path, including barracks and technology gates, and identify the effective cap and exact displayed message.
- If live reproduction is blocked, state the blocker and the strongest source-level evidence; do not claim a live result.
- Preserve evidence in this run directory and write a concise Operator report with findings, commands, and limitations.
- No gameplay code change absent a demonstrated defect and explicit scope from the coordinator. No deploy or push.

## ALLOWLIST
- Read-only inspection: relevant `gra/src/**`, `gra/data/**`, existing tests/tools, saves, and prior audit runs.
- Write: this run directory only (`10-operator.md`, focused evidence files/scripts if needed).
- No changes to gameplay source, balance data, shared registry, queue tracker, or unrelated files without coordinator authorization.

## CONSTRAINTS / PLAN
- Disk headroom at dispatch: approximately 362 MiB. No full repository copy, dependency installation, production build, or large generated artifacts. Avoid creating worktrees; use existing checkout and `git show`/read-only evidence where possible.
- Do not push. Do not run broad cleanup or process-kill commands.
- Phase A: inspect registry, queue, dispatch, and prior evidence.
- Phase B: validate correct base and inspect existing saves/test harnesses; choose the smallest diagnostic reproduction.
- Phase C: inspect/test the relevant gates and queue/limit/message, without altering gameplay behavior.
- Phase D: record evidence and a bounded conclusion in `10-operator.md`; report last confirmed AutoBot stage and any required next decision.
- STOP before work until coordinator confirms dispatch saved and assigns the working base/ref.

## TEST / EVIDENCE PLAN
Use existing focused tests/harnesses only, if available and feasible under the disk constraint. Prefer read-only source tracing and a minimal isolated diagnostic over a build. Record exact commands and outputs. No tests are added unless a focused diagnostic test is necessary and approved.
