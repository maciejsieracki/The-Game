# 13 Final Control r1 — R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224
GOAL: każda z 186 linii weba ma ustalony status z dowodem; brakujące funkcje opisane tak, by właściwy dział mógł je przejąć (dispatch, runda 1/5).
ZMIANY/COMMIT: brak zmian w kodzie i w gra/. Badany stan: c1ed9fb4a6a6d44d1d331e743ff33740e802a6c1 (claude-wip/d5-linie-web). Jedyny nowy plik: ten raport, nieśledzony, bez commita. Nieśledzony 11-evaluator-r1.md w tym katalogu nie był czytany ani zmieniany.
TESTY: patrz tabela K1 i sekcja „Pomiary”. Nie uruchamiano cargo ani npm (brak .target do usunięcia). Bramki: `git diff --check 9a2e8b73…c1ed9fb4` exit 0; liczba wierszy 186; suma statusów 186.
BLOKADY: (1) status PRZENIESIONE dla 9 wierszy nie jest prawdziwy w produkcji (N1–N3). (2) 19 wierszy ODSTĘPSTWO nie ma zapisanej decyzji (N4). (3) Pozycje L2, L3 (losowe 15), L5 i zarzuty 7–9 dotyczą katalogu raportów, którego FC nie czyta zgodnie z zakresem zlecenia; nie da się ich zmierzyć w tej rundzie.
RUNDY: 1/5
NASTĘPNY KROK: Operator r2 na tym samym ID i gałęzi: poprawki 1–9 z sekcji „Wymagane poprawki”. Następnie Evaluator r2 i Final Control r2.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zakres i metoda

- Dispatch odczytany z `claude-wip/d5-linie-web:dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/00-dispatch.md` po `git fetch origin rust-port-wip/civ3-claude-20261220`.
- Świeży worktree: `/tmp/claude-0/s/978716030049/scratchpad/fc-1-LINIE-WEB-186-20261224-r1` (detached, c1ed9fb4a). Usunięty na końcu.
- Wytwór oceniany: `tabela-186.tsv` w c1ed9fb4a. Katalog raportów (10-operator, 12-obrona, 11-evaluator) nie był czytany jako źródło oceny. Dowodem są pomiary na repo.
- Zakres zmian: `git diff --name-status 9a2e8b73… c1ed9fb4a` daje wyłącznie cztery pliki w `runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/` (00-dispatch, 10-operator-r1, 12-obrona-r1, tabela-186.tsv). Merge-base z bazą = 9a2e8b73. Zgodne z allowlistą.
- Dane pomocnicze (skrypty, kopie JSON) w `/tmp/claude-0/s/978716030049/scratchpad/fc1-check/`.

