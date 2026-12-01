# Live Egypt/Greek population observation — FALA947

STATUS: PARTIAL LIVE OBSERVATION; run stopped at the turn-advance timeout
DOMAIN: INFORMATIONAL
TEMAT: `R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1`

## Run

A bounded local-headless-Chromium/Playwright run used the existing released FALA947 `Gra-ROBOCZA.html` from the saved audit base. No build, product-source edit, or balance change was made. Bundle identity was checked against its manifest: MD5 `1b998fd1bb600ab85da48a137b8b3519`; SHA-256 `98c23918d14ab05b4eb5c3da903ef7c0a124a2817b76955e9b07f837e11c9d1e`.

Settings: seed 4242, Maly map, Stone, normal difficulty, human culture/religion hard, AI easy. New game produced Egyptian and Greek AI cities. World generation cleared at about 31 seconds. The runner advanced 25 actual turns (initial turn 1 through completed turn 26); it did not alter population, food, happiness, or other growth inputs. Every recorded end-turn sample reported `gateBypass: false`. Chromium and the static server were closed after the run.

## Observed aggregate populations

Values are all cities owned by each civilization at that sample: city count / mean population / median / maximum. Means are rounded to three decimals.

| Turn | Egypt AI | Greece AI |
|---:|---|---|
| 1 (initial) | 7 / 1 / 1 / 1 | 7 / 1 / 1 / 1 |
| 6 | 7 / 1 / 1 / 1 | 7 / 1 / 1 / 1 |
| 8 | 7 / 1.143 / 1 / 2 | 7 / 1 / 1 / 1 |
| 10 | 7 / 2 / 2 / 2 | 7 / 1.571 / 2 / 2 |
| 15 | 7 / 3.143 / 3 / 4 | 7 / 2.571 / 3 / 3 |
| 20 | 7 / 4.714 / 4 / 7 | 7 / 4.429 / 4 / 5 |
| 23 | 7 / 6.143 / 6 / 8 | 8 / 5 / 6 / 6 |
| 26 | 7 / 8.429 / 8 / 10 | 9 / 6.333 / 7 / 9 |

Egypt and Greece had different city locations and their city counts diverged after AI founding. These are aggregate civilization observations, not a same-city or terrain-matched comparison. The first sampled population increases appeared by turns 8–10. By turn 26, Egypt's observed city-group mean was higher, but this run cannot attribute that difference to the civilization bonus alone.

## Stop and limits

The next end-turn attempt after turn 26 did not satisfy the turn-advance condition within the runner's 30-second per-turn timeout. The 30-turn target was therefore not reached. The timeout is a harness/runtime stop, not evidence of a game-rule failure.

This repeat used the verified FALA947 release artifact, not the FALA948 bundle from the prepared retry plan. The separate FALA948 attempt remains blocked before a playable map by map generation. The original player save/seed is unavailable. This aggregate view does not capture fixed city IDs, growth fractions, per-city effective rations, health, happiness/order, eras, granary state, or population caps, so it cannot resolve the reported original 10-vs-1–3 observation. Do not treat it as a causal reproduction or a balance verdict.

## Reproduction artifact

`fala947-30turn-repeat.cjs` is the runner used. The summarized turn records above were transcribed from its live stdout; stdout was not redirected to a raw event-log file during execution. The script's final wait timed out after the turn-26 sample; the run exited through the error path after closing Chromium.

DEPLOY/PUSH: NOT DONE
