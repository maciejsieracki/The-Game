# Evaluator receipt — Military city capture ring

STATUS: PASS-WITH-NOTES — candidate meets the frozen functional checks; persistent captured radius has a deliberate, wider lifetime than the one-turn capture event and should remain visible in Final Control
DOMAIN: GAME  
ID: R-WEB-MILITARY-CITY-CAPTURE-RING-Q1  
EVALUATOR: Codex, `gpt-6-luna` / high  
BASE: `9b1d15444b0a08234eacdf72dfbc4eab0abd854f`  
CANDIDATE: `a3ca3b05f14a99f116d94f7722ff363227629abc`

## Independent checks

- Read the dispatch and operator receipt. The implementation changes the resolver to return the winning `TerritoryNode`, snapshots the captured city's actual winning hexes before population loss, then transfers only improvements on those hexes still owned by the defeated city owner. Battle capture and siege surrender call the shared helper after changing the city owner; peaceful cession has no new call. The snapshot uses the same city/fort resolver as `territoryOwnerAt`, including city-distance ordering and fort shielding.
- Ran `node gra/tools/military-city-capture-ring-test.cjs`: **27 passed, 0 failed**. Its cases exercise the production resolver and transfer helper with a captured city, nearer same-owner and third-party city overlaps, a fort-shielded improvement, pre-loss radius retention, and a JSON roundtrip. The source checks additionally verify call ordering in both production capture paths and absence of the new hook in peaceful cession.
- Ran `territory-improvement-owner-test.cjs`: **34/34**; `perf-territory-index-equiv-test.cjs`: **6 PASS / 0 FAIL**; `ai-founding-territory-test.cjs`: **29/29**; `siege-surrender-enter-city-test.cjs`: **32/32**; `city-capture-pop-loss-test.cjs`: **29/29**; `peace-city-cession-and-rewar-test.cjs`: **8 PASS / 0 FAIL**.
- Ran `npm run typecheck` from `gra/` with repository TypeScript 5.9.3: **exit 0**. `git diff --check 9b1d15444b0a08234eacdf72dfbc4eab0abd854f..HEAD`: **PASS**.
- Independently ran `city-founding-no-fort-takeover-test.cjs`: **53 passed, 1 failed**, RF-18b. Repeated it against a clean sparse worktree at the exact base commit `9b1d15444b0a08234eacdf72dfbc4eab0abd854f`: the same RF-18b failure reproduces, confirming it predates this candidate and is not a regression.

## Notes and limits

- `captureTerritoryRadius` is a persistent floor stored on the city. It therefore survives later population loss and follows the city through subsequent cession or revolt; ownership of its tiles still resolves against current city/fort nodes. This matches the dispatch's explicit requirement to preserve the pre-loss radius, but it means the captured ring does not shrink back to the normal population radius later. The current tests verify the capture loss and save roundtrip, not later owner changes or future population trajectories. Final Control should retain this consequence in the release notes and confirm it is within the approved capture rule.
- The new test invokes the production snapshot/transfer helpers directly and verifies that `main.ts` wires them at the two capture entry points. It is not an end-to-end browser/gameplay capture test. The resolver tests cover the specified overlap and fort-shield cases; no visual map check was run.
- The dispatch records that a prototype diff existed before dispatch was saved. This is a process-order exception already disclosed by the Operator; this evaluation did not erase or reinterpret it.

## Verdict

No functional defect was found against the frozen GOAL and test gates. The candidate is **PASS-WITH-NOTES** for the next process stage. The reproduced RF-18b failure is baseline test debt, not a reason to change this candidate. No merge or release action was performed.