## 2. Pomiary (K1)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| L1: 186 wierszy TSV, kolumny plik/linia/pin/treść/status/dowód | `awk -F'\t' 'NR>1' tabela-186.tsv \| wc -l` = 186; NF = 8 we wszystkich wierszach | spełnione |
| L1: suma = 186, liczby z pliku | statusy: BRAK 2, NIEUSTALONE 117, ODSTĘPSTWO 20, PRZENIESIONE 17, ZBĘDNE 30; razem 186; wartości z enum | spełnione (liczby) |
| L1: ODSTĘPSTWO = zapisana decyzja z numerem | 19 unikalnych wierszy: 89, 90, 100, 120, 121, 123–136 (+ dup 122). Dowody: provider nieinstalowany albo „P5-6-PORT-CYKLE.md:230 bonusChips otwarte”. Żadna pozycja nie jest decyzją (patrz N4) | niespełnione |
| L1/L3: PRZENIESIONE = ta sama logika i zachowanie | 17 wierszy. Pomiar: 9 wierszy (105, 107, 110, 111, 160, 162, 178, 183, 185) czyta klucze katalogu, których produkcja nie dostarcza (N1–N3). Pozostałe 8 (37, 51, 68, 80, 81, 82, 118, 176) nie zostały przeczytane w całości w tej rundzie | niespełnione dla 9 |
| L2: grupy, co widzi gracz, osiągalność z main.ts, rozmiar | tabela nie ma kolumny grupy; grupy są w raporcie | nie da się zmierzyć w zakresie FC |
| L3: 15 losowych wierszy sprawdzonych drugi raz | wynik jest w raporcie | nie da się zmierzyć w zakresie FC |
| L4: sprawdzone na bieżącym kodzie, oznaczone zmiany | 9 pełnych ścieżek plików z dowodów istnieje w c1ed9fb4a (`git ls-tree`); oznaczeń „ma odpowiednik” nie zmierzono | częściowo |
| L5: podsumowanie dla orkiestratora | w raporcie | nie da się zmierzyć w zakresie FC |
| L6: brak zmian w kodzie | `git diff --name-status 9a2e8b73… c1ed9fb4a`: tylko 4 pliki w runs | spełnione |
| Bramka: `git diff --check` | exit 0 dla zakresu bazy i c1ed9fb4a | spełnione |
| Bramka: liczba wierszy i suma statusów | 186 / 186 (patrz L1) | spełnione |
| Zarzut 2: dosłowność `tresc` | skrypt porównuje `tresc` z linią `gra/<plik>` na pinie (strip). Na c1ed9fb4a: 184 wiersze dokładnie równe, 2 wiersze `<pusta>` przy pustej linii źródła, 0 niedosłownych. Kontrola na 39401f988 wykryła dokładnie 11 obciętych (64, 85, 87, 105, 107, 109, 131, 154, 155, 160, 183) i 7 z `/` zamiast `\|` (6, 7, 18, 121, 122, 156, 185) | spełnione |
| Zarzut 3: duplikaty | 176 unikalnych kluczy (plik, linia, pin). 10 wierszy z `duplikat_z` ma identyczne plik/linia/pin/treść/status/dowód z oryginałem | spełnione |
| Allowlista | tylko katalog runs tematu | spełnione |
| Reguła przeciw samooszukiwaniu | 18 wierszy Rust-only ma ten sam tekst dowodu, mimo różnych linii (np. wiersz 6 to `side: 'give' \| 'receive',`) | częściowo niespełnione (N6, nit) |
| Granice | brak push, merge, PR, zmian w gra/; brak `.target` | spełnione |

## 3. Orzeczenia per zarzut

