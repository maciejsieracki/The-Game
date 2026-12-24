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

Polecenie sprawdzające (uruchomione w worktree; skrypt `verify.py` w katalogu roboczym poza repo):

```text
python3 verify.py
wiersze: 186 niedosłowne: []
wiersze(z duplikatami): {'BRAK': 2, 'NIEUSTALONE': 150, 'PRZENIESIONE': 4, 'ZBĘDNE': 30} sum 186
unikalne: 176 {'BRAK': 2, 'NIEUSTALONE': 145, 'PRZENIESIONE': 4, 'ZBĘDNE': 25} sum 176
duplikaty: ['2', '4', '10', '13', '14', '54', '67', '122', '171', '173']
pliki unikalne: 16
unikalne trojki (plik,linia,pin): 176
```

Skrypt porównuje kolumnę `tresc` z `git show <pin>:gra/<plik>` w linii `linia_web` po `strip()`, z wyjątkiem `<pusta>`. Pętla po wierszach jest w katalogu roboczym, nie w repo.

## 3. L3: dowód dla PRZENIESIONE i losowa próba

Odczyt obu stron (web pinned, port na `HEAD` = `c1ed9fb4a`, którego pliki portu są jak w bazie `9a2e8b73`).

- **37** (`renderBasketItemValueHtml`, web 238-243, port 235-240): ta sama gałąź `typ === 'miasto'` (`cityLabel ?? id`, `cityPn` → ` · N PW`, `(pokój)`) i ta sama delegacja dla pozostałych typów. Port zamienia literały na `tx('dtbt-miasto')` = „miasto:”, `tx('dtbt-pw')` = „PW”, `tx('dtbt-pokoj')` = „(pokój)” (`locales/pl/ui-panels3.ftl:13-14`, `ui-diplomacy.ftl:157`), tekst wychodzi identyczny. **PRZENIESIONE potwierdzone.** Osiągalność: NIEOSIĄGALNY (sekcja 4).
- **51** (web 1084-1088, port 1063-1067): ten sam znacznik `da-deal-item` i `renderBasketItemValueHtml`; port podaje `basketItemView(item)`. **PRZENIESIONE potwierdzone.** Osiągalność: NIEOSIĄGALNY.
- **68** (web 1984-1988, port 1971-1975): jak 51. **PRZENIESIONE potwierdzone.** Osiągalność: NIEOSIĄGALNY.
- **176** (`civBrandDisplay.ts`, web 33, port 33): ta sama logika lookupu. Źródło w porcie to `staticCatalog().civs` = `NewGameCatalogDto.civs` (`bridge.rs:383` na HEAD), budowane z `CIVS_JSON` (`bridge.rs:624`, `:770`). Plik `rust-port/engine/data/civs.json` ma hash `48a78c80…`, równy `gra/data/civs.json` @07d2fbd72 (`48a78c80…`). Klucz `cywilizacje` jest obecny. **PRZENIESIONE potwierdzone** co do logiki i danych. Osiągalność: NIEOSIĄGALNY (sekcja 4), patrz sekcja 7.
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
| G-B | 5-8, 16, 20, 22, 23, 26, 28, 29, 31, 32, 34, 89, 90, 91, 92, 94, 97, 98, 100, 101-104 (26) | NIEUSTALONE 26 | Balans do minimum sprawiedliwości, szybki koszyk, wycena PW pozycji. Port deleguje do DiplomacyQueriesProvider, który nie jest instalowany w produkcji. Funkcje Rust `sum_basket_pn`, `fair_give_pn`, `balance_to_fair`, `quick_deal` w produkcyjnym porcie nie są podłączone | diplomacyTradeBasket.ts: NIE | gra/src/game/diplomacy-ai-offer-balance.ts:677, gra/src/game/diplomacy-pn-engine.ts:397 / src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:2755-2757, 3049 | D3, duży |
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

Zmiana r2 w grupach: wiersze 80-82 przeniesiono z G-M do G-D (zostały NIEUSTALONE, a ich konsumentem jest podsumowanie bilansu).

## 5. L4: bieżący kod (origin)

