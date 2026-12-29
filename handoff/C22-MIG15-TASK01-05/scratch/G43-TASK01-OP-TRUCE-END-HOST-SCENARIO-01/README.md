# C22/MIG15/TASK01/G43/OP/TRUCE-END-HOST-SCENARIO/01

truce-end-dry-run.cjs accepts only a caller-provided Playwright existingPage. It reads the exact URL and one visible public DOM snapshot. It never navigates, clicks, fills, submits, reads hidden page content, or accesses application state. It requires the caller to identify the active human seat and the AI counterpart from the public start roster; IDs are taken from visible UI/caller facts and never generated.

Example in the authorized host context:

    const { observeExistingPage } = require('./truce-end-dry-run.cjs');
    const result = await observeExistingPage(existingPage, {
      pageUrl: callerRecordedExactUrl,
      activeOwnerId: callerRecordedHumanSeatId,
      counterpartOwnerId: callerRecordedVisibleRowOwnerId,
      counterpartLabel: callerRecordedVisibleRowName,
      counterpartIsAi: true,
      counterpartKindSource: 'public-start-roster',
    });

The result is a first-missing-precondition BLOCK or a conditional public host sequence. PUBLIC_TRUCE_EXPIRY_WAIT_PLAN reports only the turn count derived from the visible truce banner/current turn. AUTHENTIC_PUBLIC_TRUCE_END_INBOX_VISIBLE can only return an ID already present in the visible inbox DOM; no placeholder or generated ID is accepted.

Offline checks:

    node scratch/G43-TASK01-OP-TRUCE-END-HOST-SCENARIO-01/negative-tests.cjs
    node scratch/G43-TASK01-OP-TRUCE-END-HOST-SCENARIO-01/source-contract.cjs

The evaluator result copied into inputs/source-context-eval-result.md is read-only source context only and was not rerun. The build receipt explicitly says runtimeQualified:false; mock tests establish adapter behavior only, never game behavior.
