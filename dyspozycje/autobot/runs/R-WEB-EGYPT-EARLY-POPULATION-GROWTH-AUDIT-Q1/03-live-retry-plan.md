# Bounded live retry — Egypt population audit

STATUS: PREPARED, NOT RUN
DOMAIN: INFORMATIONAL
TEMAT: `R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1`
GOAL: Observe comparable city growth in a fresh game under the previously requested high-human/low-AI culture/religion setup without turning setup failure into a gameplay conclusion.

## Trigger and guard

This is a controlled retry after branch `efb033fa` recorded that the prior run never produced a cohort. Do not start Chromium/Playwright until the orchestrator confirms the shared browser slots for tooltip and #241 are free. Use the exact FALA948 release artifact recorded at `b6e86da1`; do not serve a development Vite build. Do not change game code or balance.

## Fixed setup

- Seed `4242`; map `Maly`; Stone; game difficulty `normal`.
- Human culture/religion `trudny`; AI culture/religion `latwy`.
- Deterministic new-game roster from the earlier successful run includes Egypt and Greece.
- Found the human capital only after the world-loading overlay clears. Capture the initial Egypt AI city and human capital IDs at the first playable sample; track those same IDs for the full run so later city founding cannot change cohort membership.
- Advance real turns only. Do not force treasury/granary to clear a blocked end-turn gate; record the blocker and stop instead. Do not force population, food, happiness, health, or growth fractions.

## Bounds and stop conditions

- One browser launch, one seed, one run.
- Map generation cap: 90 seconds from `startGame`; poll progress every 5 seconds and record overlay stage, city count, and elapsed time. If the overlay remains or no paired cities exist at the cap, stop and classify `INFRA/BLOCK`; no retry loop.
- After setup, cap at 30 actual turns or 6 minutes, whichever comes first. If an end-turn gate blocks, stop immediately and preserve the gate details.
- At setup and after each completed turn record turn, selected city IDs/owners/civilizations, population, fractional growth, effective ration, available health/order fields, owner era, granary/store state and population cap when exposed without mutation. Mark unavailable values as `NIE ZMIERZONO`.
- Capture one initial screenshot after the map becomes playable and one final screenshot; close browser and server in `finally`.

## Evidence interpretation

Compare cities founded in the same initial cohort, not later city averages. Report exact population and fractional-growth trajectories. A 30-turn non-divergence is a bounded observation, not proof that the original save had no issue. Any unavailable save/seed remains an explicit causal limitation.

NEXT STEP: wait for explicit slot-free confirmation, then run once. No process or future wake-up is assumed.
