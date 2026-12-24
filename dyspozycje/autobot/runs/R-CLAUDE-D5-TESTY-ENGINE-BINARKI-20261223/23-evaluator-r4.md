# 23-evaluator-r4 — R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223
GOAL: Runda 4 (R4-1…R4-5 z dopisku działu 2026-12-23 23:00 UTC): generator sam wykrywa pliki wymagające własnego korzenia crate'a, lista ręczna tylko dla stanu procesu i wywołań po nazwie; zachowanie zestawu testów i bramek bez regresji.
OCENIANY COMMIT: ec3bff22deac0431f88d7867f18b4fe21fc56c91 (claude-wip/d5-testy-engine-binarki), zakres liczony względem 7258ee246; worktree świeży, detached, usunięty po ocenie.

## ZMIANY/COMMIT (zakres rundy 4, po wykluczeniu wip i D3-23)

W allowliście:
- .github/workflows/rust-engine.yml (+7): krok „Test groups are up to date” (unittest + `generate.py --check`) przed „Public parity” i przed kompilacją; job Linux, working-directory rust-port/engine.
- rust-port/engine/Cargo.toml (+4): wpis `r3d_podswietlenie_budowy` wewnątrz bloku GENERATED (linie 26–220).
- rust-port/engine/tests/suites/generate.py: wykrywanie `crate::` przez `mod`/`#[path]`, przechodnio (BFS), po usunięciu komentarzy, napisów, znaków i raw stringów; `$crate` nie liczy się; STANDALONE → MANUAL_STANDALONE.
- rust-port/engine/tests/suites/test_generate.py (nowy, 7 testów), rust-port/engine/tests/suites/README.md (regeneracja), g01–g12.rs (regeneracja).

Poza allowlistą, ale poza zakresem tej oceny (wip lub D3-23): src/domain/render_frame.rs, tests/r3d_podswietlenie_budowy.rs, gen_podswietlenie_budowy.mjs, web.json, rust-renderer.yml, renderer/web_compare, 00-dispatch/10–17 innych tematów. Rejestry dyspozycje/autobot/workflow/DZIALY.md i ZADANIA-DZIALOW.md również są poza listą dispatchu (patrz NOTA 4).

Brak usuniętych testów: w diffie base..ec3bff22 w tests/ i src/ nie ma żadnej usuniętej linii `#[test]` ani `fn`.

## TESTY (wynik własnych pomiarów w świeżym worktree)

