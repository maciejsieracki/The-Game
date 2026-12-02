# Independent review: manual FALA949 run

**Verdict: PASS as a descriptive human run through T20; BLOCK as a matched or causal human-vs-AI growth audit.** Commit reviewed: `6d4bcf7d34d70f28db349a300d45ab6312cdac15`.

## Findings

- **Rome vs Kapua:** recorded UI checkpoints put both at pop 1 on T4, pop 2 on T13 and pop 4 on T20. The T20 screenshot visibly labels Kapua and Rome as 4. Rome is already pop 2 at T9, but Kapua has no T9 observation, so the evidence does not establish when (or whether) Rome was ahead between T4 and T13. The existing report's “briefly ahead” phrasing is stronger than its sparse Kapua checkpoints support.
- **AI sample:** owner aggregates are `[1,1,1,1]` at T4, `[3,3,3,3]` at T13 and `[6,6,5,5]` at T20. This is a real sampled aggregate rise, and the report says the first four non-player rows each represented one city during the window. It does not identify fixed cities, include Kapua as a matched row, or show a city-by-city trajectory. It cannot establish an AI growth advantage over Rome/Kapua or explain a cause.
- **Human setup:** autopilot was off; Rome's rations were manually changed from auto 6 to 5; T4's sole captured growth breakdown is 11.5% (ration +5.5%, small city +5%, happiness +2%, civilization +1%, difficulty +1%, citizen supplies −3%). Work remained split 50/50, Palace cost 64 Work and completed between T15 and T16. Agriculture completed by T5; Woodworking by T9; research later proceeded without a queued plan. There was no irrigation build. This is a genuine manually steered trajectory but not a matched baseline: AI rations, per-city yields, allocation, growth percentages and equivalent spending are absent.
- **Other limits:** sparse checkpoints and no retained T4 growth screenshot; no stable AI city IDs or per-city growth/contribution series; no AI work allocation/spend ledger; no tech completion turn series; no irrigation placement/history. Rome's food reached 0 by T18 and army shortage was reported T19, so later human growth was under resource pressure. T20 stock/flows are endpoint readings, not a full ledger.

## Can the existing instruments recover the missing session data?

No, not from the committed session artifacts. The human JSON records aggregate owner samples and selected UI readings only. The repository's local diagnostic patch adds `growthWorkAuditSnapshot()` and runner logging; that function can read current per-city ID/owner/population/food buffer/buildings/neighborhood, owner-level work/science/tech state and placed irrigation. It is not part of the published FALA949 bundle used for this run, and the per-turn runner records snapshots/events only while a diagnostic run is executing. Its added console capture can retain AI improvement/research event text going forward, but cannot recreate prior turns. Even that snapshot does not expose a per-city growth percentage/contribution breakdown or human decision history. Without a still-live instrumented runtime or a saved replay/state with turn history, those values require a repeat; the existing evidence cannot recover them.

## Checks

Read the commit's JSON, report and screenshots, plus the run's operator notes and local diagnostic patch. No tests/build/live run performed; this was a read-only evidence review. No push. No product changes. Blocker: no persisted per-turn, per-city diagnostic stream or replay for this manual session.
