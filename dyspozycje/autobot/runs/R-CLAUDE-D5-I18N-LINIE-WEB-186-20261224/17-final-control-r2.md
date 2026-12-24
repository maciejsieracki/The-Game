# 17 Final Control r2 — R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224
GOAL: Każda ze 186 linii weba ma ustalony status z dowodem, a brakujące funkcje są opisane tak, żeby właściwy dział mógł je przejąć bez ponownego szukania.
ZMIANY/COMMIT: FC nie zmienił kodu ani plików tematu poza tym raportem. Badany stan: 8d586e94b4c10bd722758b86c839a170ec855b7d (gałąź claude-wip/d5-linie-web, worktree tematu). Zakres 9a2e8b73..8d586e94b: 7 plików, wszystkie w runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/ (allowlista zachowana, gra/: 0 zmian). Commit nie występuje na żadnej gałęzi zdalnej.
TESTY: pełna tabela pomiarów w §2. Najważniejsze: git diff --check rc=0 (commit i tabela-186.tsv); 186 wierszy, suma 186 (NIEUSTALONE 150, ZBĘDNE 30, PRZENIESIONE 4, BRAK 2), 176 unikalnych linii; treść 186/186 zgodna z git show <pin>:gra/<plik>; graf importów od main.ts: 90 modułów, z 16 plików tabeli osiągalny tylko ui/icons/brandAssets.ts; grepy L4 dają te same wyniki na 9a2e8b73, 384b68d22 i 7bc9e0240 (tip origin w chwili FC); verify-r2.py: WYNIK: OK.
BLOKADY: Ustalenia 1–3 (§3): 17 wierszy opisuje brakującą wartość katalogu w sposób niezgodny z produkcyjną ścieżką, a lista brakujących kluczy w L5 i G-I jest niepełna. Wymaga rundy 3. Brak blokad środowiskowych.
RUNDY: 2/5 (Final Control r2). Następna runda: 3/5.
NASTĘPNY KROK: Operator r3 (ten sam ID i gałąź) usuwa ustalenia 1–3; potem Evaluator r3, Obrona r3, Final Control r3. Decyzja orkiestratora w sprawie linii Co-Authored-By (zarzut 8) jest niezależna od tej rundy.
DEPLOY/PUSH: NIE WYKONANO

## 1. Werdykt

FAIL. Statusy wszystkich 186 wierszy są zgodne z dowodami, które sprawdziłem, i żaden status nie zmienił się w tej rundzie. Dziewięć zarzutów Evaluatora zostało załatwionych (§4); jedynie zarzut 8 wymaga decyzji orkiestratora.

Powód FAIL: w 17 wierszach dowód przypisuje NIEUSTALONE przyczynę, która nie odpowiada produkcyjnej ścieżce. Port czyta klucz katalogu (np. staticCatalog().tech, .buildings, .units, .wonders, .techTerrainUnlockLabels, .terrainImprovementWorkCost), którego NewGameCatalogDto nie zwraca, więc w produkcji wartość jest undefined. Dla 12 z tych wierszy dowód opisuje to jako „DANE-ROZBIEŻNE” (różnice w plikach JSON), a wiersz nr 177 twierdzi, że „Gracz widzi inne koszty”, co jest nieprawdziwe. Lista brakujących kluczy w bloku L5 i w G-I obejmuje 12 wierszy zamiast 29, więc dział danych dostałby błędny kierunek pracy (ujednolicenie JSON zamiast podłączenia kluczy do DTO). To narusza GOAL, bo brakujące funkcje nie są opisane tak, żeby dział mógł je przejąć bez ponownego szukania.

