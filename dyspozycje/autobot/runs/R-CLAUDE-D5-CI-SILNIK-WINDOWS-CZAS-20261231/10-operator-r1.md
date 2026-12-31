# 10-operator-r1 — R-CLAUDE-D5-CI-SILNIK-WINDOWS-CZAS-20261231

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-SILNIK-WINDOWS-CZAS-20261231
GOAL: Job Windows silnika krótszy, bez pomijania testów.
ZMIANY/COMMIT: brak zmian w `.github/workflows/rust-engine.yml` i `tools/`; w commicie tylko ten raport (katalog runu). Baza 45642ad8c9, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-win-czas, gałąź claude-wip/d5-win-czas. Gra/ nietknięta.
DEPLOY/PUSH: NIE WYKONANO

## K1 — rozbicie czasu (dane z CI, `gh run view`)

Czasy całych jobów (minuty, start→koniec):

| Run | Windows | Linux (Public parity) |
|---|---|---|
| 52872689250 | 69,8 | 36,3 |
| 52869515818 | 54,2 | 47,7 |
| 52860949423 | 53,9 | 52,7 |
| 52855592714 | 70,0 | 37,7 |
| 52851895776 | 42,9 | 52,6 |
| 52839378980 | 53,5 | 54,9 |
| 52832964052 | 54,0 | 56,5 |
| 52830891336 | 54,5 | 53,7 |

Run 51648476461 z dispatchu nie występuje w ostatnich 30 przebiegach `rust-engine.yml`; użyte zostały powyższe zielone przebiegi.

