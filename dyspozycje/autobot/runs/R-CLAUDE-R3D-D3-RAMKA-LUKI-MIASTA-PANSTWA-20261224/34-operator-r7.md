# OPERATOR — runda 7/10 (scalająca) — R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224
GOAL: jedno SHA z b1a4d8942 (wip, partia 5) i c12e0e8bfe (D3-69 lista armii), obie strony zachowane, zielone bramki.

## ZMIANY/COMMIT

Baza rundy: 589cd8b0be. Stan zmierzony bramkami: 9d6dfd5858b2395d40f8893eed2d5455248d20d5 (po nim tylko ten raport).

| commit | treść |
|---|---|
| 73bae98f7a | scalenie b1a4d8942 |
| 325585b2f1 | scalenie c12e0e8bfe |
| b7cd36297c | render_payload.rs: as_chunks (czerwony clippy) |
| 9d6dfd5858 | naprawa czerwonych testów |

`git merge-base --is-ancestor b1a4d8942 HEAD` rc=0; to samo dla c12e0e8bfe (przed rundą c12e0e8bfe nie był przodkiem). `git diff --stat 589cd8b0be HEAD -- gra WERSJE.md '*playbook.json'`: pusto.

### Pliki zmienione po obu stronach

Komenda dla każdego scalenia: `b=$(git merge-base X Y); comm -12 <(git diff --no-renames --name-only $b X|sort) <(git diff --no-renames --name-only $b Y|sort)`.

Scalenie 1 (X=589cd8b0be, Y=b1a4d8942, baza 6d91bd9568):

| plik | rozwiązanie |
|---|---|
| engine/src/bridge.rs, engine/src/domain/mod.rs, bridgeTypes.ts | automatycznie (kompiluje się, tsc zielony) |
| engine/tests/suites/g10.rs | automatycznie; `generate.py` nic nie zapisał, `--check` rc=0 |
| engine/tests/bridge_contract.rs | konflikt: COMMAND_KINDS 42, get_static_catalog i disband_unit, indeksy 34-41, obie próbki |
| bridgeTypes.typetest.ts | konflikt: obie komendy na liście, licznik 29 |

Scalenie 2 (X=73bae98f7a, Y=c12e0e8bfe, baza a8df7c34d4):

| plik | rozwiązanie |
|---|---|
| engine/src/domain/mod.rs, view-model/src/lib.rs, suites/g11.rs | automatycznie; `generate.py --check` rc=0 |
| engine/src/bridge.rs | konflikt: import, warianty, pole odpowiedzi, metody adapterów i gałęzie match z obu stron; każdy konstruktor odpowiedzi ma pre_battle, static_catalog i army_list; dwa osobne wczesne powroty (GetStaticCatalog/GetPreBattle i GetArmyList) |
| engine/tests/bridge_contract.rs | konflikt: COMMAND_KINDS 43, GetArmyList => 42, próbki z obu stron |
| bridgeTypes.ts | konflikt: warianty, pole armyList, typy i funkcje z obu stron |
| bridgeTypes.typetest.ts | konflikt: importy, lista, próbki, asercje, pola; licznik 30 |
| commands.ts | konflikt: import i pola z obu stron |

Po obu scaleniach `git grep` znaczników konfliktu poza gra/: 0 trafień. `node tests/bridge_contract.cjs`: PASS. Atrapy w testach frontu i ramka_luki_straz sprawdzone przebiegiem testów.

## Poprawki poza konfliktami (każda wymuszona czerwoną bramką)

Punkty 2, 4 i 5 były czerwone już na bazie 589cd8b0be (zmierzone w osobnym worktree), punkt 3 na b1a4d8942 i 6d91bd9568 (czerwień wip). Punkt 1: cztery użycia `chunks_exact` są na 589cd8b0be, a b1a4d8942 ich nie ma (clippy na samej bazie nie uruchamiany).

