# FINAL CONTROL r1: R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224
GOAL: przed bitwą front dostaje z silnika szanse, składy i warunki obrony jak w webie; „Auto” według reguły zgodnej z webem albo nazwana luka; tytuł wodza jak w webie.
ZMIANY/COMMIT: oceniany stan 74472a6b3f77a18e11927609bee55386624c195b. Final Control nie zmienia kodu i nie commituje.

## Zarzuty

| nr | orzeczenie | dowód na stanie 74472a6b3 |
|---|---|---|
| 1 | NAPRAW: zasadny, naprawiony w tym stanie | `field_pre_battle` odmawia `TargetInCity`, chyba że cel jest w `march_attack_targets` tej jednostki. W webie klik w heks miasta kończy się w gałęzi miasta (main.ts:32509 i dalej), a `tryLaunchMarchAttack` (31132) ją omija. Test przez most obejmuje dwa miasta z murem i jedno bez muru. Mutacja „bez bramki”: 1 test czerwony. Mutacja „bez wyjątku dla marszu”: 4 testy czerwone. Wartości weba w `expected` i plik `pre_battle_dto.json` nie zmieniły się względem d66a0c381. |
| 2 | NAPRAW: zasadny, naprawiony | Test sprawdza, że nowa gra nie ma etykiety człowieka, i na trzech drogach daje „Grecy”. Mutacja `Ok(None)`: czerwona. |
| 3 | NAPRAW: zasadny, naprawiony | Fort i posterunek zapisane tylko w `state.forts` dają odpowiedź równą wektorom `wzgorza-i-fort` i `posterunek`. Mutacje fortu i posterunku na 0%: obie czerwone. |
| 4 | NAPRAW: zasadny, naprawiony | Cel w lesie: `terrain` = `rownina`, cała odpowiedź równa tej z równiny. Mutacja las → `las`: czerwona. |

Żaden zarzut nie wymaga kolejnej poprawki. Nic do decyzji człowieka.

