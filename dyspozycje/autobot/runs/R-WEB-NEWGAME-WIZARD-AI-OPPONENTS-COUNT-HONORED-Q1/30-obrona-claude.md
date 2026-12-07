# R-WEB-NEWGAME-WIZARD-AI-OPPONENTS-COUNT-HONORED-Q1 — obrona Operatora (runda 2/5)

STATUS: DECISION_REQUIRED
DOMAIN: GAME (kreator nowej gry → przydział cywilizacji AI)
TEMAT: R-WEB-NEWGAME-WIZARD-AI-OPPONENTS-COUNT-HONORED-Q1
GOAL: liczba rywali AI = wybór „Cy” − 1 (Q93=A), z pomiarem stanu obecnego i po zmianie.
BAZA: 032cc1cc5 (origin/main); kandydat obrony oparty na 72abdfc0d.

## Stan po pomiarach (rzetelnie, z surowych wyjść)

1. Menu kreatora („Cy”, pomiar `pomiary/menu-entry.ts`, odczyt):

| Epoka startu | Standardowy | Duży | Ogromny |
|---|---|---|---|
| Kamień (8 cywilizacji w rosterze) | 4 / 5 / 7 | 5 / 6 / 8 | 6 / 7 / 8 |
| Brąz | 5 / 6 / 8 | 8 / 9 / 11 | 10 / 11 / 13 |
| Żelazo (15 cywilizacji) | 5 / 6 / 8 | 9 / 10 / 12 | 11 / 12 / **14** |

   Maksymalny wybór „Cy” = 14 istnieje tylko dla Ogromnego w epoce Żelaza. Rywali AI = „Cy” − 1, czyli najwięcej 13.
   Najwięcej rywali AI w menu: Kamień Standardowy 6, Kamień Duży/Ogromny 7, Standardowy Żelazo 7, Ogromny Żelazo 13.

2. Przydział cywilizacji AI (`assignAiCivTypes` z `src/game/civ-roster.ts`, ta sama funkcja co `fillAiOwnerCivMap` w main.ts): uruchomiony przez `gra/tools/newgame-ai-opponents-count-honored-test.cjs`, wynik na bazie (bez zmian w kodzie gry):
   - Żelazo, „Cy” 14, 13 właścicieli AI, ziarna 42/1337/4242 → 13 różnych cywilizacji AI (3/3 PASS).
   - Żelazo, „Cy” 7 → 6 (3/3 PASS); „Cy” 3 → 2 (3/3 PASS).
   - Kamień, „Cy” 8 → 7 (3/3 PASS). Pula epoki Kamienia = 8 cywilizacji, więc to twardy limit danych.
   - Kamień, „Cy” 14 (wartość spoza menu) → 7 (PASS, przypięte jako znany limit).
   - Łącznie: 13 PASS / 0 FAIL.

3. Mutacja (kopia `civ-roster.ts`, zmiana `pickActiveCivPool` na `min(aktywneTypy, 1+numAi, 8)`): test wykrywa regresję 3/3 FAIL na Żelazo „Cy” 14 (różnych = 7, właścicieli = 13). Dokładnie ten wzór to zgłoszony objaw „14 → 7”. Plik przywrócony z kopii (`git status` czysty poza nowym testem).

4. Pomiar liczby klastrów (`pomiary/run-count.cjs`, Standardowy, Pangea, Kamień, ziarno 42): wybór 3 → 3 klastry; wybór 7 → 7; wybór 14 → 8 (obcięcie do rosteru epoki = 8). Zgodne z raportem r1.

5. Ogromny + Żelazo + 14 (`pomiary/run-count.cjs`, `CIV_ROZMIAR=ogromny`): przebieg uruchomiony w tle, po ok. 35 min bez wyniku (generowanie mapy). Proces zatrzymany. NIE ZMIERZONO.

## Odpowiedź na zarzuty Evaluatora

