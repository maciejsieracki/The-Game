# 14-operator-r2 — R-CLAUDE-D5-SEJW-STAN-MAPY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-SEJW-STAN-MAPY-20261231
GOAL: Poz. 155: zapis -> odczyt sejwu po turach daje identyczny stan złóż, ery złóż, wiosek i barbarzyńców; stary sejw bez tych pól wczytuje się z domyślnymi (K1-K4). Runda 2 wg dopisku D5 (wariant B): testy zostają, `#[ignore]` z powodem i wskazaniem naprawy (dział D6), obozy barbarzyńców opisane w komentarzu testu i w raporcie, bez zmian w `src/`.

## ZMIANY/COMMIT

- Worktree: `/tmp/claude-0/s/978716030049/scratchpad/wt-sejw`, gałąź `claude-wip/d5-sejw`.
- Commit runda 2: `81601c8fc1` (`D5-155 sejw: runda 2 (wariant B), komentarz zakresu i luka obozow`), po `37b060a4a4` (decyzja B) i `123a575152` (testy rundy 1). Pierwotny commit `ad957afd5d` poprawiony `--amend` przed jakimkolwiek pushem (lokalnie, tylko ten temat).
- Allowlista: `rust-port/engine/tests/p4_save_load_bridge.rs` (+16 linii, wyłącznie komentarze i etykieta `#[ignore]`/komentarze w sekcji D5-155; treść asercji bez zmian).
- Raport: `dyspozycje/autobot/runs/R-CLAUDE-D5-SEJW-STAN-MAPY-20261231/14-operator-r2.md` (commit osobny, po tym commicie).
- Nie zmieniono: `gra/`, `src/`, `Cargo.toml`, żaden plik poza allowlistą.
- Trailery commita: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Zamiast dosłownego `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu użyto wariantu z reguły atrybucji systemowej (ta sama decyzja co w rundzie 1).

## POMIAR PRZED / PO

Warunki: 4 rdzenie współdzielone z innymi tematami; czasy porównywalne tylko w obrębie samego testu.

- PRZED (runda 2, stan `123a575152`, przed zmianą): `cargo test --test p4_save_load_bridge`: 67 passed, 1 ignored, `finished in 20.33s`. Zimny przebieg z kompilacją: real 3m08s, user 6m34s, sys 9s.
- PO (`81601c8fc1`): 67 passed, 1 ignored, `finished in 20.82s`. Przebieg z częściową kompilacją (sam crate testu): real 36s, user 39.6s.
- Różnica czasu wykonania testów: w granicach szumu (20.33s vs 20.82s). Zmiana dotyczy wyłącznie komentarzy i etykiety `#[ignore]`, więc czas wykonania nie powinien się zmienić; różnica w real/user wynika z cache kompilacji, nie z zmiany.
- `--include-ignored` (PO): 67 passed, 1 failed (`flaga_eksploracji_jednostki_przezywa_zapis`, panic `tests/p4_save_load_bridge.rs:1340`), `finished in 21.64s`. Oczekiwany czerwony wynik luki silnika.

## TESTY

