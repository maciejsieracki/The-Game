# 10-operator-r1 — R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230
GOAL: Ustalić z pomiarem, co daje powtórka testów na Rust 1.88, i mieć gotowy wariant skrócony do decyzji właściciela. Zakres CI nie zmieniony.
ZMIANY/COMMIT: Tylko katalog runu. Nowe pliki: `10-operator-r1.md` (ten raport) oraz `11-wariant-V1-msrv-no-run.diff` (diff niezastosowany, do `git apply` przez właściciela). Brak zmian w `.github/`, `tools/`, `gra/`, kodzie Rust. Commit w worktree tematu (SHA w polu `commit`).
RUNDA: 1/5

## T1. Który krok to jest (poprawka do rejestru poz. 86)

- Krok powtarzający testy na 1.88 to job `msrv` w `.github/workflows/rust-renderer.yml` (nazwa joba: "MSRV 1.88 build and tests (feature gpu)"), krok "Tests on MSRV with the committed lock (gpu on lavapipe, serial; SKIPPED or crash fails)", linia 166 w gałęzi `claude-wip/d5-msrv-dubel` (linia 132 to analogiczny krok joba `linux` na 1.100.1).
- Rejestr i dispatch błędnie wskazują `msrv.yml`. `msrv.yml` nie uruchamia testów ani GPU: ma wyłącznie `cargo check --locked` / `cargo check --locked --all-targets` (linie 90, 101, 151, 158, 185) na 1.88 dla engine, src-tauri, libs. Komentarz w `msrv.yml` linia 45 mówi wprost, że job gpu jest w `rust-renderer.yml`.
- Krok `linux` nie jest "zestawem joba" (854 s w przebiegu 51670077299). Ok. 501 s to krok "Tests (feature gpu, on lavapipe, serial ...)" tego joba. Job `msrv` powtarza ten sam krok testów (flagi identyczne, tylko toolchain 1.88.0 zamiast 1.100.1), bez clippy/fmt i bez kroku CPU osobno (krok gpu obejmuje wszystkie cele, także bez features).

### Pomiar CI (gh api, odczyt; job `msrv` i kroki `linux`)

| Run | job msrv (s) | krok testów msrv (s) | job linux (s) | krok gpu linux (s) |
|---|---|---|---|---|
| 51677271171 | 754 | 715 | 797 | 466 |
| 51675582025 | 583 | 546 | 1065 | 636 |
| 51670077299 | 762 | 700 | 854 | 501 |
| 51664311903 | 762 | 699 | 804 | 456 |
| 51659917698 | 763 | 696 | 1054 | 633 |
| 51657566815 | 689 | 479 (+ krok Mesa 163 s) | 784 | 464 |

Rozbicie kroku msrv w przebiegu 51670077299 (log joba, `gh run view --job 159720017041 --log`, plik poza repo w scratchpad):
- kompilacja celów testowych na 1.88 (`Finished test profile ... in 3m 25s`): ok. 205 s (start kroku 21:29:09, pierwsze `Running` 21:32:35). Build cold, bez cache.
- wykonanie testów: suma `finished in` = 493,95 s dla 127 binarek (krok 700 s).
- Pozostałe widoczne w logu: `test result: ok` (brak FAILED). Krok zakończył się sukcesem.

## T2. Co powtórka wykrywa, czego nie wykrywają inne bramki

- Kompilacja 1.88 (`cargo check --all-targets`) nie uruchamia kodu: nie wykrywa błędów w runtime na 1.88 (zachowanie std/codegen, panika, błąd GPU na lavapipe przy kodzie skompilowanym 1.88) ani błędów linkowania celów testowych.
- Testy na 1.100.1 (`linux`) nie wykrywają niczego specyficznego dla 1.88.
- Kluczowe: `msrv.yml` nie kompiluje `rust-port/renderer` wcale. `tools/msrv-spojnosc.mjs` (linia 58) pilnuje tylko deklaracji `rust-version`, a lista `libs` w `msrv.yml` nie zawiera renderera. Jedyna kompilacja civ-renderer na 1.88 to krok msrv w `rust-renderer.yml`. Usunięcie całego joba zlikwidowałoby ten jedyny kontrakt MSRV renderera, nie tylko powtórkę testów.
- Historia (gh api, ostatnie 100 zakończonych przebiegów `rust-renderer.yml`, 98 z jobem msrv): 91 success, 7 cancelled (anulowanie przez concurrency, nie błąd), 0 failure. Krok testów msrv nigdy nie był czerwony w tym oknie. Wcześniejsze SIGSEGV w gpu (run 51294381557) dotyczyło joba `linux` na 1.100.1; msrv przeszedł w obu próbach (komentarz w workflow).
- Wniosek: powtórka runtime na 1.88 nie wykryła w tym oknie żadnego defektu, ale ma wartość jako sygnał zgodności runtime, a jej koszt to ok. 490 s na przebieg. Kontrakt kompilacji 1.88 jest natomiast nie do zastąpienia przez inne joby.

## T3. Warianty (przewidywania oznaczone jako PRZEWIDYWANE, nie zmierzone na CI)