## Kryteria końca (K1)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 2. Komenda odczytu, stan bez zmian, kontrakt addytywny, odmowa regułą rozkazu | `cargo test --test suite_g12 pre_battle_view::` 52/52: stan i zapis gry bez zmian, brak `StateChanged`, 8 odmów szturmu równych odmowom `StartSiegeStorm`. `bridge_contract` 67/67, `preBattle` nieobecne w innych odpowiedziach. Dla ataku na jednostkę port nie ma osobnego rozkazu ataku (lista `EngineCommand`), więc bramki pochodzą z weba | spełnione |
| 3. Wartości z funkcji silnika, brakujące czyste reguły 1:1 | 23 scenariusze: szanse, składy, HP, atak, moc, odznaki i modyfikatory równe webowi. Wzór szans: 12/12. Odczyt kodu: `pre_battle_view.rs` bierze `&PlayableState` i nie zmienia stanu | spełnione |
| 4. „Auto” zgodne albo luka | Odczyt weba (main.ts:33500, 36930) i silnika. `resolve_auto_battle_by_power` jest używane tylko w turze AI, z uproszczoną mocą obrońcy. `silent_storm` (ai_auto_siege.rs:332) oddaje `None`, gdy miasto ma obrońców. Komendy „Auto” nie dodano, jest luka `autoRozstrzygniecie` | spełnione |
| 5. Bez losowania | `preview_does_not_touch_the_battle_randomness`: szturm z trzema podglądami i bez nich taki sam. `grep rng/random` w pliku podglądu: brak | spełnione |
| 6. Tajność | `command_does_not_reveal_hidden_or_incoming_forces` i `answer_has_only_the_fields_the_web_window_gets`: ok. Cel we mgle i cel nieistniejący dają tę samą odmowę. Most używa `units_visible_on_map` i `current_visible`. Skład bez filtra mgły jak w webie (main.ts:33415-33416) | spełnione |
| 7. Wektory z kodu weba | `node pre_battle_gen_web_vectors.mjs --check`: „zgodne: 23 scenariuszy, 12 szans”. Są równe siły, przewaga każdej strony, wzgórza i fort, mur, weterani, stos mieszany | spełnione |
| 8. Tytuł wodza | Web main.ts:33163-33169. Pole `commanderTitle` pomijane, gdy brak. Testy: tytuł nie jest zmyślony, a na wstrzykniętym generale wychodzi „Wódz” albo „Generał”. Luka `generalWSkladzie` | spełnione |
| 9. Bez nowych polskich tekstów w Ruście | `git diff` dodanych linii z polskimi znakami w napisach: tylko klucze danych („Łatwy”, „łucz”, „Oblężnicza”) i wartość w teście | spełnione |
| 10. Mutacje, dekoder, lista luk, okno niepodłączone | Zamienione strony, pominięty weteran, pominięta trudność, usunięta luka: każda czerwona w Ruście, usunięta luka także w `node --test preBattleInfo.test.mjs`. `getPreBattle` i dekoder występują tylko w `controller/` | spełnione |
| Allowlista | merge-base = 577e79c77 (baza). `git diff --stat`: 28 plików, 0 w `gra/`. Poza listą tylko literał `commander_title: None` w testach client, renderer, view-model i `p4_1i1_battle_outcome.rs`, wymuszony przez kompilator | spełnione |
| Grupy testów | `python3 tests/suites/generate.py`: 0 zmian; `suite_guard` 7/7 | spełnione |
| MSRV 1.88 | `cargo +1.88.0 check --locked` w engine i view-model: exit 0 | spełnione |
| Bramki engine | `--lib` 268/268; `r3d_sejw_stan_3d` 42/42; filtr siege, storm, battle, bitwa, sejw, p4_1i: 0 błędów; clippy `-D warnings` i `fmt --check`: exit 0 | spełnione |
| Bramki view-model, client, renderer, src-tauri | view-model: test, clippy, fmt exit 0. client `check --all-targets`, renderer `test --features gpu --no-run`, src-tauri `check --lib` i `--features gpu3d`: exit 0 | spełnione |
| Bramki frontu | `tsc --noEmit` 0; `npm run check` bez niezgodności; `node --test` 601: 600 ok, 0 błędów, 1 pominięty | spełnione |
| `git diff --check` | czysto | spełnione |
| `git merge-tree` z wip | wip 3564318b3: jeden konflikt w generowanym `tests/suites/README.md`. Próba scalenia z wcześniejszym wip 71741f4c6 i `generate.py`: suite_g12 535/535, bridge_contract 67/67, suite_guard 7/7, client `check` ok | spełnione (pomiar wykonany; uwaga 1) |
| Stopka commitów dokładnie `Co-Authored-By: Claude <noreply@anthropic.com>` | `git log --format=%B`: d66a0c381 i 74472a6b3 mają „Claude <model>” | niespełnione (uwaga 2) |

Kryteria niezmierzone:

- Kryterium 1 (tabele „NAJPIERW” w raporcie): tabele są w raporcie Operatora, a katalogu raportów w tym etapie nie czytam. Obecności tabel nie potwierdzam. Zgodność pól i lista luk są zmierzone osobno w kryteriach 3, 4, 8 i 10.
- „Wynik obok stanu PRZED”: stanu bazy nie uruchamiałem, bo żadna bramka nie jest czerwona.

## Uwagi (bez kolejnej rundy)

1. Przy integracji `rust-port/engine/tests/suites/README.md` da konflikt. Plik jest generowany: wziąć dowolną stronę i uruchomić `python3 tests/suites/generate.py`.
2. Stopki dwóch commitów zawierają nazwę modelu, wbrew dispatchowi. Kodu to nie dotyczy. Orkiestrator może poprawić treść commitów przy integracji.

TESTY: jak w tabeli; 10 mutacji Final Control, wszystkie czerwone.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora, z regeneracją README grup testów i sprawdzeniem stopek.
DEPLOY/PUSH: NIE WYKONANO
