STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a), OBRONA R1
KOREKTA R2 (14-operator-r2.md): odpowiedzi 3, 4 i 5 poprawione (status zarzutu 3, linia wonderGateOk, usunięte fałszywe zdanie o porządku id i rozjazd 0-/1-based); numer linii id w player_production.rs:369.
GOAL: Odpowiedzieć na każdy z zarzutów 1-9 Evaluatora z dowodem; naprawić zarzuty trafne (1, 2, 3, 4, 6, 7); zweryfikować bramki po zmianach. Zakres komend bez zmian, pin web 07d2fbd72, baza d5e9c3af.

ZMIANY/COMMIT:
Gałąź claude-wip/d6-produkcja-kolejka, worktree /tmp/claude-0/s/681008379446/scratchpad/d6-prod. SHA końcowego commita: pole `commit` wyniku strukturalnego (plik jest częścią commita).
Zmienione pliki (wszystkie w allowliście; `git add` po nazwie, bez `git add -A`):
- rust-port/engine/src/domain/playable.rs: `set_human_researched_techs_for_scenario` używa `HUMAN_OWNER_ID.unsigned_abs()` zamiast literału 1 (pkt 6); import `HUMAN_OWNER_ID` z `turn_war_inputs` (linie 29-31).
- rust-port/engine/src/domain/player_production.rs: komentarz przy `player_available_items` (linie 241-246) opisuje parytet z webem zamiast luk (pkt 2). Logika bez zmian.
- rust-port/engine/tests/p6_produkcja_kolejka.rs: (a) test `refused_commands_leave_the_state_unchanged` przepisany na helper `assert_refused`, który porównuje CAŁY PlayableState przed i po każdej odmowie (pkt 7); (b) stary test K5 przemianowany na `scenario_banked_progress_survives_save_load_and_advance_turn` (linia ~329), bo używa ustawień scenariusza (technologie, zapas, postęp frontu) i pokrywa zbankowany postęp; (c) nowy test `new_game_queue_survives_save_load_and_advance_turn` (linia ~370) na zwykłej nowej grze: PlayableGame::new(StartGameParams::default()) + found_first_city(None), bez żadnych ustawień scenariusza (pkt 1).
- dyspozycje/autobot/runs/R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223/10-operator-r1.md: poprawione opisy K4 (siege, pełne porównanie stanu), K5 (zwykła nowa gra, `palac`), K6 pkt 1, 2 (oznaczone jako parytet, nie luka), K6 pkt 7 (format id miasta), zakres GOAL (kolejki bez cudów i bez legacy jednostek). Nagłówek ma korektę wskazującą ten raport. Liczby testów w sekcji TESTY tamtego raportu są sprzed obrony.
- dyspozycje/autobot/runs/R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223/12-obrona-r1.md (NOWY): ten raport.
Poza allowlistą: nic nie zmieniono (gra/, src-tauri/, rust-port/client, bridgeTypes nietknięte).

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ. Trafne: test K5 nie był na zwykłej nowej grze. Naprawa: nowy test `new_game_queue_survives_save_load_and_advance_turn` (p6_produkcja_kolejka.rs ~370-402) używa tylko PlayableGame::new + found_first_city(None); asercja `player_buildable_building_ids == ["palac"]`; `enqueue palac`; save_json/load_json z równością `city_prod_by_city` i pustego `postep_budynkow_usuniete_by_city`; `advance_turn` z równością wpisu miasta gracza (kolejka, postęp, wstrzymana). Stary test przemianowany na scenariuszowy (linia ~329). Opis K5 poprawiony w 10-operator-r1.md. Dowód: `cargo test --test p6_produkcja_kolejka` 13/13 ok, w tym `new_game_queue_survives_save_load_and_advance_turn ... ok`.

2. PRZYJMUJĘ. Potwierdzone w pinie, K6 pkt 1-2 nie są różnicami wobec webu:
- `buildingResourceGateMet` (gra/src/game/building-resource-gate.ts:209-220) ma parametr `_activeLabels` i go ignoruje; `empireLabelSatisfied` (:176-186) sprawdza tylko `empireBuiltIds` i `empireStock`. Port (building_costs.rs:1093-1102) robi to samo. Zgodne.
- `availableProduction` (gra/src/game/production.ts:1006-) nie czyta `ctx.placedImprovements` ani `ctx.hasKopalniaNaZlozuZelaza`. Pola występują w deklaracji ctx (production.ts:496, :503), w przekazaniu z main.ts:41188 i cityPanel.ts:9111-9112. Bramki runtime (`buildingRuntimeGateMet`, `DEPOSIT_RUNTIME_GATED_BUILDING_IDS`) są zaimportowane w production.ts:87-90 i nie są wywoływane w `availableProduction`.
- Naprawa: 10-operator-r1.md K6 pkt 1-2 oznaczone jako „NIE jest różnicą wobec pinu"; komentarz player_production.rs:241-246 opisuje parytet. Kod logiki bez zmian.