Kroki Windows, run 52869515818 (54,2 min; najbardziej „typowy" przebieg):

- Checkout 0:46, pobranie obiektu pin 0:21, Rust 0:13, fmt (partiami) 0:16.
- Public parity and golden vectors 4:36 (kompilacja zależności test-profile + parity_suite).
- **All engine targets 42:07** — kompilacja `cargo test --all-targets` 13:16 (00:26:47→00:40:03, zob. `Finished test profile`), uruchamianie binarek 28:51 (00:40:03→01:08:54).
- Clippy 1:31.
- Benchmark profile compile 4:16 (`cargo bench --no-run`, profil release-like).
- Deterministic module benchmark smoke 0:01 (reużywa artefaktów bench-compile).

Najdłuższe binarki testowe w kroku „All engine targets" (czas z `test result ... finished in`, ten sam run; pełne nazwy z logu):

- tests/suites/g04.rs — 332 s (5 min 32 s), 392 passed, 4 ignored
- tests/suites/g12.rs — 187 s, 564 passed, 1 ignored
- tests/suites/g02.rs — 155 s, 508 passed
- tests/suites/g10.rs — 134 s, 314 passed
- tests/suites/g11.rs — 134 s, 515 passed
- tests/suites/g06.rs — 108 s, 388 passed
- tests/suites/g08.rs — 69 s; tests/suites/g07.rs — 56 s; tests/suites/g01.rs — 38 s; tests/suites/g09.rs — 34 s; tests/suites/g05.rs — 26 s
- tests/r3d_sejw_stan_3d.rs — 23 s; tests/r3d_podswietlenie_budowy.rs — 46 s
- pozostałe ~50 binarek: łącznie kilka minut (większość < 1 s)

Wniosek K1: czas Windows dzielą trzy składniki o podobnej wadze — kompilacja test-profile (~13 min, w tym linkowanie ok. 60 binarek), uruchamianie binarek szeregowo (~29 min, z czego ok. 21 min to 11 binarek suites/g*) i parity + bench-compile (~9 min). Binarki uruchamiane są sekwencyjnie przez `cargo test` (`--no-fail-fast` tego nie zmienia); każda sama jest równoległa wewnątrz (domyślne `--test-threads`).

## K2 — propozycje skrócenia i dlaczego nic nie wdrożono

Rozważono i odrzucono jako nieuczciwe albo niemierzalne z tej sesji:

1. Usunięcie kroku `Benchmark profile compile` — nie skraca: kompilacja bench przechodzi do kroku smoke (reużycie artefaktów), a krok pełni rolę bramki kompilacji.
2. Usunięcie wcześniejszego kroku `Public parity` — parity_suite i tak uruchamia się w `All engine targets` (widoczne w logu), ale krok ten niesie kompilację zależności; oszczędność ~0, a `tools/rust-testy-po-lint.mjs` i komentarze w workflow opierają się na jego istnieniu. Ryzyko złamania strażników bez zysku.
3. `Swatinem/rust-cache` — w repo istnieje zapisana decyzja z CI-CACHE-CARGO (`dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` poz. 5 w sekcji D5): „bez pamięci podręcznej (osobna dla gałęzi, zysk mały)". Ponowne wprowadzenie wymaga decyzji właściciela. Zysk ograniczony do zależności (~4–5 min), bo linkowanie i brak incremental (`CARGO_INCREMENTAL=0`) pozostają.
4. Zmiana `CARGO_PROFILE_TEST_*` / opt-level — zmienia zachowanie testów (checksumy, float), odrzucone.
5. Podział testów na joby (kandydat rekomendowany, WYMAGA DECYZJI):
   - Job A: wszystko oprócz `tests/suites/g*.rs` (kompilacja ~13 min + parity; uruchomienie ~8 min).
   - Job B: `--test 'suite_g*'` / pliki `tests/suites/g04..g12` (kompilacja jak wyżej + ~21 min testów).
   - Oba joby równolegle: czas ściany ~30–35 min zamiast 54–70, ale koszt: dwie pełne kompilacje (ok. 2× minuty runnera Windows).
   - Warunek K2: partycja musi być dokładna. Zbiór nazw (`cargo test -- --list`) przed/po musi być identyczny; `tests/suites/generate.py --check` i `tools/rust-testy-po-lint.mjs` muszą przejść.
   - Kolizja: gałąź `rust-port-wip/claude-d5-grupy-stabilne-fc` regeneruje dokładnie te pliki `tests/suites/g*.rs`; zmiana nazw filtrów wymaga koordynacji z tym tematem (ZADANIA-DZIALOW poz. 51 — w toku).
   - Pomiar po zmianie: tylko na CI (lokalnie brak Windows; uruchomienie natywne poza zakresem).

Decyzja wymagana od właściciela: czy akceptuje podział na dwa joby Windows (większy koszt runnerów, krótszy czas ściany), czy zostawiamy job bez zmian do czasu rozstrzygnięcia kolizji z D5 grupy-stabilne, oraz czy wraca pamięć podręczna cargo (wbrew zapisanej decyzji).

## K3 — bramki (stan bazowy; plik workflow niezmieniony)

- `actionlint .github/workflows/rust-engine.yml` — exit 0.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` — 715 pass, 0 fail.
- `node tools/rust-testy-po-lint.mjs` (strażnik) — `jobs=29 test-steps-after-lint=10 violations=0`, exit 0.
- `git diff --check 45642ad8c9` — czysto.
- KOD-EN: brak zmian w kodzie, nie dotyczy.
- Cargo: nie uruchamiano (brak zmian w kodzie Rust; brak katalogu CARGO_TARGET_DIR do usunięcia).
- Natywna aplikacja Tauri: nie uruchamiana.

## BLOKADY

- Brak wdrożonego skrócenia: wymagana decyzja właściciela (pkt K2.5 i zapisana decyzja o cache).
- Pomiar czasu po zmianie możliwy wyłącznie na CI Windows.
- Run 51648476461 (wskazany w dispatchu) nie jest w ostatnich 30 przebiegach; dane z przebiegów 52830891336–52872689250.

RUNDY: 1/10
NASTĘPNY KROK: właściciel wybiera wariant K2 (podział jobów po koordynacji z claude-d5-grupy-stabilne-fc albo odłożenie). Po decyzji runda 2 wdraża wybrany wariant w `.github/workflows/rust-engine.yml` z dowodem zbioru nazw testów.
DEPLOY/PUSH: NIE WYKONANO
