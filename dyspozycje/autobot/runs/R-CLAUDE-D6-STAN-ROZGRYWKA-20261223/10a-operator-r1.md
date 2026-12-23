# 10a — Operator r1: tura AI i barbarzyńcy (pozycje D6 nr 2, 3, 8, 9)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
GOAL: stan pozycji 2, 3, 8, 9 w `rust-port/engine` (baza 5aa0efdb) względem webu (pin 07d2fbd72), z dowodem plik:linia po obu stronach

Skróty: `D/` = `rust-port/engine/src/domain/`, `W/` = `gra/src/` na pinie. Dowody pochodzą z lektury kodu. Nic nie uruchamiano.

**KOREKTA Obrony r1** (zarzuty Evaluatora 1, 3, 4, 5, 6 w tym raporcie): potwierdzono przodkostwo commitów (§2); klucze kontaktu rozdzielono i poprawiono producentów (§3 pkt 6, §6 Z5); B4-B i B4-E opisano z zależnościami i skutkiem „dziś bez skutku”; ekonomia miast i powtórzone tematy ujednolicone w `13-plan-zbiorczy.md`. Stare sekcje „ZMIANY/COMMIT” i „NASTĘPNY KROK” dotyczą rundy Operatora.

## 1. Wynik

| Nr | Pozycja | Stan | Najważniejsza luka |
|---|---|---|---|
| 2 | TURA-AI-D-B3 | ZROBIONE w swoim zakresie | merge 4540a9b8 jest w bazie; reszta przeszła do „B4” (sekcja 3) |
| 3 | TURA-AI-D-RESZTA | CZĘŚCIOWO | mechaniki są wpięte, ale w nowej grze nie mają wejść: brak stanu wojny, złota i Nauki z miast |
| 8 | OBOZY-BARBARZYNCOW | OTWARTE | czyste funkcje bez wywołań; brak stanu, sejwu i obsługi fazy |
| 9 | BARBARZYNCY-JEDNOSTKI | OTWARTE | właścicielem jednostki może być tylko `PlayerId` (u64), więc barbarzyńca się nie mieści |

**Ustalenie blokujące sens B4: w nowej sesji wojna AI nie wybucha.** Hamulec wojny wpisuje parę tylko do `brake_phase.at_war` (D/ai_diplomacy_turn.rs, koniec `run_brake_phase`). `run_war_turn` woła potem wyłącznie `note_war_declarations` (D/turn_war_pipeline.rs:415-425, licznik wiarygodności), a `advance_turn` pomija `report.declarations` (D/playable.rs, `run_diplomacy_war_phase`). Status relacji `War` nie jest ustawiany. Web robi to od razu: `processDiploCrisisQueue` → `setDiploRelation(... 'wojna_wypowiedziana')` (W/main.ts:11650-11727).
- Planista, atak, straż marszu i oblężenia czytają status relacji, nie `at_war` hamulca (D/ai_turn_attack.rs:264, D/ai_auto_siege.rs `at_war`).
- Pozostałe drogi do wojny: komenda `DeclareWar` jest odrzucana (`rust-port/engine/src/bridge.rs:1661`), `declare_war_by_player` (D/diplomacy_player_war.rs:311) nie ma wywołań, a wygaśnięcie rozejmu (D/turn_war_dipl_steps.rs:751) wymaga metadanych rozejmu, których nowa gra nie tworzy.
- Skutek: kod wojenny B, C, B2 i B3 działa dziś tylko na wczytanym stanie z wojną albo w testach, które ustawiają relację ręcznie (np. `tests/p6_tura_ai_db2.rs:112`).
- Po takiej „deklaracji” para zostaje w `at_war`, więc hamulec nie zgłosi jej drugi raz.

## 2. Pozycja 3: co już zrobiono

Wszystkie commity są przodkami bazy (`git merge-base --is-ancestor`). Ścieżka produkcyjna: `advance_turn` (D/playable.rs:2269, faza Ai :2348) → `run_ai_phase_session` (D/ai_turn_exec.rs:705).

