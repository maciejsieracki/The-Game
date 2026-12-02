# Q40 geometry B — bounded calibration report

**STATUS: BLOCK**  
**DOMAIN: GAME**  
**TEMAT: R-WEB-MAP-RIVER-HYBRID-Q40**  
**GOAL:** retain the final land mask, full per-parent 1:4:16 on every final landmass of at least 57 hexes, standalone outlet streams only on masses 8–56, and maximum coastal outlet gap 7.  
**BASE:** local isolated branch `codex/q40-c-small-streams`, start `52bc1b7df3ab54f95b329d8bc7e0da293e7b0785`; owner decision record `2ad64e9f08c8e115014d2ea28aad91470b6653de`.  
**RESULT:** no compact geometry class completed a full tree on the target fixtures. Production generation behavior and the 1:4:16, 8–56, and gap-7 gates were not changed. No integration, deploy, or push.

## Decision and scope

The recorded B choice retains the final land mask and requires measuring explicit compact path lengths and branch spacing at all three levels. The decision gives no numeric class. It requires calibration on the named problem masses and validation beyond the tuning fixtures. Existing hard conditions remain: adjacent paths, sea outlets, no loops/shared edges, complete children per parent, and the 7-hex coastal gap.

I used only the saved Continents 168×120 seed 42 snapshot in `/dev/shm/q40-map-snapshot.json` for geometry calibration. The test-only controls and fixture scripts are isolated from production defaults; no class is enabled in map generation.

## Bounded fixture trials

| Fixture | Compact class | Cases | Complete trees | Search result |
|---|---|---:|---:|---|
| M83, unique legal 19-hex main | medium 6/6, tributary 2/2; medium anchor gaps 4/2 | 3 seeds | 0 | Search completed, at most 322 expansions per case |
| M83, all five legal 18-hex mains | 6/2 gap 5/2; 6/2 gap 4/2; 5/2 gap 4/2; 4/1 gap 3/1; 4/1 gap 3/1 with anchor sea distance 2; 3/1 gap 2/1 with anchor sea distance 2 | 60 | 0 | All searches completed below 1,000 expansions; maximum 390 |
| M83, 30 collected legal 14-hex mains | 3/1 gap 2/1, anchor sea distance 2 | 60 | 0 | All searches completed below 1,000 expansions; maximum 132 |
| M83, same 30 mains | 1/1 gap 1/1, anchor sea distance 1 | 60 | 0 | All searches completed below 1,000 expansions; maximum 24. This class also leaves too few interior parent positions for four tributaries and is not a viable candidate. |
| M83, same 30 mains | medium 3/3, small 1/1; medium/small opposite-side gap 0, anchor sea distance 1 | 60 | 0 | All searches completed below 1,000 expansions; maximum 344 |
| M145, all 133 outlet candidates | medium 6/6, small 2/2; gaps 4/2 | 1 generator run | 0 | One 25-hex main reached tree search; only 6 expansions |
| M145, all 133 outlet candidates | medium 5/5, small 2/2; gaps 3/1, anchor sea distance 2 | 1 generator run | 0 | One 25-hex main reached tree search; 80 expansions |
| M145, all 133 outlet candidates | medium 3/3, small 1/1; gaps 2/0, small gaps 1/0, anchor sea distance 1 | 1 generator run | 0 | Three 25-hex mains reached tree search; 396 expansions total |
| M265, all 207 outlet candidates | medium 3/3, small 1/1; gaps 2/0, small gaps 1/0, anchor sea distance 1; cap 8,192 total/2,048 per main | 1 generator run | 0 | 14 legal main traces, zero trees, 4,649 expansions. The global search budget did not exhaust. |

For M83 the prior exhaustive route diagnostic found no main of the standard minimum 25: 59 valid starts, 22,955 expanded states, exhaustive completion, longest legal route 19 hexes. Separately, the current generator’s 16 attempted starts all returned `rawTooShort` at compact `minLen=19`; the route fixture therefore tests a valid route directly rather than claiming the production tracer can produce it.

The M83 and M145 trials are negative evidence for the stated routes and parameter classes, not proof that no compact full tree exists on those masks. The M265 trial considered every outlet candidate, but it does not enumerate every possible interior route or every joint main/branch arrangement. Budget exhaustion was not misreported as impossibility.

## Gates

- `npx tsc --noEmit`: **PASS** using the worktree symlink to project dependencies; TypeScript 5.9.3.
- `node tools/river-tree-proportion-test.cjs --quick`: **68/68 PASS**. This includes per-parent 1:4:16, adjacent paths, valid short streams/outlets, coastal gap ≤7 on the small fixtures, and masses 7/8/56/57/59/60. The short-stream boundary result is false at 7, true at 8 and 56, false at 57, 59, and 60.
- `node tools/river-mouth-gap-enforce-test.cjs` on Continents 168×120 seed 42: existing gate **FAIL**, 11 failing masses, worst gap **112**; long water tails PASS. Generator telemetry total 77,924 ms.
- `node tools/river-mouth-gap-enforce-test.cjs --pangea-only` on Pangea 168×120 seed 7: existing gate **FAIL**, one failing mass of 7,056 hexes, worst gap **22**; long water tails PASS. Generator telemetry total 52,911 ms.

The large-map outcomes remain red and the limit stays at 7. They are baseline-level failures, not acceptance of B. Full visual and exclusive repeated timing checks were not run because no candidate geometry passed the first full-tree fixture gates.

## Reproduction

Use the isolated worktree with `gra/node_modules` symlinked to the project install:

```sh
node gra/tools/river-tree-main-route-feasibility.cjs --snapshot=/dev/shm/q40-map-snapshot.json
node gra/tools/river-tree-main-route-feasibility.cjs --snapshot=/dev/shm/q40-map-snapshot.json --collect-length=18 --collect-limit=30 > /dev/shm/q40-m83-routes18.json
node gra/tools/river-tree-compact-fixture-test.cjs --routes=/dev/shm/q40-m83-routes18.json
node gra/tools/river-tree-mass-diagnostic.cjs --snapshot=/dev/shm/q40-map-snapshot.json --mass=265 --deep-compact
node gra/tools/river-tree-proportion-test.cjs --quick
node gra/tools/river-mouth-gap-enforce-test.cjs --pangea-only
```

## Files and next step

Test-only geometry controls in `gra/src/map/gen-helpers.ts` are inert unless the diagnostic override is explicitly set. The mass diagnostic, route collector, compact fixture harness, and Pangea-only gate selector preserve the bounded experiments. No production class or fallback was accepted.

Recommend a separate deterministic solver prototype that searches main routes and all branches jointly, scoring exact coastal coverage while enforcing full parent ratios and no shared edges. Do not treat this report as a successful implementation or widen the short-stream exception. A candidate must first produce and validate complete trees on M83, M145, and M265; then rerun the unchanged large-map gate and timing/visual checks. Until such a result exists, this round is **BLOCK**.

**CHANGES/COMMIT:** diagnostic-only sources and this report; commit pending.  
**TESTS:** as listed above.  
**BLOCKERS:** no compact class produced a complete tree; existing large mouth gate is red.  
**NEXT STEP:** independent review of the counterexample set and a joint route/tree solver design.  
**DEPLOY/PUSH:** NOT DONE.