## 2. Pomiary kryteriów końca (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| L1: tabela 186 wierszy, pola plik, linia, pin, treść, status, dowód | Parser stdlib na git show 8d586e94b:…/tabela-186.tsv: 186 wierszy danych, 8 kolumn w każdym | spełnione |
| L1: treść = linia git show <pin>:gra/<plik> po strip | Niezależny skrypt (scratchpad): 186/186 zgodnych, 0 brakujących plików; verify-r2.py: 186/186 | spełnione |
| L1: statusy z dozwolonego zbioru, suma = 186, liczby z pliku | Counter: NIEUSTALONE 150, ZBĘDNE 30, PRZENIESIONE 4, BRAK 2 (= 186); ODSTĘPSTWO 0; unikalne (plik,linia,pin) = 176; zgodne z §2 raportu | spełnione |
| L1: dowód z brakującą wartością dla NIEUSTALONE (czego zabrakło) | Sprawdzone wiersze z odczytem katalogu (§3, ustalenia 1–2): 17 wierszy wskazuje przyczynę niezgodną z produkcyjnym odczytem | niespełnione dla 17 wierszy (nr 42, 106, 108, 109, 139, 140, 141, 161, 163, 164, 165, 166, 177, 179, 180, 181, 186); reszta spełnione |
| L2: każdy wiersz w dokładnie jednej grupie, 13 grup | Parser pierwszej tabeli §4: 13 grup, pokrycie 1..186: 0 braków, 0 zdublowań, statusy w grupach zgodne z tabelą | spełnione |
| L2: dla każdej grupy BRAK: widok gracza, brak w porcie, osiągalność, pliki, dane z silnika, dział, rozmiar | Jedyna grupa BRAK = G-A (wiersze 30, 36): wszystkie pola obecne; diplomacyTradeBasket.ts nieosiągalny z main.ts | spełnione (G-A) |
| L2: osiągalność z main.ts | Niezależny BFS po importach statycznych i dynamicznych od src-tauri/frontend-v2/src/main.ts @8d586e94b: 90 modułów; z 16 plików tabeli osiągalny tylko ui/icons/brandAssets.ts; zgodne z raportem | spełnione |
| L2: dane potrzebne z silnika (per grupa) | Tabela „Dane z silnika per grupa” (G-A…G-M) obecna. Spot-check cytatów: diplomacy_basket.rs:69-70, diplomacy.rs:1252, 1799 (BasketItemKind bez wariantu miasta), 2086, 2104, 2126, player.rs:559, improvements.rs:822, turn_economy.rs:1767 — zgodne; balance_to_fair i quick_deal w rust-port: 0 trafień | spełnione; opis G-I niepełny (ustalenie 3) |
| L3: 4 PRZENIESIONE z odczytem obu stron | nr 37, 51, 68 (web 238-243, 1084-1088, 1984-1988; port 235-240, 1063-1067, 1971-1975); nr 176 (web civBrandDisplay.ts:33, port :33; CIVS_JSON bridge.rs:624, :770 w bazie). Teksty locales: dtbt-miasto=„miasto:”, dtbt-pw=„PW”, dtbt-pokoj=„(pokój)” (pl) — zgodne | spełnione |
| L3: losowe 15 wierszy, drugi przebieg | random.seed(20261224); random.sample(range(1,187),15): zbiór {1, 8, 22, 30, 44, 53, 60, 71, 81, 101, 127, 133, 144, 155, 175} zgodny z raportem; statusy w tabeli zgodne z raportem 15/15 | spełnione |
| L4: statusy na bieżącym kodzie, zmiany origin oznaczone | origin w raporcie 384b68d22: 34 commity po bazie (sprawdzone). Tip origin w chwili FC: 7bc9e0240 (74 commity po bazie); żaden cytowany plik nie zmienił się między 384b68d22 a 7bc9e0240; między bazą a 384b68d22 zmienił się tylko bridge.rs; bloki NewGameCatalogDto i NewGameCatalogConstantsDto identyczne; 15 grepów kluczowych (sum_basket_pn, handelSurowceKeys, bonus_chip, hubEntries, effectiveCost, CityRefDto, researchQueueMax, terrain_unlock_labels, CIV_BUILD_STAMP, unitCategory, balance_to_fair, max_zaufanie, treaty_base_pn, installDiplomacyQueries, mapGenPhaseLabels) daje identyczne wyniki na trzech rewizjach | spełnione |
| L5: podsumowanie: liczby per status, lista grup BRAK | Blok §0 obecny na początku raportu; liczby zgodne z tabelą (wiersze 4/150/30/2; unikalne 4/145/25/2); jedyna grupa BRAK: G-A | spełnione; lista brakujących wartości katalogu niepełna (ustalenie 2) |
| L6: brak zmian w kodzie | git diff --name-only 9a2e8b73 8d586e94b poza runs/ tematu: 0 plików; w gra/: 0 | spełnione |
| BRAMKA: git diff --check | rc=0 dla zakresu 9a2e8b73..8d586e94b i dla tabela-186.tsv | spełnione |
| BRAMKA: liczba wierszy i suma statusów poleceniem z raportu | verify-r2.py (w repo) uruchomiony z repo: WYNIK: OK; wynik zgodny z niezależnym pomiarem | spełnione |
| BRAMKA: raport etapu jako .md w runs/<ID>/ | 14-operator-r2.md, 16-obrona-r2.md, skrypt verify-r2.py i tabela w katalogu runs/ | spełnione |
| BRAMKA: linia Claude-Session dozwolona | Obecna w commicie 8d586e94b (informacyjnie) | spełnione |
| GRANICE: bez push, merge, PR, deployu | git branch -r --contains 8d586e94b: brak wyniku (commit nie jest na żadnej gałęzi zdalnej) | spełnione |
| GRANICE: bez natywnej Tauri, bez cargo, bez .target | Brak katalogu .target w worktree tematu; FC nie uruchamiał cargo ani npm | spełnione |
| REGUŁA PRZECIW SAMOOSZUKIWANIU: BRAK dopiero po sprawdzeniu Rust | BRAK 30, 36: w rust-port/engine/src/domain/diplomacy_basket.rs:69-70 (miasto: NIE_ZMIERZONO) i w enumie BasketItemKind (diplomacy.rs:1799-1811) brak wariantu miasta | spełnione |

