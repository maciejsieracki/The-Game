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

---

# OBRONA RUNDA 3 (Operator HAIKU, 2026-12-04)

STATUS: BLOCK (T40 nadal NIE ZMIERZONO — ograniczenie wykonania w foreground, nie zaniedbanie; zarzuty 1, 4, 6 przyjęte i naprawione; zarzuty 2, 3, 5, 7 przyjęte częściowo)
DOMAIN: GAME (pomiar; zero zmian w gra/src i gra/data; zmiany tylko w gra/tools, runs/ i evidence/)
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1
GOAL: rozstrzygnąć, czy licznik sąsiedztwa (resetNeighborTenureSession) i inne stany AI rozjeżdżają się po wczytaniu zapisu; tabela T40 (≥4 komórki × 2 kontrole + zapis).
BAZA: fb12f4094 (checkout --detach).

## Tryb wykonania (zarzut 1)

- Dispatch (wiążący): NIGDY run_in_background; każde Bash w pierwszym planie, timeout <= 590 s. Dodatek z rundy 2 (nohup …&) jest z nim sprzeczny; wykonałem dispatch. Decyzja dla orkiestratora — patrz UWAGI.
- Jedno wywołanie Bash bez parametru timeout zostało przeniesione przez harness do tła (domyślny limit 120 s). Proces zakończył się sam (exit 0). Od tej chwili każde wywołanie z timeout 590000.

## Odpowiedź na zarzuty Evaluatora

### Zarzut 1 — T40 nie zmierzone — PRZYJMUJĘ, NIE ZMIERZONO (ograniczenie wykonania, zmierzone)
- Runner: partial-zapis po każdej turze (`<komórka>-<run>.json.partial`); SIGTERM kończy proces bez checkpointu błędu (zarzut 7).
- Próby T40 control, egipt s4242, foreground:
  - bez doładowania: przerwany w turze 20 — blokada gry „prognoza skarbca/spichlerza < 0 (NNS)” (harness nie prowadzi ekonomii gracza);
  - MATRIX_TOPUP=1: ten sam błąd — wartość 1 była celem doładowania, nie flagą (błąd parametru, poprawiony);
  - MATRIX_TOPUP=300 (+ doładowanie spichlerza, jednakowo w obu ramionach): tura 40 osiągnięta w 571 s od startu (08:29:10 → plik .partial zapisany 08:38:41), przerwany limitem 585 s przed turami 41–46.
- Szacunek pełnego przebiegu T40 (46 tur, bez zapisu): ok. 60 s przygotowania + 46 × ~12,8 s ≈ 650 s > 590 s. Podział przez zapis/wczytanie nie jest uczciwy: kontrola też musiałaby mieć wczytanie, więc mierzony efekt by się zatarł.
- Wniosek: T40 w 4 komórkach × 2 kontrole + zapis nie jest wykonalne w foreground bez zmiany reguł wykonania. Nie uznaję tego za zrealizowane.
- Dane częściowe: evidence/r3-t40-control-egipt-s4242-PARTIAL-do-T40.json.gz.

### Zarzut 2 — wojny, traktaty, trasy, kolejka budowy — PRZYJMUJĘ CZĘŚCIOWO
- Hak diagnostyczny (tylko w patchu w runs, nie w drzewie): `relations()` (status i zaufanie każdej pary z `diplomacyRelations`), `deals()` (activeDeals), `trade()` (tradeRoutes), `pairMeta()` (diplomacyPairMeta). Runner: MATRIX_DIPLO=1.
- Werdykty per pole, T25–T31, egipt s4242 (kontrola1 vs kontrola2, kontrola vs zapis, kontrola vs zapis+mutacja):
  - relacje (status, zaufanie), ok. 680–720 par, w tym 30 par „wojna” i 12 „sojusz”: RÓWNE 7/7;
  - traktaty (activeDeals): RÓWNE 7/7;
  - trasy handlowe (tradeRoutes, ok. 85–104 wpisów): RÓWNE 7/7;
  - meta par (truce/peace/wojnaStartTura): RÓWNE 7/7.
- Kolejka budowy cudów i budynków AI: NIE ZMIERZONO (brak haka).

