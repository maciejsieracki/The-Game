# 10-operator-r1 — R-CLAUDE-D5-SEJW-STAN-MAPY-20261231

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-SEJW-STAN-MAPY-20261231
GOAL: Poz. 155: zapis -> odczyt sejwu po N turach daje identyczny stan złóż, ery złóż, wiosek, obozów, barbarzyńców i auto-eksploracji; stary sejw bez tych pól wczytuje się z domyślnymi (K1-K4).

## ZMIANY/COMMIT

- Worktree: `/tmp/claude-0/s/978716030049/scratchpad/wt-sejw`, gałąź `claude-wip/d5-sejw` (baza `6d91bd9568`, dispatch `4de745297c`).
- Zmieniony plik (allowlista `rust-port/engine/tests/**`): `rust-port/engine/tests/p4_save_load_bridge.rs`. Rozszerzony o 3 testy (sekcja D5-155), import `PlayableHexFeatures`. Istniejące testy nietknięte. Dopisano, nie zduplikowano.
- Dodatkowo raport: `dyspozycje/autobot/runs/R-CLAUDE-D5-SEJW-STAN-MAPY-20261231/10-operator-r1.md`.
- Nie zmieniono: `gra/`, `Cargo.toml` (targety już zarejestrowane), kod silnika `src/`. Mutacja w `src/domain/playable.rs` była tymczasowa i cofnięta z kopii (`git diff` pliku czysty).
- Commit: w worktree tematu, dwa konkretne pliki (test + raport). SHA podany w polu `commit` odpowiedzi. Trailery: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session:` wg reguły atrybucji z systemu (ta wersja ma pierwszeństwo przed dosłownym wpisem z dispatchu).

## WYNIKI AUDYTU (stan przed zmianą, potwierdzony kodem i testem)

| Część z GOAL | Gdzie żyje w silniku | Przeżywa zapis? | Dowód |
|---|---|---|---|
| Złoża (`deposit`) | `PlayableHexFeatures.deposit`, `map.features.hexes` (`src/domain/playable.rs:685-701`) | TAK | test `zloza_era_zloz_wioski_i_barbarzynca_przezywaja_tury_zapisu` zielony |
| Era złóż (`deposit_min_era`, też `null`) | `playable.rs:703-704` | TAK | ten sam test, asercje na `Some(2)` i `None` |
| Wioski (`village`, `village_population`) | `playable.rs:692-698` | TAK | ten sam test, 2 wioski |
| Barbarzyńcy (właściciel + jednostka) | `PlayablePlayer` + `PlayableUnit` | TAK | ten sam test; pełne porównanie stanu z `expected_after_load` |
| Obozy barbarzyńców | `BarbCamp`, `spawn_camps`, `tick_camps` w `src/domain/barbarians.rs` | NIE MA W STANIE | patrz BLOKADA 2 |
| Auto-eksploracja | `RuchJednostka.auto_explore` (`src/domain/pathfinding.rs:838`); brak pola w `PlayableUnit` (`playable.rs:816-826`) | NIE | patrz BLOKADA 1 |
| Stary sejw bez pól (K2) | `#[serde(default)]` na `features` | TAK | test `zapis_sprzed_pol_mapy_laduje_sie_z_pustymi_polami` zielony |

## TESTY

PRZED (commit bazowy, bez zmian):
- `save_load`: 6 passed, 0 failed. Czas 0.00 s real, 0.00 s user.
- `p4_save_load_bridge`: 65 passed, 0 failed. Czas 22.69 s real, 22.84 s user.
- `r3d_sejw_stan_3d`: 42 passed, 0 failed. Czas 28.46 s real, 28.46 s user.

PO (po zmianach):
- `save_load`: 6 passed, 0 failed.
- `p4_save_load_bridge`: 67 passed, 0 failed, 1 ignored (`flaga_eksploracji_jednostki_przezywa_zapis`, BLOCK). Czas 21.36 s real, 22.03 s user.
- `r3d_sejw_stan_3d`: 42 passed, 0 failed. Czas 24.29 s real, 26.58 s user.
- Uwaga do czasów: inne tematy działały równolegle na 4 rdzeniach, więc różnice rzędu kilku sekund nie są miarodajne.

Test ignorowany, uruchomiony jawnie (`--include-ignored`): FAILED. `left: Null`, `right: Bool(true)`. Potwierdza brak `autoExplore` po zapisie.