Kryteria nie dające się zmierzyć w tej rundzie (osobno, z powodem):
- Zachowanie w produkcji (wartość undefined, TypeError, brak wyświetlenia): wnioskowane statycznie z grafu importów i miejsca instalacji katalogu (main.ts:158, jedyne wywołanie installStaticCatalog w src-tauri/frontend-v2/src). Aplikacji nie uruchamiano (dispatch: bez natywnej Tauri).
- Tożsamość 17. pliku wspomnianego w dispatchu (17 plików wobec 16 w tabeli): nieustalenie bez listy k4-kandydaci.txt, która leży poza zakresem FC. Liczba 186 zgadza się z dispatchem.
- Pełna merytoryczna weryfikacja wszystkich 186 dowodów: FC sprawdził wszystkie wiersze pod kątem treści i grupowania oraz zarzuty z dispatchu, a dla pozostałych wierszy spot-check (15 losowych, 4 PRZENIESIONE, wiersze zarzutowe). Pełna weryfikacja każdego dowodu nie była możliwa w zakresie rundy.

## 3. Ustalenia do naprawy w rundzie 3

1. Wiersze nr 42, 106, 108, 109, 139, 140, 141, 161, 163, 164, 165, 166, 177, 179, 180, 181, 186 (tabela-186.tsv). Port czyta klucze katalogu, których NewGameCatalogDto nie zwraca:
   - tech: nr 42 (diplomacyTradeBasket.ts:448), 108 (technologyAdapter.ts:108), 140 (sciencePicker.ts:155), 163 i 164 (techDiscoveryNotice.ts:356, 508), 165 (techTreeView.ts:163), 179 (registry.ts:82);
   - buildings: 109 (technologyAdapter.ts:135), 141 (sciencePicker.ts:287), 161 (techDiscoveryNotice.ts:354), 177 (registry.ts:32);
   - units: 180 (registry.ts:102), 186 (techUnlockParse.ts:49);
   - wonders: 181 (registry.ts:178);
   - techTerrainUnlockLabels: 139 (sciencePicker.ts:127), 166 (techTreeView.ts:174);
   - terrainImprovementWorkCost: 106 (improvementAdapter.ts:99).
   Klucze nie występują w bridge.rs:387-409 (NewGameCatalogDto: civs, city_names_pools, e_start_params, ui_params, constants, new_game_queries, world_queries i pola opcjonalne) ani w main.ts:158-161 (dokleja tylko fogExploredBrightness). Jedyne wywołanie installStaticCatalog w produkcji to main.ts:158. W produkcji wartość jest undefined, a moduły są nieosiągalne z main.ts. Poprawka: w każdym z tych wierszy podać klucz, plik:linia portu i fakt braku w DTO; status NIEUSTALONE zostaje z brakującą wartością (ta sama reguła, co dla nr 49, 50, 137). Porównanie plików JSON web/port przenieść do zdania pomocniczego z nazwą pliku źródła porównania. Dla nr 108, 109, 140, 161, 163, 164, 165, 177, 179, 180, 181, 186 nie podawać „DANE-ROZBIEŻNE” jako przyczyny głównej.