1. Brak implementacji, nowego testu czerwony→zielony i mutacji — CZĘŚCIOWO PRZYJMUJĘ. Nie zmieniłem kodu gry: na bazie ścieżka Żelazo honoruje wybór (13 AI dla „Cy” 14, zmierzone 3/3). Jedyny zmierzony limit (7 rywali) to twarda pula epoki Kamienia (8 cywilizacji w `civs.json`, `epokaWejscia`). Usunięcie tego limitu to zmiana danych i balansu, a nie błąd kodu — patrz pytanie w sekcji „Decyzja wymagana”. Dodano test przypinający (13 PASS) i mutację (3 FAIL), ale NIE czerwony→zielony, bo na bazie nie ma czerwonego przypadku w ścieżce Żelaza.
2. Brak pomiaru po zmianie (liczba AI 3/7/14, czas generowania, tura AI 14 vs 7) — PRZYJMUJĘ. Zmiany w kodzie gry nie ma, więc „po” = „przed”. Liczby AI zmierzone testem (ziarna 42/1337/4242). Czas generowania i czas tury AI NIE ZMIERZONO (brak zmiany implementacji; pełny start świata w Node jest kosztowny).
3. Brak pomiaru w realnym starcie (`main.ts assignAiCivTypes`) — PRZYJMUJĘ częściowo. Test wywołuje tę samą funkcję z tymi samymi argumentami co main.ts (`allCivIds` = `civIdsAvailableAtGameEpoch`, `aktywneTypy` = `_menuCivTypesCount`). Pełny start w przeglądarce NIE ZMIERZONO.
4. Niespójność „Kamień max 8 / Standardowy max 8” — PRZYJMUJĘ. Tabela jest poprawna, zdanie było błędne. Poprawne liczby w punkcie 1 powyżej (wartości w tabeli to „Cy”, a rywale = „Cy” − 1; Kamień Standardowy max to 7 „Cy”, czyli 6 rywali). Menu Standardowego nie oferuje 14 w żadnej epoce (max 8).
5. Pytanie ABC niezgodne z zasadami (żargon, brak 2 za/2 przeciw, rekomendacja w subagencie) — PRZYJMUJĘ. Poniższe pytanie napisane wg zasad; rekomendacji nie podaję — orkiestrator redaguje i dodaje turniej C-018.
6. Pomiar Ogromny+Żelazo+14 porzucony bez alternatywy — PRZYJMUJĘ. Alternatywa (tylko computeClusters po generateMap) też wymaga generowania mapy; przebieg ponad 35 min. NIE ZMIERZONO, ryzyko do zamknięcia w osobnym temacie z dłuższym limitem.
7. `run-count.cjs` z zaszytym OUTDIR — PRZYJMUJĘ, poprawione: domyślny katalog to `os.tmpdir()/civ-count-measure`, nie zależy od nazwy workflow.
8. Brak `00-dispatch-DODATEK-claude.md` na gałęzi — PRZYJMUJĘ jako uwagę procesową. Plik nie istnieje na `origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0` ani na `main`; pracowano wg `00-dispatch.md`.

## Co zmieniono w tej rundzie

- NOWY `gra/tools/newgame-ai-opponents-count-honored-test.cjs` (test przypinający, 13 PASS).
- `dyspozycje/autobot/runs/R-WEB-NEWGAME-WIZARD-AI-OPPONENTS-COUNT-HONORED-Q1/pomiary/run-count.cjs` (domyślny OUTDIR).
- Ten raport.
- `gra/src/**`: BEZ ZMIAN (przywrócone po mutacji, sprawdzone `git status`).
- `npm ci --ignore-scripts` w `gra/` (katalog node_modules, ignorowany przez git).

## Testy

- `node tools/newgame-ai-opponents-count-honored-test.cjs`: 13 PASS / 0 FAIL (baza = kandydat, bez zmian w src).
- Mutacja cap=8: 3 FAIL (Żelazo 14 → 7 różnych), przywrócono.
- `node tools/civ-roster-test.cjs`: 115 passed, 0 failed.
- `node tools/civ-configurator-opponent-test.cjs`: 41 passed, 0 failed.
- `tsc --noEmit`, logic-test, tech-tree-test, research-test, unit-replace-test, combat-test, ai-test: NIE URUCHAMIANO — brak zmian w `gra/src`; pliki kodu gry nie zmieniły się względem bazy.