| Element | Commit | Wołane z sesji | Stan i luka |
|---|---|---|---|
| Pula Nauki, wybór i ukończenie badań | 361a5f38 (wybór: 87a43c3c) | tak, D/ai_turn_research.rs:523 | CZĘŚCIOWO: dochód z miast na sztywno 0.0 (:414); pula rośnie tylko o premię trudności. Web: W/main.ts:38975-38990 |
| Zakup jednostek | 361a5f38 | tak, `exec_ai_unit_purchase` | CZĘŚCIOWO: skarbiec AI zasilają tylko przyrosty dyplomacji, łupy, setter i sejw; brak dochodu miast. Web: W/main.ts:42687-42800 |
| marchGuard | 7be8cc78 | tak | ZROBIONE dla trasy; prośby o przemarsz tylko zapisywane (nagłówek D/ai_march_guard.rs, odstępstwo 1). Web: W/main.ts:14613-14630 |
| powerRank, powerOfOwner, civAiProfile | 7be8cc78 | tak, `opts_for` (D/ai_turn_exec.rs:723) | ZROBIONE; mapa mocy liczona raz na fazę (jawne odstępstwo) |
| flanking, obrona domu, armia szuka armii | fc0e1558 | tak, D/ai_turn_core.rs:1509, :1651 oraz `overlays` | ZROBIONE, ale nieczynne bez wojny |
| Oblężenia i szturm | 4540a9b8 | tak, D/ai_turn_exec.rs `scan_auto_sieges_after_ai_turn` i tick Economy | CZĘŚCIOWO, sekcja 3 |

Przodkostwo (zarzut 1, `git merge-base --is-ancestor <SHA> 5aa0efdb9` i `… HEAD`, HEAD = 63c0eff2): wszystkie pięć SHA z tabeli powyżej (`361a5f38`, `87a43c3c`, `7be8cc78`, `fc0e1558`, `4540a9b8`) są przodkami bazy: TAK. Pełna lista scaleń SESJA-*, TURA-AI-* i pozostałych tematów K2: 10b §8.

## 3. Punkty „B4” sprawdzone w kodzie