2. Wiersz nr 177 (entityCards/registry.ts, web linia 34): zdanie „Gracz widzi inne koszty” jest nieprawdziwe dla produkcji. registry.ts nie występuje w grafie importów od main.ts, a staticCatalog().buildings jest undefined. Poprawka: usunąć zdanie albo sformułować warunkowo („gdyby moduł był podłączony i katalog zawierał buildings, koszty różniłyby się w 30 rekordach”).

3. Blok L5 w §0 (pozycja „Brakujące wartości katalogu”) i §4 (wiersze G-H, G-I; tabela „Dane z silnika per grupa”, wiersz G-I): lista 12 wierszy jest niepełna. Trzeba wymienić wszystkie 29 wierszy (12 już wymienionych plus 17 z ustalenia 1) i klucze: labels, terrainImprovements, units, counters, constants.mapGenPhaseLabels, tech, buildings, wonders, techTerrainUnlockLabels, terrainImprovementWorkCost, constants.researchQueueMax, constants.handelSurowceKeys. Rozmiar G-I („mały (ujednolicenie danych)”) trzeba uzasadnić: podłączenie tych kluczy do NewGameCatalogDto (rust-port/engine/src/bridge.rs) to osobna praca od ujednolicenia plików JSON. Zmienić rozmiar albo dopisać dowód.

## 4. Zarzuty 1–9 Evaluatora: rozstrzygnięcie

1. [L4, ważne] NAPRAW (wykonano). Sprawdzone: 384b68d22 ma 34 commity po bazie 9a2e8b73; zmienione pliki z tabeli między bazą a 384b68d22: tylko rust-port/engine/src/bridge.rs; bloki NewGameCatalogDto (23 linie) i NewGameCatalogConstantsDto (7 linii) są identyczne; przesunięcie +5 linii po linii 161 (387-409, 562-568) zgodne z diffem. Dla tipu origin 7bc9e0240 wniosek nie zmienia się. L4 spełnione binarnie.

2. [L1/GOAL, ważne] NAPRAW (wykonano dla nr 49, 50, 137). Sprawdzone: bridge.rs:557-563 ma 5 pól (newGameDefault*, maxTypyCywilizacjiMenu, landFractionPercentOpts), main.ts:158-161 dokleja tylko fogExploredBrightness, producent handelSurowceKeys i researchQueueMax nie istnieje w DTO. Status NIEUSTALONE z brakującą wartością jest zgodny z definicją z dispatchu. Zastosowanie tej samej reguły do pozostałych wierszy: ustalenie 1.

3. [L2, ważne] NAPRAW (wykonano). Tabela „Dane z silnika per grupa” (G-A…G-M) jest w §4, z plik:linia; wybrane cytaty sprawdzone. Opis G-I wymaga poprawy: ustalenie 3.

4. [L5, uwaga strukturalna] NAPRAW częściowo. Blok L5 jest na początku raportu (§0) i zgadza się z tabelą. Lista brakujących wartości katalogu jest niepełna: ustalenie 3.

5. [bramka, weryfikowalność] NAPRAW (wykonano). verify-r2.py leży w runs/, używa tylko biblioteki standardowej, wylicza REPO względem swojego położenia, a `--origin 384b68d22` daje WYNIK: OK. Liczby zgodne z niezależnym pomiarem.

