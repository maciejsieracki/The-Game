# 10-operator-r1 — R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230
GOAL: Job `msrv` w `.github/workflows/rust-renderer.yml` kompiluje i linkuje testy renderera na 1.88 (`cargo test --no-run`), bez Mesa i bez wykonania; nazwa joba i komentarze mówią prawdę; decyzja zapisana (wariant V1 z DUBEL).
ZMIANY/COMMIT: Allowlista zachowana. Zmienione: `.github/workflows/rust-renderer.yml` (job msrv: krok testów zastąpiony krokiem kompilacji `cargo test --locked --all-targets --features gpu --no-run`, usunięty krok Mesa lavapipe tylko z tego joba, nowa nazwa joba, komentarze); `tools/bramki-przed-push.map.json` (opis rozbieżności dla rust-renderer.yml); `tools/msrv-spojnosc.test.mjs` (nowy test strażnika kompilacji testów na 1.88; import `readFileSync`). Nowe w katalogu runu: `10-operator-r1.md` (ten raport), `wpis-REJESTR-RUST.md` (gotowy wpis decyzji dla orkiestratora, X3). Nie tworzono `REJESTR-RUST.md` na tej gałęzi. Commit w worktree tematu, SHA w polu `commit` odpowiedzi. Bez zmian w `gra/`, `src-tauri/`, kodzie Rust.
RUNDA: 1/10

## Dispatch i wejście

- `git fetch origin rust-port-wip/civ3-claude-20261220` OK; dispatch odczytany z `claude-wip/d5-msrv-no-run`.
- Baza: `c74ee2b751` jest przodkiem HEAD tematu (`c7319bb5d9`).
- Wariant V1 odczytany z pomiaru DUBEL (`origin/rust-port-wip/claude-d5-msrv-dubel-fc`, katalog `R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230`, rundy 1–2, Final Control r2 PASS-WITH-NOTES). Diff `11-wariant-V1-msrv-no-run.diff` zastosowany ręcznie, z korektą opisaną niżej.
- Krok do zmiany to job `msrv` w `rust-renderer.yml` (linia 161 po zmianie), nie `msrv.yml` (ten ma tylko `cargo check`). Zgodne z ustaleniami DUBEL.

## Pomiar PRZED (CI, z DUBEL; nie powtarzany, bo rerun jest zakazany)

| Pomiar | Wartość |
|---|---|
| Job msrv, wall (6 zielonych przebiegów, DUBEL r1) | 583–763 s, krok testów msrv 479–715 s |
| Job msrv, wall (4 zielone przebiegi, DUBEL r2) | 811–1078 s |
| Krok gpu joba linux (1.100.1), 6 przebiegów | 456–636 s |
| Kompilacja celów testowych na 1.88 na CI (log 51670077299) | ok. 205 s |

## Zmiany (diff)

- Job `msrv`:
  - nazwa: `MSRV 1.88 build and tests (feature gpu)` → `MSRV 1.88 compile of test targets (feature gpu, no run)` (zawiera „MSRV”, więc detekcja w `msrv-spojnosc` działa);
  - usunięty krok `Install Mesa lavapipe`;
  - krok `Tests on MSRV ...` (`cargo test ... -- --test-threads=1`, guard SKIPPED) zastąpiony krokiem `Compile tests on MSRV with the committed lock (all targets, feature gpu, not run)`: `cargo test --locked --all-targets --features gpu --no-run`;
  - komentarz nad jobem o limicie czasu zaktualizowany; limit 25 min zostaje (nie obniżano bez pomiaru CI nowego joba).
- Nagłówkowy komentarz pliku (linie 43–46): Mesa dotyczy tylko joba `linux`, z odesłaniem do tego tematu.
- Korekta względem DUBEL diff: nagłówek komentarza i komentarz kroku są dłuższe, bo X2 wymaga, by komentarze mówiły prawdę. Logika kroku identyczna z diffem V1.
- `tools/bramki-przed-push.map.json`: opis rozbieżności „cargo test --locked --all-targets --features gpu” (rust-renderer.yml) mówi teraz, że job msrv tylko kompiluje. Dotychczasowy opis wymieniał job msrv jako uruchamiający testy.
- Strażnik (X4, „strażnik lub test czerwieni, gdy ktoś usunie kompilację testów na 1.88”): test `rust-renderer.yml: msrv job compiles the test targets on 1.88, no run, no lavapipe` w `tools/msrv-spojnosc.test.mjs`. Czyta prawdziwy plik workflow; wymaga dokładnie jednej linii `run: cargo test --locked --all-targets --features gpu --no-run` w jobie msrv, zakazuje `--no-fail-fast`, `--test-threads` i `mesa-vulkan-drivers` w tym jobie, i wymaga nazwy `MSRV 1.88…`. Test jest w gate `msrv-spojnosc` (`tools/bramki-przed-push.map.json`, wzorzec `.github/workflows/**`), więc uruchamia się przy zmianie workflow.

