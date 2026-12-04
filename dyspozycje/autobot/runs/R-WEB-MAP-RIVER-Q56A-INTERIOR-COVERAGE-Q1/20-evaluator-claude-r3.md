# Evaluator r3 — R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: Q56=A — pokrycie wnętrz dużych lądów rzekami wraca do dawnego poziomu przy limicie ujść 7.
ZMIANY/COMMIT: oceniany kandydat 2494088581e1971f2c0f185e1bf28ebf3fd82c5f (baza 61e8b9c00074e028d3579356a50d270bc1e8b9fd). `git diff --name-only` = 4 pliki, wszystkie w allowliście: gra/src/map/gen-helpers.ts, gra/tools/river-interior-coverage-measure.cjs, gra/tools/river-interior-coverage-test.cjs, runs/…/10-operator-claude.md. Brak zmian poza zakresem; w testach nic nie osłabiono (progi 4%/1,6 zostały, dodano B3 i klasę wysp).

TESTY (odtworzone samodzielnie, surowe wyjście /tmp/q56ev/*.log):
- tsc --noEmit: exit 0
- river-interior-coverage-test: 40 pass / 0 fail
- river-mouth-gap-scaled 10/0; river-mouth-gap-enforce 4/0; river-coast-streams-q47b 23 pass (wszystkie PASS); river-sea-buffer 9/0; river-tree-proportion 88/0
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0
- Własna mutacja 1 (RIV_ALGO=grow, stary algorytm): test 23 pass / 17 fail (wykrywa).
- Własna mutacja 2 (poluzowany cel generatora RIV_GOAL_AVG=1.5, MAXD=9, OVER5=0.05): 33 pass / 7 fail (B3a na Kontynentach i Wyspach oraz B3b Wyspy 777 czerwone) — test dowodowy faktycznie ogranicza cel generatora.
- Własny pomiar gęstości (Kontynenty 84×60 s42, ląd 0,3): patrz zarzut 3.
- NIE ZMIERZONO: czas CPU (maszyna load ~10, nie powtarzałem pomiaru operatora: off/on +2,0%/−1,1% — przyjęte z raportu), stałe OLD_LEVEL (dc4149b70 nie odtwarzałem; narzędzie nie działa na tamtym kodzie), wygląd w przeglądarce.

ZARZUTY:
1. Zakres rozszerzony poza „duże lądy”. gen-helpers.ts: `RIVER_INTERIOR_COVER_MIN_MASS = 8` (faza obejmuje masy 8–56, w tym małe wyspy). Dispatch i ECHO Q56=A mówią o DUŻYCH lądach; małe lądy to obszar Q55/Q61 (RIVQ55C r2 w kolejce). Skutek: faza Q56 zmienia rzeki na małych wyspach (Wyspy: 57→215 ścieżek). Operator zgłosił to jako założenie 1; wymaga decyzji, nie jest samo w sobie błędem kodu.
2. Cel przekracza „dawny poziom”. Cel generatora = średnia ≤ 0,8, 0 pól >5, najdalsze ≤5 na każdej masie, a dawny poziom na Ziemi to 1,50–1,59. Ziemia 42: 128 → 296 ścieżek (dawny układ 128), średnia 0,76 vs dawna 1,50; Kontynenty 777: 64 → 221. Test B3 sprawdza tylko ograniczenie z góry odległości (nie zbyt gęsto), więc nadmiar rzek nie jest nigdzie testowany. Gęstość 2–4× i brak oceny wizualnej (założenie 5 operatora).
3. Suwak gęstości rzek zneutralizowany. Własny pomiar Kontynenty 84×60 s42, faza włączona: low 197 ścieżek (śr. 1,033), high 181 (śr. 0,814); medium (z raportu operatora) 218. Czyli „low” daje WIĘCEJ rzek niż „high”; faza pokrycia ignoruje ustawienie gęstości (bez fazy: low 77, high 102 — kolejność poprawna). Poziom maksymalny (high) wygląda dobrze, ale ustawienia niższe tracą sens. Wymaga decyzji (np. cel zależny od gęstości albo faza tylko przy high).
4. Test B3 opiera się na stałych OLD_LEVEL z pomiaru r2 na dc4149b70, których nie można odtworzyć obecnym narzędziem; dawny układ ma inną strukturę (36–58 rzek głównych) i łamał limit 7. Tolerancja B3b zawiera luz bezwzględny 0,5 pp (≈ całkowita wartość dawnych 0–1%), więc dla >5 pól test jest słaby. Uwaga, nie błąd.
5. Kontynenty 42: 0,33% lądu >5 pól (najdalsze 11) — cel „0 pól >5” niespełniony dla mas <8 pól (poza zakresem fazy); mieści się w luzie testu. Uwaga.
6. Higiena kodu (nit): w produkcyjnym module zostały: gałąź `grow` (kod martwy domyślnie), moduł-globalne zmienne strojenia `riverInteriorCoverTuning` + `onAttempt`, nieużywana już stała `RIVER_INTERIOR_EXTRA_ROUNDS` używana tylko przez 'grow'. Domyślne {} → zachowanie deterministyczne (C: hash A=B zielony), ale warto uprościć przy integracji.

Brak zarzutów dot.: allowlisty, limitu ujść 7 (0 łamań na 9 mapach + własne testy), proporcji drzewa 88/0, determinizmu, regresji czasu (wg raportu ≤ +2,5% CPU; niezależnie niepotwierdzone — NIE ZMIERZONO).

BLOKADY: brak (node_modules podlinkowane z sąsiedniego worktree, nieśledzone).
RUNDY: Evaluator r3 / 5
NASTĘPNY KROK: Obrona, Final Control; decyzja orkiestratora/właściciela w sprawie zarzutów 1–3 (zakres mas ≥8, cel gęstości, suwak gęstości).
DEPLOY/PUSH: NIE WYKONANO