6. [dowód, wiersz nr 185] NAPRAW (wykonano). Sformułowanie „kod nieosiągalny z main.ts; gdyby moduł został załadowany, staticCatalog().labels = undefined i .powerHudLabelPl rzuciłby TypeError” jest poprawne. Sprawdzone: power-labels.ts oraz importerzy hud.ts, portLevel0.ts, powerOverlayHud.ts, empireDetailPanel.ts są poza grafem. Odczyt .powerHudLabelPl z undefined rzuca przed fallbackiem `||`.

7. [etykieta statusu, wiersz nr 98] NAPRAW (wykonano). Wiersz 98 brzmi „nieustalone: brak źródła turnsOpts (proposalPnTurnsMultiplier, wiersz 89)”. Wiersze 91, 92, 94, 97, 101–104 (osiem) mają „wywołanie wyjściowe nieobecne”. Żaden wiersz nie zawiera „BRAK (wiersz”.

8. [przypis w raporcie, §7 pkt 3] DO DECYZJI ORKIESTRATORA. Dispatch (00-dispatch.md, sekcja BRAMKI) wymaga tylko linii Claude-Session, co potwierdzam. Literalnej linii „Co-Authored-By: Claude <noreply@anthropic.com>” nie ma w dispatchu ani w zleceniu FC, a zdanie raportu o źródle w „tekście zadania orkiestracji” nie jest weryfikowalne z repo. Commit ma Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session, co odpowiada atrybucji sesji. Orkiestrator decyduje, czy wymagana jest literalna linia; jeśli tak, poprawka commita przed integracją. Zdanie w §7 pkt 3 powinno wskazać źródło albo zostać usunięte. Nie jest to naprawa w rundzie 3.

9. [etykieta hasha, wiersz nr 176] NAPRAW (wykonano). Wiersz i §3 raportu mówią „git blob 48a78c80”. Sprawdzone: git rev-parse daje 48a78c80 dla gra/data/civs.json @07d2fbd72, dla rust-port/engine/data/civs.json @8d586e94b oraz dla gra/data/civs.json @9b019a7d8. Sumy sha256 nie podano.

## 5. Pytanie operatora §7 pkt 1 (PRZENIESIONE a osiągalność): ODDAL

Rozstrzygnięcie: nr 37, 51, 68 i 176 zostają PRZENIESIONE. Definicja L1 w dispatchu mówi „ta sama logika w porcie lub w Rust, z plikiem i linią” i nie zawiera wymogu osiągalności z main.ts. Osiągalność jest w dowodzie wiersza, w L2 i w bloku L5 (cztery PRZENIESIONE w modułach nieosiągalnych). Warunek: ten opis musi pozostać w L5 i w dowodach, żeby nie wyglądał jak działanie w produkcji.

## 6. Uwagi niebloczące

- Origin w trakcie FC przesunął się z 384b68d22 na 7bc9e0240 (74 commity po bazie). Pliki cytowane w tabeli nie zmieniły się, więc L4 nie wymaga zmian. Kolejna runda powinna zapisać SHA użyty do pomiaru.
- Dispatch mówi o 17 plikach, tabela ma 16. Operator zostawił to jako rozbieżność (§6 raportu 14). Liczba 186 zgadza się z dispatchem, więc nie blokuje. FC nie mógł ustalić 17. pliku bez listy k4-kandydaci.txt.
- BRAK dla nr 30 i 36 opiera się częściowo na komentarzach dokumentacyjnych w diplomacy_basket.rs:69-70 oraz na braku wariantu w enumie BasketItemKind (diplomacy.rs:1799-1811). To wystarcza dla statusu BRAK.
- Część pól w dowodach (np. „Rust-only, niepodłączone” w nr 5–34) powtarza wspólny mechanizm. Zgodnie z dispatchem to dopuszczalne, bo każdy wiersz ma linię i rolę.

## 7. Sprzątanie

Worktree FC (fc-N-LINIE-WEB-186-20261224-r2, detached na 8d586e94b) zostanie usunięty po zapisaniu raportu. Nie zmieniono żadnego pliku poza tym raportem.
