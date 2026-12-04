# R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1 — obrona Operatora (runda 2/5)

STATUS: BLOCK (zarzuty 1, 2 i 5 przyjęte, nie naprawione w tej rundzie; zarzuty 3 i 4 przyjęte częściowo; zarzut 6 częściowo odrzucony z dowodem, reszta naprawiona)
DOMAIN: GAME (pomiar; zero zmian w gra/src, gra/data, gra/tools)
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1
GOAL: sprawdzić, czy po naprawie liczników zerowego zaufania (kandydat 91be0e0ea) wczytany zapis rozjeżdża się z grą ciągłą na innych ziarnach/cywilizacjach; wskazać kolejne niezapisywane stany AI (m.in. resetNeighborTenureSession).
KANDYDAT: 1c0722a8968725ebe7223d3c73e5a2f2250ea02c (r1) → obrona na tym samym ID, checkout --detach 1c0722a89
BAZA: 91be0e0ea9bcd2040cd5ec6fd9a5754ed89600d5

## Odpowiedź na zarzuty Evaluatora (c8cf5335b)

### Zarzut 1 — brak T40 we wszystkich komórkach — PRZYJMUJĘ, NIE NAPRAWIONO
- Przyjmuję: dispatch wymaga T25 i T40, a matryca ma tylko tury 25..31.
- Dlaczego nie zrobiono: runner (`gra/tools/saveload-matrix-q2-runner.cjs`) checkpointuje wyłącznie CAŁE przebiegi (`<komórka>-<run>.json`), bez checkpointu wewnątrz przebiegu. Zmierzone czasy przebiegów T25 w tej rundzie: 6m12s (grecy control, 07:10:56→07:17:08), 5m59s (grecy control2, 07:17:12→07:23:11), 6m22s (grecy save, 07:23:15→07:29:37). T40 to 15 tur więcej niż T25 — szacunek (NIE ZMIERZONO, ekstrapolacja) ok. 2× dłużej, czyli ponad limit 590 s jednego wywołania Bash.
- Obejście „podział przebiegu” wymaga zapisu sejwu w T32 i wznowienia w nowym procesie Chromium — to zmiana runnera (nowy checkpoint), nie zrobiona w tej rundzie.
- Wynik: T40 NIE ZMIERZONO w żadnej komórce.

### Zarzut 2 — brak werdyktu resetNeighborTenureSession i brak mutacji — PRZYJMUJĘ, NIE NAPRAWIONO
- Werdykt: NIE ROZSTRZYGNIĘTY (bez zmiany w zmierzonych komórkach nie da się przypisać wpływu).
- Miejsca wywołania (zweryfikowane grepem na kandydacie): `gra/src/game/diplomacy-harder.ts:96` (definicja), `gra/src/main.ts:2862` (nowa gra), `gra/src/main.ts:10618` (wczytanie). Mutacja „zapisz/odtwórz licznik w kopii” wymaga haka w kopii (patrz zarzut 5) — nie przygotowano.

### Zarzut 3 — wąska matryca; brak weryfikacji civTypeId właścicieli — PRZYJMUJĘ, CZĘŚCIOWO NAPRAWIONO
- Naprawione: civTypeId właścicieli sprawdzony z surowych snapshotów (pole `civTypeId` jest w każdym mieście; pierwsza wersja raportu błędnie pisała, że go nie ma). Dla każdej tury T25..T31, każdego właściciela, mapa `ownerId → zbiór civTypeId` jest identyczna w kontrola1, kontrola2 i zapis we WSZYSTKICH 5 komórkach (wynik `civTypeIdWlascicieliRowne: true`, `node evidence/cmp.cjs`).
- Dołożona komórka: grecy s4242 T25 (3 przebiegi: control, control2, save) = RÓWNE w miastach, jednostkach, skarbie, żywności i civTypeId.
- Nie naprawiono (NIE ZMIERZONO): rzymianie s1337/s777, grecy s1337/s777, inne tury wejścia (T3/T10), wolne/wysokie tempo wzrostu. Komórki są 5 z 24 z planu runnera.

### Zarzut 4 — porównywane pola nie obejmują stanu AI — PRZYJMUJĘ, WYNIK ZAWĘŻONY (bez nowych pomiarów)
- Porównywane pola (cmp.cjs, snapBase): miasta (id, właściciel, q, r), jednostki, skarb, zapas żywności, civTypeId właścicieli, a w runnerze `turn/awaiting/endTurnInProgress`.
- NIE porównywane: dyplomacja/wojny/rozejmy, handel, religia, badania, liczniki sąsiedztwa (zerowe zaufanie, resetNeighborTenureSession), stan map AI.
- Korekta werdyktu: RÓWNE oznacza „równość tych pól w oknie T25..T31”, NIE równość stanu AI. Nie wolno z tego wnioskować o stanie AI.