| # | Punkt | Potwierdzony | Rust | Web |
|---|---|---|---|---|
| 1 | Szturm na obronione miasto | TAK | `silent_storm` zwraca `None`, wynik `StormDeferred` (D/ai_auto_siege.rs, nagłówek odst. 1); atak polowy na miasto z murem też odłożony (D/ai_turn_attack.rs:474) | `executeSilentSiegeStorm` W/main.ts:36730, `finishSiegeStormBattle` :36596-36727 |
| 2 | Zdobycie AI-AI | TAK | błąd D-ZMA-7 (D/city_capture_apply.rs:1528-1532); dotyczy też wejścia ruchem do pustego miasta | `maybeResolveRegularWarOnCityCapture` W/main.ts:35986 |
| 3 | decideAIDiplomacy | TAK, brak portu decyzji | brak funkcji; część reguł pokoju jest w D/diplomacy_ai_forced_peace.rs, bez wywołania z sesji | W/game/ai.ts:6818-7439, wywołanie W/main.ts:41787 |
| 4 | forcedWar | TAK, port bez podłączenia | `forced_war_step` (D/war_turn_forced.rs:231) i `declare_forced_wars` (D/war_turn_declare.rs:110) bez wywołań produkcyjnych | W/main.ts:40744, zapis relacji ok. :41935 |
| 5 | decideDefensiveCopyTurn | TAK | miasta-kopie typu są wykluczone z listy AI (D/ai_turn_exec.rs:122), więc nic nie robią | W/game/ai.ts:5397-5780, wejście :3836 |
| 6 | Producent kontaktu dyplomatycznego (DWA klucze) | TAK | Planista czyta `diplomaticContactEstablished` (D/ai_turn_core/overlays.rs:24; odczyt :35-37, brak klucza = kontakt zakładany, `return true`; użycie :141-143). Faza wojny czyta `diplomaticallyDiscoveredOwners` (D/turn_war_pipeline.rs:234, tylko płaskie liczby). Producenta któregokolwiek klucza brak w Rust (grep `src`, `src-tauri/src`: tylko odczyty i lista kluczy, D/war_turn_state.rs:96-97; D/brake_inputs.rs:173 wskazuje brak producenta) | Kontakt (11 wywołań `.add`): `diplomaticContactEstablishedSet(…)` W/main.ts:13301, :13325, :22559, :23497, :28922, :29651, :42040, :45871, :46835, :46839, :46866. Odkrycie (17 wywołań `.add`): `diplomaticallyDiscoveredOwnersSet(…)` W/main.ts:13300, :13324, :22531 (w `updateDiplomaticDiscovery`, od :22528), :24735, :24767, :27499, :27552, :27698, :27829, :27830, :41964, :41965, :42039, :45872, :46849, :46855, :46861. Pominięte: dwa trafienia `.add` w komentarzach (:27558, :27609); `.delete` (:27617) i `.clear` nie są producentami. Bloki wywołań (linie nagłówków): oferty z obcym miastem i jednostką (:13289, :13308), `updateDiplomaticDiscovery` (:22528), `establishDiplomaticContact` (:22557), `applyAiAudienceRequest` (:23491), pętla `eligible` (:24725), pętle wojny wymuszonej (:27489, :27546, :27692, :27804), obiekt `contact` (:28922), hak testowy `alliance-war-call` (:29646), wymuszona wojna epoki (:41830 i dalej), start mapy testowej (:45758), wczytanie (:46769-46866). Pełne zbiory: zob. także 13 §2a wiersz 9 (korekta r5). |
| 7 | foundedByOwner w limicie miast | TAK, i szerzej: AI nie ma żadnego limitu miast | `exec_found_city` (D/ai_turn_exec.rs:548) sprawdza dystans i teren, nie limit; `can_found_city` z limitem istnieje, używa go render (D/render_frame.rs:1332) | W/main.ts:42565-42571, W/game/cities.ts:1316-1327, `countsTowardCityFoundingLimit` :1122 |
| 8 | end_map_siege nie czyści blokady jednostek | TAK | D/siege_battle_apply.rs:1966 czyści tylko `oblegane` i maszyny; pomija `oblega_city_by_unit` i `siege_city`. Pełna wersja: D/city_capture_apply.rs:1709. Blokada znika przy kolejnym `advance_turn` (D/playable.rs:2382-2391) | W/main.ts:17880-17899 |

Poza listą FC r3:
- Atak AI na jednostkę człowieka jest odkładany (D/ai_turn_attack.rs:492); web uruchamia bitwę ręczną (W/main.ts:42655-42682).
- all-in na stolicę (D/war_all_in_capital*.rs) i kampania wodza (D/ai_general_war_campaign.rs) są w modułach, ale `ai_turn_core` ich nie woła (jego nagłówek, odst. 2). Web: W/game/ai.ts:4640.

### Zalecany podział pozycji 3 (szacunki wielkości są orientacyjne, bez testów)

