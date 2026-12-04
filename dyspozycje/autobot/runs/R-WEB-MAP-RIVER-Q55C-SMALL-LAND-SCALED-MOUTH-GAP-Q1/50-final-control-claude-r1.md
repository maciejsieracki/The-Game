# 50-final-control-claude — R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1 (Final Control, runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1
GOAL: Q55=C z modyfikacją: (a) odstęp ujść proporcjonalny do wielkości lądu; (b) pełny układ rzek od progu, poniżej krótkie rzeki.
ZMIANY/COMMIT: kandydat 21dcf8f42 (baza 839d7e7de; `git merge-base --is-ancestor` = tak). Diff: gen-helpers.ts, riverGenSwitch.ts, tools/river-mouth-gap-scaled-test.cjs, tools/river-q55c-measure.cjs, 3 pliki w runs/<ID>/. Wszystko w allowliście; brak zmian w gra/data, WERSJE.md, gra-robocza/, rust-port/. Czubek integruje orkiestrator.

## Werdykt per część celu
- (a) SPEŁNIONE: maxMouthGapForLandSize = round(7·√(min(1,rozmiar/57))), min 2, górna granica wymiaru mapy; użyta we wszystkich 6 miejscach dawnej stałej 7 (generator i egzekwowanie). Zmierzone: łamań limitu na lądach 8–56 = 0 z 81; na 57+ odstęp ≤7 = 0 łamań.
- (b) NIESPEŁNIONE, wymaga decyzji właściciela: pełny układ rzek na wyspach 8–56 nie wraca samym progiem (T8–T40 = 0/0/0), bo blokuje go bilans 1:4:16. To zmiana reguły gry, nie parametru. Kod (b) NIE został wprowadzony i prawidłowo nie został zgadnięty.

## Własne bramki FC (kandydat 21dcf8f42, gra/, node_modules z npm ci --ignore-scripts)
- tsc --noEmit: 0 błędów (brak wyjścia)
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0
- river-mouth-gap-scaled-test: 10 pass / 0 fail (w tym B1 0 z 81, C1)
- river-mouth-gap-enforce-test: 4/0; river-coast-streams-q47b-test: 12/0; river-sea-buffer-test: 9/0
- Pomiary z raportu operatora (10-matrix-raw.jsonl) NIE powtórzone przeze mnie w całości (NIE ZMIERZONO ponownie); polegam na spójności testu B1 uruchomionego niezależnie.

## Ocena zarzutów i obrony
1. (b) niespełnione: ZASADNY, ale to nie wada wykonania, tylko jawny DECISION_REQUIRED operatora. Nie blokuje integracji (a); (b) zostaje otwarte do rundy 3.
2. Override setRiverTreeMinMassOverride w kodzie produkcyjnym: ODDALONY (nit). Ten sam wzorzec co istniejące setRiverTreeModeOverride/setRiverCoastStreamsLargeOverride; domyślne zachowanie bez zmian.
3. Luka B1 dla lądów 57+: obrona NAPRAWIONA asercją C1 (zweryfikowane, 10/0).
4. Wzór √ zamiast liniowego: ZASADNY jako założenie do potwierdzenia przez właściciela (ląd 8→3, 20→4, 40→6). Nie błąd.
5. Pomiary niekompletne (czas vs r5, Ziemia 168x120, LEG tylko ziarno 42): ZASADNY, oznaczone NIE ZMIERZONO; nie zmienia poprawności (a). Do uzupełnienia przy rundzie 3.
6. Osierocony komentarz: NAPRAWIONY (diff potwierdza usunięcie).
Uwaga własna: test B1 używa tej samej funkcji limitu co generator, więc nie wykryje błędnego wzoru; wzór chroni asercja A (mutacja czerwona wg obrony: f(8)=7 -> FAIL A2; NIE powtórzone przez FC).

## BLOKADY
- (b) i potwierdzenie wzoru √/progu 57 wymagają decyzji właściciela (ABC wg zasad, turniej C-018).
- Kandydat na 839d7e7de, nie na main po FALACH 954–958/SEED1ND/RIVSLOW: konflikt w gen-helpers.ts rozwiązuje orkiestrator.
- Czas generowania względem r5 (+15%): NIE ZMIERZONO.

RUNDY: 2/5 użyte (operator r1, obrona r2); ten FC = werdykt dla r2.
NASTĘPNY KROK: orkiestrator: pytanie ABC o (b) i potwierdzenie wzoru; runda 3 z wybranym wariantem; integracja (a) wg kolejki #300.
DEPLOY/PUSH: NIE WYKONANO