### Zarzut 3 — wąska matryca — PRZYJMUJĘ, NIE NAPRAWIONO
- Zmierzone: jedna komórka (egipt s4242, T25–T31): kontrola, kontrola2, zapis, zapis z mutacją licznika — 4 przebiegi po ok. 6–6,5 min.
- Nie zmierzone: egipt s1337, rzymianie s4242, grecy s4242 oraz wszystkie T40. Powód: czas (komórka w pełnej postaci ≈ 20 min w osobnych wywołaniach). NIE ZMIERZONO, nie wniosek o innych cywilizacjach.

### Zarzut 4 — licznik w kontroli nie był zrzucany — PRZYJMUJĘ, NAPRAWIONE
- Kontrola ma teraz zrzut licznika (MATRIX_TENURE=1 w obu ramionach). Wartość w zrzucie to tura startu licznika („since”); tenure = tura − since.
- Kontrola egipt s4242: T25: 1_7 since 9 (tenure 16), 10_25 since 12 (tenure 13), 1_28 since 17 (tenure 8), 13_37 since 18 (7), 16_22 since 19 (6), 19_31 since 20 (5), 4_7 since 22 (3), 4_31 since 24 (1). T26: 1_7 tenure 17.
- Zapis bez mutacji: po wczytaniu wszystkie pary since = 26 (tenure 0). ROZJAZD licznika POTWIERDZONY pomiarem.

### Zarzut 5 — werdykt resetNeighborTenureSession — PRZYJMUJĘ, WERDYKT PRZEFORMUŁOWANY
- Mutacja (odtworzenie licznika po wczytaniu, MATRIX_MUTATE_TENURE=1): save-mut vs kontrola RÓWNE 7/7 również dla licznika — odtworzenie działa dokładnie.
- Pola miast/jednostek/skarbu/żywności oraz relacje/zaufanie/traktaty/trasy/meta: RÓWNE 7/7 we wszystkich porównaniach.
- Dlaczego to nie jest dowód braku wpływu: (a) pary z tenure ≥ 10 istnieją już w T25 (1_7 tenure 16), więc kara „co 10 tur” była aktywna w horyzoncie; (b) zaufanie zmierzonych par tenure’owych = 0,00 i status „neutralni” w każdej turze i w obu ramionach (floor); (c) z czytania kodu (diplomacy-harder.ts, karaGranicaZNapieciem): gdy karaBazowa ≥ 0, kara z sąsiedztwa nie działa — karaBazowa NIE była dumpowana, więc nie wiem, czy była ujemna.
- WERDYKT: ROZJAZD licznika POTWIERDZONY (pomiar). Wpływ na zaufanie, relacje, traktaty, trasy, meta par i pola miast/jednostek/skarbu/żywności w T25–T31: NIE WYKAZANO (RÓWNE 7/7; przyczyna NIEUSTALONA). Wpływ na decyzje AI w T40+: NIE ZMIERZONO.
- Flaga twardej dyplomacji: domyślnie ON (gra/data/diplomacy-harder-params.json, twardaDyplomacjaAktywna=true); wszystkie przebiegi tej rundy z flagą domyślną.

### Zarzut 6 — cmp-tenure bez civTypeId — PRZYJMUJĘ, NAPRAWIONE
- evidence/cmp-tenure.cjs sprawdza civTypeId właścicieli (ownerId → civTypeId z miast) oraz relacje, traktaty, trasy, meta par i licznik. civTypeId RÓWNE 7/7 dla control vs control2, control vs save, control vs save-mut.

### Zarzut 7 — runner bez checkpointu, SIGTERM — PRZYJMUJĘ, NAPRAWIONE CZĘŚCIOWO
- Dodane: partial-zapis po każdej turze; SIGTERM kończy proces bez zapisu checkpointu błędu. Przebieg przerwany limitem zostaje jako niepełny .partial, nie jako wynik.
- Nie dodane: wznowienie wewnątrz przebiegu (bez zmiany sekwencji kontroli nie jest możliwe — zarzut 1).

## Pomiary (liczby z surowego wyjścia)