1. `src-tauri/src/render_payload.rs`: 4 × `chunks_exact(N)` -> `as_chunks::<N>()`. Clippy 1.100.1 `-D warnings` rc=101; D5-59 z wip usunął wyjątek z Cargo.toml.
2. `main.saveKeys.test.mjs`: 21 z 22 testów czerwonych; atrapa nie odpowiadała na `get_static_catalog` (D3-38). Dodana odpowiedź z `staticCatalogFixture()`.
3. `tools/i18n/locale-format.test.mjs`: perfReport.ts ma od 20bc4a72bb znacznik `i18n-overlay`. Asercja oczekuje teraz znacznika dla tego pliku (dla scienceHubSnapshotLogic.ts nadal jego braku), odwrócenie dostaje `loadMessages('pl')`.
4. `tools/bramki-przed-push.test.mjs` (D5-94): bridge.rs włącza 7 binarek klienta, nie 6 (r3d_bitwa_dto_playback.rs). Liczba w teście: 7.
5. `tools/ignorowane-testy*`: strażnik nie widział nazw 13 testów z makra `slow!` i nie miał na liście 2 testów odświeżenia. Makro zastąpione 13 jawnymi funkcjami (te same argumenty), lista uzupełniona o T18-T32. W `ignorowane-testy.test.mjs` oczekiwany budżet grupy dev to 9×900 + 13×300 s, a mutacja używa 240 min zamiast 200 (nadal dokładnie jedna czerwona grupa).

## TESTY

Silnik, view-model, client i renderer mierzone na 325585b2f1; późniejsze commity nie ruszają `rust-port/`. src-tauri, front i node mierzone ponownie na 9d6dfd5858.

| bramka | wynik |
|---|---|
| fmt --check 1.100.1 (5 crate'ów) | rc 0 |
| clippy -D warnings 1.100.1: engine (all-targets i cele wolne), view-model, client, renderer, src-tauri | rc 0 (src-tauri po poprawce 1; z --features gpu3d rc 0 na b7cd36297c, a gpu3d jest w funkcjach domyślnych) |
| cargo +1.88.0 check --locked (5 crate'ów) | rc 0 |
| engine `cargo test --all-targets --no-fail-fast` | 6090 passed, 0 failed, 9 ignored |
| engine suite_slow + p6_d4_relief_seeds | 251 passed, 0 failed |
| engine `cargo test --doc` | 3 passed |
| view-model / client / renderer | 176 / 336 / 871 passed, 0 failed (renderer 2 ignored) |
| renderer `--features gpu --no-run` | rc 0 |
| src-tauri `--lib` i `--features gpu3d`, `--test-threads=1` | 442 passed, 0 failed, 29 ignored (oba) |
| payload_limit `--ignored` | 13/13; max total 459008, hexState 177310, territory 61531 |
| node tests/bridge_contract.cjs | PASS |
| tsc --noEmit, npm run check | rc 0 |
| node --test frontend-v2 | 980: 973 pass, 0 fail, 7 skipped |
| node --test pozostałe poza gra/ | 920 pass, 0 fail |
| node tools/bramki-przed-push.mjs | rc 0 (szybkie zielone; długie i tylko-CI NIE URUCHOMIONE przez skrypt) |
| git diff --check 589cd8b0be HEAD | rc 0 |

Nie uruchamiałem: pełnych testów renderera z `--features gpu`, web_compare, harnessów Chromium, Windows, natywnej aplikacji Tauri. CARGO_TARGET_DIR usunięty.

## Uwagi

- Tip wip w chwili końca: cd9c4b052c. `git merge-tree --write-tree HEAD cd9c4b052c` daje konflikty w bridge.rs, domain/render_frame.rs, tests/bridge_contract.rs, bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts i gpu3d/testdata/city-panel-march.json. Zgodnie z dispatchem nie scalałem.
- Nowe wpisy `odswiezanie_saves` i `odswiezanie_benchmark` wymagają ODSW_DIR (benchmark także ODSW_OUT). W ręcznym jobie `ignorowane` (tauri-gpu3d.yml) bez tych zmiennych będą czerwone. Do decyzji D3/D5: ustawić zmienne w jobie albo dać testom domyślny katalog.
- Komentarze w `rust-lint.yml` i opis `client-testy` w `bramki-przed-push.map.json` nadal mówią o sześciu binarkach; nie zmieniałem.
- Poprawki 3-5 dotykają strażników D5; D5 może mieć własne na wip.

BLOKADY: brak.
RUNDY: 7/10.
NASTĘPNY KROK: Evaluator na końcowym SHA.
DEPLOY/PUSH: NIE WYKONANO