Pomiar lokalny (toolchain 1.88.0 w sandboxie, cold `CARGO_TARGET_DIR` prywatny w worktree, `CARGO_BUILD_JOBS=2`, 4 rdzenie współdzielone z innymi tematami):
- `cargo +1.88.0 check --locked --all-targets --features gpu` w `rust-port/renderer`: real 1m13s, user 1m30s, exit 0.
- `cargo +1.88.0 test --locked --all-targets --features gpu --no-run`: real 2m31s, user 4m17s, exit 0 (po check, więc wynik orientacyjny).
- Przelicznik CI/lokalnie dla kompilacji testów: 205 / 152 ≈ 1,35. Stąd przewidywany czas check na CI ≈ 100 s.

| Wariant | Opis | Przewidywany job msrv | Oszczędność | Utrata pokrycia |
|---|---|---|---|---|
| V0 | status quo | 690–765 s (zmierzone) | 0 | brak |
| V1 (rekomendowany pierwszy krok) | `cargo test --locked --all-targets --features gpu --no-run` na 1.88, bez Mesa | ok. 230–260 s (kompilacja 205 s zmierzona na CI + checkout/toolchain) | ok. 430–500 s (ok. 65–70%) | brak kompilacji i linkowania testów 1.88; tracimy wykonanie testów na 1.88 |
| V2 | `cargo check --locked --all-targets --features gpu` na 1.88 | ok. 150–180 s (check ok. 100 s, przelicznik 1,35) | ok. 520–600 s | jak V1 plus linkowanie i codegen celów testowych na 1.88 |
| V3 | V1 + `cargo test --locked --lib --features gpu` (lavapipe zostaje) | nieizmierzone; ≥ V1 o czas Mesa (10–20 s) i testów lib (0,28 s w logu) | ok. 430–480 s | wykonanie testów integracyjnych i gpu na 1.88; lib-testy nadal na 1.88 |

Rekomendacja: V1. Zachowuje dokładnie ten sam zakres kompilacji 1.88 co dzisiaj (to samo polecenie, `--no-run`), usuwa tylko powtórkę wykonania, której w ostatnich 98 przebiegach nie było czerwonej, i zdejmuje lavapipe z tego joba. Jeśli właściciel chce mieć sygnał runtime 1.88 tanio, V3. V2 odradzam, bo gubi linkowanie celów testowych na 1.88 przy niewielkiej dodatkowej oszczędności.

Gotowy diff V1: `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230/11-wariant-V1-msrv-no-run.diff` (niezastosowany, zweryfikowany `actionlint` na pliku zmodyfikowanym i oryginale: exit 0; `git apply --check` w worktree: patrz TESTY). Uwaga: po zastosowaniu V1 nagłówkowy komentarz `rust-renderer.yml` (wzmianka o instalacji Mesa w jobach `linux` i `msrv`) zrobi się nieaktualny dla joba `msrv`; diff tego nie zmienia, żeby zostać małym.

## TESTY

- `git fetch origin rust-port-wip/civ3-claude-20261220`: OK. Dispatch odczytany z `claude-wip/d5-msrv-dubel`.
- Odczyt CI przez `gh api` / `gh run view --log`: jak w tabeli powyżej.
- `actionlint` na `rust-renderer.yml` oryginalnym i wariancie V1: exit 0 (oba).
- Lokalny 1.88.0: `check --all-targets --features gpu` exit 0; `test --no-run --all-targets --features gpu` (dokładna komenda V1) exit 0.
- `git apply --check` na diffie V1 w worktree: OK (diff pasuje do `rust-renderer.yml` na HEAD, nic nie zastosowano).
- `git diff --cached --check`: zgłasza „trailing whitespace" w dwóch liniach pliku `.diff` (linie 6 i 24). To fałszywy alarm: są to puste linie kontekstowe w formacie patcha (spacja na początku linii), a nie białe znaki w treści zmiany.
- Cargo: po bramkach usunięto `.target` w worktree.

## BLOKADY

Brak twardych blokad. Notatki:
- Nie zmierzono czasu V1/V2/V3 na CI (zakaz rerunów i pushów). Czasy są przewidywaniami z logu cold-build i przelicznika lokalnego.
- Lokalny pomiar kompilacji jest orientacyjny: 4 rdzenie współdzielone, check i test-no-run różnią się profilem, więc nie jest czystym porównaniem.
- Decyzja o zmianie zakresu CI (utrata runtime 1.88) należy do właściciela, nie do tego tematu.

## RUNDY

1/5. Ostatni werdykt: brak (pierwsza runda). Decyzja wymagana: brak w tym temacie; wybór wariantu to decyzja właściciela na osobnym temacie.

## NASTĘPNY KROK

Właściciel wybiera V0 / V1 / V3 (rekomendacja: V1). Po wyborze osobny temat z pełnym ID, allowlistą `.github/workflows/rust-renderer.yml` i zastosowaniem diffa z katalogu runu, z pomiarem CI przez kolejny przebieg wykonany przez właściciela (agenci nie robią rerunów).

Poprawka do rejestru: poz. 86 powinna wskazywać `rust-renderer.yml`, job `msrv`, krok "Tests on MSRV ..." (nie `msrv.yml`), a "501 s" to krok gpu joba `linux`, nie cały job.

DEPLOY/PUSH: NIE WYKONANO
