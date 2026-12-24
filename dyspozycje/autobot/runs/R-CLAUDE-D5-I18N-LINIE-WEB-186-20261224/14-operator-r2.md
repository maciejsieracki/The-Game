# 14 Operator r2 — R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224
GOAL: Każda ze 186 linii weba ma ustalony status z dowodem, a brakujące funkcje są opisane tak, żeby właściwy dział mógł je przejąć bez ponownego szukania.
ZMIANY/COMMIT: Allowlista zachowana: `runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/` — zmieniono `tabela-186.tsv` (statusy i dowody wg poprawek FC 1–9), dodano `14-operator-r2.md`. Brak zmian w kodzie, locales, rejestrze i `gra/`. Commit w worktree `claude-wip/d5-linie-web` (SHA: pole commit wyniku orkiestratora). Nieśledzone `11-evaluator-r1.md` i `13-final-control-r1.md` nie były czytane jako źródło zmian, nie są zmieniane i nie są w commicie. `10-operator-r1.md` i `12-obrona-r1.md` zostają jako historia r1; liczby z r1 są nieaktualne i zastępuje je niniejszy raport.
TESTY: (1) Treść: 186/186 wierszy `tresc` równa linii `git show <pin>:gra/<plik>` po obcięciu białych znaków (`verify.py`, wynik niżej). (2) Liczby: wiersze 186 = BRAK 2, NIEUSTALONE 150, PRZENIESIONE 4, ZBĘDNE 30; unikalne 176 = BRAK 2, NIEUSTALONE 145, PRZENIESIONE 4, ZBĘDNE 25, ODSTĘPSTWO 0; suma 176. (3) Pokrycie grup: 186 wierszy, każdy w dokładnie jednej grupie (duplikaty w grupie oryginału), wynik `groups.py`: brak braków i zdublowań. (4) `git diff --check -- tabela-186.tsv`: rc=0. (5) Osiągalność z `main.ts` (statyczny graf importów, 90 modułów): z 16 plików tylko `ui/icons/brandAssets.ts`; ten sam wynik na snapshocie `origin/rust-port-wip/civ3-claude-20261220`. (6) Greps i pomiary wyszczególnione w sekcjach 3–5. (7) Nie uruchamiano cargo ani npm (zmian w kodzie nie ma; `.target` nie został utworzony).
BLOKADY: Brak blokad wykonawczych. Otwarte rozstrzygnięcia (wiersze zostają NIEUSTALONE do decyzji działu, nie blokują tabeli): dział danych (tech.json, buildings.json „Mury”/koszty, units.json „Zastąp specjalnie”/pole Tech @07d2fbd72, wonders.json Kamień Ha'amonga), D3 (instalacja DiplomacyQueriesProvider, tempo i identyfikatory właściciela w wycenie, wycena miasta, podsumowanie bilansu), dział katalogu (klucze `labels`, `terrainImprovements`, `units`, `counters`, `constants.mapGenPhaseLabels` nieobecne w `NewGameCatalogDto`). Pytanie do Evaluatora i FC: patrz sekcja 7 (PRZENIESIONE a osiągalność modułu).
RUNDY: 2/5 (poprawka po FAIL Final Control r1, ten sam temat i gałąź).
NASTĘPNY KROK: Evaluator r2 (`15-evaluator-r2.md`) sprawdza poprawki 1–9 i nowe liczby względem L1–L5; po PASS Obrona r2 i Final Control r2.
DEPLOY/PUSH: NIE WYKONANO

## 0. L5: podsumowanie dla orkiestratora (po Obronie r2)

- **Wiersze (186):** PRZENIESIONE 4, NIEUSTALONE 150, ZBĘDNE 30, BRAK 2, ODSTĘPSTWO 0; suma 186.
- **Unikalne linie (176):** PRZENIESIONE 4, NIEUSTALONE 145, ZBĘDNE 25, BRAK 2, ODSTĘPSTWO 0; suma 176.
- **Grupy BRAK, od najważniejszej dla gracza:** tylko **G-A** (wiersze 30, 36): pozycja „miasto” w koszyku dyplomacji (cena PW, „(pokój)”). Port renderuje pozycję, nie liczy jej wyceny; Rust nie ma wariantu `miasto` (`rust-port/engine/src/domain/diplomacy_basket.rs:69-70`). Dział D3 (propozycja), rozmiar średni. Żadna inna grupa nie ma wierszy BRAK.
- **PRZENIESIONE (37, 51, 68, 176):** logika i dane zgodne, ale wszystkie cztery moduły są nieosiągalne z `main.ts` (graf importów: z 16 plików tabeli osiągalny tylko `ui/icons/brandAssets.ts`). Czy to zostaje PRZENIESIONE, rozstrzyga Final Control (§7 pkt 1).
- **Brakujące wartości katalogu:** wiersze 49, 50, 137, 105, 107, 110, 111, 160, 162, 178, 183, 185 (12 wierszy) czytają pola, których nie ma w `NewGameCatalogDto` / `NewGameCatalogConstantsDto` (`bridge.rs:382-404` i `:557-563` na bazie); w produkcji wartość `undefined`. Zostają NIEUSTALONE z podaną brakującą wartością (dopuszczone w Evaluatorze r2, pkt 2), nie BRAK: rozstrzygnięcie zależy od decyzji działu (dodać pole do DTO albo przepisać moduł). Jeśli dział uzna „nie dostarczać”, wiersze przechodzą do BRAK.
- **Osiągalność:** 15 z 16 plików tabeli nieosiągalnych z `main.ts` (90 modułów w grafie); wynik identyczny na snapshocie origin `384b68d22`.
- **Zmiana w tej rundzie:** żadnych zmian statusów i liczb; uzupełniono dowody wierszy 49, 50, 137, 98, 176, 185 oraz dołączono skrypt weryfikacyjny.

## 1. Wykonanie poprawek Final Control r1

| FC | Zakres | Wykonanie | Wynik |
|---|---|---|---|
| 1 | wiersz 185 (`power-labels.ts:19`) | PRZENIESIONE → NIEUSTALONE, dowód N1 | wykonano, sprawdzono czytaniem `main.ts:158-160`, `NewGameCatalogDto` (`rust-port/engine/src/bridge.rs:382` na HEAD), grepem producentów |
| 2 | wiersz 183 (`perfReport.ts:101`, pin 07d2fbd72) | PRZENIESIONE → NIEUSTALONE, dowód N2 | wykonano; dodano drugiego konsumenta `sceneTimingReport.ts:20` (poza tabelą) |
| 3 | wiersze 105, 107, 110, 111, 160, 162, 178 | PRZENIESIONE → NIEUSTALONE, dowód N3 | wykonano; dane repo (bajt-w-bajt) zostają jako fakt, nie jako dowód zachowania |
| 4 | wiersze 89, 90, 100, 120, 121, 122, 123–136 | ODSTĘPSTWO → NIEUSTALONE | wykonano; ODSTĘPSTWO = 0. Etykieta: „Rust-only, niepodłączone” dla wierszy, gdzie istnieje funkcja Rust (5–34, 72, 77, 78, 88); dla 89, 90, 100 „bez implementacji w Rust, niepodłączone”; dla 120–136 „bez producenta w Rust, niepodłączone” (nie ma funkcji Rust, więc etykieta „Rust-only” byłaby błędna) |
| 5 | przeliczenie na 176 unikalnych; L5 | wykonano; wynik różni się od oczekiwanego, patrz sekcja 2 | PRZENIESIONE 4 (nie 8), NIEUSTALONE 145 (nie 141) |
| 6 | L3 dla 37, 51, 68, 80, 81, 82, 118, 176; losowe 15 wierszy drugi raz | wykonano, sekcja 3 | 37, 51, 68, 176 potwierdzone; 80, 81, 82, 118 nie przechodzą L3 → NIEUSTALONE |
| 7 | nit N5: „tylko definicja :57” → „tylko harness” | wykonano w tym raporcie | wywołania tylko w harnessie: `tools/dom-harness/run-cycles.mjs:792`, `run-repin-ui2e.mjs:135` i `:138`, `run-repin-ui2e-cycles.mjs:797`; w produkcji 0 wywołań (`controller/index.ts:26` to reeksport, `controller/diplomacyQueries.ts:57` to definicja, `:67` rzuca wyjątek) |
| 8 | nit N6: dowód per linia dla wierszy 5–34 | wykonano | dla 5–8, 16, 20, 22, 23, 26, 28, 29, 31, 32, 34 dodano wspólny mechanizm i rolę linii; dla 18, 19, 24, 25, 27, 33, 35 dopisano rolę linii do wspólnego tekstu |
| 9 | raport: grupy G-K…G-M, pokrycie 186, pola TESTY/BLOKADY, polecenie sprawdzające, rozbieżność 17/16, L2 osiągalność | wykonano, sekcje 2, 4, 6, 8 | potwierdzono G-K, G-L; G-M zmieniono (sekcja 4); pokrycie 186 sprawdzone skryptem |

## 2. Liczby (L1, L5)

| Status | Wiersze (z duplikatami) | Unikalne linie (176) |
|---|---|---|
| PRZENIESIONE | 4 | 4 |
| ODSTĘPSTWO | 0 | 0 |
| NIEUSTALONE | 150 | 145 |
| ZBĘDNE | 30 | 25 |
| BRAK | 2 | 2 |
| **Suma** | **186** | **176** |

Duplikaty (kolumna `duplikat_z`): 2→1, 4→3, 10→9, 13→12, 14→12, 54→53, 67→66, 122→121, 171→170, 173→172. 186 to liczba wpisów K4; unikalnych linii weba (plik, linia, pin) jest 176.

Rozbieżność z oczekiwaniem FC (zadanie 5 przewidywało PRZENIESIONE 8 i NIEUSTALONE 141): cztery wiersze, które FC wskazał do L3 (80, 81, 82, 118), nie przechodzą L3 i zostają NIEUSTALONE. Każdy z nich ma uzasadnienie w sekcji 3. Różnica jest więc wynikiem sprawdzenia, nie błędem liczenia. Suma i liczby są zgodne z tabelą.

Polecenie sprawdzające (skrypt w repo: `runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/verify-r2.py`; uruchomienie: `python3 dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/verify-r2.py --origin 384b68d22`; wynik poniżej, pełny):

```text
wiersze: 186 sum 186 {'BRAK': 2, 'NIEUSTALONE': 150, 'PRZENIESIONE': 4, 'ZBĘDNE': 30}
unikalne (duplikat_z = "-"): 176 sum 176 {'BRAK': 2, 'NIEUSTALONE': 145, 'PRZENIESIONE': 4, 'ZBĘDNE': 25}
duplikaty (nr): ['2', '4', '10', '13', '14', '54', '67', '122', '171', '173']
pliki: 16
tresc: 186/186 zgodnych; niedoslowne: []
grupy: 13; pokrycie 1..186: brak [], zdublowane []
graf od src-tauri/frontend-v2/src/main.ts: 90 modulow (w tym main.ts)
pliki z tabeli osiagalne z main.ts: ['src/ui/icons/brandAssets.ts']
pliki z tabeli NIEosiagalne: 15 z 16
origin 384b68d22: 34 commitow po bazie 9a2e8b73; zmienionych plikow: 54
zmienione pliki, ktorych nazwa wystepuje w tabeli: ['rust-port/engine/src/bridge.rs']
[pub struct NewGameCatalogDto] blok identyczny base vs 384b68d22: True
[pub struct NewGameCatalogConstantsDto] blok identyczny base vs 384b68d22: True
WYNIK: OK
```

Skrypt `verify-r2.py` (biblioteka standardowa, zmienia tylko odczyt) sprawdza: liczby i sumy (L1); treść każdego wiersza względem `git show <pin>:gra/<plik>` w linii `linia_web` po `strip()`, z wyjątkiem `<pusta>` (L1, L3); pokrycie 1..186 przez 13 grup z §4 (L2); graf importów od `src-tauri/frontend-v2/src/main.ts` (L2); z `--origin` zmiany origin dla bloków `NewGameCatalog*` (L4). Wszystkie liczby w TESTY pochodzą z tego skryptu.

## 3. L3: dowód dla PRZENIESIONE i losowa próba

Odczyt obu stron (web pinned, port na `HEAD` = `c1ed9fb4a`, którego pliki portu są jak w bazie `9a2e8b73`).

- **37** (`renderBasketItemValueHtml`, web 238-243, port 235-240): ta sama gałąź `typ === 'miasto'` (`cityLabel ?? id`, `cityPn` → ` · N PW`, `(pokój)`) i ta sama delegacja dla pozostałych typów. Port zamienia literały na `tx('dtbt-miasto')` = „miasto:”, `tx('dtbt-pw')` = „PW”, `tx('dtbt-pokoj')` = „(pokój)” (`locales/pl/ui-panels3.ftl:13-14`, `ui-diplomacy.ftl:157`), tekst wychodzi identyczny. **PRZENIESIONE potwierdzone.** Osiągalność: NIEOSIĄGALNY (sekcja 4).
- **51** (web 1084-1088, port 1063-1067): ten sam znacznik `da-deal-item` i `renderBasketItemValueHtml`; port podaje `basketItemView(item)`. **PRZENIESIONE potwierdzone.** Osiągalność: NIEOSIĄGALNY.
- **68** (web 1984-1988, port 1971-1975): jak 51. **PRZENIESIONE potwierdzone.** Osiągalność: NIEOSIĄGALNY.
- **176** (`civBrandDisplay.ts`, web 33, port 33): ta sama logika lookupu. Źródło w porcie to `staticCatalog().civs` = `NewGameCatalogDto.civs` (`bridge.rs:383` na HEAD), budowane z `CIVS_JSON` (`bridge.rs:624`, `:770`). Plik `rust-port/engine/data/civs.json` ma git blob `48a78c80` (`git rev-parse HEAD:rust-port/engine/data/civs.json`), identyczny z blobem `gra/data/civs.json` @07d2fbd72 (`48a78c80`). To identyfikator git blob, a nie sha256 pliku. Klucz `cywilizacje` jest obecny. **PRZENIESIONE potwierdzone** co do logiki i danych. Osiągalność: NIEOSIĄGALNY (sekcja 4), patrz sekcja 7.
- **80, 81, 82** (`fmtCtx`, web 2103-2105): **NIE PRZECHODZI L3.** Konsumentami web są linie podsumowania bilansu (web 2110-2114, `formatBasketListBrief`). Port (1960-1962) buduje identyczny obiekt, ale jego konsumentem jest renderowanie wierszy koszyka (port 1975). Podsumowanie w porcie nie formatuje tekstu lokalnie: używa `s.brief.give`/`s.brief.receive` z DTO (port 2098-2109), a producenta `brief` w Rust nie znaleziono (jak wiersze 84-87). Treść linii jest identyczna, zachowanie konsumenta nie. → NIEUSTALONE.
- **118** (`preBattle.ts`, web 610, port 707): **NIE PRZECHODZI L3.** Web 610 `side: PreBattleSide,` to parametr `resolveSideBonusy` (web 609-616), a nie `commanderHtml`. Sygnatura `commanderHtml` w webie to web 712 (pin 07d2fbd72). Port 707 jest parametrem `commanderHtml`, ale `resolveSideBonusy` nie istnieje w porcie (rola przejęta przez DTO `side.bonusChips`, port 716; producent Rust nieobecny). Linia webowa i portowa nie opisują tej samej funkcji. → NIEUSTALONE.

Losowa próba (drugi przebieg): `random.seed(20261224)`, `random.sample(range(1,187), 15)` = **[1, 8, 22, 30, 44, 53, 60, 71, 81, 101, 127, 133, 144, 155, 175]**.

| Wiersz | Status (po r2) | Wynik |
|---|---|---|
| 1 | ZBĘDNE | tekst pusty na web 55 (potwierdzone); pusta linia bez skutku |
| 8 | NIEUSTALONE | parametr `dealTurns` wyceny, Rust-only (mechanizm 5–34, provider nieinstalowany) — zgodne |
| 22 | NIEUSTALONE | `const perTurn` wyceny, mechanizm 5–34 — zgodne |
| 30 | BRAK | `actionId: ctx.basketActionId` (web 207); Rust: `diplomacy_basket.rs:69-70` NIE_ZMIERZONO dla `miasto` (potwierdzone) — zgodne |
| 44 | ZBĘDNE | `defaultZlozeOptions` na pinie 9b019a7d8 tylko definicja (sprawdzone grepem) — zgodne |
| 53 | NIEUSTALONE | web 1125 `?? 100` (potwierdzone), port 1534 `?? 0` w innej funkcji — zgodne |
| 60 | NIEUSTALONE | `sides.my.treatyEffectivePn ?? bil` (web 1137), mechanizm `computePlayerAcceptanceSides` — zgodne z tekstem wiersza |
| 71 | NIEUSTALONE | `pnParams.max_zaufanie_na_ture`: dane w Rust istnieją (`rust-port/engine/data/diplomacy.json:216`, `civilizations.rs:719-720`), producent `s.trust.cap` w DTO nieznaleziony (potwierdzone) — zgodne |
| 81 | **NIEUSTALONE (zmiana r2)** | r1: PRZENIESIONE. Drugi przebieg wykrył, że konsument fmtCtx jest inny (sekcja 3) → NIEUSTALONE |
| 101 | NIEUSTALONE | `relacjaTotal: ctx.relacjaTotal ?? 0` w wywołaniu quick deal, wiersz 89-90/100 bez wywołania — zgodne |
| 127 | NIEUSTALONE | `return [];` w `resolveSideBonusy` (web 616) — zgodne z grupą chipów |
| 133 | NIEUSTALONE | pola `side/terrain/isChargeRound` w wywołaniu (web 727) — zgodne z grupą chipów |
| 144 | NIEUSTALONE | `hubEntries` / `buildHubTechEntries` (web 491): grep `hub_entries|hubEntries` w rust-port i src-tauri/src: 0 — zgodne |
| 155 | NIEUSTALONE | `effectiveTechCost` w tooltipie (web 1117); grep `effective_cost|effectiveCost`: 0 — zgodne |
| 175 | NIEUSTALONE | `paintCityPanelSections` bez `map` (port `cityUxFrame.ts:279`) — zgodne |

Wynik próby: 15/15 treści dosłowne. Statusy: 14/15 zgodne z cytowanym dowodem; 1 (wiersz 81) zmieniony po drugim przebiegu. Dla wierszy 8, 22, 60, 101, 133 i 175 sprawdzono tekst linii i cytowany mechanizm, nie ponownie każdego producenta. Dla pozostałych sprawdzono także producenta.

## 4. L2: grupy, osiągalność, działy

Pokrycie: 186 wierszy w 13 grupach, każdy wiersz w dokładnie jednej grupie; duplikaty w grupie oryginału (`groups.py`, 0 braków, 0 zdublowań). Liczby w nawiasach to wiersze z duplikatami.

Osiągalność z `main.ts` (graf importów, 90 modułów) dotyczy plików: tylko `ui/icons/brandAssets.ts` jest osiągalny (przez `ui/newGameFlow.ts`). Pozostałe 15 plików nie jest importowanych przez żaden moduł grafu. Wynik taki sam na snapshocie `origin/rust-port-wip/civ3-claude-20261220`.

| Grupa | Wiersze | Statusy | Co widzi gracz (web) / czego brak (port) | Osiągalność z main.ts | Pliki (web / port) | Dział, rozmiar |
|---|---|---|---|---|---|---|
| G-A | 30, 36 (2) | BRAK 2 | Pozycja „miasto” w koszyku z ceną PW i „(pokój)”. Port renderuje pozycję (port 235-239), nie liczy jej wyceny (cityPn, cityWeight, basketActionId); Rust nie ma wariantu `miasto` (`diplomacy_basket.rs:69-70`) | diplomacyTradeBasket.ts: NIE | gra/src/ui/diplomacyTradeBasket.ts:191-229 / src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:217-227; rust-port/engine/src/domain/diplomacy_basket.rs:69-70 | D3 (propozycja, do potwierdzenia), średni |
| G-B | 5-8, 16, 20, 22, 23, 26, 28, 29, 31, 32, 34, 89, 90, 91, 92, 94, 97, 98, 100, 101-104 (26) | NIEUSTALONE 26 | Balans do minimum sprawiedliwości, szybki koszyk, wycena PW pozycji. Port deleguje do DiplomacyQueriesProvider, który nie jest instalowany w produkcji. Rust: `sum_basket_pn` (`diplomacy.rs:2086`) i `fair_give_pn` (`diplomacy.rs:1252`) są w domenie dyplomacji; `balance_to_fair` i `quick_deal` nie występują w `rust-port` (grep: 0 trafień; wymienienie ich w r2 było błędem, poprawionym w Obronie r2) | diplomacyTradeBasket.ts: NIE | gra/src/game/diplomacy-ai-offer-balance.ts:677, gra/src/game/diplomacy-pn-engine.ts:397 / src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:2755-2757, 3049 | D3, duży |
| G-C | 118, 120-136 (18) | NIEUSTALONE 18 | Chipy bonusów cywilizacji w oknie przedbitewnym. Port czyta gotowe `PreBattleSide.bonusChips` z DTO; producent w Rust nie istnieje (grep `bonus_chip|bonusChip|chip_text`: 0 w `rust-port/engine`, `rust-port/view-model`, `src-tauri/src`) | preBattle.ts: NIE | gra/src/ui/preBattle.ts:609-616, 716-727, 907, 925-926 / src-tauri/frontend-v2/src/ui/preBattle.ts:706-730, 890-926 | do ustalenia przez orkiestratora, średni |
| G-D | 55-67, 69-79, 80-82, 84-88 (32) | NIEUSTALONE 32 | Podsumowanie traktatu, strony, zapytania o wycenę, linie „Oddajemy/Dostajemy” (80-82, 84-87 — `fmtCtx` konsumowany przez podsumowanie; port używa `s.brief` z DTO, producent w Rust nieznaleziony). Port liczy przez DTO providera, który nie jest instalowany (72, 77, 78, 88) | diplomacyTradeBasket.ts: NIE | gra/src/ui/diplomacyTradeBasket.ts:1125-1145, 1358, 2057-2145 / port 1108-1131, 2035-2137 (wg dowodów wierszy) | D3, średni |
| G-E | 141-159, 167-169 (22) | NIEUSTALONE 22 | Koszt nauki z tempem i trudnością, epoka na drzewku, lista badań. Port czyta `ResearchViewDto` (`treeEpoch`, `effectiveCost`, `hubEntries`); producent w Rust nie istnieje (grep: 0). `scaled_research_cost` istnieje w `player.rs:559`, nie jest podłączony do DTO | sciencePicker.ts: NIE; techTreeView.ts: NIE | gra/src/ui/sciencePicker.ts, techTreeView.ts / src-tauri/frontend-v2/src/ui/sciencePicker.ts, techTreeView.ts | do ustalenia, średni–duży |
| G-F | 170-175 (6) | NIEUSTALONE 6 | Panel miasta: typ `City` zmieniony na `CityRefDto`, parametr `map` usunięty (`cityUxFrame.ts:219-222`, `:269`, `:279`); czy sekcje wymagające mapy mają odpowiednik — nieustalone | cityUxFrame.ts: NIE | gra/src/ui/cityUxFrame.ts / src-tauri/frontend-v2/src/ui/cityUxFrame.ts | do ustalenia, mały–średni |
| G-G | 112-116, 182 (6) | NIEUSTALONE 6 | Kategoria jednostki: `categoryOf` (web `units/setup.ts:244`, cztery argumenty) zastąpione `unitCategoryFromCatalog(name, withDef)` (`controller/staticCatalog.ts:43`); inna sygnatura i logika, nieporównane. Wiersz 182 (`icons/brandAssets.ts:177`) jest osiągalny z `main.ts` | unitAdapter.ts: NIE; brandAssets.ts: TAK (182) | gra/src/ui/entityCards/unitAdapter.ts, gra/src/ui/icons/brandAssets.ts / port odpowiedniki | mały |
| G-H | 49, 50, 53, 54, 106, 137, 139, 166, 184 (9) | NIEUSTALONE 9 | Pojedyncze wartości: klucze surowców (`diplomacyHandelSurowceCatalog` vs `handelSurowceKeys`), `scaleTerrainImprovementWorkCost`, `terrainUnlockLabelsForTech`, `PLAN_MAX` (= `RESEARCH_QUEUE_MAX` = 4, `gra/src/game/playerState.ts:82`), `rel ?? 100` vs `?? 0` (53-54), `CIV_BUILD_STAMP` vs `perfDiagnostics().buildStamp` | nie (wszystkie pliki poza grafem) | różne | mały |
| G-I | 42, 105, 107, 108, 109, 110, 111, 140, 160, 161, 162, 163, 164, 165, 176, 177, 178, 179, 180, 181, 183, 185, 186 (23) | NIEUSTALONE 22, PRZENIESIONE 1 (176) | Katalog danych zamiast importu JSON i rozbieżności danych: P-1 tech.json (108, 140, 163, 164, 165, 179), Mury/koszty buildings.json (109, 161, 177), units.json „Zastąp specjalnie”/pole Tech (180, 186), wonders.json Kamień Ha'amonga (181), klucze katalogu nieobecne w `NewGameCatalogDto` (105, 107, 110, 111, 160, 162, 178, 183, 185). Wiersz 42: kolejność technologii różna, zbiór identyczny. 176: PRZENIESIONE (sekcja 3) | wszystkie moduły nieosiągalne z `main.ts` | jw. | dział danych (D2 lub właściciel tech.json/buildings.json, do potwierdzenia); mały (ujednolicenie danych), średni (decyzje o Mury i kosztach) |
| G-J | 1-4, 9-15, 17, 21, 38-41, 43-48, 52, 83, 93, 99, 117, 119, 138 (30) | ZBĘDNE 30 | Linie składniowe (puste, nawiasy, `);`, `});`) i martwy kod na pinie: `defaultUnitOptions`, `defaultZlozeOptions`, `defaultResourceOptions` bez wywołań w 9b019a7d8 (grep). Port usunął je (port 444-445, P5.6). Rzutowanie `as ProposalActionId` (52) bez skutku w runtime | brak wpływu | — | brak pracy |
| G-K | 18, 19, 27, 33, 35 (5) | NIEUSTALONE 5 | Tempo gry w wycenie koszyka. Web: `resolveTempo` (`diplomacyTradeBasket.ts:187-188`) i `tempoGry` w opcjach wyceny (`diplomacy-acceptance-points.ts:361-368`). Rust `ProposalPnOptions` (`diplomacy.rs:2104-2110`: `difficulty`, `proposer_owner_id`, `player_owner_id`, `turns_multiplier`, `per_turn`) nie ma pola tempa. Port przekazuje tempo do rulesCtx (port 72-80) i DTO providera. Czy tempo wpływa na PN w Rust — nieustalone | nie (diplomacyTradeBasket.ts) | gra/src/ui/diplomacyTradeBasket.ts:187-188, 203, 224, 228 / port 72-80 | D3, średni (pole w Rust plus test parzystości) |
| G-L | 24, 25, 95, 96 (4) | NIEUSTALONE 4 | Wycena PW propozycji zależy od trudności strony. Web przekazuje `proposerOwnerId: 0` i `playerOwnerId: 0` (`diplomacyTradeBasket.ts:200-201`, `:2771-2772`). Port `rulesCtx` (port 72-80) nie przenosi tych pól. Rust `ProposalPnOptions.proposer_owner_id: Option<PlayerId>`, a `basket_side_difficulty_multiplier` dla `None` zwraca 1.0 (`diplomacy.rs:2126`) | nie | gra/src/ui/diplomacyTradeBasket.ts:200-201, 2771-2772 / port 72-80; rust-port/engine/src/domain/diplomacy.rs:2104-2126 | D3, mały (ustalić, czy 0 to „brak właściciela”, i przekazać pole) |
| G-M | 37, 51, 68 (3) | PRZENIESIONE 3 | Opis pozycji koszyka (`da-deal-item`) i tryb „na turę / jednorazowo” — ta sama logika w porcie (sekcja 3). Brak luki w logice; moduł nieosiągalny z `main.ts` | diplomacyTradeBasket.ts: NIE | gra/src/ui/diplomacyTradeBasket.ts:238, 1088, 1988 / port 235, 1067, 1975 | brak pracy po stronie logiki; widoczność zależy od osiągalności modułu (sekcja 7) |

### Dane z silnika per grupa (Rust, plik:linia; stan bazy 9a2e8b73)

| Grupa | Dane z silnika (Rust, plik:linia) | Co brakuje w DTO / producent |
|---|---|---|
| G-A | `rust-port/engine/src/domain/diplomacy_basket.rs:69-70` (`miasto`: NIE_ZMIERZONO, brak `BasketItemKind`) | brak producenta wyceny miasta |
| G-B | `rust-port/engine/src/domain/diplomacy.rs:2086` (`sum_basket_pn`), `:1252` (`fair_give_pn`), `:2104-2110` (`ProposalPnOptions`) | `balance_to_fair`, `quick_deal`: 0 trafień w `rust-port`; DiplomacyQueriesProvider nie jest instalowany w produkcji |
| G-C | brak (grep `bonus_chip`, `bonusChip`, `chip_text` w `rust-port/engine/src` i `rust-port/view-model/src`: 0) | producent chipów nieobecny |
| G-D | `rust-port/engine/src/data/civilizations.rs:719-720` (`max_zaufanie_na_ture`); `rust-port/engine/data/diplomacy.json:216` | producent `s.brief` (grep `brief` w `rust-port/view-model/src` i `bridge.rs`: 0); `s.trust.cap` nieobecny w DTO |
| G-E | `rust-port/engine/src/domain/player.rs:559` (`scaled_research_cost`) | `ResearchViewDto`: `treeEpoch`, `effectiveCost`, `hubEntries` bez producenta (0 trafień) |
| G-F | brak: `CityRefDto` 0 trafień w `rust-port` i `src-tauri/src`; `rust-port/engine/src/domain/turn_economy.rs:1767` (`CityRef`) to typ domenowy, nie DTO | typ panelu miasta nieobecny w DTO |
| G-G | `rust-port/engine/src/domain/diplomacy.rs:4064` (`unit_category`, prywatna, użyta w `:4210`) | brak `unitCategory` w `NewGameCatalogDto` |
| G-H | `rust-port/engine/src/domain/improvements.rs:822` (`scale_terrain_improvement_work_cost`); `rust-port/engine/src/domain/player.rs:370` i `rust-port/engine/data/derived/player-state-params.json:20` (`research_queue_max` = 4) | `researchQueueMax` nieobecne w DTO (wiersz 137); `terrain_unlock_labels` i `CIV_BUILD_STAMP`: 0 trafień |
| G-I | dane: `rust-port/engine/data/tech.json`, `buildings.json`, `units.json`, `wonders.json`; `rust-port/engine/src/data/loader.rs:218` (`terrain_improvements`) | klucze `labels`, `terrainImprovements`, `units`, `counters`, `constants.mapGenPhaseLabels` nieobecne w `NewGameCatalogDto` (`bridge.rs:382-404`) |
| G-J | brak (martwy kod, ZBĘDNE) | — |
| G-K | `rust-port/engine/src/domain/diplomacy.rs:2104-2110` (`ProposalPnOptions`) | brak pola tempa gry |
| G-L | `rust-port/engine/src/domain/diplomacy.rs:2104-2110`, `:2126-2129` (`proposer_owner_id: Option`, `None` daje mnożnik 1.0) | port nie przenosi pól właściciela do `rulesCtx` |
| G-M | brak (logika w TS portu; wiersze PRZENIESIONE) | — |

Zmiana r2 w grupach: wiersze 80-82 przeniesiono z G-M do G-D (zostały NIEUSTALONE, a ich konsumentem jest podsumowanie bilansu).

## 5. L4: bieżący kod (origin)

**Origin użyty w tej rundzie:** `origin/rust-port-wip/civ3-claude-20261220` = `384b68d22` (po `git fetch`, Obrona r2). Liczba commitów po bazie `9a2e8b73`: **34** (`git rev-list --count 9a2e8b73..384b68d22`). Wcześniejsza wartość „31” była błędna. Ocena Evaluatora r2 widziała origin `b241c8c39` (32 commity po bazie); od tego czasu doszły 2 commity rejestru D2 (`0a0ebc058`, `384b68d22`).

**Zmienione pliki:** 54 pliki między `9a2e8b73` a `384b68d22` (`git diff --name-only`). Nazwa każdego zmienionego pliku przeszukana w `tabela-186.tsv` i w tym raporcie; jedyne trafienie: `rust-port/engine/src/bridge.rs`. Pozostałe zmienione pliki (np. `src-tauri/frontend-v2/src/controller/{bridgeTypes,commands,diploList}.ts`, `rust-port/view-model/src/diplo_list.rs`, `src-tauri/src/gpu3d/*`) nie są cytowane w tabeli. Na origin nie są zmienione: `src-tauri/frontend-v2/src/main.ts`, `ui/civBrandDisplay.ts`, `ui/scienceHubHud.ts`, `ui/power-labels.ts`, `rust-port/engine/data/civs.json`.

**bridge.rs na origin:** `git diff -U0 9a2e8b73 384b68d22 -- rust-port/engine/src/bridge.rs` daje 22 hunki; wszystkie to czyste wstawki albo zmiana importu (`@@ -14,2 +14,2` to import, reszta to wstawki). Jedyna wstawka przed cytowanymi strukturami dodaje 5 linii po bazowej linii 161, więc numery linii przesuwają się: `NewGameCatalogDto` 382-404 → **387-409**, `NewGameCatalogConstantsDto` 557-563 → **562-568**, `serde_json::from_str(CIVS_JSON)` 624 → **629**, `civs: Self::to_value("civs.json", …)` 770 → **775**. Treść bloków jest **identyczna**: `verify-r2.py --origin 384b68d22` podaje `[pub struct NewGameCatalogDto] … True` i `[pub struct NewGameCatalogConstantsDto] … True` (23 i 7 linii).

**Ponowny odczyt wierszy względem origin:**
- 105, 107, 110, 111, 160, 162, 178, 183, 185 (cytują brak klucza w `NewGameCatalogDto`, `bridge.rs:383-`): blok struktury na origin (387-409) identyczny z bazą; cytowane pliki portu niezmienione na origin. Status bez zmian: NIEUSTALONE.
- 176 (`civBrandDisplay.ts:33`, `bridge.rs:383`, `:624`, `:770`): plik `civBrandDisplay.ts` i `civs.json` niezmienione na origin (blob `48a78c80` w obu wersjach); numery `bridge.rs` przesunięte jak wyżej. Status bez zmian: PRZENIESIONE.

**Osiągalność na origin:** graf importów od `main.ts` na snapshocie origin (`git archive 384b68d22 src-tauri/frontend-v2/src`): 90 modułów; z 16 plików tabeli osiągalny tylko `ui/icons/brandAssets.ts`, tak samo jak na bazie.

**Wniosek L4: spełnione.** Statusy 186 wierszy na origin `384b68d22` są takie same jak na bazie. Zmiany origin nie dotyczą żadnego cytowanego fragmentu poza przesunięciem numerów linii w `bridge.rs`, którego treść jest identyczna.

## 6. Rozbieżność dispatchu: 17 plików, tabela: 16

`00-dispatch.md` podaje „186 linii w 17 plikach”. Tabela ma 16 unikalnych plików (`plik` w 186 wierszach: 16 wartości, potwierdzone `verify.py`). Dispatch wyłącza `unitMiniPreview.ts` (96 linii, znane odstępstwo), więc 17. plik mógł być poza tabelą. Nazwy 17. pliku nie da się ustalić z dispatchu. Raport r1 wskazywał `diplomacyAcceptanceBalance.ts`, ale ten plik nie występuje w kolumnie `plik`, a r2 nie potwierdza jego przynależności do zakresu K4. Rozbieżność zapisana, nie rozstrzygnięta. Liczba 186 zgadza się z dispatchem.

## 7. Pytania do Evaluatora i Final Control

1. **PRZENIESIONE a osiągalność.** Dispatch L1 definiuje PRZENIESIONE jako „ta sama logika w porcie lub w Rust, z plikiem i linią”, bez wymogu osiągalności. Wiersze 37, 51, 68 i 176 mają tę samą logikę i poprawne dane, ale ich moduły nie są osiągalne z `main.ts`. Zachowałem status wg definicji L1 i zapisałem osiągalność w dowodzie oraz w L2. Jeśli FC uzna, że PRZENIESIONE wymaga osiągalności z produkcji, wiersze przechodzą do NIEUSTALONE (wtedy PRZENIESIONE = 0).
2. **Etykieta „Rust-only”.** Zastosowano ją tam, gdzie w Rust istnieje funkcja (5-34, 72, 77, 78, 88). Dla 89, 90, 100 i 120-136 nie istnieje funkcja w Rust, więc etykieta jest inna (sekcja 1, pkt 4).
3. **Stopka commita.** Plik `00-dispatch.md` wymaga tylko linii `Claude-Session` (sekcja BRAMKI: „Linia Claude-Session w commicie jest dozwolona”) i nie zawiera wymogu `Co-Authored-By`. Literalny wymóg `Co-Authored-By: Claude <noreply@anthropic.com>` pochodził z tekstu zadania orkiestracji, nie z dispatchu. W r2 Operator użył atrybucji sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`). Wybór linii Co-Authored-By należy do orkiestratora; Obrona r2 opisuje swój wybór w `16-obrona-r2.md`.
4. **`10-operator-r1.md`.** Nie zmieniano. Jego liczby (PRZENIESIONE 17, NIEUSTALONE 113 itd.) są historyczne i zastępuje je ten raport.

## 8. Zgodność z kontraktem raportu

STATUS / DOMAIN / TEMAT / GOAL / ZMIANY/COMMIT / TESTY / BLOKADY / RUNDY / NASTĘPNY KROK / DEPLOY/PUSH: wypełnione na początku raportu. `DEPLOY/PUSH: NIE WYKONANO`. Brak push, merge, PR, deployu, zmian w `gra/`. Worktree tematu nie został usunięty.