1. **NAPRAW.** Treść wiersza 185 jest już dosłowna (`||`). Dowód „fallback względem staticCatalog().labels.powerHudLabelPl” jest fałszywy w produkcji (N1). Status ma być NIEUSTALONE.
2. **NAPRAW (wykonano, sprawdzono).** 186/186 dosłownie. Kontrola na commicie sprzed poprawek trafia dokładnie w listę zarzutu.
3. **NAPRAW (wykonano, sprawdzono).** Dziesięć duplikatów oznaczonych w `duplikat_z` (2→1, 4→3, 10→9, 13→12, 14→12, 54→53, 67→66, 122→121, 171→170, 173→172). 176 unikalnych. L5 i liczby w raporcie mają być liczone na 176. Sam fakt, że w K4 jest 186 wpisów, jest zgodny z odpowiedzią.
4. **NAPRAW (wykonano dla 18 wierszy, sprawdzono).** Wiersze 5, 6, 7, 8, 16, 20, 22, 23, 26, 28, 29, 31, 32, 34, 72, 77, 78, 88 są NIEUSTALONE. Potwierdzone: `sum_basket_pn|fair_give_pn|trade_trust_from_deal|gift_trust_from_pn` w `src-tauri/src`: 0 trafień; `controller/diplomacyQueries.ts:67` rzuca wyjątek; brak wywołań `installDiplomacyQueries` w kodzie produkcyjnym (wywołania tylko w `src-tauri/frontend-v2/tools/dom-harness/`); `frontend-v2/src/ui/diplomacyTradeBasket.ts:2073` czyta `s.summaryFairMinPn`, `:2137` czyta `s.giftTrust?.delta`. Zastrzeżenie: ta sama logika dotyczy ODSTĘPSTWO (N4).
5. **NAPRAW (wykonano).** Wiersze 42, 108, 140, 163, 164, 165, 179 są NIEUSTALONE. Pomiar dla tech.json (pin 9b019a7d8): 32 nazwy w obu, zbiór równy, 7 rekordów różni się polami (Garncarstwo; Gospodarka wodna; Koło; Brązownictwo; Hutnictwo żelaza; Obróbka żelaza; Sztuka wojenna). Kolejność różna: web `[Obróbka drewna, Garncarstwo, Murarstwo]`, port `[Obróbka drewna, Murarstwo, Rolnictwo]`. Uzasadnienie odpowiedzi dla wiersza 42 (rozbieżność kolejności, nie treści) przyjęte. Wiersza 165 (pin 07d2fbd72) nie przeliczono.
6. **NAPRAW (częściowo wykonano).** Wiersze 177, 180, 181, 186, 109, 161 są NIEUSTALONE. Liczby zweryfikowane: buildings 43 (web) vs 44 (port), `koszt_surowce` różny w 30 rekordach, `Mury` vs `Mury ceglane`/`Mury kamienne`; units 75/75 nazw zgodnych, „Zastąp specjalnie” różny w 21 rekordach przy 9b, pole Tech zgodne 75/75 przy 9b, różne w 27 przy 07; wonders: `bonusy.teren` Kamienia Ha'amonga w web (9b), brak w porcie. Zgodność bajtowa z repo (9b): counters, terrain-improvements, civs, power-params. Mimo to PRZENIESIONE dla 105, 107, 110, 111, 160, 162, 178 pozostaje fałszywe w produkcji (N3). Zgodność plików repo nie dowodzi zachowania.
7. **NAPRAW (deklarowane, niepotwierdzone przez FC).** Fakty w kodzie: Rust `ProposalPnOptions` nie ma pola tempo (`rust-port/engine/src/domain/diplomacy.rs:2104–2114`), web używa `tempoGry` (`gra/src/game/diplomacy-acceptance-points.ts:361–368`); web `proposerOwnerId`/`playerOwnerId` = 0 (wiersze 24, 25, 95, 96). Grupy G-K…G-M, pokrycie 186 i lista 29 wierszy są w raporcie, którego FC nie czytał. Evaluator r2 ma to potwierdzić.
8. **NAPRAW (deklarowane, niepotwierdzone przez FC).** Pola TESTY/BLOKADY i polecenie sprawdzające są w raporcie operatora, którego FC nie czytał. Evaluator r2 ma to potwierdzić poleceniem z raportu.
9. **NAPRAW (nit, fakt potwierdzony).** `00-dispatch.md` podaje 17 plików, tabela ma 16 unikalnych plików (`cut -f2 \| sort -u \| wc -l` = 16). Zapis rozbieżności w raporcie ma być potwierdzony w r2.

## 4. Nowe ustalenia FC (nie były w zarzutach)

**N1 (important) — wiersz 185, `src/ui/power-labels.ts:19`, PRZENIESIONE jest fałszywe.**
Port (`src-tauri/frontend-v2/src/ui/power-labels.ts:21`) czyta `staticCatalog().labels.powerHudLabelPl`. Produkcyjnie `staticCatalog()` to obiekt z `main.ts:158`: wynik `createNewGameCatalogReader(...).load()` plus `fogExploredBrightness`. Czytnik zwraca `NewGameCatalogDto` z Rusta (`newGameCatalog.ts:558–570`). Struktura Rust `NewGameCatalogDto` (`rust-port/engine/src/bridge.rs`) ma pola: civs, city_names_pools, e_start_params, ui_params, constants, opcjonalne queries. Nie ma `labels`. Nie znaleziono producenta Rust dla `powerHudLabelPl` (tylko `mockCatalog.ts:99` i typ w `viewmodel/types.ts:158`). W produkcji `staticCatalog().labels` jest `undefined`, więc wywołanie kończy się TypeError (`undefined.powerHudLabelPl`) zamiast fallbacku `MOC_LABEL_PL`. Zgodność `power-params.json` (bajtowo równe przy 07 i 9b) nie jest źródłem, z którego port czyta w runtime.
Poprawka: status NIEUSTALONE; dowód: brak `labels` w produkcyjnym katalogu i brak producenta w Rust; tresc bez zmian.

