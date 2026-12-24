# 18-operator-r3 — R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223
GOAL: Pełny zestaw testów silnika buduje się i biegnie w kilku–kilkunastu binarkach, z tą samą listą testów i asercji, wyraźnie szybciej niż przed zmianą.
RUNDA: 3/5 (poprawki po FAIL Final Control r2, 17-final-control-r2.md; ustalenia 1–5)
BAZA: fc79a9dfd86759294c2b163ead68a38d9ce4a1ea (gałąź claude-wip/d5-testy-engine-binarki, worktree wt-testy-engine-binarki)

## ZMIANY/COMMIT

Allowlista: tylko dokumentacja i generator. Zero zmian w `rust-port/engine/tests/*.rs` (poza strażnikiem z rundy 1), `Cargo.toml`, `src/`, `.github/`, `gra/`, `WERSJE.md`.

- `9e70bb68e` — poprawki rundy 3 (bez push):
  - `rust-port/engine/tests/suites/generate.py` — `render_readme`: wyjątek filtra `combat` (ustalenie 1), zdanie o runie 51350733561 i commicie ecfcb2ee7 w „Koszt przebudowy” (ustalenie 2), odwołanie do wyjątku w akapicie „Stare nazwy”.
  - `rust-port/engine/tests/suites/README.md` — wygenerowany przez `python3 tests/suites/generate.py` (jedyny zmieniony plik wynikowy; `Cargo.toml` i `tests/suites/g01.rs`–`g12.rs` bez zmian).
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223/14-operator-r2.md` — dopisek „DOPISEK RUNDY 3” (ustalenia 1–5: blok R2-5 poprawiony, K4 uzupełnione o NEXT_SESSION_GENERATION, NEXT_LIVE_KEY, OVERRIDE, RIVER_PROFILE, thread_local i p6_8i_pick, zakres allowlisty jako delty, nieparsowane wiersze R2-3).
- commit z tym raportem (`18-operator-r3.md`): SHA końcowego commita podany w polu `commit` odpowiedzi.

Pliki poza commitem: `15-evaluator-r2.md`, `16-obrona-r2.md`, `17-final-control-r2.md` pozostają nieśledzone w worktree (raporty poprzednich ról). Nie dodano ich: poprawka obejmuje tylko pliki wymienione wyżej, a zakaz `git add -A` obowiązuje.

## TESTY

Ustalenie 1 — filtr `combat` (wykonane na tym układzie, `cargo test --locked`, CARGO_INCREMENTAL=0, prywatny target):
- `cargo test --locked --test suite_g01 combat:: -- --list`: 13 testów (6 z `data_units_combat::`).
- `cargo test --locked --test suite_g01 combat:: -- --skip data_units_combat::`: rc 0, 7 passed, 0 failed, 0 ignored, 486 filtered out.
- `cargo test --locked --test suite_g01 combat::` (bez --skip): rc 0, 13 passed, 0 failed.

Bramki po poprawkach:
- `python3 tests/suites/generate.py` (zapis): „zapisano 1 plik(ów); grup: 12” (README).
- `python3 tests/suites/generate.py --check`: rc 0, „OK: grupy i Cargo.toml zgodne z generatorem”.
- `cargo test --locked --test suite_guard`: rc 0, 7 passed, 0 failed (strażnik w obie strony, bez zmian w kodzie).
- `cargo fmt --all -- --check`: rc 0.
- `git diff --check`: rc 0, czysto.
- Usunięto `.target` (prywatny target tematu) po bramkach.

Nie uruchamiano ponownie: pełnego biegu silnika, clippy, `tools/*.test.mjs`. Powód: zmiana dotyczy tylko dokumentacji generowanej i komentarzy w generatorze; kod testów, Cargo.toml i src nie zmieniły się, więc wyniki K2/K3 z rundy 2 (4844 passed, 0 failed, 2 ignored na 5f6a2b974 i fc79a9dfd) pozostają aktualne.

## USTALENIA (co naprawiono i jak)

1. `combat::` wybiera 13 testów zamiast 7 — NAPRAWIONE w `render_readme` (generator), README wygenerowany, zweryfikowane komendą jak wyżej.
2. Run 51350733561 (ecfcb2ee7) — NAPRAWIONE w `render_readme`, „Koszt przebudowy”: failure na obu jobach (Linux exit 101, Windows exit 1) tym samym testem `edge_tax_for_work_amount_bitexact` (`tests/p6_repin_d_work_tax_edge.rs`, panic linia 40). Commit ecfcb2ee7 bez `9f0fa1973` (`src/domain/work_tax.rs`); sprawdzone `git merge-base --is-ancestor`: 9f0fa1973 w 3e55584ee i w 794246a09, nie w ecfcb2ee7. Na fc79a9dfd test przechodzi (0 failed w biegu rundy 2).
3. K4 (stan współdzielony) — NAPRAWIONE w 14-operator-r2.md (dopisek). Sprawdzone w kodzie:
   - `NEXT_SESSION_GENERATION`: `src/bridge.rs:30` (`AtomicU64`, pobór w :33); asercje względne w `tests/bridge_contract.rs:1079–1146`.
   - `NEXT_LIVE_KEY`: `src/domain/siege_battle_apply.rs:675`, `fetch_add` w :626; brak odniesień w `tests/`.
   - `OVERRIDE`: `src/domain/war_all_in_capital.rs:43`; zapis w `tests/` tylko w `tests/p6_repin_wojna_d_nav.rs:80,82` (samodzielny cel).
   - `RIVER_PROFILE`: `src/domain/mapgen/rivers_a/profile.rs:36` (Mutex); `set_var("CIV_RIVER_PROFILE")` tylko w `tests/p6_m07a_grow.rs` (samodzielny cel); grep po `tests/` i `src/` daje jeden plik.
   - `thread_local`: `LIVE_SESSION` (`siege_battle_apply.rs:672`, czyszczony przez `clear_live_session_cache` w `tests/p4_1i6_dlugi.rs` i `tests/p4_407_fq_speed_bridge.rs`, suite_g02), `LAKE_CACHE` (`src/domain/freshwater.rs:163`, klucz: odcisk układu wody), `CENTROID_MEMO` (`src/domain/mapgen/rivers_a/walk.rs:418`, zakres).
   - `tests/p6_8i_pick.rs` (suite_g04): `available_parallelism` (linia 383), wyniki sortowane po indeksie (linia 407) — niezależne od liczby wątków.
4. Zakres allowlisty — NAPRAWIONE w 14-operator-r2.md (dopisek): delty tematu `794246a09..fc79a9dfd` = 24 pliki (wszystkie w allowliście); commit `ecfcb2ee7` = 19; commit `fc79a9dfd` = 2; pełny `git diff --name-only 3c1077c HEAD` = 404 (merge wip i inne tematy, poza zakresem).
5. R2-3, 6 nieparsowanych wierszy na stronę — DOPISANE (opcjonalne) w 14-operator-r2.md: PRZED 4839 wierszy / sparsowano 4833; PO 4846 / 4840. Wynik objęty sumami cargo z rundy 2 (PRZED 4837/0/2; PO 4844 − 7 strażnika = 4837/0/2).

Dodatkowo: wpis dispatchu „Wyniku Windows nie odczytano szczegółowo” jest niedokładny (job Windows miał ten sam czerwony test, exit 1). Odnotowane w dopisku 14-operator-r2.md, ustalenie 2.

## BLOKADY

1. K7 na bieżącym commicie (fc79a9dfd / 9e70bb68e) nie jest zmierzona: pomiar CI wymaga push. Ostatni pomiar: run 51350733561 na ecfcb2ee7 (z opisem wyjątku w README).
2. K9 (rust-engine na gałęzi, Linux i Windows, porównanie z 38/53 min): NIE WYKONANO; wymaga push i osobnej autoryzacji.
3. Natywny Windows nie był uruchomiony; sprawdzenia statyczne z rundy 2 (dowiązania 0, kolizje wielkości liter 0) pozostają.
4. Nieśledzone raporty 15–17 (rundy 2) w worktree — do decyzji orkiestratora, czy wejdą do commita.
5. Odchylenie od zlecenia: trailer commita. Zlecenie podawało `Co-Authored-By: Claude <noreply@anthropic.com>`, a kontekst sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wariantu z kontekstu sesji; `Claude-Session` bez zmian. Do potwierdzenia przez orkiestratora.

## RUNDY

3/5. Werdykt rundy 2: FAIL (Final Control r2). Limit 5 nie został przekroczony (zużyto 3 z 5 rund po tej rundzie).

## NASTĘPNY KROK

Evaluator r3 (ten sam ID, gałąź claude-wip/d5-testy-engine-binarki, commity 9e70bb68e i SHA raportu), potem Final Control r3. Integracja wyłącznie przez orkiestratora po Final Control. Push i K7/K9 na commicie dopiero po osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