### Zarzut 5 — brak hooków __aiDivSettings / __aiStateDiagTest i brak patcha — PRZYJMUJĘ (potwierdzone)
- Dowód: `grep -rn "__aiDivSettings\|__aiStateDiagTest" gra/src gra/tools` → trafienia TYLKO w `gra/tools/saveload-matrix-q2-runner.cjs` (linie 178–184, odwołania `window.__aiStateDiagTest.dump`, `window.__aiDivSettings.get/trace/zeroSnap/zeroRestore/setDifficulty`). Definicji w gra/src brak.
- Konsekwencja: flagi MATRIX_AIDIAG, MATRIX_SETTINGS, MATRIX_TRACE, MATRIX_ZERO, MATRIX_MUTATE_ZERO, MATRIX_MUTATE_DIFF nie działają (TypeError). Patch diagnostyczny w `runs/` nie został przygotowany — NIE ZMIERZONO. Kroki 2 i 3 dispatchu pominięte.

### Zarzut 6 — zanieczyszczone evidence; zaszyta ścieżka w cmp.cjs — PRZYJMUJĘ W CZĘŚCI, ODRZUCAM W CZĘŚCI Z DOWODEM
- ODRZUCAM (dowód: `tar -tzvf` oryginalnego archiwum z HEAD c-r1, 21 wpisów w `out/`): nie ma w nim plików `max-*.json`, `s7.json`, `mutant.txt`, `etap4-full.txt`, `probe.cjs`, `a7/b7/m7.json`. Zarzut wymienia nazwy, których archiwum nie zawiera.
- PRZYJMUJĘ i NAPRAWIONO: w archiwum było 8 plików spoza tematu: `run-egipt-4242.json`, `run-egipt-1337.json`, `run-grecy-4242.json`, `run-grecy-1337.json`, `scen-777-t5.json`, `scen-777-t6.json`, `compare-summary.json`, `dbg.json`. Usunięto. Zostało 12 plików T25 z r1 + 3 nowe (grecy s4242) + `SUMMARY.json` (z runnera, 4 pierwsze komórki) = 16 pozycji.
- PRZYJMUJĘ i NAPRAWIONO: `cmp.cjs` miał zaszytą ścieżkę scratchpadu sesji. Nowa wersja bierze katalog z argumentu, domyślnie `./out` względem pliku, i porównuje wszystkie komórki znalezione w katalogu. Uruchomiona na czystym archiwum: 5 komórek, wszystkie RÓWNE.

## Wyniki obrony (pomiar T25, 5 komórek × 3 przebiegi = 15 przebiegów)

Ustawienia (runner MAX_PARAMS, zweryfikowane w `settings` każdego pliku): difficulty `hard` (Trudny), diplomacyWarLevel `trudna`, kulturaReligiaLevel `trudny`, kulturaReligiaLevelAI `trudny`, kosztJednostekPace `wysoki`, civTypesCount 14, rivers `Dużo`, barbarzyńcy trudni, cityStates 2, rywale 2, MATRIX_TOPUP=300. Niezweryfikowane jako maksimum: `buildingCostPace` (wysoki, runner MATRIX_BCP), `wzrostLudnosciPace` (ustawiany per komórka na `wysoki`) — NIE SPRAWDZONO, czy to najwyższy dostępny poziom w UI; zapisane jako ograniczenie.

| Komórka (T25, tury 25..31) | kontrola1 vs kontrola2 | kontrola1 vs zapis | civTypeId właścicieli (3 przebiegi, każda tura) | post-zapis vs kontrola T25 | Werdykt |
|---|---|---|---|---|---|
| egipt s4242 | 0 różnic | 0 różnic | równe | 0 różnic | RÓWNE (pola zmierzone) |
| rzymianie s4242 | 0 różnic | 0 różnic | równe | 0 różnic | RÓWNE (pola zmierzone) |
| egipt s1337 | 0 różnic | 0 różnic | równe | 0 różnic | RÓWNE (pola zmierzone) |
| egipt s777 | 0 różnic | 0 różnic | równe | 0 różnic | RÓWNE (pola zmierzone) |
| grecy s4242 (nowa, r2) | 0 różnic | 0 różnic | równe | 0 różnic | RÓWNE (pola zmierzone) |

Zapis zakończony sukcesem we wszystkich 5 komórkach (`saveInfo.saved=true`, turAtSave=25). Błędy stron i przebiegów: 0. Surowe dane: `evidence/matrix-t25-raw.tar.gz` (16 plików, JSON), porównanie: `evidence/cmp.cjs`.

Uwaga o determinizmie: kontrola1 = kontrola2 we wszystkich 5 komórkach, więc żadna nie jest NIEPORÓWNYWALNA. SEED1ND (różne cywilizacje AI przy tym samym ziarnie w ~15–25% przebiegów) nie został osobno zbadany — civTypeId równe w tych 5 komórkach jest tylko dla tych 5 uruchomień.