3. DO DECYZJI CZŁOWIEKA (nieblokujące dla integracji): ścisły parytet blokady bitwy oblężniczej (`ensure_no_siege_battle` w czterech komendach) kontra osiągalność panelu produkcji w nakładce sceny bitwy. Cztery komendy (`enqueue`, `remove`, `promote`, `set_paused`) wołają `ensure_no_siege_battle()` (playable.rs:2156, 2171, 2181, 2192), które zwraca `SiegeBattleInProgress` przy aktywnej bitwie (`siege_battle: Some`, playable.rs:2028-2033). Blokada jest dopisana do K4 w 10-operator-r1.md.
- Parytet z webem, sprawdzony: `cityPanel.ts` nie sprawdza stanu bitwy. `addItem` (6454-6474), przyciski budowy (6477-6550) i `cancelQueueItem` (6314-6323) nie mają warunku oblężenia; `isCityUnderSiege` występuje tylko przy rekrutacji (8485, 8610) i przy stolicy (11294). Natomiast web wprost stwierdza, że nakładka sceny bitwy przykrywa mapę świata: `main.ts:6733-6744` (`isBattleSceneOpen()` blokuje interakcję z mapą) i nagłówek `gra/src/battle/battleSceneOpen.ts`. Parytet jest więc pośredni (przez modalność sceny), nie przez jawny warunek w panelu.
- Test nie dodany: uruchomienie bitwy oblężniczej to `start_siege_storm` (playable.rs ~2057), które wymaga pełnej sceny oblężenia; zarzut dopuszcza samo udokumentowanie. Nie zweryfikowano, czy panel miasta jest osiągalny z HUD podczas nakładki bitwy; zostaje jako uwaga do Final Control.

4. PRZYJMUJĘ, zawężenie. Web `setCityProduction` (main.ts:5185) przepuszcza zapis przez `sanitizeProductionQueue` (main.ts:5123), które woła `sanitizeBuildQueue` (production.ts:1557: gdy brak legacy jednostek zwraca kopię bez zmian) i `filterQueue` z `wonderGateOk` (main.ts:4176) dla pozycji z prefiksem `__wonder__:` (stała WONDER_PROD_PREFIX, main.ts:4022). Lista Rust nie zawiera cudów: `rust-port/engine/data/buildings.json` ma 0 trafień `__wonder__`, a jednostki komendy odrzucają (`ProductionUnitNotBuildable`). Dla kolejek budowanych wyłącznie tymi komendami efekt sanityzacji jest pusty.
- Naprawa: GOAL w 10-operator-r1.md zawężony do „kolejek bez cudów i bez legacy jednostek" (sanityzacja weba poza zakresem, K6 pkt 5).
- Ograniczenie zapisane: kolejka wczytana z zapisu, która już zawiera legacy jednostkę, nie jest sanityzowana przez te komendy (poza zakresem tego tematu).

5. PRZYJMUJĘ, bez zmiany kodu (korekta R2: zdanie „porządek tekstowy = porządek dziesiętnych numerów” było FAŁSZYWE, usunięte; „city10” < „city9” tekstowo). Format id miasta w webie (pin 07d2fbd72): `foundCity` (gra/src/game/cities.ts:1334, id w linii 1348) i `foundCityAt` (cities.ts:1369, id w linii 1386) nadają `'city' + cities.length`, czyli numeracja 0-based. Po stronie Rust id to `c.id.get().to_string()` (player_production.rs:369, owner_stock_rows), a numeracja miast z `domain/playable/first_city.rs:159-169` jest 1-based (max+1). Warunkiem zgodności tie-breaku `js_str_cmp` (building_costs.rs:762 i 809) jest równość ciągów id dla tego samego miasta (web `city8` = Rust `"8"`). Ten warunek dziś NIE jest spełniony: rozjazd 0-/1-based jest OTWARTY. Przykład (Final Control): web [city10, city8, city9] vs Rust ["10","11","9"] dla miast o indeksach 8, 9, 10 przy równym zapasie. Id różnią się dla tych samych miast, więc tie-break nie jest zgodny z webem nawet przy poprawnym komparatorze. Dotyczy rozkładu zapasu, nie sumy puli. Zależność: D6-12 (DATA-ID-B). Ścieżka `cloneCityForTest` (main.ts:27298, id `src.id + '_ert' + i` w linii 27303) jest fixturą testową, nie ścieżką gry. Zapisane w 10-operator-r1.md K6 pkt 7.

