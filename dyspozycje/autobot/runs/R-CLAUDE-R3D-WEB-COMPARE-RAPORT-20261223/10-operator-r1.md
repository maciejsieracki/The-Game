STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL (3D)
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223
GOAL: jeden aktualny raport zbiorczy parytetu wizualnego renderera z webem (sceny × medium/high, SSIM/MAE/BAD%, marginesy, negatywy, luki webu z plik:linia).
ZMIANY/COMMIT: eb125fd235e5c7f4a144c525f9d8b9c822812dc2 (gałąź claude-wip/r3d-wcraport) — tylko dyspozycje/autobot/runs/R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223/RAPORT-WEB-COMPARE-ZBIORCZY.md (+136). Brak zmian kodu (K3).
TESTY:
- PRZED (pomiar bazy dd3ee7977): run.sh WEB_COMPARE_SCENES=all medium → exit 0, 27/27 PASS; high → 25 scen zmierzonych, 25 PASS; clouds_low w high = błąd referencji (stały preset Low, samples 0 ≠ 4), run.sh przerwał przed clouds_medium (oba N/D w high, CI rust-renderer.yml:227 też je pomija).
- Negatywy DROP_OBJECT=1 medium, 23 sceny z ROI: 23/23 FAIL zgodnie z oczekiwaniem.
- PO: raport = jedyna zmiana; git diff --check czyste (K4). Zmiana nie dotyka kodu, więc pomiar PO = PRZED.
- K1 tabela 27 scen × 2 jakości z marginesami; K2 14 luk z plik:linia (≥10).
BLOKADY: brak. Uwagi: (1) borders medium ROI border0@11,8>11,9 SSIM 0,9028 — zapas tylko +0,0028; (2) run.sh w high z WEB_COMPARE_SCENES=all pada na clouds_low (niespójność narzędzia, nie renderera) — kandydat na osobny temat; (3) przy jednym brakującym obiekcie ramka całościowa zostaje PASS (wykrywa tylko ROI).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
