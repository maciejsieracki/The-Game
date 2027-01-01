STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZAS-SILNIKA-20261231
GOAL: Poz. 164: czas joba Rust engine. Rozbicie na kroki (gh api, tylko odczyt) i podział na równoległe części bez pomijania testów.
ZMIANY/COMMIT: commit w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-czas (gałąź claude-wip/d5-czas), SHA w polu commit odpowiedzi. Allowlista: .github/workflows/rust-engine.yml; rust-port/engine/tests/suite_guard.rs (strażnik, dotyka tylko fixtury i konstanty slow-jobów); tools/ci-persist-credentials.mjs (dwa wpisy TOKEN_EXCEPTIONS dla nowych jobów, bez tego guard czerwony); katalog runu. Brak zmian w gra/, tests/suites/*, Cargo.toml, README generatora. Brak push, merge, PR, deployu.

## K1: tabela czasów kroków (CI, gh api, tylko odczyt)

Przebieg A: run 53025429063 (civ3-claude-20261220, success, 2026-12-31). Przebieg B: run 53003866027 (ten sam branch, success), dla wariancji kroku wolnego.

| Krok | Linux A (min) | Windows A (min) | Uwagi |
|---|---|---|---|
| Free disk space (Linux) | 0,9 | - | sudo rm preinstalowanych SDK |
| Checkout | 0,7 | 0,8 | |
| Fetch web pin object | 0,3 | 0,4 | |
| Install Rust 1.100.1 | 0,2 | 0,2 | |
| Format check | 0,1 | 0,35 | Windows: batched |
| Test groups are up to date | 0,1 | - | tylko Linux |
| Public parity and golden vectors | 2,9 | 5,4 | |
| All engine targets (--all-targets) | 36,2 | 49,5 | B Windows: 43,9 |
| Slow engine targets | 14,1 | 17,7 | B: Linux 14,1; Windows 15,7 |
| Clippy | 1,3 | 1,7 | |
| Clippy (slow targets) | 0,05 | 0,1 | po kroku testów, deps już zbudowane |
| Benchmark profile compile | 2,8 | 4,7 | |
| Deterministic module benchmark smoke | 0,02 | 0,02 | |
| Razem job (wall) | 59,6 | 81,0 | B: Linux 57,1; Windows 73,0 |

Wnioski z K1: najdłuższe kroki to All engine targets (36-50 min) i Slow engine targets (14-18 min). Slow to ok. 24% czasu joba Linux i ok. 22% joba Windows. Krok slow w jobie nie ma cache zależności (w workflow nie ma kroku cache), więc każdy job buduje wszystko od zera.
Czasu CPU (user) gh api nie podaje. Dane CI są tylko czasem ściennym.

## K2: podział na joby (zbiór testów bez zmian)

Zmiana: kroki „Slow engine targets” i „Clippy (slow targets)” wyjęte z jobów linux i windows do nowych, równoległych jobów linux-slow i windows-slow. Komendy bez zmian (--test suite_slow --test p6_d4_relief_seeds). Warunki bez zmian względem bazy 61d616a9fb: krok Slow `if: (success() || failure()) && steps.rust.outcome == 'success'`; krok „Clippy (slow targets)” `if: success() || failure()` (w HEAD: rust-engine.yml:287 i :343; w bazie: linie 119 i 254). Nowy warunek w Clippy slow nie został wprowadzony (poprawka rundy 2, pozycja 1 z Final Control). Kroki wstępne (disk, checkout, pin, rust, na Windows autocrlf i readback) skopiowane z jobów macierzystych.

Dowód zbioru celów (skrypt scratchpad cargo-cmds.py, lista poleceń cargo z workflow):
- PRZED: 16 linii poleceń cargo test/clippy/bench, 15 unikalnych celów; PO: 16 linii, 19 celów w wejściu (ten sam multiset: True). Pliki: scratchpad/cmds-before.txt i scratchpad/cmds-after.txt.
- Każdy cel slow (suite_slow, p6_d4_relief_seeds) nadal ma test i clippy na linux i windows, tylko w jobie *-slow.
- Główny krok --all-targets nadal w linux i windows (guard: dokładnie jeden na OS).

Strażnik (tests/suite_guard.rs): stałe SLOW_JOBS = ["linux-slow","windows-slow"] dla sprawdzeń slow-celów; fixtury testów slow przepięte na nowe nazwy jobów. Liczba testów bez zmian (36 przed, 36 po). Wynik: test result ok, 36 passed, 0 failed.
Lint (tools/rust-testy-po-lint.mjs): violations=0 (jobs=34, test-steps-after-lint=10).
actionlint .github/workflows/rust-engine.yml: rc 0.
Guard persist-credentials (tools/ci-persist-credentials.mjs): 0 violation(s) (po dodaniu linux-slow i windows-slow do TOKEN_EXCEPTIONS z tym samym powodem co jobs macierzyste: pin fetch wymaga tokenu).

Oczekiwany czas ścienny (szacunek, do potwierdzenia w CI po push, zob. kryterium G8 w komentarzu windows):
- linux: 59,6 min -> ok. 45 min (glowny job bez slow). Job linux-slow: ok. 25-30 min (narzut: setup+disk+checkout+pin+rust ok. 2,5 min, build od zera 2 celów z zależnościami ok. 5-8 min, run 14,1 min, clippy slow ok. 2-4 min). Wall = max(45, 25-30) = ok. 45 min, oszczędność ok. 14 min (-24%).
- windows: 81,0 min (A) / 73,0 min (B) -> ok. 57-63 min. Job windows-slow: ok. 30-35 min. Oszczędność ok. 15-18 min (-22%).
- Limit timeout-minutes 90 zostaje (windows bez zmiany, zob. komentarz w workflow).

Koszt minut CI (szacunek):
- Linux: -14,2 min (usunięty slow) + ok. 25-30 min (nowy job z narzutem i buildem) = netto ok. +11-16 min na przebieg (stawka 1x).
- Windows: -17,8 min + ok. 30-35 min = netto ok. +12-17 min na przebieg; przy mnożniku 2x dla runnerów Windows to ok. +24-34 min równoważnych Linux.
- Razem netto ok. +35-50 min równoważnych Linux na przebieg za skrócenie wall-clock o ok. 15 min na każdym OS. Wartość ta jest szacunkiem; dokładną liczbę da dopiero pierwszy przebieg CI po push (narzut buildu od zera w nowych jobach nie był mierzony).

## Pomiar PRZED / PO (lokalnie)
- PRZED: inwentarz poleceń cargo (16 linii), guard 36 testów (kod przed zmianą), czasy CI z K1.
- PO: suite_guard 36/36 ok; tools/*.test.mjs 746/746 ok (wcześniej 4 czerwone z powodu nowych jobów, naprawione wpisem TOKEN_EXCEPTIONS); generate.py --check ok; python unittest tests/suites 14 ok; cargo fmt --all --check ok; git diff --check ok.
- Czas kompilacji suite_guard (cargo test --locked --test suite_guard, od zera, prywatny CARGO_TARGET_DIR): real 2m48s, user 6m38s. Porównania PRZED nie zrobiono (ta sama kompilacja przed zmianą nie była uruchamiana); test guard trwa 0,00 s.
- Nie uruchamiano pełnego cargo test --all-targets (godziny na 4 wspólnych rdzeniach); zbiór celów sprawdzony inwentarzem.
- Cargo: CARGO_TARGET_DIR w worktree usunięty po ostatniej bramce (.target nie istnieje).

## Zmiany w pliku (podsumowanie)
- rust-engine.yml: -2 kroki z linux i z windows, +2 joby linux-slow i windows-slow (90 min, te same env, te same kroki wstępne). Plik przechodzi actionlint.
- suite_guard.rs: SLOW_JOBS, slow_ci_runs i pętla per-cel na SLOW_JOBS; 9 fixtur przepięte na linux-slow/windows-slow; rustfmt.
- ci-persist-credentials.mjs: wpisy TOKEN_EXCEPTIONS dla linux-slow i windows-slow.

## Uwagi / ryzyka
1. Czasy nowych jobów (build od zera) są szacunkami. Plik ma komentarz o pomiarze po CI (G8), więc decyzja o limicie czasu zostaje do pomiaru.
2. Koszt minut rośnie netto (ok. +35-50 min równoważnych Linux na przebieg); zysk to wall-clock. Właściciel może to zważyć przed READY_FOR_DEPLOY.
3. Wpis w CLAUDE/README generatora (tests/suites/README.md, „Krok „Slow engine targets” w rust-engine.yml (Linux i Windows)”) pozostaje prawdziwy co do nazwy kroku; nie zmieniano generatora.
4. Commit: trailer Co-Authored-By zgodny z atrybucją sesji z harnessu (Claude Haiku 5.5); pozostałe linie wg dispatchu.

BLOKADY: brak twardych blokad. Niepotwierdzone do czasu pierwszego przebiegu CI: czas buildu nowych jobów i realny wall-clock (potrzebny push, którego ten etap nie wykonuje).
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (weryfikacja K1-K3 i zbioru celów: scratchpad cmds-before.txt vs cmds-after.txt), potem Final Control. Bez push i bez merge do czasu osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