6. PRZYJMUJĘ. Naprawione: playable.rs:2228-2232 `insert(HUMAN_OWNER_ID.unsigned_abs(), set)`; import `HUMAN_OWNER_ID` (turn_war_inputs.rs:82, typ i64) dodany w playable.rs:29-31. Klucz mapy to `BTreeMap<u64, _>` (playable.rs:1072), więc `unsigned_abs()` jest konwersją zgodną z `player_owner()` w player_production.rs:52-54.

7. PRZYJMUJĘ. Naprawione: `refused_commands_leave_the_state_unchanged` używa helpera `assert_refused` (p6_produkcja_kolejka.rs ~129-138), który wywołuje komendę, porównuje zwrócony błąd z oczekiwanym i porównuje CAŁY `PlayableState` (`assert_eq!(game.state(), &before)`) z przed-stanem. Obejmuje: obce miasto, nieistniejące miasto, jednostkę, indeks poza kolejką (usuń i przenieś), duplikat, technologię nieznaną, już zbudowany, brak zapasu. Każda odmowa ma dokładny wariant błędu zamiast `matches!`.

8. PRZYJMUJĘ, informacja, bez zmiany kodu. Setter `set_city_production_front_progress_for_scenario` (playable.rs:2268); generator `gen.mjs:61` (`FRONT_PROGRESS`) i `gen.mjs:113-114` (operacja `front_progress`); testy `p6_produkcja_kolejka.rs:97` i `:333`. Bankowanie jest sprawdzane przy wstrzykniętym postępie, zgodnie z zależnością od D6-17; zapisane w raporcie 10 (K6 pkt 6).

9. PRZYJMUJĘ, informacja, bez zmiany kodu. Potwierdzone: `git grep` w worktree dla `enqueue_city_production`, `EnqueueCityProduction` i `set_city_production_paused` w `src-tauri` i `gra`: 0 trafień. `src-tauri/frontend-v2/src/controller/bridgeTypes.ts` i `bridgeTypes.typetest.ts` istnieją i nie znają czterech komend. Osobny temat przed UI, poza allowlistą tego tematu.

TESTY (po zmianach, worktree d6-prod, commit po bramkach):
- `cargo test --test p6_produkcja_kolejka` (1.97.0): 13/13 passed (7 własnych + 6 wbudowanych przez #[path] z bridge.rs).
- `cargo test --test p6_produkcja_kolejka_vectors`: 1/1 passed (replay wektorów, bez zmian gen.mjs/vectors.json).
- `cargo test --test bridge_contract`: 34/34 passed.
- `cargo test --no-fail-fast` (engine, 1.97.0, pełny zestaw, start 19:57:13 UTC, koniec 21:20:45 UTC): exit 0; 605 celów testowych; 4850 passed, 0 failed, 2 ignored (liczba z cargo; w raporcie Operatora było 4849 przed dopisaniem jednego testu).
- `cargo clippy --all-targets -- -D warnings` (1.97.0): exit 0.
- `cargo +1.100.1 clippy --all-targets -- -D warnings` (CI): exit 0.
- `rustfmt --edition 2021 --check` na playable.rs, player_production.rs, p6_produkcja_kolejka.rs (1.97.0 i 1.100.1): exit 0.
- `git diff --check`: OK.
- Katalog `.target` usunięty po bramkach (dyspozycja).
- Client, src-tauri: nie dotknięte; bridge_contract nie wymagał zmian.

BLOKADY:
- Brak blokad dla tego etapu.
- Zależności (bez zmian względem Operatora): liczba tur do końca budowy i postęp produkcji gracza — D6-17; mapowanie id miast (zapas wielomiastowy) — D6-12/DATA-ID.
- Poza allowlistą (osobny temat przed UI): bridgeTypes.ts i bridgeTypes.typetest.ts nie znają czterech nowych komend.
- Uwaga do Final Control (nie blokada): pkt 3 — parytet blokady bitwy jest pośredni; nie sprawdzono osiągalności panelu miasta z HUD podczas nakładki bitwy.

RUNDY: 1/5 (obrona R1; ostatni werdykt Evaluatora: zarzuty 1-9; decyzja wymagana: brak).
NASTĘPNY KROK: Evaluator ponownie weryfikuje odpowiedzi 1-9 względem commita (pliki i wyniki bramek powyżej), następnie Final Control i integracja orkiestratora. Bez deployu i push.
DEPLOY/PUSH: NIE WYKONANO