- R4-1/R4-3: `python3 -m unittest discover -s tests/suites -p 'test_*.py'` → Ran 7 tests, OK.
- Mutacja R4-3: w kopii generate.py `todo.extend(child_modules(path, text))` → `pass`. Wynik: FAIL test_path_module_with_attribute_between, FAIL test_plain_module_two_levels, ERROR RealTree.test_detected_files_are_not_in_groups. Plik przywrócony z kopii, git diff pusty, ponowny bieg OK.
- `python3 tests/suites/generate.py --check` → "OK: grupy i Cargo.toml zgodne z generatorem", rc 0.
- R4-2: wykryte samodzielne = 22 = 21 starych wpisów `crate::` z base (ai_turn, terrain_movement_fix, p4_1j_* ×4, p4_364_render_frame, p4_371_reselect, p4_save_load_bridge, p6_repin_wojna_2_r4_save, p6_repin_wojna_3_hook, p6_wire_war_state(_snapshot), p6_zapis_* ×4, r3d_sejw_stan_3d, replay, save_load, view_overlays_siege_wonder_save) + r3d_podswietlenie_budowy. Porównanie programowe: nadmiar {r3d_podswietlenie_budowy}, brak {}. Lista ręczna: 14 pozycji (parity_suite, suite_guard, p6_m07a_grow, p6_repin_wojna_d_nav, p4_417a_manual_body_vectors, bridge_contract, p6_combat_harness, p6_combat_nan_inf, p6_m07b2_coast, p6_m07b2_edges, p6_m07b2_q2r4, p6_m07b_turn, p6_m07b3_q3, p6_m07b4_q4). Brak przecięcia z wykrytymi. Razem 36 samodzielnych z 613 plików.
- Build: `cargo test --locked --all-targets --no-fail-fast --no-run` → rc 0 (wszystkie 50 binarek testowych się kompiluje; brak E0432).
- R4-4: `cargo test --locked --all-targets --no-fail-fast` → TEST_RC=0, 50 binarek, passed 5099, failed 0, ignored 3 (łącznie 5102 wpisy). Znany czerwony edge_tax_for_work_amount_bitexact przechodzi.
- R4-4: `cargo fmt --all -- --check` → rc 0.
- R4-4: `cargo clippy --locked --all-targets -- -D warnings` → rc 0.
- `git diff --check 7258ee246 ec3bff22d` → bez wyjścia (czysto).
- K2-podobne (R4-4, „żaden test nie zniknął”): lista kanoniczna (target, nazwa testu) z --list na 5102 wpisach porównana z k2-r2-lista-PO-kanon (4846 wierszy, referencja z rundy 2): brakujących 0. Nadmiar 256 wierszy wyjaśniony dodaniami po R2 (testy bridge/unit_card w src/bridge.rs i src/domain/unit_card.rs dołączanych przez #[path], p6_szturm_odznaczenie, p6_d4_*, guard suite_guard: 7 testów, r3d_* z D3-23). Logi: /tmp/claude-0/s/978716030049/scratchpad/eval-r4-logs/{build.log,test.log,clippy.log,fmt.log,cur.tsv,r2po.tsv}.
- Ignorowane: 3 — dwa istniejące już w base (p6_order_lane.rs:1530 `#[ignore]`, playable_map_generation.rs:254 `#[ignore = "pomiar, nie asercja"]`) i jeden z D3-23 (r3d_podswietlenie_budowy.rs:371, patrz NOTA 2).

## R4-5 (przegląd ryzyk tej klasy, bez naprawy)

- `include!(`: brak w tests/ poza suites.
- `#[macro_use]`: brak w tests/.
- `super::super`: brak. `^use super::` na poziomie korzenia pliku: brak.
- `module_path!` i `env!("CARGO_CRATE_NAME")`: brak w tests/ i src/ (zmiana nazwy crate'a w grupie zmieniałaby wynik po cichu, obecnie nie dotyczy).
- Stan procesu w plikach grupowych: zapisy przez env/cwd/static mut nie występują (set_var tylko w p6_m07a_grow.rs, który jest samodzielny). data_loader.rs i p6_8i_pick.rs używają lokalnych AtomicUsize, nie globalnego stanu procesu.
- Atrybuty `#![…]` na początku 14 plików dołączanych przez mod (np. p4_1i6_dlugi.rs, p6_szturm_odznaczenie.rs): dopuszczalne w module, kompilacja zielona.
- Luki detektora (przegląd regexów, nie testowane osobno): `super::super::` powyżej korzenia pliku nie jest wykrywane (kompilacja i tak zawiedzie głośno); `#[cfg(...)] mod x;` w jednej linii nie jest śledzony (PLAIN_MOD wymaga początku linii); inline `mod a { mod b; }` nie jest śledzony; `module_path!`/`CARGO_CRATE_NAME` nie są wykrywane. Żaden z tych przypadków nie występuje w drzewie. Naprawa tylko po realnym przypadku, więc nie zgłaszam jako wady.

## BLOKADY

Brak blokad technicznych. Wszystkie bramki zielone. Pełny bieg testów trwał 27 min 45 s na współdzielonej maszynie (4 rdzenie).

## RUNDY

4/5. Ostatnia wykorzystana runda oceniana tutaj; przy FAIL następna byłaby 5/5.

## NOTY (bez obowiązku naprawy w tej rundzie)

1. Wszystkie bramki R4 zmierzone i zielone; zestaw testów nie zmniejszył się względem referencji R2.
2. tests/r3d_podswietlenie_budowy.rs:371 ma `#[ignore = "pomiar czasu"]` (pomiar, uruchamiany ręcznie, komentarz w linii 369). To kod D3-23, poza zakresem R4. Dispatch zabrania #[ignore] w pracy D5; właściciel D3 powinien potwierdzić wyjątek dla pomiaru.
3. Commit ec3bff22d jest merge'em wip 2c643c075. Diff względem 7258ee246 zawiera pliki wip i D3-23, które wykluczono zgodnie z dispatchem.
4. Rejestry DZIALY.md i ZADANIA-DZIALOW.md zmieniono poza listą dispatchu (to dokumenty procesu, nie kod). Zmiany w DZIALY.md opisane w finding 1.

## NASTĘPNY KROK

Obrona R4 poprawia finding 1 (DZIALY.md:17), następnie Final Control. Bez integracji i bez pusha.

DEPLOY/PUSH: NIE WYKONANO

## FINDINGS (defenseNeeded=true)

1. dyspozycje/autobot/workflow/DZIALY.md:17 — tekst jest nieaktualny po R4: każe dopisywać pliki z `crate::` ręcznie do `STANDALONE` w generate.py. Po R4 `crate::` wykrywa generator sam (generate.py:~85–102, funkcja crate_root_source / standalone_reasons), a słownik ręczny nazywa się `MANUAL_STANDALONE` (generate.py:33). Oczekiwana poprawka: w linii 17 napisać, że `crate::` (także pośrednio) wykrywa generator; ręcznie dopisuje się do MANUAL_STANDALONE tylko pliki ze stanem procesu lub wywołaniami po nazwie `--test <stem>`, z powodem. Plik poza listą dispatchu, więc Obrona potrzebuje zgody na zmianę albo musi to zgłosić.