**N2 (important) — wiersz 183, `src/ui/perfReport.ts:101` (pin 07d2fbd72), PRZENIESIONE jest fałszywe.**
Port (`perfReport.ts:109`) czyta `staticCatalog().constants.mapGenPhaseLabels`. `NewGameCatalogConstantsDto` ma pięć wartości Rusta (`new_game_default_player_civ_id`, `new_game_default_start_epoch_id`, `new_game_default_render_quality`, `max_typy_cywilizacji_menu`, `land_fraction_percent_opts`). `main.ts` dokleja tylko `fogExploredBrightness`. Producent `mapGenPhaseLabels` istnieje tylko w harnessach `tools/dom-harness/` (np. `run-hud-empire.mjs:183`, `run.mjs:137`). Web (`gra/src/map/mapGenProgress.ts:16`) ma etykiety; w produkcji `Object.entries(undefined)` rzuca wyjątek.
Poprawka: status NIEUSTALONE.

**N3 (important) — wiersze 105, 107, 110, 111, 160, 162, 178 (PRZENIESIONE), zależne od katalogu.**
Port czyta `staticCatalog().terrainImprovements` (`entityCards/improvementAdapter.ts:74`, `technologyAdapter.ts:100`, `techDiscoveryNotice.ts:130`, `entityCards/registry.ts:57`), `staticCatalog().units` (`technologyAdapter.ts:136`, `techDiscoveryNotice.ts:355`, `registry.ts:102`) i `staticCatalog().counters` (`unitAdapter.ts:51`). Żaden z tych kluczy nie należy do `NewGameCatalogDto` (sekcja N1), więc produkcyjnie są `undefined`. Pomiar bajtowy plików repo nie pokazuje tego, co dostaje port w runtime. Wzmacnia to: `registry.ts:82` i `technologyAdapter.ts:108` robią `staticCatalog().tech.technologie` na poziomie modułu, więc przy załadowaniu modułu w produkcji rzucają TypeError. Osiągalność modułów z `main.ts` nie została zmierzona (L2). Dla 176 (`civBrandDisplay.ts:33`, `staticCatalog().civs`) źródło jest Rustowe (`NewGameCatalogDto.civs`), ale kształt `cywilizacje` nie został potwierdzony.
Poprawka: status NIEUSTALONE dla 9 wierszy z N1–N3 albo dowód osiągalności z `main.ts` i źródła runtime dla każdego klucza. Dla 176 potwierdzić kształt `civs` z Rusta.

**N4 (important) — ODSTĘPSTWO bez zapisanej decyzji i niespójne z wierszami 5–34.**
Wiersze 89, 90, 100 (web `diplomacyTradeBasket.ts:2763–2764`, `:3061`) oraz 120, 121, 122 (dup), 123–136 (web `preBattle.ts:609–617`, `:716–727`, `:907`, `:925–926`) są ODSTĘPSTWO. Dowody: provider nieinstalowany (dla 89, 90, 100) albo DTO `bonusChips` bez producenta Rust (dla 120–136). Cytowany `P5-6-PORT-CYKLE.md:214` opisuje P5.6-Z5 jako założenie z transportem `NIE_ZMIERZONO`; `:230` pisze „bonusChips otwarte”, „dziś tylko harness i atrapa MOCK”. Są to pozycje otwarte, nie zapisane decyzje (L1). Te same przyczyny dla wierszy 5–34 dały NIEUSTALONE, więc klasyfikacja jest niespójna.
Poprawka: NIEUSTALONE (z dopiskiem „Rust-only, niepodłączone”) albo podać numer zapisanej decyzji właściciela dla każdego wiersza.

**N5 (nit) — odpowiedź 4, sformułowanie.**
„installDiplomacyQueries tylko definicja :57 i reeksport controller/index.ts:26” jest nieścisłe: są wywołania w `src-tauri/frontend-v2/tools/dom-harness/` (`run-cycles.mjs:792`, `run-repin-ui2e*.mjs`). Wniosek „nie jest instalowany w produkcji” jest poprawny. Poprawić na „tylko harness”.

