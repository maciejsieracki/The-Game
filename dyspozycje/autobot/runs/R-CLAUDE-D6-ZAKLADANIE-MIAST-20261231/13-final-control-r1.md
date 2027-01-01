STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115)
GOAL: Final Control rundy 1 - weryfikacja zarzutów 1-6 i odpowiedzi na stanie 61d82b02f6 (gałąź claude-wip/d6-zakladanie), pomiar kryteriów końca K1-K5 z dispatchu i dopisków rund.
ZMIANY/COMMIT: brak zmian w kodzie (Final Control nie modyfikuje). Zakres 5c4de4b83b..61d82b02f6: 14 plików, wszystkie w allowliście (rust-port/engine/src/domain/playable.rs, playable/found_city.rs, playable/first_city.rs, bridge.rs; tests/d6_zaklad_found_city.rs, found_city_web_vectors.{rs,json,mjs}, suites/g04.rs, g10.rs, bridge_contract.rs; src-tauri/frontend-v2/src/controller/bridgeTypes.ts i .typetest.ts; katalog runu). Zero zmian w gra/. git diff --check: czysto.

## Werdykty per zarzut

1. NAPRAW (zweryfikowane). found_city.rs:148 i first_city.rs:138 wołają wyłącznie self.fog.refresh_start_anchor (playable.rs:2124), które zmienia player_start_hex_by_owner. explored_by_human, fog_on, reveal_all_land, active_seat zostają. for_new_game (playable.rs:2083) nie jest już wołany w ścieżce zakładania (jedyne wywołania w playable.rs: 2274, 2417, 2444, 4052 - poza founding). Testy found_city_keeps_exploration i found_first_city_keeps_exploration (tests/d6_zaklad_found_city.rs:291, 337) PASS na 61d82b02f6, łącznie z save_json/load_json eksploracji. Uwaga (nit, nie blokuje): asercja kotwicy w teście jest słaba - stolica się nie zmienia, więc porównanie przed/po nie rozróżnia błędnej kotwicy.

2. DO DECYZJI CZŁOWIEKA (część K3 zrobiona, luka terenowa otwarta). Zrobione i zweryfikowane: generator found_city_gen_web_vectors.mjs wykonany ponownie na pinie 07d2fbd72 (git show, TYPESCRIPT_MODULE z worktree d6-zaklad) daje JSON bajt-w-bajt identyczny z found_city_web_vectors.json (cmp: IDENTICAL, 10 scenariuszy, pin w JSON). Test found_city_web_vectors 3/3 PASS. Porównane: koszty (costs_match_web), dopuszczalność ekonomiczna, miasto-źródło, stan po założeniu, end-to-end. NIE porównane z uruchomionym webem: dopuszczalność terenowa/odległościowa canFoundCity (cities.ts:1262-1368) - generator nie ma wektorów dla canFoundCity; jest to zgodne z deklaracją odpowiedzi. Wymaga generatora mapy; decyzja zakresu należy do właściciela.

3. NAPRAW (częściowo potwierdzone, wymaga poprawki dokumentacji). Pomiar plik:linia na pinie 07d2fbd72 (gra/src/main.ts) i porcie:
   - canFoundPlayerCityAt: main.ts:12923 - potwierdzone.
   - resolveFoundCityName: main.ts:16430 - potwierdzone; port: found_city.rs:88-93 (pick_next_city_name).
   - ensureCitySaveDefaults: main.ts:16484 (wywołanie w tryFoundPlayerCityAt; def cities.ts:722) - potwierdzone. Port: state.rs:2901 istnieje, ale NIE jest wołany w found_city.rs ani first_city.rs.
   - reconcileAllWorkedTiles: main.ts:16489 - potwierdzone. Port: brak odpowiednika w ścieżce zakładania (grep: brak wywołań reconcile w found_city.rs/first_city.rs/push_city).
   - applyLiveSafeRationForCity: main.ts:21803 (definicja) - potwierdzone. Brak w porcie; luka wymieniona w module found_city.rs.
   Luka: nagłówek found_city.rs (linie 12-14 i lista "Luki wzgledem webu") NIE wymienia ensureCitySaveDefaults (16484) ani reconcileAllWorkedTiles (16489). Kryterium K1 wymaga jawnej luki z numerem linii, więc lista w kodzie jest niepełna.
   Nie zweryfikowano: pełnej 32-wierszowej tabeli K1 z raportu runu - katalog raportów nie był czytany zgodnie z instrukcją Final Control. Ta część pozostaje nieweryfikowana.

4. NAPRAW (zweryfikowane). Pełna bramka na 61d82b02f6, -j1, CARGO_INCREMENTAL=0: cargo test --locked -j1 --all-targets --no-fail-fast: EXIT 0, passed 6054, failed 0, ignored 10. cargo clippy --locked -j1 --all-targets -- -D warnings: EXIT 0. cargo test --locked -j1 --test suite_slow: EXIT 0, 224 passed, 0 failed. Logi: /tmp/claude-0/s/681008379446/scratchpad/fc-r1-gates/{test-all,clippy,suite-slow}.log.

