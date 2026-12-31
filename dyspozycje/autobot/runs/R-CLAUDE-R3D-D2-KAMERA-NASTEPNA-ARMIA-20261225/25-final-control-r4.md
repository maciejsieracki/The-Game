# Final Control, runda 4

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225
GOAL: Po marszu, który wyczerpał ruch, i po wyprodukowaniu jednostki okno 3D samo zaznacza właściwą armię i przenosi do niej kamerę dokładnie wtedy, gdy robi to web.
RUNDY: 4/5

## ZMIANY/COMMIT

- Stan oceniany: bdc27ecd60e35c20c9295e6fd302cb001bb92ff1 (świeży worktree detach, usunięty po kontroli).
- Merge-base z `origin/rust-port-wip/civ3-claude-20261220`: 8bd0738bcf. Baza z dispatchu (479f0269ed) jest przodkiem HEAD.
- Własne zmiany rundy 4: 3a85a53c97 (jeden wiersz w `testdata-gen.registry.json`), bdc27ecd60 (raport w runs). Scalenie d344a57911 ma pusty `--remerge-diff`, więc nie było ręcznych poprawek. Kodu gry runda 4 nie zmienia.
- Zakres tematu względem 8bd0738bcf, poza runs: `cameraFocus.ts`, `cameraFocusPanels.ts`, `mapStateEvents.ts`, `main.ts`, `main.nextArmy.test.mjs`, `testdata-gen.registry.json`, `arrival.rs`, `camera.rs`, `move_anim.rs`, `runtime.rs`, `siege_tests.rs`, `state_event.rs`, `testdata/next-army.json`. `lib.rs`, `siege_lead.rs` i `gra/` bez zmian.
- `camera.rs` dopisany do allowlisty w rundzie 2 (tylko usunięcie), rejestr w rundzie 4. `siege_tests.rs` nie jest w allowliście dosłownie (uwaga 1).
- Stopki commitów: `Co-Authored-By: Claude <noreply@anthropic.com>`, bez nazwy modelu.

## Zarzuty

Brak zarzutów i odpowiedzi, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca (K1), pomiar na bdc27ecd60

### Runda 1

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. `tabela-kamera-armia.md` z każdą sytuacją | Odczyt tabeli: wszystkie 14 sytuacji z dispatchu ma wiersz z web, port przed i po oraz wynikiem ZROBIONE / RÓŻNICA / BRAK ŹRÓDŁA. Wyrywkowo `git show 07d2fbd72:gra/src/main.ts`: 6733-6750, 7108-7112, 7308-7328, 14979-15022, 26703, 31541, warunek cyklu po animacji: zgodne. | spełnione |
| 2. Następna armia z ruchem, kamera, zoom bez zmian, po animacji, raz na marsz; bez armii odznaczenie | `cargo test --features gpu3d --lib`: `a_finished_march_names_its_unit_once` ok (zdarzenie z ostatnią klatką, cisza przed i po, `dist` bez zmian). `node --test src/main.nextArmy.test.mjs`: 8/8, w tym `select` + `focus` bez `dist`, `clear`, brak drugiego skoku. | spełnione |
| 3. Brak skoku po odświeżeniu, wczytaniu, nowej grze, marszu niezaznaczonej | Te same testy oraz `the_camera_follows_the_number_of_the_march` ok. Mutacja bez strażnika `selectedUnitId`: test frontu czerwony. | spełnione |
| 4. Nowa jednostka po turze z wyjątkami; braki jako BRAK ŹRÓDŁA | Testy frontu `a unit finished with the turn` i `loaded and new game are not new` ok. Tabela nazywa `followGeneral`, `generalTargetId` i brak rekrutacji gracza jako BRAK ŹRÓDŁA (D6). | spełnione dla pewnej części, zgodnie z treścią kryterium |
| 5. Front nie liczy reguł inaczej niż Spacja | `cycleUnit` z `march` woła tę samą `nextArmy(state, delta, 'moves')`; `marchUsedUpMoves` i `nextArmy` dzielą `stackCanMove` (web :14701). | spełnione |
| 6. Test na prawdziwej grze, co najmniej 3 armie, jedna bez ruchu; czerwienieje po cofnięciu | `next-army.json` ma po 4 armie, w tym jedną z ruchem 0. Mutacje frontu (bez `listenUnitArrived`, bez `showNewUnit`, bez strażnika okien, planu, ruchu, zaznaczenia): każda czerwona. Mutacje Rust: bez `set_marching` 1 test czerwony, bez `rig.focus_hex` 2 testy czerwone. Po mutacjach pliki przywrócone z kopii. | spełnione |
| 7. Bramki zielone | gpu3d `--lib`: 366 passed, 0 failed, 11 ignored. `clippy --all-targets -D warnings` z `gpu3d` i bez: kod 0. `cargo fmt --check`: 0. `node --test $(find src tools -name '*.test.mjs')`: 818, 813 pass, 0 fail, 5 skipped. `git diff --check`: 0. | spełnione |

### Runda 2

