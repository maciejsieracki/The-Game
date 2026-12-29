# Frozen recruitment panel partial retry — offline

Task key: `C22/MIG15/TASK04/G43/OP/PARTIAL-RETRY-PANEL/01`

This package is pinned to frozen CFBE build `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`. It extracts and executes the original `orderAll()` UI handler body from the matching frozen panel source, along with the exact planner, affordability, and execution function bodies. The adapter boundary for `purchaseRecruitmentUnit` is a deterministic offline simulator; the real engine purchase function and browser UI are not executed.

Run the evidence with:

```powershell
node scratch/G43-TASK04-OP-PARTIAL-RETRY-PANEL-01/run.cjs
```

The 12-city case starts with enough budget for 3 units. The original handler leaves a draft of 9 after the pinned planner accepts 3; after the fixture replenishes budget to 90 gold and 18 manpower, the second handler call submits exactly 9 and selects cities `c04` through `c12`. The 42-city case analogously leaves 39, then retries 39 with 390 gold and 78 manpower across `c04` through `c42`. The refreshed calls observe 3 already queued and do not purchase in those first three cities again.

This is executable offline evidence about the pinned UI handler and planner with a simulated purchase boundary. It does not qualify browser rendering or the live game engine. No product files were changed; workflow remains `STOP`, P8 `HOLD`.
