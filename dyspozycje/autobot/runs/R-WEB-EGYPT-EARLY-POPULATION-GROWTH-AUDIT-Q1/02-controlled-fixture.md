# R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1 — controlled formula fixture

STATUS: PASS-WITH-NOTES (static same-input formula comparison only)
DOMAIN: INFORMATIONAL
TEMAT: `R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1`
GOAL: Determine whether the direct city-growth formula alone explains Egypt AI outgrowing the player when all city inputs are held equal.

## Setup and result

Ran the audit harness against source pin `9b1d15444b0a08234eacdf72dfbc4eab0abd854f` (FALA 947 source). FALA 948 integrates city-capture territory files only; a direct Git diff confirms it does not change `population-growth-v85.ts` or `population-growth-civ-bonuses.json`, so the formula fixture remains applicable to the current growth code. The fixture compares identical population, ration level, health, happiness, wealth, and granary inputs. It varies only civilization/era and whether the owner is the human seat. The run verified 45/45 civilization-era table entries and nine matched Egypt-AI vs Roman-human comparisons across three eras and three game difficulties.

| Game difficulty | Egypt AI minus Roman human | Reading |
|---|---:|---|
| Easy | −1 p.p. | The human's +2 p.p. difficulty bonus offsets Egypt's +1 p.p. civilization lead and exceeds it by 1. |
| Normal | 0 p.p. | The human's +1 p.p. bonus offsets Egypt's +1 p.p. civilization lead. |
| Hard | +1 p.p. | The human gets no difficulty bonus; Egypt's civilization lead remains. |

The deltas are the same in Stone, Bronze, and Iron. The separately tested Egypt-AI vs Greece-AI gap remains +1 p.p. per era. Full machine-readable output: `gate-egypt-human-vs-ai-fixture.txt`; the script is `egypt-early-population-audit.cjs`.

## Boundary

This isolates the formula only. The culture/religion setting is not an argument to `computeGrowthPercentV85`; it can affect the real outcome only through values supplied to the function, such as actual happiness/order or food/rations. This test does not model those values, founding dates, food delivery, population caps, or the user's saved game. It does not explain the original observation.

The original save, seed, turn, and settings are still unavailable. No game code or balance values changed. A live cohort remains pending after the previous bounded map-generation timeout.

TESTS: audit script on pinned checkout — 45 civilization/era checks and 9 paired comparisons PASS; Egypt-vs-Greece comparisons in all 3 eras remain +1 p.p.
BLOCKADY: live new-game measurement needs an available browser slot and a run where map generation finishes; original-save causality needs the original save/seed.
RUNDY: continuation of current audit; no product-change round.
NASTĘPNY KROK: after the shared browser slot is confirmed free, run the bounded retry protocol in `03-live-retry-plan.md` on the released FALA948 bundle. Stop at map-generation cap if no playable cohort exists.
DEPLOY/PUSH: NIE WYKONANO
