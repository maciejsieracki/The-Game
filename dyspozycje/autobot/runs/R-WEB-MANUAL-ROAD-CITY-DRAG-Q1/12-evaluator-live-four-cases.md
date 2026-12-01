# Evaluator — live evidence for four manual road cases

**Topic:** `R-WEB-MANUAL-ROAD-CITY-DRAG-Q1`  
**Evaluator result:** `PASS-WITH-NOTES` for the persisted live evidence bundle; this is not approval to integrate or release.  
**Candidate evidence:** operator commit `996d1cfccfdb5e46ed70b28ca6164efe8295a093` on `R-WEB-MANUAL-ROAD-CITY-DRAG-Q1`. The WIP branch read back during this evaluation was `7583b57ce73a573fca701956ceae4817059869e8`; its final-control report identifies the same operator commit.  
**Role routing:** dispatch declares Codex Evaluator `gpt-6-luna/high`; runtime telemetry is not exposed here, so this records the configured routing, not an independently observed runtime model.  
**Scope:** independently read the saved JSON, fixture files and PNGs for four cases. No product code was changed. I did not launch a browser or replay physical pointer input.

## Findings

1. **Sufficient-cost city-to-city route — PASS on recorded state.** `03-pre-route-fixture.json` and `03-road-drag-preview-state.json` both record Work 1000 and the same two owned endpoint cities. The preview PNG visibly shows the route overlay. `04-road-drag-built-state.json` records roads on exactly `(24,13)`, `(24,12)`, `(24,11)`, `(24,10)` and Work 760, matching four 60-Work segments. The post PNG shows the resulting segments. This is internally consistent with the operator's report.
2. **Partial-cost route — PASS on recorded state.** Pre-state and preview state record Work 120; route fixture has three intermediate hexes. Post-state records roads only on `(22,9)` and `(23,9)`, leaves `(21,9)` empty, and records Work 0. The screenshot shows the remaining-work rejection message. This is consistent with two standard 60-Work segments being applied in order.
3. **Foreign-city endpoint — NOTE; not independently conclusive.** Pre/post JSON and screenshots show no road added along `(24,14)`–`(28,14)`, with the endpoint Kapua owned by player 17 and the last three corridor hexes owned by player 17. The preview image has no drawn city-to-city route and shows the “Niedozwolone” message. However, Work is already **0 before** the attempt and remains 0. With no raw input-event trace and no funded attempt, this bundle cannot independently separate endpoint rejection from a no-resource outcome. To close this subcase, repeat with enough Work to afford at least the candidate route and save before/after state plus the interaction trace.
4. **Ordinary single-hex click — PASS on recorded state.** Pre-state records Work 60 and `(21,9)` without a road; post-state records the same hex with `layers:["droga"]` and Work 0. The post PNG is consistent with the ordinary click path.
5. **Preview message inconsistency — separate UX note.** Both legal preview PNGs (`03-road-drag-preview.png`, `06-partial-preview.png`) visibly display a red `Niedozwolone — Droga musi łączyć się z miastem lub już istniejącą drogą` chip while showing the route preview. This makes the live preview misleading. It is tracked separately as `R-WEB-MANUAL-ROAD-DRAG-TOOLTIP-Q1`; I did not evaluate that fix here.

## Limits and disposition

The four state/image bundles agree with the reported results for the full route, partial-cost route, and ordinary click. The foreign-target case is consistent with rejection but is weak because its initial Work pool is zero. The screenshots and state snapshots are durable artifacts, but they do not prove the actual mouse sequence independently: there is no raw Playwright event log or video, and I did not replay the interactions. Treat this as an evidence review, not a fresh live acceptance run.

**Numbered evaluator objections:**

- **E1 — Foreign endpoint evidence is underpowered:** repeat that case with adequate starting Work and retain a pointer-event trace. This is an evidence gap, not a demonstrated product-code defect.
- **E2 — No independent input replay:** all four interactions are assessed from the Operator's saved artifacts and narrative; gesture causality is not independently established.
- **E3 — Misleading legal-preview chip:** preserve the separate tooltip/validation UX issue; do not describe the legal preview as visually clean until that separate item is independently closed.

No product-code regression is demonstrated by the reviewed evidence. Final Control should retain these limits and should not treat this report as evidence of integration, deployment, or release.
