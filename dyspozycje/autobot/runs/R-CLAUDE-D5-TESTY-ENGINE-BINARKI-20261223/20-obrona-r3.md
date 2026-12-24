# 20-obrona-r3 — R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223
GOAL: Pełny zestaw testów silnika buduje się i biegnie w kilku–kilkunastu binarkach, z tą samą listą testów i asercji, wyraźnie szybciej niż przed zmianą.
COMMIT: b050adcc020cb1fa1d59b25df6e6c94aa7e2930e (gałąź claude-wip/d5-testy-engine-binarki, baza 52444de80)

## ODPOWIEDZI NA ZARZUTY EWALUATORA R3

1. PRZYJMUJĘ — komentarz w generatorze był nieprawdziwy. Poprawka:
   - `rust-port/engine/tests/suites/generate.py:85-86` (render_group): zamiast „ten sam plik może być włączony w kilku grupach (osobne instancje, jak w dawnych binarkach)” jest „każdy plik należy dokładnie do jednej grupy (generator tak przydziela)”.
   - Wygenerowane `rust-port/engine/tests/suites/g01.rs`–`g12.rs`, linie 5–6 (g01 po regeneracji: „// Clippy: każdy plik należy dokładnie do jednej grupy (generator tak przydziela),”).
   - Dowód przydziału: `group_stems` (generate.py:73–76) dzieli listę na rozłączne przedziały `rest[i*size:(i+1)*size]`. Dowód w plikach: po regeneracji `grep -o '#\[path = "[^"]*"\]' tests/suites/g*.rs | sort | uniq -d` daje 0 duplikatów. Strażnik ma test `guard_rejects_double_registration` (tests/suite_guard.rs:181).
   - `python3 tests/suites/generate.py` → „zapisano 12 plik(ów)”; `python3 tests/suites/generate.py --check` → „OK: grupy i Cargo.toml zgodne z generatorem”, rc 0. Frazy „ten sam plik” nie ma w żadnym g*.rs ani w generate.py.

2. PRZYJMUJĘ (z zastrzeżeniem co do 18-operator-r3.md:51) — przyczyna 6 nieparsowanych wierszy na stronę jest ustalona i dopisana w `14-operator-r2.md`:
   - `14-operator-r2.md:45` — „nie zbadano dlaczego” zastąpione przez: przyczyna to 6 testów `should_panic`, których wiersz w logu ma postać `nazwa - should panic ... ok`.
   - `14-operator-r2.md:165` (Ustalenie 5) — dopisana przyczyna i lista 6 testów.
   - Dowody: (a) `grep -rn should_panic rust-port/engine/src rust-port/engine/tests --include=*.rs` daje dokładnie 6 atrybutów (funkcje: drugi_marsz_w_slocie_to_blad_kontraktu, movement_points_from_f64_odrzuca_nieskonczonosc_w_debug, movement_points_new_odrzuca_nan_w_debug, niespojny_pop_loss_jest_wykrywany, sin_beyond_reconstructed_domain_panics_in_debug_builds, ucieczka_kontrakt_stanu_miedzy_start_a_complete); (b) `zcat k2-r2-lista-PO-kanon.tsv.gz` (4846 wierszy) zawiera wszystkie 6; (c) PO 4846 − 6 = 4840 sparsowanych, PRZED 4839 − 6 = 4833 — zgodne z liczbami w 14:165; (d) log w formacie `nazwa - should panic ... ok` istnieje w artefaktach operatora.
   - Zastrzeżenie: w `18-operator-r3.md:51` nie ma frazy „nie zbadano dlaczego”. Wiersz 51 podaje tylko liczby i odsyła do `14-operator-r2.md`, gdzie przyczyna jest już podana. Raportu 18 nie zmieniam.
   - Zastrzeżenie: mechanizm (parser nie obsłużył sufiksu `- should panic`) jest wnioskowany z formatu wiersza i zgodności liczb. Regex parsera nie jest zapisany w artefaktach, więc nie jest to dowód z kodu parsera.

## ZMIANY/COMMIT

- `b050adcc0` (1 commit, tylko dokumentacja i komentarze):
  - `rust-port/engine/tests/suites/generate.py` (1 linia komentarza → 2 linie)
  - `rust-port/engine/tests/suites/g01.rs`–`g12.rs` (po 1 komentarz zmieniony; wygenerowane przez generate.py)
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223/14-operator-r2.md` (2 akapity)
- `git diff --stat HEAD~1 HEAD`: 14 plików, 28 insertions, 28 deletions. Wszystkie zmienione linie to komentarze `//` lub tekst raportu. Brak zmian w kodzie testów, `Cargo.toml`, `src/**`, `.github/**`, `gra/`, `WERSJE.md`.
- Staging wyłącznie konkretnych plików (bez `git add -A`). Raport 20-obrona-r3.md nie jest w commicie, bo zawiera SHA tego commita. Pliki 15–17 i 19 pozostają nieśledzone (jak w r2).
- Worktree tematu nie został usunięty.

## TESTY

- `python3 tests/suites/generate.py --check`: rc 0 (po regeneracji).
- `git diff --check` (staged i HEAD): rc 0.
- `cargo fmt --all -- --check` (w `rust-port/engine`): rc 0.
- Nie uruchamiano ponownie `cargo clippy` ani `cargo test`: zmiana dotyczy wyłącznie komentarzy w plikach Rust i tekstu raportu, nie zmienia kodu ani listy testów. Nie tworzono CARGO_TARGET_DIR, więc nie było czego usuwać.
- Brak zmian w K2–K8 względem r2/r3: lista PO (4846) i wyniki (PO 4844 passed, 0 failed, 2 ignored; PRZED 4837/0/2) nie zmieniają się przez komentarze.

## BLOKADY

- K7 (pomiar CI na 52444de80) i K9 (przebieg rust-engine na gałęzi): NIE WYKONANO — wymagają push, zakazanego w tej rundzie.
- Wynik Windows z obu CI przebiegów: nie badany natywnie w tej rundzie (poza zakresem zarzutów).

## NOTATKI

- Trailery commita: dispatch żądał dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`. Commit ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z regułą atrybucji z kontekstu sesji (nadpisuje wcześniejszą wskazówkę). Linia `Claude-Session:` jest identyczna jak w dispatchu. Orkiestrator może zdecydować, czy wymaga wariantu z dispatchu; zmiana wymaga amendu commita.
- Wiersz w dispatchu „Wynik Windows nie odczytano szczegółowo” był już korygowany w r2 (job Windows też miał czerwony `edge_tax_for_work_amount_bitexact`).

## RUNDY

3/5. Limit 5 nie został przekroczony (pozostało 2 rundy).

## NASTĘPNY KROK

Final Control r3 na gałęzi claude-wip/d5-testy-engine-binarki, commit b050adcc020cb1fa1d59b25df6e6c94aa7e2930e (ustalenia 1–2 zamknięte dowodem powyżej). Push, K7 i K9 dopiero po osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
