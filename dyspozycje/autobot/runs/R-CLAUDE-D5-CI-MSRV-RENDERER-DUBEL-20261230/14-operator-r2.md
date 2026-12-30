# 14-operator-r2 — R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230
GOAL: Ustalić z pomiarem, co daje powtórka testów MSRV 1.88 renderera, i mieć gotowy wariant skrócony do decyzji właściciela. Zakres CI nie zmieniony. Runda 2: naprawa ustaleń Final Control z 13-final-control-r1.md.
ZMIANY/COMMIT: Tylko katalog runu. Zmienione: `11-wariant-V1-msrv-no-run.diff` (trzy linie komentarza w diffie przepisane bez „not applied”; liczba linii hunka bez zmian). Nowy: `14-operator-r2.md` (ten raport). Brak zmian w `.github/`, `tools/`, `gra/`, kodzie Rust. `13-final-control-r1.md` zostaje untracked (artefakt FC, nie wchodzi do commita operatora). SHA w polu `commit`.
RUNDA: 2/5

## Odpowiedzi na ustalenia Final Control (runda 1)

1. (important) Historia joba 1.87 — NAPRAW. Pełna historia poprzednika `MSRV 1.87 build and tests (feature gpu)` z ID jobów i przyczynami: sekcja T2 niżej. Teza „nigdy nie była czerwona” była niepełna i jest wycofana.
2. Zarzut 2 (okno i data liczb) — NAPRAW. Liczby 91 success / 7 cancelled / 0 failure dotyczą 98 jobów `MSRV 1.88` w 100 najnowszych zakończonych przebiegach `rust-renderer.yml` (gh api, `actions/workflows/rust-renderer.yml/runs?per_page=100&status=completed`): najnowszy przebieg utworzony 2026-12-30T17:00:11Z, najstarszy w oknie 2026-12-24T13:47:46Z, odczyt 2026-12-30 ok. 17:32Z. Liczb 93/7/100 nie używam.
3. Zarzuty 4 i 6 — DO DECYZJI CZŁOWIEKA. Zostają otwarte, opisane w sekcji „Decyzje właściciela”. Operator ich nie rozstrzyga.
4. Zarzut 5 (`git diff --check`) — ODDAL zaakceptowany. Literalne T4 nie jest spełnione dla pliku `.diff`: linie 6 i 24 to puste linie kontekstowe unified diff. Zastosowanie diffa do kopii pliku z fc3ddfba nie daje żadnej linii z końcowymi spacjami w wyniku.
5. Zarzut 1 (numery linii) — NAPRAW zaakceptowany i ponownie sprawdzony na HEAD 7b5332d: `rust-renderer.yml:128` nazwa kroku linux, `:132` `cargo test` linux, `:139` nazwa joba `MSRV 1.88 …`, `:163` nazwa kroku msrv, `:166` `cargo test` msrv.
6. Poprawki do dispatchu — NAPRAW. Krok jest w `rust-renderer.yml` (job `msrv`), nie w `msrv.yml` (`msrv.yml:45` odsyła tam). Czasy wall time joba z czterech zielonych przebiegów (gh api, jobs; kroków nie mierzono w tej rundzie): msrv 1.88 811–1078 s (52782181469 811 s; 52791791103 832 s; 52797489958 846 s; 52793606651 1078 s); linux („Format, clippy and tests (no GPU)”) 692–922 s (52782181469 712 s; 52791791103 922 s; 52797489958 692 s; 52793606651 720 s). Liczby dispatchu „ok. 700 s” i „ok. 501 s” nie są czasem joba. Czasy kroków z tabeli rundy 1 (6 przebiegów, gh api) zostają jako są.

## T1. Który krok (bez zmian względem rundy 1, potwierdzone)

Krok powtarzający testy na 1.88 to krok `Tests on MSRV with the committed lock (gpu on lavapipe, serial; SKIPPED or crash fails)` w jobie `msrv` pliku `.github/workflows/rust-renderer.yml`. Uruchamia `cargo test --locked --all-targets --features gpu --no-fail-fast -- --test-threads=1` z lavapipe. Analogiczny krok linux (1.100.1) to `Tests (feature gpu, on lavapipe, serial; …)`. `msrv.yml` nie uruchamia testów; ma tylko `cargo check`.

## T2. Co powtórka wykrywa i historia CI (poprawiona)

Źródło: gh api, tylko odczyt, bez rerunów. Pełna lista zakończonych przebiegów `rust-renderer.yml`: 478 (wszystkie strony), joby pobrane dla każdego przebiegu. Surowe dane w `/tmp/claude-0/s/978716030049/scratchpad/msrv-dubel-r2/` (`runs.tsv`, `jobs.tsv`, `f187.tsv`, `classify187.txt`, katalogi `logs187/` i `linux187/`).

