# C22/MIG15/TASK04/OP/MIG15-R3 — independent evaluation

**Evaluated artifact:** `scratch/C22-MIG15-R3/TASK04/PROBE.md`  
**Probe SHA-256:** `CF553EB4D3D1E67263E012679DE0F70ECC49A25562C3B1F318C47C957BFB8EE2`  
**Candidate base checked:** `0168941e3d084207402bd8fc4c21457764b3f703`  
**Scope:** static review of archived evidence, arithmetic, and candidate source anchors. No runner or product runtime was executed.

## Independent checks

- The candidate checkout HEAD equals the probe's stated base. `src/ui/empireRecruitPanel.ts` hashes to `4D078FFBCD9ACD73A9FA7B854AAD8C0CC0C51C5C2FAAAD2DA15D1E263E516E7A`, matching the probe. The inspected `orderAll` anchors are at lines 368–424: snapshot/filter of positive drafts, accepted-count handling and draft remainder (386–390), in-flight type and queue delta readback after throw (384, 402–416), and batch cleanup (424). These support the described intended behavior, but source inspection does not establish a runtime result.
- I independently checked the R3 archived stdout. Its 12-city and 42-city totals match the stated arithmetic at 10 gold, 1,000 MP, and 2 wood each: after batch (999,880 gold / 0 MP / 11,976 wood; 999,580 / 0 / 41,916), and after one X (999,890 / 1,000 / 11,978; 999,590 / 1,000 / 41,918). Queue counts fall by one at X; the reports/logs also record completion totals of 12 and 42 and accepted counts of 12 and 42. The archived reports describe the `1 of 1` UI status and saved 1,000 MP refund after the fixture's current price changes to 2,000.
- I independently checked R6 stdout: first type accepted 42, second accepted 0, second draft retained as 42; after MP replenishment the retry submits the second type and ends at 42/42 queues, zero drafts, 999,160 gold, 0 MP, and 41,832 wood. The forced-exception scenario likewise retains the first batch and retries the remaining type. The archived R6 scenario demonstrates rejection at zero and exception recovery, not a strict positive partial acceptance.
- The archived R3/R6 runners use hard-coded `/workspace` roots and dependencies. Their recorded `main.ts` anchor is SHA-256 `afe310df7b6f2f093a78c4dfc080150cb9a502f3336a1428b933f12df4e9be0a`, and R3 identifies an ERA R2 package. They are historical synthetic jsdom replays, distinct from a run against candidate base `0168941e…`. The candidate checkout has no `node_modules` directory. I did not treat archived exit status 0 as fresh execution.
- Independent artifact hashes: R3 runner `425e6da1b1579d9c374ffcc824f8ab44265ab8631af60b8f2a5ece4085545c83`; R3 stdout `a1315142443e33dd719e50b1094b5cb9e65bc832de998ab6fcb70a3ddb91800f`; R6 runner `d3ccbebf46e34f972ea31e886bb954e7853c23864c1f68b71ddee50e56c01a436`; R6 stdout `89ecefdb5712615a471c8dea01c7bcd7de062c7892440b7919bb87a606281df5`. Both archived stderr files are empty and both recorded runner/check statuses contain `0`.

## Objections / evidence gaps

1. Archived R3/R6 evidence targets the earlier ERA R2 source and hard-coded WSL paths, not the identified candidate bytes at `0168941e3d084207402bd8fc4c21457764b3f703`. It cannot satisfy the probe's independent-run requirement for this task base.
2. The archived partial-retry case covers full rejection (accepted 0) and a thrown callback, but not the probe's separately required strict positive partial acceptance. That assertion remains unverified even for the archived test coverage.
3. The archived evidence is synthetic jsdom. It does not show Chrome or full-game runtime, independent game-state readback, or save/load. Those remain outside the evidence and must not be inferred.

## Scoped verdict

**BLOCK — no new runtime PASS for #39A UI purchase probe on the stated candidate base.** The balance and retry summaries are internally consistent with the archived synthetic logs, and the current source anchors support the described UI logic. However, the only execution records are historical R2 runs, the required strict-positive-partial case is absent, and no executable dependency tree is present here to run the candidate. A qualifying follow-up needs a pinned runner/dependencies targeting the stated candidate bytes, with preserved command, UTC, exit status, stdout/stderr, and hashes; it must exercise the rendered UI and production callbacks with queue/resource readback for the full matrix, including a strict positive partial acceptance. Browser/full-game and save/load claims require those modes to be run explicitly.