## Werdykty końcowe kryterium binarnego

- Tabela komórek ≥4 z dwiema kontrolami: SPEŁNIONE w T25 (5 komórek). T40: NIE ZMIERZONO.
- Werdykt resetNeighborTenureSession: NIE ROZSTRZYGNIĘTY (brak mutacji, brak hooka).
- Pola stanu AI: NIE ZBADANE (zarzut 4).
- Dane JSON w evidence (tar.gz): TAK. Raport: TAK.

## Zmiany w tej rundzie

- `evidence/matrix-t25-raw.tar.gz`: wymieniony na czysty zestaw (16 pozycji, grecy s4242 dołożony).
- `evidence/cmp.cjs`: przepisany (brak zaszytej ścieżki, dodany civTypeId).
- `30-obrona-claude.md`: ten raport.
- Nie zmieniono: gra/src, gra/data, gra/tools, WERSJE.md, gra-robocza, rust-port.

## TESTY

- `npm ci --ignore-scripts` (gra/): exit 0.
- `vite build` do `<scratchpad>/sq2-dist`: OK, built in 18.09s (wyjście `vite.js build`).
- Matryca T25: 5 komórek × 3 przebiegi = 15 przebiegów (z tego 3 nowe w tej rundzie: grecy control 6m12s, control2 5m59s, save 6m22s); 0 błędów.
- `node evidence/cmp.cjs <out>`: 5 wierszy, wszystkie `kontrola1VsKontrola2: []`, `kontrola1VsZapis: []`, `civTypeIdWlascicieliRowne: true`, `postZapisVsKontrolaT25: []`, `saved: true`, `bledy: 0`.
- tsc / testy jednostkowe: nie uruchamiano (dispatch ich nie wymaga; zero zmian w kodzie).

## BLOKADY

1. T40 nie zmierzone w żadnej komórce — runner bez checkpointu wewnątrz przebiegu; T40 przekracza limit 590 s jednego wywołania (oszacowanie ~2× T25, NIE ZMIERZONO).
2. Brak mutacji resetNeighborTenureSession (brak haka w kopii; zarzut 5).
3. Hooki diagnostyczne __aiDivSettings / __aiStateDiagTest nie istnieją w gra/src — runner ma martwe flagi MATRIX_*.
4. Szerokość: 5 z 24 komórek; brak rzymian s1337/s777, grecy s1337/s777.
5. Pola AI (dyplomacja, handel, religia, badania, liczniki sąsiedztwa) nie porównywane.
6. Nie zmierzono `wzrostLudnosciPace` i `buildingCostPace` jako maksimum UI.

## Zdarzenia procesowe

- Dwa wcześniejsze procesy `timeout` nie były w tej rundzie potrzebne: każdy przebieg uruchomiono w osobnym wywołaniu (`MATRIX_RUNS=<jeden>` + budżet 1 s, bo runner nie startuje nowego przebiegu po przekroczeniu budżetu).
- Nie użyto `run_in_background`. Nie użyto `git add -A`. Nie użyto `--no-gpg-sign`.
- Katalog `/tmp` nie był używany do wyników: wyniki w katalogu scratchpadu sesji; po pracy usunięto `ev-x`, `ev-final`, `ev-orig.tar.gz` z scratchpadu (dane wejściowe zostały w archiwum w repo).

## RUNDY

2/5 (runda obronna). Ostatni werdykt Evaluatora r1: FAIL (c8cf5335b). Ta runda: BLOCK (T40 i mutacje wymagają zmiany runnera i haków; nie zrobiono w tej rundzie).

## NASTĘPNY KROK

Decyzja orkiestratora (nie Operatora): (a) w następnej rundzie tego samego ID — checkpoint sejwu w runnerze po T32 + wznowienie w nowym procesie, potem T40 w 4+ komórkach z dwiema kontrolami; (b) patch diagnostyczny w runs dodający `window.__aiDivSettings` i `window.__aiStateDiagTest` do kopii main.ts + mutacja resetNeighborTenureSession; (c) rozszerzenie matrycy do 24 komórek planu runnera (co najmniej rzymianie/grecy s1337/s777).

UWAGI-DLA-ORKIESTRATORA: runner `gra/tools/saveload-matrix-q2-runner.cjs` ma flagi MATRIX_AIDIAG/MATRIX_SETTINGS/MATRIX_TRACE/MATRIX_ZERO/MATRIX_MUTATE_* wskazujące na nieistniejące hooki — martwy kod (poza zakresem tej diagnozy; nie zmieniano). Pytania do właściciela: brak (zero decyzji gry w tej rundzie).

DEPLOY/PUSH: NIE WYKONANO