### Job 1.88 (`MSRV 1.88 build and tests (feature gpu)`)
- 126 przebiegów z tym jobem, pierwszy start joba 2026-12-24T00:29:29Z.
- Wynik: 119 success, 7 cancelled, 0 failure. Czerwonego joba 1.88 nie było w żadnym przebiegu.
- Okno 100 najnowszych zakończonych przebiegów (zob. zarzut 2): 91 success, 7 cancelled, 0 failure (98 jobów).

### Job poprzednik 1.87 (`MSRV 1.87 build and tests (feature gpu)`)
- 294 joby, starty od 2026-10-21T19:53:24Z do 2026-12-24T16:00:22Z: 209 success, 79 failure, 6 cancelled.
- Pierwszy failure: 2026-11-15T21:25:22Z, job 132963610475 (run 43763595345). Ostatni failure: 2026-12-23T03:24:15Z, job 158264769902 (run 51237238197).
- 79 czerwonych przebiegów, każdy z innym run ID. Zawodzi krok `cargo test --locked …` (nazwa „Tests on MSRV …”).

Przyczyny z logów (odczyt logów, bez rerunów). Każdy job 1.87 w tabeli ma w tym samym przebiegu job linux 1.100.1 „Format, clippy and tests (no GPU)”:

| Przyczyna | Jobów 1.87 | Daty startu | Przykładowe job ID (run ID) | Ten sam błąd w linux w tym samym przebiegu |
|---|---|---|---|---|
| A. `Cargo.lock` nieaktualny przy `--locked`: „the lock file … needs to be updated but --locked was passed” | 67 | 2026-11-15 – 2026-11-26 | 132963610475 (43763595345); 135332498119 (44456444576); 139150551137 (45598419670) | 64 z 67. W 3 przebiegach (44456444576, 44686876685, 45598419670) linux padł wcześniej, na kroku `cargo fmt --check` (różnice formatowania), więc błąd lock nie był widoczny w linux |
| B. Błąd testu `tests/cities_sync_stat_chips.rs:34`: „cities[]: Error(\"missing field `name`\")”, 11 testów padło | 8 | 2026-12-21 | 156941974622 (50849353783); 156942013401 (50849363609); 156953891750 (50852777633); 156968231106 (50856930108); 156968260994 (50856938511); 156976361109 (50859238672); 156976404073 (50859252003); 157013710608 (50869897890) | 8 z 8: linux 1.100.1 też padł na tych samych 11 testach |
| C. Błąd kompilacji celów testowych E0063: „missing field `sort_center` in initializer of `MeshBatch`” | 4 | 2026-12-23 | 158264769902 (51237238197); 158264448768 (51237151208); 158241817048 (51230284889); 158249479645 | 4 z 4 wg wzorca błędu; w logu sprawdzono dwa przebiegi (51237151208, 51230284889): linux ma ten sam błąd |

Suma 67 + 8 + 4 = 79. Zgodność po wzorcu błędu w jobie linux: 76 z 79 przebiegów; trzy pozostałe to przypadki A opisane w tabeli.

Wnioski z T2:
- Żadna z 79 czerwonych przyczyn 1.87 nie była wykrywana wyłącznie przez krok MSRV. Przyczyny A i B są defektami stanu repo (lock) i kodu (testy), które padły też na 1.100.1. Przyczyna C to błąd kompilacji w kodzie, który na 1.100.1 też się nie kompiluje.
- Przy A: lock jest sprawdzany przez `--locked` w kompilacji. Ta kontrola zostaje w V1 (`cargo test --locked --all-targets --features gpu --no-run`).
- Przy C: kompilacja wszystkich celów testowych na 1.88 zostaje w V1 (`--all-targets`, `--no-run`).
- Przy B: wykonanie testów na 1.100.1 (job linux, ten sam zestaw testów z lavapipe) wykrywa defekt bez MSRV.

## Ponowne sprawdzenie twierdzenia „bez utraty pokrycia” (V1)

Runda 1 napisała, że V1 „usuwa tylko powtórkę wykonania, której w ostatnich 98 przebiegach nie było czerwonej”. To było niedokładne, bo w pełnej historii predecesora 1.87 krok wykonania testów był czerwony 79 razy. Po sprawdzeniu historii:
- Wszystkie 79 przyczyn jest wykrywanych przez V1 albo przez job linux 1.100.1 (A: `--locked` na 1.88; C: kompilacja celów testowych na 1.88; B: wykonanie testów na 1.100.1).
- Co V1 realnie traci: sygnał wykonania testów na 1.88, czyli wykrycie defektu, który występuje tylko przy 1.88 w runtime. Historia 1.87 nie zawiera takiego przypadku (każde czerwone wykonanie miało też czerwony linux), a 1.88 ma 0 czerwonych jobów w 126 przebiegach.
- Poprawne sformułowanie: V1 nie traci wykrywania defektów widocznych w historii CI (79 z 79 przyczyn pokryte przez kompilację 1.88 albo przez linux 1.100.1). Traci wyłącznie hipotetyczny sygnał runtime specyficzny dla 1.88, którego historia nie pokazuje. Ta teza nie zmienia rekomendacji V1 z rundy 1, ale zastępuje sformułowanie „brak utraty pokrycia” w tabeli: kolumna „utrata pokrycia” wymaga tego doprecyzowania.

## T3. Warianty (bez zmian w rekomendacji)

Warianty V0, V1, V2, V3 i przewidywane czasy z rundy 1 zostają bez zmian. Czasy V1–V3 są przewidywaniami (PRZEWIDYWANE), nie pomiarem CI. Rekomendacja: V1, z doprecyzowaniem utraty pokrycia z sekcji powyżej. Wariant V1 w diffie zmieniony tylko w komentarzu (patrz niżej).

Zmiana w `11-wariant-V1-msrv-no-run.diff`: trzy linie komentarza nad nowym krokiem przepisane z „Variant V1 … not applied” na opis bez tego sformułowania (liczba linii bez zmian, hunk `@@ -156,18 +156,11 @@` bez zmian).

## T4 i testy po zmianie diffa

- `patch -p1 --dry-run` na kopii `rust-renderer.yml` z fc3ddfba: OK. `patch -p1` na tej kopii: OK.
- YAML wyniku (python yaml `safe_load`): OK.
- `actionlint` na wyniku: exit 0.
- W wyniku: krok Mesa w jobie msrv usunięty; kroki Mesa w jobach linux i web-compare zostają (zgodnie z zakresem V1).
- `node --test tools/msrv-spojnosc.test.mjs` w worktree: 24 pass, 0 fail.
- `git diff --check` na pliku `.diff`: nadal dwie puste linie kontekstowe (linie 6 i 24), patrz zarzut 4 (ODDAL).
- Zmiany poza katalogiem runu: brak. Cargo nie uruchamiano w tej rundzie (zmiana tylko w dokumentacji i diffie); nic do usunięcia z `.target`.

## Decyzje właściciela (DO DECYZJI CZŁOWIEKA, bez rozstrzygania przez operatora)

1. Nazwa joba `MSRV 1.88 build and tests (feature gpu)` (`.github/workflows/rust-renderer.yml:139`) po V1 jest myląca, bo job nie uruchamia testów. Test `tools/msrv-spojnosc.test.mjs:52` używa tej nazwy tylko w syntetycznym fixturze `makeFixture` (nie w odczycie prawdziwego pliku), więc 24/24 zostaje. Detekcja joba `tools/msrv-spojnosc.mjs:108` (`/\bMSRV\b/`) działa dalej. Do decyzji: zmienić nazwę (np. „MSRV 1.88 compile (feature gpu, no run)”) czy nie.
2. Komentarze `rust-renderer.yml:43–50` (msrv instaluje Mesa i uruchamia gpu na lavapipe) oraz `:54–61` (msrv przeszedł na lavapipe w dwóch próbach) są po V1 nieaktualne dla joba msrv. Diff ich nie zmienia, żeby zostać małym. Do decyzji: aktualizacja w osobnym temacie.
3. Wybór wariantu: V0, V1 albo V3 (rekomendacja: V1, z doprecyzowaniem z sekcji o utracie pokrycia). Po wyborze osobny temat z allowlistą `.github/workflows/rust-renderer.yml` i zastosowaniem diffa z katalogu runu. Pomiar CI wykonuje właściciel kolejnym przebiegiem (agenci nie robią rerunów).

Poprawka do rejestru (poz. 86), bez zmian względem rundy 1: wskazuje `rust-renderer.yml`, job `msrv`, krok „Tests on MSRV …”; liczby 501 s i 700 s nie są czasami joba (patrz zarzut 6).

## BLOKADY

Brak twardych blokad. Notatki:
- Czasy V1–V3 są przewidywaniami, nie pomiarem CI.
- Czasy kroków (nie joba) w tej rundzie nie były mierzone ponownie; tabela rundy 1 zostaje.
- `13-final-control-r1.md` pozostaje untracked w worktree (nie jest częścią commita operatora).

## RUNDY

2/5. Ostatni werdykt: FC runda 1 — FAIL (ustalenie 1: historia 1.87; poprawka wykonana w tej rundzie). Decyzja wymagana: tak, trzy punkty z sekcji „Decyzje właściciela”; nie blokują zamknięcia T2/T3, ale są poza zakresem operatora.

## NASTĘPNY KROK

Final Control (runda 2) sprawdza: ustalenie 1 (historia 1.87 z ID i przyczynami), zarzut 2 (okno i data w tekście), zarzut 5 (ODDAL), zarzut 6 (poprawki dispatchu) i ponowne sprawdzenie utraty pokrycia V1. Decyzje właściciela pozostają otwarte. Po FC: bramka Evaluatora i integracji dotyczy wyłącznie orkiestratora, nie tego tematu.

DEPLOY/PUSH: NIE WYKONANO