| Kolejność | Temat | Pliki w `D/` | Wielkość | Zależności |
|---|---|---|---|---|
| 1 | B4-A: deklaracja z hamulca ustawia `War`, `wojnaOdTury`, zrywa traktaty, uruchamia sojusze | turn_war_pipeline, turn_war_dipl_steps, alliance_war_obligation | średni, 200-350 linii | brak; odblokowuje resztę |
| 2 | B4-B: `end_map_siege` jak web oraz limit miast AI | siege_battle_apply, ai_turn_exec | mały, 60-120 | `end_map_siege`: brak. Limit miast: bez skutku w grze przed 17d/17e (AI zakłada miasto tylko ze źródłem o ludności ≥ 3, D/ai_turn_exec.rs:263; miasta startują z 1, D/playable.rs:461; ludność nie rośnie, 10c §2) |
| 3 | B4-C: zdobycie AI-AI i zwykły auto-pokój | city_capture_apply, war_turn_declare | średni, 200-300 | B4-A |
| 4 | B4-D: szturm AI na obronione miasto | ai_auto_siege, siege_battle_apply | średni, 250-400 | B4-A; dla AI-AI także B4-C |
| 5 | B4-E: producent OBU kluczy kontaktu (zapis w parach `[człowiek, [id]]` pod `diplomaticContactEstablished` dla planisty i pod `diplomaticallyDiscoveredOwners` dla fazy wojny, Z5) | nowy moduł, turn_war_pipeline, overlays, ścieżki zdarzeń i wczytania (28 wywołań web, §3 pkt 6) | średni, 250-400 (korekta r5, zarzut 16; orientacyjnie, bez testów; poprzednie „mały/średni, 120-200” nie uwzględniało wszystkich producentów) | widoczność gracza (VIS-1, 13 §3, bez DEC) |
| 6 | B4-F: podłączenie forcedWar | turn_war_pipeline, war_turn_forced, war_turn_declare | średni, 250-400 | B4-A, B4-E |
| 7 | B4-G: decideAIDiplomacy, w 2-3 częściach (pokój i wojna; trybut; sojusz i handel) | nowy moduł, turn_war_pipeline | duży, 800+ | B4-A, B4-E |
| 8 | B4-H: decideDefensiveCopyTurn | nowy moduł, ai_turn_exec | duży, 400-600 | ekonomia miast dla zakupów |
| 9 | B4-I: all-in i kampania wodza | ai_turn_core | średni | B4-A; wódz wymaga generałów w stanie |

Dochód miast AI (złoto, Nauka) zależy od ekonomii miast w fazie Economy, której sesja nie uruchamia (Z1). Ujednolicenie (zarzut 4): ekonomia miast = EKON-A, podtemat pozycji 17 (17c-17d w 10c §5), a nie osobny temat spoza listy. Pytanie zakresu do orkiestratora: D7 w `13-plan-zbiorczy.md`. Bez EKON-A zakupy i badania AI pozostają prawie martwe; zależą od niego też pozycje 3, 6, 18 i 20.

Priorytet (zarzut 6): limit miast AI (B4-B) i koszt budynków AI (10b §2, poz. 5) są prawdziwe w kodzie, ale bez skutku w grze, dopóki kolejki budynków nie ruszą (17e) i ludność nie rośnie (17d). Ich właściwa kolejność jest po 17d/17e. Wyjątek: `end_map_siege` z B4-B nie zależy od ekonomii i może iść wcześniej.

## 4. Barbarzyńcy (pozycje 8 i 9)

### Kolejność w turze web (W/main.ts:43066-43427, po fazie AI, przed sprawdzeniem zwycięstwa)

| Krok | Działanie | Rust |
|---|---|---|
| 1 | Poziom i skala: `migrateBarbariansLevel`, `scaleBarbParamsForLevel` (W/game/barbarians.ts:600, :634) | migracja jest (D/barbarians.rs:386); **brak skalowania** i loadera z danych |
| 2 | Bramka `barbariansActive` (:677): poziom, era < 4, tura startu | jest :361, bez parametru poziomu |
| 3 | Era 2: usunięcie obozów morskich | tylko pominięcie `naval` w `tick_camps` :523 |
| 4 | Spawn obozów, ziarno `tura * 31337`, z pominięciem heksów wyczyszczonych | jest `spawn_camps_with_cleared` :424 |
| 5 | Ludy Morza: okno epoki, mnożnik x3, typy jednostek Brązu | brak |
| 6 | Tick obozów, potem łupieżcy morscy | tick jest :523; łupieżcy morscy: brak |
| 7 | Utworzenie jednostek z ruchem 0; pełny obóz odzyskuje ruch w tej samej turze | brak |
| 8 | Garnizony miast barbarzyńskich | jest `tick_barbarian_city_garrisons` :1019 |
| 9 | Decyzje: wypad, ląd (zbiórka, odwrót, atak, cel), potem rajdy morskie | ląd jest :776, ale uproszczony; rajdów brak |
| 10 | Wykonanie po kolei: ruch i wejście do pustego miasta (tylko `hard`, bez murów), rajd, atak | brak wykonawcy |
| 11 | Usunięcie obcych z heksów miast, przejęcia fortów | brak w tej fazie |