## Decyzja wymagana (do orkiestratora — szkic dla właściciela, bez rekomendacji)

Sytuacja w grze: w Epoce Kamienia są tylko 8 cywilizacji, więc gracz może mieć najwyżej 7 rywali AI. Ostatnie wybory w kreatorze (do 14) są dostępne tylko w Epoce Żelaza (Ogromny). Pytanie: czy w Epoce Kamienia ma być możliwe więcej niż 7 rywali?

- A: Zostaje jak jest. W Epoce Kamienia najwięcej 7 rywali; kreator pokazuje to samo. Za: brak zmian balansu i historii epoki; gra tak działa od dawna. Przeciw: gracz, który chce 14 rywali, musi wybrać inną epokę startu.
  Konsekwencja implementacyjna: brak zmian w kodzie gry.
  Konsekwencja testowa: test `kamien cy=8 → 7` zostaje bez zmian.
- B: W Epoce Kamienia można mieć więcej rywali, bo do tej epoki dodaje się więcej cywilizacji z epoki Brązu. Za: wybór gracza działa wszędzie tak samo. Przeciw: zmienia się, które narody grają od początku gry; wymaga decyzji, które narody dodać.
  Konsekwencja implementacyjna: zmiana pola epoki wejścia w danych cywilizacji (`civs.json`) dla wybranych narodów.
  Konsekwencja testowa: testy rosteru (`civ-roster-test`, `civ-configurator-opponent-test`) i nowy test kamienia zmieniają oczekiwania.
- C: Zostaje jak w A, ale kreator w Epoce Kamienia pokazuje wprost napis z powodem limitu (ile rywali jest maksimum i dlaczego).
  Konsekwencja implementacyjna: jeden napis w kreatorze (`newGameFlow.ts`), bez zmian danych.
  Konsekwencja testowa: test kreatora na napis; reszta bez zmian.

Szczegóły (dla orkiestratora, nie do pokazania graczowi): `civs.json` epokaWejscia; `clusters.ts` rosterCap; `civ-roster.ts` pickActiveCivPool; `newGameFlow.ts` syncCivTypesOptions.

Czy zmiana Q93=A jest spełniona przy wyborze Żelaza? Tak, zmierzone 13 AI dla „Cy” 14 na 3 ziarnach. Jeśli właściciel uzna, że Kamień też ma honorować wybór, potrzebny jest wariant B.

## BLOKADY

- Decyzja właściciela (A/B/C powyżej) dotycząca limitu Epoki Kamienia.
- Ogromny+Żelazo+14 NIE ZMIERZONO (przebieg >35 min, zatrzymany).
- Czas generowania i czas tury AI 14 vs 7 NIE ZMIERZONO (brak zmiany implementacji).
- Pełny start gry w przeglądarce (main.ts) NIE ZMIERZONO.
- Objaw „14 → 7” z UI (przywrócenie zapisanego wyboru po zmianie epoki) NIE ZMIERZONO: menu DOM nie jest testowane w Node. Hipoteza: `syncCivTypesOptions` przycina zapisane 14 do maksimum epoki (8), co daje 7 rywali. To wymaga testu w przeglądarce.

## RUNDY

2/5 — runda obrony. Ostatni werdykt Evaluatora: FAIL (8 zarzutów). Decyzja wymagana: tak (wariant A/B/C).

## NASTĘPNY KROK

Orkiestrator zadaje pytanie A/B/C przez turniej C-018. Po odpowiedzi: wariant A lub C → test kreatora i zamknięcie; wariant B → osobna runda z danymi cywilizacji i pełnym pomiarem 3/7/14 na 3 ziarnach.

## DEPLOY/PUSH: NIE WYKONANO