## Wpis decyzji (X3)

`wpis-REJESTR-RUST.md` w katalogu runu: sekcja `## 2026-12-30 — …` z pozycją `- **R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230 (SHA: …):**` w stylu sekcji decyzji rejestru (kto, co, co tracimy, pomiar). Wklejenie do `dyspozycje/rust-port/REJESTR-RUST.md` należy do orkiestratora (miejsce wskazuje orkiestrator; plik nie istnieje na tej gałęzi).

## TESTY

| Bramka | Polecenie | Wynik |
|---|---|---|
| actionlint | `actionlint .github/workflows/rust-renderer.yml` | rc=0 |
| msrv-spojnosc (strażnik toolchainów) | `node tools/msrv-spojnosc.mjs` | rc=0: 8 crate'ów, 13 workflow, 20 pinów (4 MSRV 1.88, 16 CI 1.100.1) |
| rust-testy-po-lint (strażnik kroków po lincie) | `node tools/rust-testy-po-lint.mjs` | rc=0: jobs=29, test-steps-after-lint=10, violations=0 |
| web-compare high (lista kroku) | `node tools/check-web-compare-high.mjs` | rc=0 |
| web-compare podsumowanie | `node tools/web-compare-podsumowanie.mjs` | rc=0 |
| msrv-spojnosc testy | `node --test tools/msrv-spojnosc.test.mjs` | 25/25 pass (w tym nowy test) |
| wszystkie testy narzędzi | `node --test` każdego `tools/*.test.mjs` i `tools/i18n/*.test.mjs` (15 plików) | 15/15 rc=0 |
| KOD-EN z bazą | `node tools/i18n/check-new-code-en.mjs --mode error --base c74ee2b7516da3f3709e32ef55cba214d08655ef` | rc=0, 0 trafień, 0 ostrzeżeń |
| whitespace | `git diff --check` | rc=0 |
| Rust 1.88 (lokalnie, PO) | `cargo +1.88.0 test --locked --all-targets --features gpu --no-run` w `rust-port/renderer`, CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_BUILD_JOBS=2 | rc=0, real 2m38s, user 4m24s, 128 binarek, 0 ostrzeżeń |

Cargo: katalog `.target` w worktree usunięty po bramce (dysk wspólny).

Reguła przeciw samooszukiwaniu: `--no-run` nie uruchamia testów. Ten temat nie twierdzi, że testy na 1.88 przechodzą; twierdzi tylko, że cele testowe kompilują się i linkują na 1.88.

Pomiar PO w CI (X5): nie wykonano w tym temacie. Nowy job nie ma jeszcze przebiegu CI; pomiar robi dział po wypchnięciu. Przewidywany czas joba ok. 230–260 s (kompilacja 205 s zmierzona na CI w DUBEL, plus checkout i toolchain).

## BLOKADY

- Brak twardych blokad.
- Nie zmierzono czasu CI po zmianie (zakaz pushu i rerunów przez agentów; X5 po wypchnięciu przez dział).
- Decyzja zakresu CI (utrata runtime 1.88) zapisana jako decyzja orkiestratora z pozycją rejestru; wpis do rejestru wkleja orkiestrator.
- Poza tym tematem, do decyzji właściciela: nazwa i komentarze `msrv` są już zgodne, ale wpis poz. 86 w rejestrze (`msrv.yml`, „ok. 700 s”, „ok. 501 s”) wymaga poprawy przez orkiestratora.

## RUNDY

1/10. Ostatni werdykt: brak (pierwsza runda). Decyzja wymagana: brak; przejście do Evaluatora.

## NASTĘPNY KROK

Evaluator r1: sprawdzić diff z bazą `c74ee2b751` (allowlista, komentarze, test strażnika, wpis X3). Potem Final Control. Integracja i push wyłącznie po READY_FOR_DEPLOY i osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