| Kryterium | Pomiar | Wynik |
|---|---|---|
| Scalenie z D2-35+56 i wip bez przebazowania, obie strony zachowane | `git merge-base --is-ancestor 9eef965b3d HEAD`: tak; testy całego drzewa zielone. | spełnione |
| `MarchPoint` i `focus_march_start` usunięte, `siege_lead.rs` zostaje | `git grep` w `src-tauri/src` i froncie: 0 trafień; `siege_lead.rs` bez diffu. | spełnione |
| Zachowanie przy panelu miasta i trybie budowy jak web, pokryte testem | `isWorldMapUnitMode` (6733-6750) sprawdza panel miasta, nie sprawdza `buildModeOpen`. Fixtury `cityPanel` i `buildMode` przechodzą w Rust i na prawdziwym `main.ts`. | spełnione |

### Runda 3

| Kryterium | Pomiar | Wynik |
|---|---|---|
| Importy `runtime.rs`: `canvas_of` zostaje, `MarchPoint` nie wraca | diff `runtime.rs` względem wip; grep jak wyżej. | spełnione |
| Kolejność: stan, dojście, panele; bitwa w trakcie marszu nie wysyła dojścia; minimapa jak przed scaleniem | `a_storm_over_a_march_keeps_the_minimap_and_tells_no_arrival` ok (nie jest ignorowany). | spełnione |
| Znane czerwone `bridge_contract` potwierdzone jako jedyne | Kryterium dotyczyło ówczesnego drzewa. Na obecnym `node tests/bridge_contract.cjs --handlers-only`: PASS. `lib.rs` temat nie zmienia. | nieaktualne, bez czerwonego w tym, co uruchomiono |

### Runda 4

| Kryterium | Pomiar | Wynik |
|---|---|---|
| Scalenie z wip bez konfliktu | d344a57911, pusty `--remerge-diff`. | spełnione |
| Wpis `next-army.json` w `manual` z prawdziwym powodem po angielsku | `git grep next-army`: czytają go tylko `arrival.rs` (`include_str!`) i `main.nextArmy.test.mjs`; nie ma generatora ani zapisu. Wpis mówi dokładnie to. | spełnione |
| `testdata-gen-testy` zielone z wpisem, czerwone bez | `node --test tools/testdata-gen.test.mjs`: 10 pass, 0 fail, 4 skipped. Po usunięciu wiersza: 9 pass, 1 fail ("next-army.json: must be the output of exactly one generator or a manual entry"). Test rejestru bez zmian. | spełnione |
| `node tools/bramki-przed-push.mjs` kod 0 | EXIT 0; zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, mutacje), newgame-rust-path, ci-sciezki, testdata-gen. | spełnione |
| gpu3d `--lib`, front, clippy zielone na scalonym drzewie | wyniki w wierszu K7. | spełnione |
| KOD-EN kod 0 | `check-new-code-en.mjs --base 479f0269ed --head HEAD` i `--base 8bd0738bcf`: kod 0, 0 trafień, 2 ostrzeżenia. | spełnione |
| Żaden test nie usunięty ani nie osłabiony | Diff względem wip: jedyny usunięty test to `only_a_march_of_the_same_unit_and_turn_focuses`, razem z funkcją, którą runda 2 kazała usunąć; zastępuje go `the_camera_follows_the_number_of_the_march`. Nowych `#[ignore]` ani pominięć brak. | spełnione (usunięcie zlecone) |
| Allowlista rundy: rejestr i runs | `git show --stat 3a85a53c97 bdc27ecd60`. | spełnione |

### Kryteria niezmierzone

- Próbne scalenie z gałęziami D2-35+56 i D2-65+66 (IZOLACJA rundy 1): obie weszły już na wip, więc zastępuje je scalenie z wip. `git merge-tree` z obecnym czubkiem wip (5f18d6efd7): bez konfliktu.
- Zachowanie w natywnej aplikacji Tauri: NIE_ZMIERZONO (zakaz uruchamiania).

## Uwagi (bez poprawki przed integracją)

1. `src-tauri/src/gpu3d/siege_tests.rs` nie jest wymieniony w allowliście. Zmiana jest wyłącznie testowa (harness i test minimapy), a runda 3 kazała dopisać brakujący test.
2. Silnik nie tworzy dziś jednostek gracza, więc ścieżkę "nowa jednostka" sprawdza tylko test frontu z atrapą silnika. Tabela mówi to otwarcie.
3. Od chwili rundy 4 wip przesunął się do 5f18d6efd7 (testy `rust-port/engine` i rejestry); scalenie czyste.
4. KOD-EN zgłasza 2 nieblokujące ostrzeżenia o słowie "NASTEPN" z identyfikatora tematu (`main.nextArmy.test.mjs:1`, `state_event.rs:26`).

## TESTY

Jak w tabeli. Logi: `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225/fc-r4/`. Cargo z toolchainem 1.100.1, pod `flock`; katalog `.target` usunięty po bramkach.

Nie uruchomiono: `bridge-contract-cjs` (pełny), `cargo test --test bridge_contract` w `rust-port/engine` (`lib.rs` bez zmian), kroki tylko CI (tauri-gpu3d, windows, msrv, harnessy z Chromium).

## BLOKADY

Brak.

## NASTĘPNY KROK

Push na `rust-port-wip/claude-d2-nastepna-armia-fc` i integracja przez orkiestratora.

DEPLOY/PUSH: NIE WYKONANO