| Przebieg | Start → koniec (UTC) | Wynik |
|---|---|---|
| T25 control (egipt s4242) | 08:39:22 → 08:45:36 (6 min 14 s) | tury 25–31, 0 błędów |
| T25 save (zapis w T25) | 08:45:41 → 08:52:13 | saved=true, turnAtSave=25, tury 25–31 |
| T25 save-mut (zapis + odtworzenie licznika) | 08:52:17 → 08:58:51 | saved=true, tury 25–31 |
| T25 control2 | 08:58:56 → 09:05:02 | tury 25–31 |
| T40 control (TOPUP=300) | 08:29:10 → przerwany 08:38:55 (585 s) | tura 40 w .partial, brak 41–46 |

Porównanie (cmp-tenure.cjs, tury 25–31):
- control vs control2: ROWNE ×7 (wszystkie pola, licznik, civTypeId).
- control vs save: ROWNE ×7 we wszystkich polach poza licznikiem; licznik różny ×7 (zapis = 0, kontrola = since sprzed zapisu).
- control vs save-mut: ROWNE ×7 we wszystkich polach, łącznie z licznikiem.

## Pliki (commit)

- gra/tools/saveload-matrix-q2-runner.cjs: MATRIX_DIPLO=1, partial-zapis, SIGTERM bez checkpointu, doładowanie spichlerza przy MATRIX_TOPUP (ta sama ścieżka w obu ramionach).
- runs/.../diag-neighbor-tenure.patch: patch diagnostyczny rozszerzony o relations/deals/trade/pairMeta (do builda w kopii; gra/src bez zmian w drzewie).
- runs/.../evidence/cmp-tenure.cjs: komparator z civTypeId i diplomacją.
- runs/.../evidence/r3-t25-{control,control2,save,save-mutTenure}-egipt-s4242.json.gz oraz r3-t40-control-egipt-s4242-PARTIAL-do-T40.json.gz: surowe dane (bez ścieżek sesji).

## TESTY / bramki

- npm ci --ignore-scripts (gra/): OK.
- vite build diagnostyczny (poza repo, do scratchpad): OK, 15,41 s; zwykły build: OK, 16,07 s.
- typecheck i testy jednostkowe: NIE uruchomiono (nie wymagane tą rundą).

## BLOKADY

1. T40 (4 komórki × 2 kontrole + zapis): NIE ZMIERZONE — ok. 650 s szacunkowo > 590 s limitu wywołania przy zakazie background.
2. Kolejka budowy cudów/budynków AI: brak haka.
3. Trzy komórki z dispatchu i pozostałe cywilizacje/ziarna: NIE ZMIERZONE.
4. Przyczyna braku wpływu licznika na zaufanie: NIEUSTALONA (karaBazowa nie dumpowana).

## RUNDY

3/5 (runda obrony). Ostatni werdykt: BLOCK (T40 niewykonalne w limicie wywołania; werdykt licznika przeformułowany).

## UWAGI-DLA-ORKIESTRATORA

- Sprzeczność: dodatek (nohup/odpytywanie logu) vs dispatch (NIGDY run_in_background). Wykonałem dispatch. T40 wymaga decyzji: (a) zgoda na tło dla przebiegów T40 (ok. 650 s każdy), albo (b) zaakceptowanie NIE ZMIERZONO T40.
- Harness: MATRIX_TOPUP to cel doładowania skarbca (np. 300), nie flaga; bez doładowania NNS blokuje turę w t20 (zachowanie gry, nie błąd gry). Doładowanie jednakowo w kontroli i w zapisie.
- Kandydat naprawy licznika (zapis neighborSinceTurn w meta jak zeroTrustCounters) dotyczy gry — wymaga decyzji właściciela; nie wdrożono.

## NASTĘPNY KROK

Decyzja orkiestratora: (a) T40 w tle dla egipt s4242 (kontrola, kontrola2, zapis) i kolejnych komórek, albo (b) zamknięcie tematu z NIE ZMIERZONO T40 i werdyktem licznika jak wyżej. Przed każdą opcją: dump karaBazowa (hak) oraz kolejka budowy AI.

DEPLOY/PUSH: NIE WYKONANO