`origin/rust-port-wip/civ3-claude-20261220` jest 31 commitów przed bazą `9a2e8b73` (dispatch BAZA). Tabela pozostaje na bazie zgodnie z dispatchem. Sprawdzenie zmian na origin:

- Pliki cytowane w tabeli (ścieżki pełne i względne do `src-tauri/frontend-v2/src/`, `rust-port/`) zmienione na origin: tylko `rust-port/engine/src/bridge.rs` — dotyczy wierszy 105, 107, 110, 111, 160, 162, 176, 178, 183, 185 (katalog). Dodano tam `GetDiploList`/`DiploListDto`/`diplo_list`. Struktura `NewGameCatalogDto` nie zmieniła pól (civs, city_names_pools, e_start_params, ui_params, constants, new_game_queries, world_queries, city_states_count_clamped), więc statusy katalogu nie zmieniają się.
- `main.ts` na origin: bez zmian. Osiągalność: taka sama (90 modułów, tylko brandAssets).
- Pełny re-odczyt wszystkich 186 linii na origin nie był zakresem tej rundy. L4 jest więc **częściowo** spełnione. Wiersze z cytowanymi plikami zmienionymi na origin: tylko katalog (sekcja powyżej).

## 6. Rozbieżność dispatchu: 17 plików, tabela: 16

`00-dispatch.md` podaje „186 linii w 17 plikach”. Tabela ma 16 unikalnych plików (`plik` w 186 wierszach: 16 wartości, potwierdzone `verify.py`). Dispatch wyłącza `unitMiniPreview.ts` (96 linii, znane odstępstwo), więc 17. plik mógł być poza tabelą. Nazwy 17. pliku nie da się ustalić z dispatchu. Raport r1 wskazywał `diplomacyAcceptanceBalance.ts`, ale ten plik nie występuje w kolumnie `plik`, a r2 nie potwierdza jego przynależności do zakresu K4. Rozbieżność zapisana, nie rozstrzygnięta. Liczba 186 zgadza się z dispatchem.

## 7. Pytania do Evaluatora i Final Control

1. **PRZENIESIONE a osiągalność.** Dispatch L1 definiuje PRZENIESIONE jako „ta sama logika w porcie lub w Rust, z plikiem i linią”, bez wymogu osiągalności. Wiersze 37, 51, 68 i 176 mają tę samą logikę i poprawne dane, ale ich moduły nie są osiągalne z `main.ts`. Zachowałem status wg definicji L1 i zapisałem osiągalność w dowodzie oraz w L2. Jeśli FC uzna, że PRZENIESIONE wymaga osiągalności z produkcji, wiersze przechodzą do NIEUSTALONE (wtedy PRZENIESIONE = 0).
2. **Etykieta „Rust-only”.** Zastosowano ją tam, gdzie w Rust istnieje funkcja (5-34, 72, 77, 78, 88). Dla 89, 90, 100 i 120-136 nie istnieje funkcja w Rust, więc etykieta jest inna (sekcja 1, pkt 4).
3. **Stopka commita.** Zadanie workflow wymagało dosłownie linii `Co-Authored-By: Claude <noreply@anthropic.com>`. Atrybucja sesji wskazuje dla commitów `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto atrybucji sesji (zadanie workflow nie jest instrukcją użytkownika dla tej linii). Linia `Claude-Session` jest taka sama w obu źródłach. Orkiestrator może to zmienić przed integracją.
4. **`10-operator-r1.md`.** Nie zmieniano. Jego liczby (PRZENIESIONE 17, NIEUSTALONE 113 itd.) są historyczne i zastępuje je ten raport.

## 8. Zgodność z kontraktem raportu

STATUS / DOMAIN / TEMAT / GOAL / ZMIANY/COMMIT / TESTY / BLOKADY / RUNDY / NASTĘPNY KROK / DEPLOY/PUSH: wypełnione na początku raportu. `DEPLOY/PUSH: NIE WYKONANO`. Brak push, merge, PR, deployu, zmian w `gra/`. Worktree tematu nie został usunięty.
