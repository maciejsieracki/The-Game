STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224
GOAL: Przed bitwą front dostaje z silnika szanse, składy i warunki obrony z wartościami jak w webie; „Auto” rozstrzyga regułą zgodną z webem; oddział wodza niesie nazwę jak w webie. Czego silnik nie zna, jest nazwane.
ZMIANY/COMMIT: brak zmian w kodzie. Oceniany commit d66a0c381 względem 1c55110ed (dispatch na bazie 577e79c77).

Wynik: liczby podglądu są zgodne z webem i wszystkie bramki są zielone. Kryterium 2 jest niespełnione: podgląd jednostki stojącej w obcym mieście przechodzi, choć web takiego ataku kliknięciem nie dopuszcza, i pokazuje błędne szanse (47% zamiast 22%). Trzy gałęzie reguł nie mają testu.

## Ustalenia

1. `rust-port/engine/src/domain/pre_battle_view.rs`, `field_pre_battle` (bramki po `adjacent`): brak bramki „cel stoi na heksie obcego miasta”.
   - Web: klik na heks miasta zawsze idzie do gałęzi miasta i kończy się `return` (`main.ts:32509` i dalej, `resolveEnemyCityClick`, `map/map-attack-city.ts:106`): panel oblężenia, wybór szturmu, bitwa o miasto otwarte albo zajęcie. `openPlayerMapUnitAttack` (`:32688`) jest osiągalne tylko poza miastem. Jedyny wyjątek to atak po marszu na cel, który w tym czasie wszedł do miasta (`tryLaunchMarchAttack`, `:31132`).
   - Pomiar przez most, ten sam stan i ta sama jednostka (scenariusz `szturm-garnizon-i-milicja`, miasto z palisadą i Garnizonem): cel `unit` daje 47% i 1 obrońcę, cel `city` daje 22% i 4 obrońców. Podgląd jednostki pomija Milicję.
   - Miasto bez muru: cel `city` odmawia (`CityWithoutWall`), a cel `unit` daje podgląd (50%). To przeczy luce `miastoBezMuru` i raportowi („podgląd odmawia”).
   - Generator tego nie wykrył, bo scenariusze `cel-w-miescie-*` wołają `openPlayerMapUnitAttackCore` z pominięciem bramki kliknięcia.
   - Oczekiwane: odmowa dla celu na heksie obcego miasta, chyba że cel jest zapisany w `march_attack_targets` (jak już zrobiono dla ruchu); test przez most dla miasta z murem i bez; scenariusze `cel-w-miescie-*` pokazane jako droga po marszu.
2. `pre_battle_view.rs`, `civ_label`, gałąź człowieka (`civ_display_name`): bez testu. W prawdziwej grze `owner_labels` nie ma wpisu człowieka (`compute_owner_labels` go odfiltrowuje), więc ta gałąź działa zawsze. Fikstura `state_of` wpisuje etykietę także właścicielowi 1. Mutacja `Ok(None)` przechodzi 49/49.
   - Oczekiwane: test na stanie bez etykiety człowieka, `civLabel` = nazwa cywilizacji.
3. `pre_battle_view.rs`, `field_structure_pct`, odczyt `state.forts`: bez testu. Wektory `wzgorza-i-fort` i `posterunek` wpisują budowlę tylko do `improvements`. Mutacja fortu z `state.forts` na 0% przechodzi 49/49.
   - Oczekiwane: test fortu i posterunku zapisanych w `state.forts`, z wynikiem tych samych wektorów.
4. `pre_battle_view.rs`, `base_terrain`, las jako równina: bez testu, choć raport opisuje to jako świadomą różnicę wobec `exec_ai_attack`. Mutacja las → `las` przechodzi 49/49.
   - Oczekiwane: test celu w lesie, `terrain` = `rownina` i szanse jak na równinie.

## Kryteria końca

1. Tabele: PRAWDA. Sprawdzone cytaty `main.ts` z komentarzy kodu wskazują właściwe miejsca.
2. Komenda odczytu i odmowy: FAŁSZ (ustalenie 1). Odczyt bez zmiany stanu, addytywność i zgodność odmów szturmu z rozkazem są potwierdzone.
3. Wartości z funkcji silnika: PRAWDA; niepełne pokrycie w ustaleniach 2-4.
4. „Auto” jako luka: PRAWDA. `resolve_auto_battle_by_power` woła tylko `exec_ai_attack`; web ma dodatkowo zużycie machin i skutki `finishSiegeStormBattle` (`:36930`). Pomiaru „Pomiń kontra Auto” nie powtarzałem, bo test nie jest w commicie.
5. Bez losowania: PRAWDA.
6. Tajność: PRAWDA. Cel we mgle i nieistniejący dają tę samą odmowę; mutacja wyłączająca mgłę jednostki czerwieni test. Skład bierze sąsiadów celu bez filtra mgły, jak web `:33415-33416`.
7. Wektory z kodu weba: PRAWDA. Generator `--check` zgodny: 23 scenariusze, 12 szans.
8. Nazwa wodza: PRAWDA. Stan nie ma pola generała; zmyślony tytuł czerwieni 2 testy.
9. Bez nowych polskich tekstów w Ruście: PRAWDA.
10. Mutacje i dekoder: PRAWDA dla trzech wymaganych mutacji.

Zakres diffu: 25 plików, zgodny z allowlistą. Poza nią tylko 4 wymuszone literały `commander_title: None`, wymienione w raporcie Operatora.

TESTY (własne, świeże worktree na d66a0c381; stanu PRZED nie mierzyłem):
- engine: `--lib` 268/0, `bridge_contract` 67/0, `suite_guard` 7/0, `r3d_sejw_stan_3d` 42/0, `suite_g12` 523/0 (1 pominięty), pełne `cargo test` 5622/0.
- Kod wyjścia 0: view-model `cargo test`; `fmt --check`, `clippy -D warnings` i `cargo +1.88.0 check --locked` (engine, view-model); client `check --all-targets`; renderer `test --features gpu --no-run`; src-tauri `check --lib` bez i z `gpu3d`; `generate.py` bez różnic; `git diff --check`.
- front: `tsc --noEmit` i `npm run check` czyste; `node --test` 601 testów, 600 zaliczonych, 0 nieudanych.
- Mutacje w osobnym worktree (11). Czerwone (8): zamienione strony, pominięty mur, pominięty modyfikator weterana, pominięty modyfikator trudności, usunięta luka, wyłączona mgła jednostki, zmyślony tytuł wodza, brak flagi Milicji. Niewykryte (3): etykieta człowieka, fort w `state.forts`, las.

Uwagi bez wymaganej zmiany kodu:
- Scalenie próbne z aktualnym wip (0399522f6) ma teraz konflikt w generowanym `rust-port/engine/tests/suites/README.md`. Operator mierzył na starszym 352db91fd. Po scaleniu trzeba uruchomić `generate.py` i `suite_guard`.
- Stopka commita różni się od linii z dispatchu (zawiera nazwę modelu). Operator podał powód: konfiguracja sesji. Nie wpływa na werdykt.

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Obrona naprawia ustalenia 1-4 na tej samej gałęzi, potem Evaluator, runda 2.
DEPLOY/PUSH: NIE WYKONANO