Zniszczenie obozu następuje poza tą fazą: wejście jednostki cywilizacji na heks (W/main.ts:32013, wołane z ruchu gracza i AI, np. :42525). W Rust jest `destroy_camp_at` (:601), bez wywołania.

### Dowód braku podłączenia
- Poza `D/barbarians.rs` żadna z tych funkcji nie ma wywołań w `engine/src`, `src-tauri/src` ani `client/src` (grep). Używają ich tylko testy.
- `TurnPhase::Barbarians` jest w kolejce, ale `advance_turn` nie ma dla niej gałęzi (obsłużone tylko: Diplomacy :2301, tick oblężenia :2314, Victory :2324, Ai :2348).
- `barbarians_level` jest zapisany w parametrach gry (D/playable.rs:83) i nigdzie nie czytany.

### Przeszkody
1. `PlayableUnit.owner_id: PlayerId` (D/playable.rs:476). `OwnerRef::Barbarian` istnieje (D/ids.rs:60), ale stan jednostek i miast go nie używa. Web trzyma `-1`.
2. `project_session_map_for_barbarians` zwraca błąd dla lasu i wody (D/barbarians.rs:172), więc na zwykłej mapie nie zadziała.
3. `decide_barbarian_moves` względem webu (W/game/barbarians.ts:1820): brak `canEngageOwner`, all-in na stolicę, blokady heksów obcych miast i `difficulty`; krok liczony BFS bez kosztu terenu. Pełny parytet funkcji: NIE_SPRAWDZONO.
4. Relacja barbarzyńca-cywilizacja to w webie zawsze wojna (W/main.ts:10312-10326); Rust ma tylko relacje między `PlayerId`.

### Pola sejwu
| Web | Dowód | Rust |
|---|---|---|
| `meta.barbCamps` (`id`, `q`, `r`, `spawnCooldown`, `naval?`) | zapis W/main.ts:37462, odczyt :46721 | typ `BarbCamp` jest, pola stanu brak |
| `meta.clearedBarbCampHexes` (klucze `q,r`) | ok. :37466, odczyt ok. :46726 | brak |
| Jednostka: `campId`, `healthFrac`, `seaRaider`, `embarked`, `clearedCityIds`, `orphanedAtTurn` | W/game/barbarians.ts:104-203 | tylko w `BarbUnit`, nie w stanie |
| Miasto: `barbGarrisonSpawnCooldown` | W/main.ts:43217-43225 | tylko w `BarbCityGarrison` |

### Zalecany podział pozycji 8 i 9

| Kolejność | Temat | Pliki w `D/` | Wielkość | Zależności |
|---|---|---|---|---|
| 1 | BARB-A: właściciel barbarzyński w stanie (decyzja P1) | playable, ids, save_load, miejsca czytające właściciela | duży; `owner_id` występuje w 154 plikach (górna granica) | decyzja P1 |
| 2 | OBOZY-A: stan obozów i heksów wyczyszczonych, sejw, skala poziomu, projekcja mapy z lasem i wodą, sam spawn obozów | barbarians, playable, save_load | średni, 300-450 | brak, może iść przed BARB-A |
| 3 | OBOZY-B: zniszczenie obozu przy ruchu gracza i AI | playable_movement, ai_turn_exec | mały, 80-150 | OBOZY-A |
| 4 | BARB-B: tick obozów tworzy jednostki, garnizony, limit ruchu | playable, barbarians | średni, 200-300 | BARB-A, OBOZY-A |
| 5 | BARB-C: parytet decyzji lądowych i wykonawca (ruch, atak, wejście do miasta) | barbarians, nowy wykonawca, ai_turn_attack | duży, 500-700 | BARB-B; atak na człowieka: decyzja P2 |
| 6 | BARB-D: Ludy Morza | barbarians | średni/duży | BARB-C, pole `embarked` w stanie |