**N6 (nit) — per-linia dowód.**
Wiersze 5–34 mają ten sam tekst dowodu „Rust-only, niepodłączone…” dla linii o różnej roli (np. wiersz 6 `side: 'give' | 'receive',`, wiersz 26 `side,`). Reguła przeciw samooszukiwaniu wymaga dowodu per linia albo jawnego zaznaczenia, że to ten sam mechanizm.

## 5. Wymagane poprawki (Operator r2)

1. `tabela-186.tsv`, nr 185 (`power-labels.ts:19`): PRZENIESIONE → NIEUSTALONE; dowód wg N1.
2. nr 183 (`perfReport.ts:101`, pin 07d2fbd72): PRZENIESIONE → NIEUSTALONE; dowód wg N2.
3. nr 105, 107, 110, 111, 160, 162, 178: PRZENIESIONE → NIEUSTALONE z dowodem N3 (klucz katalogu nieobecny w produkcji). Dane repo-zgodne zostają jako dodatkowy fakt.
4. nr 89, 90, 100, 120, 121, 122, 123–136: ODSTĘPSTWO → NIEUSTALONE („Rust-only, niepodłączone”), chyba że podany zostanie numer zapisanej decyzji (N4).
5. Przeliczyć liczby i L5 na 176 unikalnych. Po zmianach z pkt 1–4: PRZENIESIONE 17 → 8 (37, 51, 68, 80, 81, 82, 118, 176); ODSTĘPSTWO 20 → 0; NIEUSTALONE 117 → 146 (w całości, z duplikatami). Unikalnie (176): BRAK 2, NIEUSTALONE 141, PRZENIESIONE 8, ZBĘDNE 25. Polecenie sprawdzające wkleić do raportu i uruchomić.
6. Dla pozostałych PRZENIESIONE (37, 51, 68, 80, 81, 82, 118, 176) wykonać L3 (odczyt obu stron, osiągalność z `main.ts`) i zapisać wynik. Wykonać losowe 15 wierszy drugi raz (L3) i zapisać wynik w raporcie.
7. Nit (N5): w odpowiedzi 4 poprawić opis wywołań `installDiplomacyQueries` na „tylko harness”.
8. Nit (N6): dla wierszy 5–34 dodać dowód per linia albo zaznaczyć wspólny mechanizm.
9. Raport: potwierdzić grupy G-K…G-M, pokrycie 186, pola TESTY/BLOKADY, polecenie sprawdzające, zapis rozbieżności 17/16 i L2 osiągalności z `main.ts`. Te punkty FC nie zweryfikował.

## 6. Weryfikacja tez odpowiedzi (fakty z pomiarów)

- Zgodne z tezami: diplomacyQueries.ts:67 rzuca wyjątek; 0 trafień sum_basket_pn*/fair_give_pn/trade_trust_from_deal/gift_trust_from_pn w src-tauri/src; tech.json 7/32 i zbiór równy; buildings 43/44, koszt_surowce 30; units 21 („Zastąp specjalnie” @9b), 0 pól Tech różnych @9b, 27 @07; wonders bonusy.teren tylko w web @9b; counters, terrain-improvements, civs, power-params bajtowo równe przy wskazanych pinach.
- Niezgodne z produkcją: N1, N2, N3 (dane repo są równe, ale port ich w produkcji nie dostaje). Te odpowiedzi (1, 6) nie zamykają zarzutu.
- Nieweryfikowane w zakresie FC: odpowiedzi 7, 8, 9 (dotyczą raportu).

## 7. Werdykt

FAIL, defenseNeeded = true. Wady są w wytworze: fałszywe statusy PRZENIESIONE (N1–N3, 9 wierszy) i nieuzasadnione ODSTĘPSTWO (N4, 20 wierszy). Obie wady łamią L1 i L3. Wszystkie zarzuty dotyczące tabeli 1–6 są rozstrzygnięte kierunkowo, ale nie wszystkie poprawki są wykonane. Zarzuty 7–9 wymagają potwierdzenia w r2.