5. ODDAL (nit, rozwiązany w kodzie). found_city.rs:54-62 (refusal_hint) daje 'Nie można założyć: morze|gory|poza mapa|za blisko innego miasta', zgodnie z main.ts:16454 ('Nie można założyć: ' + res.reason) i cities.ts:1283-1313. Display w playable.rs:2024-2026 dokłada ' [{code}]' - web nie ma sufiksu. Nie blokuje.

6. ODDAL (nit, udokumentowane). found_city.rs:12-14 dokumentuje remis miasta-źródła; web city-founding.ts:74 (rand() w pickSourceCityForFounding) zweryfikowane. Generator podaje rand = () => 0, więc wektory i port są zgodne z tym założeniem.

## Kryteria końca (K1-K5) - pomiar na 61d82b02f6

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: tabela web->port z plik:linia; luki jawnie z numerem linii | Ręczna weryfikacja pinu: main.ts 12923, 16430, 16484, 16489, 21803 potwierdzone; cities.ts:722 potwierdzone. Luki w kodzie (found_city.rs:12-14) nie wymieniają 16484 i 16489. | niespełnione częściowo (brak dwóch luk w kodzie; pełna tabela z raportu nie zmierzona) |
| K2: komenda found_city z odmowami jak web, koszt Pracy i ludności, nazwa, stan niezmieniony przy odmowie, FoundFirstCity bez zmian | Odczyt found_city.rs:69-150: wszystkie odmowy (check_can_found, affordance) przed mutacjami; koszt praca -= koszt, ludność źródła max(1, pop-koszt) (web main.ts:16472 - zgodne). Testy d6_zaklad (suite_g10): 45 passed, 0 failed. | spełnione (odmowy i koszty); zapis/wczytanie potwierdzone testem found_city_keeps_exploration |
| K3: porównanie z uruchomionym webem dla dopuszczalności, kosztu, wyniku | Regeneracja generatora na pinie: cmp IDENTICAL; found_city_web_vectors: 3 passed, 0 failed. | niespełnione częściowo (dopuszczalność terenowa/odległościowa nie porównana z webem) |
| K4: zapis/wczytanie, testy w rust-port/engine/tests, bridge_contract i bridgeTypes.ts uzupełnione | Diff: bridgeTypes.ts +11, bridgeTypes.typetest.ts 6 zmian, bridge_contract.rs 7 zmian; test zapisu w d6_zaklad (suite_g10 PASS). Typecheck TS i typetest NIE uruchomione w tej rundzie. | częściowo zmierzone (TS typecheck niezmierzony: kryterium nie do pełnego pomiaru) |
| K5: pełne testy silnika, clippy, szybkie bramki zielone | cargo test --all-targets -j1: 6054/0/10 EXIT 0; clippy --all-targets -D warnings EXIT 0; suite_slow 224/0 EXIT 0 | spełnione |

Kryteria niemierzalne w tej rundzie: pełna 32-wierszowa tabela K1 z raportu runu (zakaz czytania katalogu raportów dla Final Control); typecheck bridgeTypes.ts (nie uruchomiony).

## Ustalenia do naprawy (przed integracją)

1. Uzupełnić listę luk w nagłówku rust-port/engine/src/domain/playable/found_city.rs (linie 12-14 i komentarz "Luki wzgledem webu"): dodać ensureCitySaveDefaults (main.ts:16484, def cities.ts:722; port state.rs:2901 niewołany w ścieżce zakładania) oraz reconcileAllWorkedTiles (main.ts:16489) z numerami linii, zgodnie z K1.
2. Luka K3 (dopuszczalność terenowa canFoundCity, cities.ts:1262-1368) - DO DECYZJI CZŁOWIEKA: albo zakres generatora mapy w kolejnej rundzie, albo świadome odłożenie z wpisem w rejestrze.
3. Nit (opcjonalny): asercja kotwicy w found_city_keeps_exploration (tests/d6_zaklad_found_city.rs:293, 322) nie rozróżnia błędnej kotwicy, bo stolica się nie zmienia.

Różnica do odnotowania (nie defekt): web odejmuje koszt Pracy/ludności przed foundCityAt (main.ts:16465-16472), port sprawdza wszystko przed mutacją. Port jest ściślejszy, zgodnie z K2.

## Sprzątanie
Worktree fc-AKLADANIE-MIAST-20261231-r1 usunięty; katalog .target w d6-zaklad usunięty. Worktree d6-zaklad (61d82b02f6) nienaruszony.

TESTY: test-all 6054/0/10 (EXIT 0); clippy EXIT 0; suite_slow 224/0 (EXIT 0); suite_g10 d6_zaklad 45/0; suite_g04 found_city_web_vectors 3/0; regeneracja wektorów: IDENTICAL.
BLOKADY: brak techniczny. Otwarte: luka canFoundCity (K3) - decyzja człowieka; pełna tabela K1 z raportu nie zmierzona (zakaz czytania katalogu raportów); typecheck TS nie uruchomiony.
RUNDY: 1/10
NASTĘPNY KROK: Operator - poprawka pkt 1 (komentarz luk w found_city.rs, bez zmiany logiki); Evaluator/Final Control r2 dla zmiany dokumentacyjnej i decyzja w sprawie luki K3 (pkt 2).
DEPLOY/PUSH: NIE WYKONANO
