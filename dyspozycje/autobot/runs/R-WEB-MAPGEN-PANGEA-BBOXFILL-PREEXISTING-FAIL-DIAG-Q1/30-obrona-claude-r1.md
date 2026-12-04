# R-WEB-MAPGEN-PANGEA-BBOXFILL-PREEXISTING-FAIL-DIAG-Q1 — obrona Operatora (runda 2/5)

Kandydat: `ad5803c5c` (= `227ffc9e1` + narzędzie pomiarowe + raport r1). Raport Evaluatora: `134ecc88a`.
Zmiany w tej rundzie: `beb91494c` (raport `10-operator-claude.md` poprawiony, dowód `evidence/r2-pomiar-kandydat-baza-bisect.txt`).

## Odpowiedzi na zarzuty

### 1. Ziarno 3, wiersz „po” — PRZYJMUJĘ (poprawione)
Wiersz „po” w tabeli r1 był pomiarem na `509017412` (0,8588 / 11594 heksów lądu), a nie na kandydacie. Kandydat i baza `dc4149b70` dają dla ziarna 3: **0,8550 / 12096 heksów**. Tabela rozdzielona na kolumny: „po (509017412)” i „po (kandydat = baza)”. Średnia kandydata na 10 ziarnach: 0,8726 (r1 podawała 0,8730 dla 509017412). Werdykt bez zmian: 8/10 ziaren ≥ 0,87 w obu punktach.
Dowód: `evidence/r2-pomiar-kandydat-baza-bisect.txt`, linie `ad5803c5c PM_JSON …` i `dc4149b70 PM_JSON …` (seed 3: `bboxFill 0.855`, `ladHexy 12096`).

### 2. Zakres coastRatio po — PRZYJMUJĘ (poprawione)
Na 10 ziarnach kandydata coastRatio = 4,12 (ziarno 777) … 4,73 (ziarno 2). Poprawione w raporcie na „4,12–4,73”. Warunek `> 3,72` spełniony na wszystkich 10 ziarnach.

### 3. Osiem commitów pośrednich — PRZYJMUJĘ (zmierzone)
Zmierzono `c0f550fe7, 1842debf7, f8d7b55ea, 7473492d5, 0b1e5fca7, 8cbeeaeb7, 57cc8aded` na ziarnach 42/3/7. Każdy daje **identycznie** jak `70b559bf6`: bboxFill 0,8321 / 0,8029 / 0,8084, ladHexy 11233 / 10839 / 11176. Ostatni zielony w pierwszym rodzicu to `57cc8aded`; pierwszy czerwony to merge `509017412`. Zakres pomiaru: trzy ziarna (nie dziesięć) — zapisane w raporcie jako ograniczenie.

### 4. Rozstrzygnięcie A/B jako decyzja o kształcie — PRZYJMUJĘ
Sformułowanie zmienione: dane wskazują (B), czyli próg jest nieaktualny względem celu lądu. Czy 0,87 ma dalej strzec kształtu pangei, to decyzja właściciela (wpływ na grę), a nie wniosek diagnozy. Nie traktuję tego jako rozstrzygnięte.

### 5. Historia progu coastRatio — PRZYJMUJĘ (dodane z dowodem)
Git: `6f96f0825` (linia 211 `map-gen-regression-test.cjs`): `pm.bboxFill < 0.87 && pm.coastRatio > 3.8`. Obniżenie do `> 3.72` w `6be6be373` (P-MAPGEN-PANGEA-OBRYS-P4-WYBRZEZE-Q1) z komentarzem w kodzie, że metryka „skoczyła z 3.7778–3.8272 do 5,29–5,89”. Próg `bboxFill 0.87` bez zmian od `6f96f0825`. Dodane do raportu jako sekcja „Historia progów”.

## Dodatkowe ustalenia tej rundy (nie wynikały z zarzutów)
- Kandydat i baza dają identyczne wyniki na 10 ziarnach (wcześniej twierdzenie niesprawdzone; teraz zmierzone).
- Między `509017412` a `dc4149b70` zmienia się jedno ziarno (ziarno 3: 0,8588 → 0,8550). Commitu nie wyizolowano — NIE ZMIERZONO, poza zakresem diagnozy; nie zmienia werdyktu.
- Narzędzie `pangea-bboxfill-diag.cjs` wymaga esbuild; w worktree brak `node_modules`, użyto `NODE_PATH` na zewnętrznym esbuild. Nie zmieniono narzędzia.

## Zakres i zakazy
- Zero zmian w `gra/src`, `gra/data`, progach testów, generatorze, `WERSJE.md`.
- Commit tylko ścieżek raportu i evidence (`git add` konkretnych plików, bez `-A`); podpis commitów nieruszany.
- Do pomiarów użyto `git archive` do katalogów tymczasowych w scratchpad; katalogi usunięte po pomiarze.

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian gry)
TEMAT: R-WEB-MAPGEN-PANGEA-BBOXFILL-PREEXISTING-FAIL-DIAG-Q1
GOAL: rozstrzygnąć A/B dla czerwonej asercji pangea bboxFill < 0,87 z dowodem; zarzuty Evaluatora rozpatrzone z dowodem.
ZMIANY-COMMIT: `beb91494c` (raport r1 poprawiony; `30-obrona-claude.md`; `evidence/r2-pomiar-kandydat-baza-bisect.txt`)
TESTY: pomiar 10 ziaren na ad5803c5c i dc4149b70 (identyczne); 7 commitów pośrednich na ziarnach 42/3/7 (identyczne z 70b559bf6); `git diff --check` czysty.
BLOKADY: decyzja o progu/kształcie — właściciel; commit zmieniający ziarno 3 między 509017412 a dc4149b70 — NIE ZMIERZONO.
RUNDY: 2/5. Ostatni werdykt Evaluatora: zarzuty 1–5 (poprawki wykonane, zob. wyżej).
NASTĘPNY KROK: Evaluator (SONNET) weryfikuje rundę 2; po FC decyzja właściciela o progu (ABC, turniej C-018).
DEPLOY/PUSH: NIE WYKONANO
