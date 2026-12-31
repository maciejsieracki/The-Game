# 00-dispatch — R-CLAUDE-D5-CI-CZASY-RAPORT-20261231

TEMAT: R-CLAUDE-D5-CI-CZASY-RAPORT-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFORMATIONAL
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 6910d8b4466c4a3485e7f78df4d1ca50908800f2
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-czasy, gałąź claude-wip/d5-ci-czasy

## WYZWALACZ
Rejestr D5 poz. 115: 31.12 przebiegi CI długo czekały w kolejce (gałęzie -fc D5 o 01:56: większość jobów queued).

## GOAL
Raport: czasy jobów i czekanie w kolejce, z propozycją, co zrównoleglić lub ograniczyć.

## KRYTERIA
- K1: z gh api tego repo (tylko odczyt): per workflow liczba przebiegów, czas trwania (mediana, max) i czas w kolejce (created vs started jobów) z ostatnich 48 h; skrypt lub polecenia w raporcie.
- K2: łączne minuty per workflow i per system (Linux/Windows); co uruchamia się na gałęziach -fc i czy ten sam commit biegnie podwójnie.
- K3: propozycje z szacunkiem i ryzykiem; bez zmian workflow. Zwiększanie kosztu minut oznaczone jako decyzja właściciela.
- K4: tylko katalog runu (RAPORT.md); git diff --check czysto.

## ALLOWLISTA
katalog runu.

## PLAN TESTÓW
K4; Evaluator sprawdza liczby na próbie.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Czas w kolejce to nie czas trwania; podawaj liczebność próby.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają ani nie anulują przebiegów.