K3 (mutacja): w `src/domain/playable.rs:703` zmieniono `skip_serializing_if = "Option::is_none"` na `skip` (pole `deposit_min_era` nie trafia do zapisu). Wynik: `zloza_era_zloz_wioski_i_barbarzynca_przezywaja_tury_zapisu` FAILED, panic w linii asercji stanu. Plik przywrócony z kopii, `git diff` pliku pusty.

Bramki:
- `cargo clippy --test p4_save_load_bridge -- -D warnings`: OK.
- `rustfmt --edition 2021 --check` na zmienionym pliku: OK (po `rustfmt`; zmiana formatu tylko w dopisanym kodzie i w linii importu).
- `python3 rust-port/engine/tests/suites/generate.py --check`: OK.
- `git diff --check`: OK.
- NIE uruchomiono (brak w tym kroku): `suite_guard`, `check-new-code-en`, `actionlint`, `npm ci`/frontend. Nie weryfikowano ich, więc nie są zaliczone.

Cargo: `CARGO_TARGET_DIR=/tmp/claude-0/s/978716030049/scratchpad/wt-sejw/.target`, `CARGO_INCREMENTAL=0`, debug bez symboli. Katalog `.target` usunięty po bramkach.

## BLOKADY

1. BLOKADA 1 (błąd silnika, K1 nie spełnione dla auto-eksploracji): web zapisuje `autoExplore` jako pole jednostki w tablicy `units` (`gra/src/main.ts:37237` (zapis `units: units.slice()`), flaga na obiekcie jednostki `main.ts:6925` i `:8245`). Rust `PlayableUnit` nie ma pola, a ciało zapisu ignoruje nieznane klucze, więc flaga znika. Naprawa wymaga dodania pola w `PlayableUnit` (`src/domain/playable.rs:816`) oraz jego użycia w producentach i w `playable_movement.rs:136` (dziś komentarz: pola web-falsy). To wykracza poza allowlistę (`rust-port/engine/tests/**`). Dlatego nie poprawiono.
2. BLOKADA 2 (błąd silnika, obozy barbarzyńców): web zapisuje `meta.barbCamps` i `meta.clearedBarbCampHexes` (`gra/src/main.ts:37460-37467`) i odtwarza je przy wczytaniu (`main.ts:46718-46735`). W Rust `BarbCamp` istnieje tylko w `src/domain/barbarians.rs`. `spawn_camps`/`tick_camps` nie mają wywołań poza tym plikiem (sprawdzone `grep` po `src/`). Nie ma ich też w `PlayableState` ani w zapisie. Obozy nie istnieją więc w produkcyjnym stanie gry i nie da się ich testować round-tripem. To rozstrzygnięcie wymaga decyzji o zakresie: czy obozy mają wejść do stanu (osobny temat), czy pozycja 155 ma je wyłączyć z zakresu.
3. Luka zgłoszona, nie w zakresie testu: granty złóż (`zlozeGrants`). Rust ma `DiplomacyState::zloze_grants` (`src/domain/diplomacy.rs:1662`), ale nie znalazłem jego obecności w `PlayableState` ani w zapisie (`save_load.rs`, `playable.rs`). Web zapisuje je w `meta.zlozeGrants` (odczyt `main.ts:47252`). Nie sprawdziłem tego do końca, to wymaga osobnej weryfikacji.

## DECISION_REQUIRED (nie rozstrzygam sam)

Status BLOCK z powodu BLOKADY 1 i 2 wymaga od właściciela decyzji w jednej z opcji:
- A) Poszerzyć allowlistę o `rust-port/engine/src/domain/playable.rs` (i `playable_movement.rs`) na naprawę `autoExplore`, a obozy wyłączyć z D5-155 jako osobny temat.
- B) Zaakceptować lukę jako znaną: test `#[ignore]` zostaje z oznaczeniem BLOCK, a poz. 155 zamyka się na złożach, erze, wioskach, barbarzyńcach i starym sejwie (K1 bez auto-eksploracji i obozów, K2, K3 spełnione).

Według DECISION wzorzec "web rozstrzyga" został zastosowany: dla `autoExplore` i obozów web jednoznacznie zapisuje te pola (pin `07d2fbd72`), więc nie są to pytania "czy jak w webie".

## ODPOWIEDZI

Pusto (rola Operator).

## RUNDY

1/10.

## NASTĘPNY KROK

Decyzja właściciela A/B (patrz wyżej). Przy A: runda 2 Operatora z allowlistą rozszerzoną na `playable.rs` i `playable_movement.rs`, zachowując ID i gałąź. Przy B: Evaluator i Final Control nad commitem w `claude-wip/d5-sejw`, bez integracji.

## DEPLOY/PUSH

NIE WYKONANO.
