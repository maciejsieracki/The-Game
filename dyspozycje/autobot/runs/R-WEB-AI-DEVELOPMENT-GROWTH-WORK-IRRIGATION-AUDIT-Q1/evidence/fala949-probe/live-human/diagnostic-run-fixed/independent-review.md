# Independent review: diagnostic-run-fixed

**Verdict: PASS as a descriptive T2–T11 diagnostic; BLOCK for causal attribution or claims about T20/T25.** Reviewed evidence is limited to this fixed run. Build source is FALA949 source commit `c43bb3b279115395fd41adaa9c7f0f7174e213a2` as recorded in `diagnostic-summary.json`.

## Reproduced growth observations

- Rome (`city0`, player, individual rations 4) and major-AI Zulusi (`city7`) are both population 1 through T8 and population 2 at T9; by T11 both remain 2. Major-AI China (`city21`) reaches population 2 at T8. Fractional growth buffers at T8: Rome `.925`, Zulusi `.91`, China `.06` after China's population increase; at T11: `.47`, `.49`, `.91`.
- At T2 growth is Rome 13.5%, Zulusi 13%, China 14.5%. At T11 it is 10.5%, 10.5%, 14%, respectively. T11 components reproduce directly from the rows:
  - Rome: rations +3.5, small-city +4, happiness +2, civilization +1, player-difficulty +1, supplies −1 = **10.5%**.
  - Zulusi: +5.5, +4, +2, +1, +0, −2 = **10.5%**.
  - China: +6, +4, +3, +2, +0, −1 = **14%**.
- Thus T11 Zulusi's higher ration contribution over Rome (+2 points) is offset by Rome's player-difficulty point and one-point smaller supplies penalty. China's +3.5-point gap over Rome is explained by +2.5 rations, +1 happiness, +1 civilization, offset by Rome's +1 player-difficulty bonus. Earlier, China's higher growth also reflects its civ bonus and happiness/rations; it is not an apples-to-apples map/civ comparison. The cities are at different sites, with different yields and ration levels. China is a representative trajectory, not a matched control.

## Purchases: price list and actual deduction evidence

The event file contains **32 farms × 20 Work + 2 sawmills × 25 Work = 690 Work**, and **98 technology completions × 20 Science = 1,960 Science**. These unit prices match `terrain-improvements.json` in source commit `c43bb3b`: `farma.koszt_praca = 20`; `tartak.koszt_praca = 25`. The research costs match each event's `(-20 nauki)` text.

The Work purchase messages are evidence of executed deductions, not merely planner proposals: in the matching source, successful improvement execution first does `aiPracaPoolByOwner.set(ownerId, poolBefore - koszt)`, places/syncs the improvement, then emits the `[AI …] Ulepszenie … (-N Pracy)` console message. Research completion messages likewise follow `researchStep` and report `(-20 nauki)`. A pool-state example is Zulusi T7→T8: 19.8→3.1 Work, consistent with +3.3 income less a 20-Work purchase; its improvement event is present. However the snapshot's AI `autoImprovementCost` remains 0, and pool deltas mix income with purchases, so that field/delta alone is not a ledger. The event logger's turn field is `{}`; exact turn-by-turn purchase attribution cannot be reconstructed. Events include non-player defensive-copy owners as well as major AI, so 690 Work is total logged non-player spending in this run, not solely the five major-AI civs.

## Limits and checks

Only T2–T11 have valid per-city rows; there is no evidence here for T20 or T25. No irrigation is present in any captured snapshot. The AI event turn field is missing; the 42-owner world includes defensive-copy owners; cities have different civilizations, locations, yields, and ration values. This supports observed growth and logged purchase costs, not the cause of any player's earlier report or a normalized AI-vs-human comparison.

Checks performed: parsed/recomputed the captured comparison rows and event counts/cost sums; verified the farm/sawmill prices against the exact source commit recorded by the fixed-run summary; inspected source ordering of pool deduction and success log. No tests or build run during this review; no product changes or push. Blocking gap: no T20/T25 samples and no turn-indexed per-owner spend ledger.
