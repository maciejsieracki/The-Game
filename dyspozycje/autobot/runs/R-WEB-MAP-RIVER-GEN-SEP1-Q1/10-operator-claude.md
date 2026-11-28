STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-GEN-SEP1-Q1
GOAL: rzeki jako drzewa >=1:4:16 (seria 2, Q40=A) z ujsciami i pokryciem nie gorszymi niz baza, czas <= +20%
ZMIANY/COMMIT: baza 11a6545fb (WIP nr 3) -> tryb drzewa w gen-helpers/generator/riverGenSwitch/newGameMapDefaults; river-tree-proportion-test (49/0, mutacja czerwona); river-tree-measure.cjs; cluster-plan-name-test (pin ziarna 38->172, uzasadnione); budzet glownych 280->140 hex/glowna (b4dd15336); docs MAPA-RZEKI-SPEC §0, MAPA-KANON-GENERATOR; dyspozycje/analizy/RZEKI-DRZEWO-1-4-16-2026-11-28.md (pomiary i tabela testow)
TESTY: tsc 0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; ai-test 297/0; war-rules-multiwar-main-guard 21/0; river-tree-proportion 49/0; turn-window 10/0; fog 31/0; medium-river 38/0; density 2/0; loop 7/0; earth-template 1412/0; cluster-plan 6/0. CZERWONE: river-grid-coverage (Ziemia 38% < 55%), river-sea-buffer 6/3 (jak baza), river-map-scale (mapa Malenski bez rzek), world-density 30/1 (baza 29/2), map-continents-rivers 7/1, map-coast-buffer (czerwone jak baza). NIE ZMIERZONO: river-path-adjacency (timeout 280 s), map-gen-regression, river-mouth-gap-enforce, determinism-save-load; baza dla map-continents/river-map-scale (timeout 540 s).
BLOKADY: proporcja >=1:4:16 osiagnieta; pokrycie siatki 5x5 (0,31-0,64 vs 0,97-1,0) i luka ujsc (47-112 vs 9-20, limit 7) NIE do osiagniecia przy 2-9 glownych; czas pangea 84x60 +40..52% (reszta -75..-85%). Tiery low/high nie mierzone.
RUNDY: 1/5 (seria 2)
NASTEPNY KROK: decyzja wlasciciela (warianty A/B/C w analizie: zaakceptowac / dodac rzeki-ujscia bez galezi / wiecej glownych); potem Evaluator
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: world-density monotonia tierow rzek czerwona tez w bazie (dlug #135); pelne wyniki w analizie.