- K1 (zapis -> odczyt po 3 turach, asercje osobne, dane niepuste): `zloza_era_zloz_wioski_i_barbarzynca_przezywaja_tury_zapisu` — ok (złoża, era złóż w tym `null`, wioski, barbarzyńca z jednostką). Zakres K1 zgodny z decyzją B; auto-eksploracja i obozy poza K1 tego tematu.
- K2 (stary sejw bez pól): `zapis_sprzed_pol_mapy_laduje_sie_z_pustymi_polami` — ok.
- K3 (mutacja): w `src/domain/playable.rs:703` zmieniono `skip_serializing_if = "Option::is_none"` na `skip` (pole `deposit_min_era` nie trafia do zapisu) -> `zloza_era_zloz_wioski_i_barbarzynca_przezywaja_tury_zapisu` FAILED (panic `tests/p4_save_load_bridge.rs:1254`). Plik przywrócony z kopii; `git status` czysty, `git diff -- rust-port/engine/src` pusty. Mutacja powtórzona w tej rundzie (runda 1 miała tę samą mutację).
- K4 bramki:
  - `cargo clippy --test p4_save_load_bridge -- -D warnings`: OK.
  - `rustfmt --edition 2021 --check` na zmienionym pliku: OK.
  - `cargo test --test suite_guard`: 36 passed, 0 failed.
  - `python3 rust-port/engine/tests/suites/generate.py --check`: OK (grupy i Cargo.toml zgodne).
  - `git diff --check`: OK.
  - `node tools/i18n/check-new-code-en.mjs --mode error --base 6d91bd9568 --head HEAD`: exit 0, 0 hit(s), 7 warning(s) (nie blokują; to literały i nazwa testu z rundy 1, np. `"jednostka"`, nazwa `flaga_eksploracji_jednostki_przezywa_zapis`). Pierwsze uruchomienie dało 6 błędów w komentarzach (polskie słowa bez diakrytyków w nowych liniach); przepisane na angielski przed commitem końcowym.
  - `actionlint`, `npm ci` / frontend: nie uruchamiano (poza zakresem K4 tej rundy).
- `cargo test -- --ignored` dla `flaga_eksploracji_jednostki_przezywa_zapis`: FAILED (zgodnie z oczekiwaniem, luka silnika).
- Cargo: prywatny `CARGO_TARGET_DIR` w worktree, usunięty po bramkach (`.target` nie istnieje).

## BLOKADY

1. Auto-eksploracja (BLOCK silnika, poza K1 tego tematu): web zapisuje `autoExplore` w tablicy `units` (`gra/src/main.ts:37237` zapis `units.slice()`; flaga na obiekcie jednostki `main.ts:6925` i `:8245`). `PlayableUnit` (`rust-port/engine/src/domain/playable.rs`, ok. linii 816) nie ma pola, więc flaga znika przy zapisie. Test `flaga_eksploracji_jednostki_przezywa_zapis` ma `#[ignore = "... naprawa: dzial D6"]`. Naprawa: dział D6 (poza allowlistą tego tematu).
2. Obozy barbarzyńców (BLOCK silnika, poza K1 tego tematu): web zapisuje `meta.barbCamps` i `meta.clearedBarbCampHexes` (`gra/src/main.ts:37460-37467`) i odtwarza je przy wczytaniu (`main.ts:46718-46735`). W Rust `BarbCamp`, `spawn_camps` i `tick_camps` istnieją tylko w `rust-port/engine/src/domain/barbarians.rs`; poza tym plikiem nie ma wywołań w `engine/src` (sprawdzone `grep`). Stan gry (`PlayableState`) ani zapis nie niosą obozów, więc nie ma czego przepuścić round-trip. Nie dodano testu (zasada: „testy zostają jak są”). Opis w komentarzu sekcji D5-155 w `p4_save_load_bridge.rs`. Naprawa: dział D6.
3. Do weryfikacji (z rundy 1, niepotwierdzone w tej rundzie): granty złóż `zlozeGrants` — web zapisuje je w `meta.zlozeGrants` (odczyt `main.ts:47252`); w Rust jest `DiplomacyState::zloze_grants` (`rust-port/engine/src/domain/diplomacy.rs:1662`), ale nie znaleziono go w `PlayableState` ani w zapisie. Ta pozycja nie była w zakresie K1 (złoża = pola mapy), więc nie blokuje PASS tego tematu; wymaga osobnej weryfikacji.

## DECISION_REQUIRED

Brak. Decyzja właściciela (wariant B z dopisku D5) została zastosowana; luki 1 i 2 są opisane i przekazane do D6.

## ODPOWIEDZI

Pusto (rola Operator).

## RUNDY

2/10.

## NASTĘPNY KROK

Evaluator i Final Control nad commitami `81601c8fc1` (test) i commitem raportu w `claude-wip/d5-sejw`, bez integracji. Zgłoszenie dla D6: luka `autoExplore` (`PlayableUnit`) i obozy barbarzyńców (`meta.barbCamps`, `clearedBarbCampHexes`).

## DEPLOY/PUSH

NIE WYKONANO.
