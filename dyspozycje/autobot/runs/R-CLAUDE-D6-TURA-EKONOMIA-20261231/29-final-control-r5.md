STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-TURA-EKONOMIA-20261231 (pozycja 104 D6)
GOAL: advance_turn sesji Rust wykonuje ekonomię i produkcję miast jak web (pin 07d2fbd72): żywność i wzrost ludności, dochody i skarbiec, postęp kolejki budowy z ukończeniem budynku lub jednostki.
ZMIANY/COMMIT: stan przeglądany: 0cc63f84b7 (claude-wip/d6-tura-ekonomia), merge-base z bad21376af = bad21376af. Zakres zmian vs baza (allowlista): rust-port/engine/src/domain/playable.rs, rust-port/engine/src/domain/turn_economy_loop.rs, rust-port/engine/tests/p6_ekonomia_session.rs, rust-port/engine/tests/suites/{README.md,g05..g12.rs,generate.py}. Poza allowlistą: brak. gra/ nietknięta. Worktree przeglądu (--detach 0cc63f84b7) usunięty, CARGO_TARGET_DIR usunięty. Nie commitowano, nie pushowano, nie zmieniano kodu.
TESTY: (szczegóły w tabeli K1 i sekcji zarzutów)
  - cargo +1.100.1 test --locked --no-fail-fast --test suite_g06: 391 passed, 0 failed.
  - cargo +1.100.1 test --locked --no-fail-fast --test suite_g08: 396 passed, 4 failed (p6_r7k7c::wiring::trzy_tury_przyrosty_wojny_trafiaja_do_stanu; p6_produkcja_nauka::live_state_matches_the_oracle_inputs; p6_produkcja_nauka::advance_turn_adds_the_web_science_to_the_human_pool_and_the_ai_pools; p6_produkcja_nauka::city_science_equals_the_web_for_every_city_and_owner), 2 ignored (w diffie 0 nowych #[ignore]).
  - cargo +1.100.1 test --locked --no-fail-fast --test suite_g11: 599 passed, 5 failed (p6_ulepszenia_budowa_r2::k3_wycinka_koszt_startu_cofniecie_plon_i_koniec_lasu; p6_ulepszenia_budowa_r2::k3_zakonczona_wycinka_nie_plynie_ponownie; p6_ulepszenia_budowa_r2::k4_zapis_w_srodku_wycinki_daje_ten_sam_dalszy_przebieg; p6_ulepszenia_budowa_r2::k7_wycinka_zgodna_z_wektorami_weba; p6_unit_replace_l3_state::zapis_sprzed_etapu_2_jest_wyjsciem_generatora_startu).
  - cargo +1.100.1 test --locked --test suite_g05 p6_ekonomia_session: 3 passed (economy_tick_runs_on_founded_session_and_keeps_state, economy_tick_runs_on_session_without_cities, saved_and_restored_session_takes_the_same_next_turn).
  - cargo +1.100.1 fmt --all -- --check (rust-port/engine): exit 0.
  - git diff --check bad21376af 0cc63f84b7: exit 0.
  - python3 tests/suites/generate.py --check: "OK: grupy i Cargo.toml zgodne z generatorem", exit 0.
  - python3 tests/suites/test_generate.py: 7 tests OK (uruchomione jako skrypt; `python3 -I -m unittest test_generate` nie działa, bo -I wyłącza katalog bieżący, a to nie błąd kodu).
  - node tools/i18n/check-new-code-en.mjs --base bad21376af --head 0cc63f84b7: 0 trafień, 375 linii dodanych w 11 plikach sprawdzono, exit 0.
  - NIE URUCHOMIONO (poza zakresem tej rundy FC lub zbędne przy FAIL): pełne cargo test engine (wszystkie targety), cargo test rust-port/client, cargo clippy --all-targets -D warnings, node tools/bramki-przed-push.mjs --base bad21376af (pełny). Oczekiwane po naprawach zarzutów 1-7.
BLOKADY: brak blokad środowiskowych. Blokady treściowe: zarzuty 1-8 (NAPRAW) poniżej.
RUNDY: 5/10 (runda FC 5).
NASTĘPNY KROK: runda 6 (Operator, sonnet/medium wg dispatchu): zarzuty 1-8 do naprawy na tym samym ID; po naprawie pełne bramki na commicie kandydata i ponowny pomiar K1-K6 przez Evaluatora i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty
Zgodnie ze zleceniem: brak odpowiedzi na zarzuty w zleceniu, więc każdy zarzut liczy się jak PRZYJMUJĘ (§3c pkt 2). Katalogu raportów nie czytano (poza dispatchem wskazanym w zleceniu).

## Pomiar kryteriów końca (K1-K6, stan 0cc63f84b7)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 Tabela web -> port z liniami webu i kolejnością faz | Tabela nie istnieje w drzewie kodu (nie czytano katalogu raportów). W kodzie: `run_session_economy_tick(state: &PlayableState)` (rust-port/engine/src/domain/turn_economy_loop.rs:1417) przyjmuje tylko stan sesji, więc argumenty `advanceCityEconomy` z webu (main.ts:38356: cities, map, data, difficulty, econUnits, growthMultMap, cityBuilt, era, zbadane, ownerCivMap, orderMultMap, empireEpochForOwner, unlockedTechSetForOwner, wzrostLudnosciPace, tradeRouteBuildingBonusByCity, tradeIncomeByCity, cityRelig) nie są przekazane do portu jako jawna tabela; zarzut 6 (pola nieustalone) pozostaje bez odpowiedzi. Kolejność faz: web wykonuje refreshCityAdministrators -> advanceCityEconomy -> ... (main.ts:38356-38362); port w fazie Economy wykonuje run_city_economy_phase (playable.rs:2944) i tick_hex_clearing, bez B2 i C. | niespełnione |
| K2 Wektory z generatora .mjs uruchamiającego kod pinu (tests/p6_ekonomia_vectors/, wzór gen-nauka.mjs) | `ls rust-port/engine/tests/p6_ekonomia_vectors` -> "No such file or directory". `find . -name 'gen-ekonomia*'` -> brak. Istnieje wzorzec `rust-port/engine/tests/p6_produkcja_vectors/gen-nauka.mjs`, nie ma odpowiednika dla ekonomii. | niespełnione |
| K3 Test przez advance_turn na nowej grze, N tur: ludność, skarbiec, kolejka budowy jak w wektorach | rust-port/engine/tests/p6_ekonomia_session.rs (77 linii): test 1 (`economy_tick_runs_on_founded_session_and_keeps_state`) wywołuje run_session_economy_tick, nie advance_turn; linia 28 sprawdza tylko `population.is_finite()`; brak testu N tur z wartościami. Zielony (suite_g05, 3 passed), ale nie spełnia kryterium. | niespełnione |
| K4 Sejw i dalsza tura dają ten sam stan co bez zapisu | p6_ekonomia_session.rs:63-77 `saved_and_restored_session_takes_the_same_next_turn`: save_json, load_json, advance_turn na obu, porównanie state. Uruchomiony: passed (suite_g05). Dotyczy jednej tury, bez wektorów. | spełnione częściowo (jedna tura, bez porównania z wektorami; w K4 zapis w trakcie wycinki pokryty w suite_g11 k4_zapis_w_srodku_wycinki, który jest CZERWONY) -> ostatecznie niespełnione |
| K5 Istniejące testy zielone bez łagodzenia; zmiana oczekiwań tylko z linią webu | suite_g06: 391 passed, 0 failed. suite_g08: 4 failed (p6_r7k7c.rs wiring, p6_produkcja_nauka x3). suite_g11: 5 failed (p6_ulepszenia_budowa_r2 x4, p6_unit_replace_l3_state x1). Razem 9 czerwonych, zgodnie z zarzutem 5. Brak nowych #[ignore] w diffie (grep: 0). Pełny cargo test engine nie uruchomiony. | niespełnione |
| K6 Lista luk wobec webu z plikiem i linią | Brak dedykowanej listy w kodzie; w komentarzu playable.rs:4147-4166 wymienione tylko B2 (populacja, głód, EmpireFood, administratorzy, deficyt) i brak wpisu dla C (advanceProduction, main.ts:39765); luka L12 opisana, ale bez pełnej listy. Sekcja raportu rundy 6 nie istnieje (zarzut 7). | niespełnione |

Kryteria niezmierzone: żadne z K1-K6 nie jest niezmierzalne. K1 i K6 mierzone wyłącznie przez drzewo kodu, bez treści raportów (zakaz z treści zlecenia).

## Rozstrzygnięcia zarzutów

1. NAPRAW. Potwierdzone: brak rust-port/engine/tests/p6_ekonomia_vectors/ i brak gen-ekonomia.mjs (ls/find na 0cc63f84b7). Wymagane: generator uruchamiający kod pinu 07d2fbd72 (gra/src/game/turn-economy.ts, gra/src/main.ts:38356-38362 i bankowanie :38897-38978) przez esbuild, wzorem gen-nauka.mjs.

2. NAPRAW. Potwierdzone: p6_ekonomia_session.rs:1-5 (komentarz: test usunięty), :28 tylko population.is_finite(). Wymagane: test N tur przez advance_turn na PlayableGame::new z miastem założonym komendą, porównanie ludności, skarbca i kolejki budowy z wektorami z K2.

3. NAPRAW. Potwierdzone: playable.rs:4159-4176 run_city_economy_phase zapisuje tylko skarbiec i city_stock (komentarz w :16-19 potwierdza brak B2); w fazie Economy (playable.rs:2944) nie ma wywołania advance_production (C). Wymagane: B2 i C w kolejności webu (main.ts:38356, :35057-35246, :36009, :39765, :39930 - do potwierdzenia na pinie) z testem przez advance_turn.

4. NAPRAW. Potwierdzone: playable.rs:4167 `else if let Some(treasury) = ...ai_treasury_by_owner.get_mut(&owner)` - właściciel AI bez wpisu jest pomijany. Web: git show 07d2fbd72:gra/src/main.ts, linia 38958 `let aiSkarb = (aiSkarbiecByOwner.get(oid) ?? 0) + aiEcon.pieniadz;`. Wymagane: ?? 0 zgodnie z dopiskiem D6 oraz korekta p6_kapitulacja.rs (test ~:295-305, unwrap_or(0.0) po stronie portu) wyłącznie wartością z wyroczni pinu i linią webu w komentarzu.

5. NAPRAW. Potwierdzone pomiarem: 9 czerwonych testów (zob. TESTY). Wymagane: naprawa w porcie albo korekta oczekiwania wyrocznią z pinu lub linią webu; bez #[ignore] i bez osłabiania asercji.

6. NAPRAW. Potwierdzone: brak tabeli K1 z liniami w kodzie; run_session_economy_tick przyjmuje tylko stan (turn_economy_loop.rs:1417). Wymagane: tabela web->port dla każdego argumentu advanceCityEconomy i pól z zarzutu (terrain, matrix, buildings, unit_rows, society_params, wonders, owner_default_podzial_*, placed_wonders, pending_manual_work_tax_by_owner, capital_city_id_by_owner, human_owner_ids, native_zloto_access, empire_active_labels) z odczytem z pinu i liniami; kolejność faz z liniami.

7. NAPRAW. Potwierdzone: brak dedykowanej listy luk z plikiem i linią (K6). Wymagane: sekcja w raporcie rundy 6 z listą luk wobec weba (plik:linia).

8. NAPRAW. Potwierdzone: pełne bramki nie uruchomione na kandydacie. Wykonane przez FC: fmt engine, git diff --check, generate.py --check, test_generate.py, i18n-kod-en dla diffu (0 trafień), suite_g06/g08/g11/g05 (częściowo). Wymagane po naprawach: cargo +1.100.1 test --locked --no-fail-fast (engine), testy rust-port/client, clippy --all-targets -D warnings, fmt --check, git diff --check, node tools/bramki-przed-push.mjs --base bad21376af z krokiem i18n-kod-en, na commicie kandydata.

9. ODDAL. Pomiar wykonany: suite_g06 na 0cc63f84b7 = 391 passed, 0 failed (po cofnięciu L12). Zarzut dotyczył niepotwierdzonego pomiaru; pomiar jest zielony.

## Dodatkowe ustalenia
- Komentarz w playable.rs:4147-4166 jest w większości po angielsku, ale linie 39-40 (`Web tick wycinek w turze ... wlasciciel-czlowiek ...`) i linie w fazie Economy (`Blad wejscia capu magazynu ... porzadek`) zawierają polskie słowa bez diakrytyki. Skrypt i18n-kod-en nie zgłosił trafień (0 hits), więc nie blokuje, ale przy poprawkach zaleca się przetłumaczenie linii dodanych w tym temacie.
- Test p6_ekonomia_session.rs:1-4 wprost przyznaje, że test advance_turn z wektorami nie istnieje (zgodne z zarzutem 2).

## Werdykt
FAIL. Realne wady: brak K2 i K3 (generator i test N tur), brak B2 i C w fazie Economy, pominięcie AI bez wpisu w ai_treasury_by_owner wbrew dopiskowi D6, 9 czerwonych testów, brak tabeli K1 i listy luk K6, niepełne bramki. Zarzut 9 odrzucony (zielony). defenseNeeded=true: runda 6 musi domknąć zarzuty 1-8.
