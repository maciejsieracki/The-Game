# RESULT — C22/MIG15/TASK02/G43/OP/SEAT-TRADE-PATCH/01

Status: PASS_OFFLINE_PATCH_AND_WRAPPER; UI UNQUALIFIED; P8 HOLD; workflow STOP.

Frozen base is `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. Its `gra/src/main.ts` blob SHA-256 is `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`. This package is isolated under `scratch/G43-TASK02-OP-SEAT-TRADE-PATCH-01`; the patch does not touch The-Game/product or saves.

The patch wires a visible interhuman “open trade” action to the existing public diplomacy audience and trade basket. Contact, distinct human sender/recipient, active sender, and current responder are validated explicitly. Proposal builders now receive the actual active proposer. Inbox response, counteroffer, and edit paths carry the active owner; stale seat callbacks are rejected. Human-to-human basket acceptance rechecks the proposal pair, author, active recipient, action, city ownership, and current funds for one-time/per-turn gold before the existing synchronous accept path. The existing proposal removal makes repeat acceptance unavailable. Peace/wasal and city cession remain represented by the existing game path; cession is valid only for a currently owned city in the give side. AI and solo paths retain their existing handling.

Tests: `node hotseatTradeGate.test.cjs` passed. It asserts the defect on pristine source and the patched route/gates on production functions, covering both seat directions, stale sender, solo regression, noncontact, unauthorized recipient, action/ownership, and underfunded/current or per-turn gold. `git apply --check` passed against a dedicated pristine frozen-source fixture.

Limits: this is source/offline evidence only. No application typecheck/build, Chrome, host, browser, UI qualification, product edit, commit, or save action was performed. It has not been integrated. The broader EVAL provenance caveat about a separate b7c6 input pin is not claimed or resolved by this package; this package pins and tests against the stated cfbe blob directly.