OBOZY-A bez BARB-B nie może uruchamiać ticku ze spawnem, bo nie ma gdzie zapisać jednostek. Po OBOZY-A działy 3D mogą wrócić do R-CLAUDE-R3D-OBOZY-DTO (BLOCK, de768618); potrzebna będzie też zmiana `src-tauri/src/render_payload.rs`.

## 5. Kandydaci na DECISION_REQUIRED
- P1. Barbarzyńca w stanie: zmiana `owner_id` na `OwnerRef` (zalecane, typ już istnieje) czy osobna lista jednostek barbarzyńskich (mniejsza zmiana, ale podwójna logika ruchu, walki i renderu).
- P2. Atak AI lub barbarzyńcy na jednostkę człowieka: bitwa ręczna przerywająca turę jak w webie czy tymczasowo auto-bitwa. Dziś AI takiego ataku nie wykonuje. (To samo pytanie co 10c P1, zarzut 5; w 13 jako D2.)
- P3. Kolejność faz: w Rust Diplomacy jest przed Ai (wariant B, nagłówek D/turn_war_pipeline.rs). Trzeba potwierdzić, gdzie wpiąć decideAIDiplomacy, które web wykonuje w pętli AI.

## 6. Znaleziska spoza przydziału
- Z1. Brak ekonomii miast w `advance_turn`: faza Economy robi tylko tick oblężenia (D/playable.rs:2314), a Production nie ma gałęzi; dochód Nauki AI to 0.0 (D/ai_turn_research.rs:414). Dotyczy pozycji 17, 18 i 20; symulacja 100 tur pokaże dziś AI bez wojen i prawie bez zakupów.
- Z2. Plądrowanie stolicy nie przenosi puli Nauki: `get_nauka_pool` zwraca 0.0, a setter nic nie robi (D/city_capture_apply.rs:608-611), choć stan ma już `ai_science_pool_by_owner` (D/playable.rs:631).
- Z3. Nieaktualne nagłówki: D/ai_turn_research.rs („stan sesji NIE ma puli Nauki AI”) i D/ai_turn_core.rs („epoka właściciela = 1”, choć jest `owner_epoch` :384).
- Z4. Komenda `DeclareWar` gracza jest odrzucana (bridge.rs:1661), choć logika istnieje (D/diplomacy_player_war.rs:311).
- Z5. Kontakty w dwóch kluczach i dwóch formatach (zarzut 3, poprawka): web zapisuje pary `[człowiek, [id]]` pod `diplomaticContactEstablished` (W/main.ts:37307) i pod `diplomaticallyDiscoveredOwners` (W/main.ts:37311). Planista czyta pary z `diplomaticContactEstablished` (D/ai_turn_core/overlays.rs:24, :31-46). Faza wojny czyta z `diplomaticallyDiscoveredOwners` tylko płaską listę liczb (D/turn_war_pipeline.rs:234, `filter_map(as_i64)`), więc z sejwu z parami dostaje pustą listę. Naprawić w B4-E dla obu kluczy.
- Z5a. Uwaga do Z5 (poprawka do wcześniejszego zapisu „planista czyta diplomaticallyDiscoveredOwners”): planista nie czyta tego klucza; w tej rundzie błędnie przypisano mu klucz kontaktu.

## 7. NIE_SPRAWDZONO
- Zachowanie w uruchomionej grze i testy (cargo wyłączone dispatchem); brak wojny w nowej sesji wynika z lektury.
- Czy hamulec w realnej rozgrywce dochodzi do progu deklaracji.
- Zgodność liczbowa spawnu obozów i garnizonów z webem.
- Skutki pozostawionego `siege_city` po `end_map_siege` z bitwy.
- Ścieżka renderu i frontu dla barbarzyńców.

ZMIANY/COMMIT: tylko ten plik; bez commita; brak zmian kodu
TESTY: pominięte (temat tylko do odczytu, cargo wyłączone dispatchem)
BLOKADY: brak dla raportu; dla BARB-A potrzebna decyzja P1
RUNDY: 1/5
NASTĘPNY KROK: Evaluator r1
DEPLOY/PUSH: NIE WYKONANO
