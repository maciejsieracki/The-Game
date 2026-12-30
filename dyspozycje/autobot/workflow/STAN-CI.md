# Stan CI portu Rust (gałąź rust-port-wip/civ3-claude-20261220)

Temat: R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224; odświeżenie: R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230. Dokument ma jeden cel: liczby pochodzą z odczytanych przebiegów GitHub Actions, a nie z pamięci ani szacunków.

## Jak odświeżyć (K5)

```
node tools/ci-raport.mjs rust-port-wip/civ3-claude-20261220 --runs 337
```

Polecenie czyta wyłącznie przez `gh api` (tylko odczyt). Pomiar z 2026-12-24 (Operator, runda 1, jeden odczyt, zapisany w `runs/R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224/10-operator-r1.md`, linia 22): 3 min 42,7 s dla 337 przebiegów, przy tym samym poleceniu. Czas zależy od obciążenia, bo cztery rdzenie są współdzielone z innymi tematami. Bez `--runs` czyta 100 ostatnich. Testy narzędzia: `node --test tools/ci-raport.test.mjs` (bez sieci, na zapisanych odpowiedziach w `tools/ci-raport-fixtures/`).

Wynik zapisany przy tym odczycie: `dyspozycje/autobot/runs/R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224/ci-raport-wynik-337.md`.

## Jak czytać liczby

- Odczyt tabel (a) i (c): 2026-12-30T18:11:22.076Z (UTC), repo `maciejsieracki/The-Game`, gałąź `rust-port-wip/civ3-claude-20261220`, polecenie `node tools/ci-raport.mjs rust-port-wip/civ3-claude-20261220 --runs 337`. Wynik zapisany w `runs/R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230/` (tylko raport tematu; wynik narzędzia nie jest dołączony do repo).
- Odczyt kosztu (d) i liczba anulowanych od 2026-12-24T05:43:08Z: 2026-12-30T18:53:58Z, jeden zapisany zbiór (lista 817 przebiegów gałęzi + joby zbioru 280 przebiegów); patrz (d).
- Próba (odczyt tabel): 337 przebiegów (`--runs 337` = 337 najnowszych w chwili 2026-12-30T18:11:22Z), od 2026-12-24T15:07:11Z do 2026-12-30T18:11:08Z. Zakończone: 336. W toku, pominięte: 1. Rozbieżność 337 vs 342: `gh api` z filtrem `created` 2026-12-24T15:07:11Z..2026-12-30T18:11:08Z zwraca `total_count` 342. Powód (arytmetyka po pełnej liście gałęzi, odczyt kontrolny 2026-12-30): 335 przebiegów ściśle po 15:07:11Z plus 7 przebiegów o tej samej sekundzie 15:07:11Z (4 anulowane, 3 zielone). Narzędzie bierze 337 najnowszych, więc do próby weszło 2 z tych 7 (kolejność ex aequo nie jest ustalona), a 5 zostało poza cięciem. Żaden przebieg nie powstał w przedziale 18:11:08Z–18:11:22Z, więc cięcie nie zmienia się w czasie odczytu.
- Wyniki zakończonych przebiegów: zielone 266, czerwone 10, anulowane 60, inne 0.
- Poprzedni odczyt (2026-12-24T05:43:08Z) miał inne okno: 337 przebiegów od 2026-12-20T09:40:49Z, zielone 170, czerwone 112, anulowane 54. Okna NIE przylegają: między nimi jest luka (created ściśle między 2026-12-24T06:12:13Z a 2026-12-24T15:07:11Z; 116 przebiegów: 93 zielone, 21 anulowane, 2 czerwone; odczyt `gh api`, pełna lista gałęzi). Opis luki i jej czerwonych przebiegów jest w punkcie (c). Różnice liczb wynikają z przesunięcia okna i z tej luki, nie tylko ze zmiany stanu CI.
- Z tabeli (a) usunięto 6 wierszy z nazwami sprzed zmiany workflow (`code-language` warn mode; `Rust lint (fmt + clippy: view-model, client, src-tauri; straznik pokrycia)`), które nie są już nazwami jobów na gałęzi. Ich przebiegi nie są przedstawione w (a) osobno.
- Reguły liczenia bez zmian: czas joba tylko z jobów zakończonych sukcesem lub porażką; przebieg w toku pominięty; kolumna „Przebiegi” to liczba przebiegów z danym jobem, a kolumny zielone/czerwone/anulowane liczą joby; brak danych jest napisany słowami, nie zerem.
- `diag-apt.yml`, `diag-newgame.yml` i `z1-native-tauri.yml` nie ma na gałęzi: w `.github/workflows` nie ma ich w commicie 8c6711dc45 (13 plików) ani w origin tip abef54c152, a żaden z 817 przebiegów gałęzi w odczycie 2026-12-30 nie ma ich nazwy workflow. Workflow są zarejestrowane w repo (`gh api actions/workflows`, stan active: ID 466290295, 465788176, 438711039), więc to nie jest błąd listy; brak wiersza w tabeli (a) wynika z braku przebiegów na gałęzi.
- Przebiegi z ostatnich minut (po 18:11:08Z, poza próbą tabeli (a)) są w punkcie (a1) (zielone, z numerami i czasami jobów) oraz w punkcie (c) (czerwony 52810260896).
- Przebieg w toku w chwili odczytu tabel (a)/(c) to `tools-testy` 52810139383 (created 18:11:08Z); w tabelach jest pominięty. Liczby w tabelach (a), (c) i „Jak czytać” są migawką z 18:11:22Z i nie zostały przeliczone.

## (a) Tabela stanu (wynik narzędzia, odczyt 2026-12-30T18:11:22Z)

| Workflow | Job | Przebiegi | Zielone | Czerwone | Anulowane | Mediana czasu joba | Rozrzut min–maks | Najdłuższy krok (mediana) | Ostatni przebieg (id runu) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| actionlint (składnia workflow) | actionlint (wszystkie .github/workflows) | 21 | 19 | 0 | 2 | 0:47 | 0:20–0:59 | Checkout (0:37) | run 52791791132 (nr 194 w workflow, e1ca97523) |
| Bridge contract (engine test, Tauri shell probe, frontend contract) | bridge contract (handler list, engine test, Tauri shell probe) | 33 | 22 | 4 | 7 | 12:04 | 0:53–16:40 | Bridge contract (node tests/bridge_contract.cjs) (10:38) | run 52789702378 (nr 198 w workflow, aebcc5908) |
| Cargo --locked guard (workflows + lockfiles) | Every resolving cargo command uses --locked; lockfiles are current | 22 | 20 | 0 | 2 | 0:58 | 0:29–1:09 | Checkout (0:39) | run 52791791042 (nr 192 w workflow, e1ca97523) |
| Code language (new lines in English, blocking) | Lint added lines for Polish letters (blocking) | 38 | 38 | 0 | 0 | 2:03 | 1:28–3:33 | Run actions/checkout@v4 (1:43) | run 52791791024 (nr 238 w workflow, e1ca97523) |
| Frontend v2 (typecheck + harness mapy 168x120 w Chromium) | Typecheck i harness:mapa-duza | 32 | 23 | 5 | 4 | 8:50 | 6:37–10:16 | Testy frontend-v2 (node --test, wszystkie *.test.mjs) (2:49) | run 52791791030 (nr 288 w workflow, e1ca97523) |
| MSRV 1.88 (declaration guard, engine, src-tauri, client, view-model, i18n) | civ-desktop on MSRV 1.88 (default features and gpu3d) | 35 | 29 | 0 | 6 | 3:28 | 2:28–3:59 | Check default features (1:50) | run 52791791061 (nr 156 w workflow, e1ca97523) |
| MSRV 1.88 (declaration guard, engine, src-tauri, client, view-model, i18n) | civ-engine on MSRV 1.88 (library and bridge contract target) | 35 | 29 | 0 | 6 | 1:44 | 1:18–2:25 | Check library (0:48) | run 52791791061 (nr 156 w workflow, e1ca97523) |
| MSRV 1.88 (declaration guard, engine, src-tauri, client, view-model, i18n) | Declaration guard (rust-version and toolchain pins) | 35 | 29 | 0 | 6 | 0:45 | 0:17–0:54 | Checkout (0:38) | run 52791791061 (nr 156 w workflow, e1ca97523) |
| MSRV 1.88 (declaration guard, engine, src-tauri, client, view-model, i18n) | MSRV 1.88 check (rust-port/client) | 35 | 29 | 0 | 6 | 1:12 | 0:49–1:43 | Checkout (0:36) | run 52791791061 (nr 156 w workflow, e1ca97523) |
| MSRV 1.88 (declaration guard, engine, src-tauri, client, view-model, i18n) | MSRV 1.88 check (rust-port/i18n) | 35 | 27 | 0 | 8 | 0:52 | 0:28–1:03 | Checkout (0:37) | run 52791791061 (nr 156 w workflow, e1ca97523) |
| MSRV 1.88 (declaration guard, engine, src-tauri, client, view-model, i18n) | MSRV 1.88 check (rust-port/renderer/tools/web_compare/engine_inputs) | 35 | 28 | 0 | 7 | 1:17 | 0:50–1:32 | Checkout (0:35) | run 52791791061 (nr 156 w workflow, e1ca97523) |
| MSRV 1.88 (declaration guard, engine, src-tauri, client, view-model, i18n) | MSRV 1.88 check (rust-port/view-model) | 35 | 28 | 0 | 7 | 0:56 | 0:28–1:04 | Checkout (0:37) | run 52791791061 (nr 156 w workflow, e1ca97523) |
| Rust engine (Linux + Windows parity) | civ-i18n (fmt, test, clippy) | 15 | 14 | 0 | 1 | 0:56 | 0:29–1:01 | Checkout (0:38) | run 52791791033 (nr 1132 w workflow, e1ca97523) |
| Rust engine (Linux + Windows parity) | Guard - test steps after a lint step still run | 9 | 9 | 0 | 0 | 0:44 | 0:18–0:48 | Checkout (0:38) | run 52791791033 (nr 1132 w workflow, e1ca97523) |
| Rust engine (Linux + Windows parity) | Native Windows parity, tests, clippy and benchmarks | 15 | 12 | 0 | 3 | 54:54 | 39:56–68:53 | All engine targets (43:10) | run 52791791033 (nr 1132 w workflow, e1ca97523) |
| Rust engine (Linux + Windows parity) | Public parity, tests, clippy and benchmarks | 15 | 12 | 0 | 3 | 38:44 | 31:46–55:11 | All engine targets (30:28) | run 52791791033 (nr 1132 w workflow, e1ca97523) |
| Rust lint (fmt, clippy, tests: view-model, client, src-tauri; straznik pokrycia) | civ-client (fmt, clippy) | 19 | 17 | 0 | 2 | 1:24 | 0:50–1:43 | Checkout (0:37) | run 52791791008 (nr 233 w workflow, e1ca97523) |
| Rust lint (fmt, clippy, tests: view-model, client, src-tauri; straznik pokrycia) | civ-client tests (cargo test --all-targets) | 19 | 16 | 0 | 3 | 12:27 | 8:17–14:22 | Tests (all targets) (11:45) | run 52791791008 (nr 233 w workflow, e1ca97523) |
| Rust lint (fmt, clippy, tests: view-model, client, src-tauri; straznik pokrycia) | civ-desktop (fmt, clippy; cechy domyslne i gpu3d) | 19 | 18 | 0 | 1 | 3:27 | 2:36–3:45 | Clippy (cechy domyslne) (1:37) | run 52791791008 (nr 233 w workflow, e1ca97523) |
| Rust lint (fmt, clippy, tests: view-model, client, src-tauri; straznik pokrycia) | civ-view-model (fmt, clippy) | 19 | 18 | 0 | 1 | 0:52 | 0:29–1:04 | Checkout (0:35) | run 52791791008 (nr 233 w workflow, e1ca97523) |
| Rust lint (fmt, clippy, tests: view-model, client, src-tauri; straznik pokrycia) | civ-view-model tests (cargo test --all-targets) | 19 | 18 | 0 | 1 | 0:56 | 0:29–1:14 | Checkout (0:35) | run 52791791008 (nr 233 w workflow, e1ca97523) |
| Rust lint (fmt, clippy, tests: view-model, client, src-tauri; straznik pokrycia) | Straznik pokrycia fmt/clippy (node --test) | 19 | 17 | 0 | 2 | 0:42 | 0:17–0:50 | Checkout (0:38) | run 52791791008 (nr 233 w workflow, e1ca97523) |
| Rust lint (fmt, clippy, tests: view-model, client, src-tauri; straznik pokrycia) | web-compare-engine-inputs (fmt, clippy) | 19 | 18 | 0 | 1 | 1:13 | 0:48–1:32 | Clippy (0:28) | run 52791791008 (nr 233 w workflow, e1ca97523) |
| Rust renderer (scaffold, CPU + GPU feature build) | Format, clippy and tests (no GPU) | 20 | 16 | 2 | 2 | 16:11 | 1:45–18:22 | Tests (feature gpu, on lavapipe, serial; SKIPPED without adapter fails) (10:01) | run 52791791103 (nr 475 w workflow, e1ca97523) |
| Rust renderer (scaffold, CPU + GPU feature build) | Guard - test steps after a lint step still run | 13 | 13 | 0 | 0 | 0:42 | 0:17–0:51 | Checkout (0:37) | run 52791791103 (nr 475 w workflow, e1ca97523) |
| Rust renderer (scaffold, CPU + GPU feature build) | MSRV 1.88 build and tests (feature gpu) | 20 | 17 | 0 | 3 | 14:26 | 9:45–18:58 | Tests on MSRV with the committed lock (gpu on lavapipe, serial; SKIPPED or crash fails) (13:27) | run 52791791103 (nr 475 w workflow, e1ca97523) |
| Rust renderer (scaffold, CPU + GPU feature build) | Web vs Rust screenshot comparison (lavapipe + Chromium) | 20 | 17 | 0 | 3 | 12:35 | 9:39–23:00 | Web compare at quality high (MSAA, llvmpipe reference, 61 scenes) (5:22) | run 52791791103 (nr 475 w workflow, e1ca97523) |
| Tauri gpu3d tests (Mesa lavapipe, REQUIRE_GPU=1) | gpu3d tests on lavapipe (serial, no skip) | 34 | 23 | 0 | 11 | 19:41 | 13:04–29:35 | Tests (feature gpu3d, serial, REQUIRE_GPU=1) (18:24) | run 52789702341 (nr 225 w workflow, aebcc5908) |
| Tauri Windows cargo check (--locked, default and gpu3d) | cargo check --locked on Windows (default and gpu3d) | 27 | 25 | 0 | 2 | 4:18 | 3:09–5:20 | cargo check --locked (default features) (2:23) | run 52791791145 (nr 199 w workflow, e1ca97523) |
| Tauri Windows cargo check (--locked, default and gpu3d) | Shared direct dependency versions match across lockfiles | 27 | 26 | 0 | 1 | 0:42 | 0:19–0:52 | Checkout (0:37) | run 52791791145 (nr 199 w workflow, e1ca97523) |
| Tools tests (node --test, every tools/**/*.test.mjs) | Tools tests (node --test, every tools/**/*.test.mjs) | 19 | 11 | 0 | 8 | 1:09 | 1:05–1:27 | Run actions/checkout@v4 (0:41) | run 52809857683 (nr 28 w workflow, ede6ee32f) |

### (a1) Czasy jobów z 3 ostatnich zielonych przebiegów na gałęzi (Y1)

Źródło: `gh api` (tylko odczyt), `actions/workflows/<id>/runs?branch=…&status=success&per_page=3`, potem `actions/runs/<id>/jobs`. Czas = `completed_at` − `started_at` joba, w formacie m:ss. Zapytanie `per_page=3` zwraca 3 najnowsze zielone przebiegi w chwili odczytu, więc partia przebiegów z tej samej sekundy 2026-12-30T18:11:50Z (created 18:11:50Z) jest nowsza niż próba tabeli (a) i w niej jej nie ma. Dopisano z czasami jobów (odczyt metadanych i jobów `gh api`, 2026-12-30): zielone nr 207 (52810260946), 298 (52810260870), 166 (52810260885), 242 (52810260764), 235 (52810260779) oraz już wymienione nr 202, 200, 251, 31; czerwony nr 484 (52810260896) jest w punkcie (c). Przeliczenie: wiersze tabeli (a1) przed dopisaniem zawierały 36 różnych przebiegów (id) i 93 pary przebieg×job; po dopisaniu 5 przebiegów i 17 jobów: 41 przebiegów zielonych, 110 jobów, conclusion = success. Wcześniejsze „37 przebiegów zielonych, 94 joby” było błędne. Przebieg tauri-windows.yml (nr 3, `workflow_dispatch`, 2026-12-20) jest jedynym w tym workflow i nie ma nowszego zielonego przebiegu na gałęzi. Y1 dla tego workflow: **DECISION_REQUIRED** (wiersz tauri-windows.yml w tabeli (a1)).

Znaczniki czasu (a1): wiersz `tools-testy.yml` odczytany 2026-12-30T18:48Z (`gh api …/tools-testy.yml/runs?branch=…&status=success&per_page=3`): nr 35 (52814125932, created 18:33:48Z; czas joba „Tools tests” 1:19, `actions/runs/52814125932/jobs`), nr 33 (52812806546, created 18:26:18Z; czas joba 1:04), nr 31 (52810260836, created 18:11:50Z; czas joba 1:16). Poprzedni wiersz tego workflow (nr 31, 28, 27) nie zawierał już trzech najnowszych zielonych. Pozostałe wiersze (a1) pochodzą z partii odczytu po 2026-12-30T18:11:50Z; godziny tej partii nie zapisano i nie uzupełniam jej po fakcie. Wiersz „Code language (warn mode)” z tabeli (a) nie ma odpowiednika w (a1): workflow `code-language.yml` na gałęzi `rust-port-wip/civ3-claude-20261220` (commit `abef54c152`) ma jeden job, `new-code-en` („Lint added lines for Polish letters (blocking)”); job warn mode nie występuje w tym pliku. Historyczne przebiegi warn mode (np. nr 133, 122, 121) są w (a) jako stare dane.

| Workflow | Job | Przebiegi (nr i czas joba, od najnowszego) |
| --- | --- | --- |
| tauri-windows.yml | Unsigned MSI and NSIS installers | nr 3 (50624195667): 23:44; tylko 1 zielony przebieg na gałęzi. **DECISION_REQUIRED** (Y1 wymaga 3 zielonych, jest 1): uruchomienie przebiegów to decyzja działu (agenci nie uruchamiają rerunów CI, 00-dispatch.md, GRANICE); próg Y1 nie został zmieniony. |
| actionlint.yml | actionlint (wszystkie .github/workflows) | nr 202 (52810260805): 0:23 · nr 194 (52791791132): 0:47 · nr 178 (52728075634): 0:56 |
| cargo-locked.yml | Every resolving cargo command uses --locked; lockfiles are current | nr 200 (52810260843): 0:57 · nr 192 (52791791042): 1:05 · nr 176 (52728075811): 1:05 |
| rust-engine.yml | Guard - test steps after a lint step still run | nr 1132 (52791791033): 0:42 · nr 1127 (52775107484): 0:48 · nr 1115 (52735996410): 0:46 |
| rust-engine.yml | Public parity, tests, clippy and benchmarks | nr 1132 (52791791033): 41:36 · nr 1127 (52775107484): 55:11 · nr 1115 (52735996410): 52:57 |
| rust-engine.yml | Native Windows parity, tests, clippy and benchmarks | nr 1132 (52791791033): 54:08 · nr 1127 (52775107484): 65:21 · nr 1115 (52735996410): 39:56 |
| rust-engine.yml | civ-i18n (fmt, test, clippy) | nr 1132 (52791791033): 0:56 · nr 1127 (52775107484): 0:56 · nr 1115 (52735996410): 1:01 |
| rust-renderer.yml | MSRV 1.88 build and tests (feature gpu) | nr 475 (52791791103): 13:52 · nr 469 (52775107391): 18:58 · nr 457 (52735996429): 15:08 |
| rust-renderer.yml | Guard - test steps after a lint step still run | nr 475 (52791791103): 0:51 · nr 469 (52775107391): 0:43 · nr 457 (52735996429): 0:45 |
| rust-renderer.yml | Format, clippy and tests (no GPU) | nr 475 (52791791103): 15:22 · nr 469 (52775107391): 17:18 · nr 457 (52735996429): 18:22 |
| rust-renderer.yml | Web vs Rust screenshot comparison (lavapipe + Chromium) | nr 475 (52791791103): 13:10 · nr 469 (52775107391): 12:25 · nr 457 (52735996429): 23:00 |
| rust-lint.yml | civ-client (fmt, clippy) | nr 242 (52810260764): 1:35 · nr 233 (52791791008): 0:56 · nr 217 (52762989104): 1:13 · nr 212 (52745993154): 1:43 |
| rust-lint.yml | civ-client tests (cargo test --all-targets) | nr 242 (52810260764): 14:21 · nr 233 (52791791008): 11:44 · nr 217 (52762989104): 14:01 · nr 212 (52745993154): 14:22 |
| rust-lint.yml | Straznik pokrycia fmt/clippy (node --test) | nr 242 (52810260764): 0:43 · nr 233 (52791791008): 0:19 · nr 217 (52762989104): 0:17 · nr 212 (52745993154): 0:42 |
| rust-lint.yml | civ-view-model (fmt, clippy) | nr 242 (52810260764): 0:37 · nr 233 (52791791008): 0:31 · nr 217 (52762989104): 0:31 · nr 212 (52745993154): 0:37 |
| rust-lint.yml | web-compare-engine-inputs (fmt, clippy) | nr 242 (52810260764): 0:49 · nr 233 (52791791008): 0:58 · nr 217 (52762989104): 1:06 · nr 212 (52745993154): 0:53 |
| rust-lint.yml | civ-desktop (fmt, clippy; cechy domyslne i gpu3d) | nr 242 (52810260764): 3:18 · nr 233 (52791791008): 3:32 · nr 217 (52762989104): 2:36 · nr 212 (52745993154): 3:17 |
| rust-lint.yml | civ-view-model tests (cargo test --all-targets) | nr 242 (52810260764): 1:02 · nr 233 (52791791008): 0:35 · nr 217 (52762989104): 1:04 · nr 212 (52745993154): 0:39 |
| frontend-v2.yml | Typecheck i harness:mapa-duza | nr 298 (52810260870): 9:47 · nr 288 (52791791030): 8:36 · nr 285 (52781270243): 9:08 · nr 274 (52762989052): 7:43 |
| tauri-gpu3d.yml | gpu3d tests on lavapipe (serial, no skip) | nr 235 (52810260779): 19:09 · nr 225 (52789702341): 19:34 · nr 223 (52781270307): 19:18 · nr 211 (52762989248): 18:53 |
| bridge-contract.yml | bridge contract (handler list, engine test, Tauri shell probe) | nr 207 (52810260946): 10:31 · nr 198 (52789702378): 13:22 · nr 196 (52781270323): 15:05 · nr 192 (52775107315): 14:13 |
| msrv.yml | Declaration guard (rust-version and toolchain pins) | nr 166 (52810260885): 0:41 · nr 156 (52791791061): 0:29 · nr 155 (52789702326): 0:47 · nr 153 (52781270236): 0:46 |
| msrv.yml | civ-engine on MSRV 1.88 (library and bridge contract target) | nr 166 (52810260885): 2:10 · nr 156 (52791791061): 2:13 · nr 155 (52789702326): 2:00 · nr 153 (52781270236): 2:05 |
| msrv.yml | MSRV 1.88 check (rust-port/renderer/tools/web_compare/engine_inputs) | nr 166 (52810260885): 1:23 · nr 156 (52791791061): 0:50 · nr 155 (52789702326): 1:27 · nr 153 (52781270236): 1:30 |
| msrv.yml | MSRV 1.88 check (rust-port/i18n) | nr 166 (52810260885): 0:34 · nr 156 (52791791061): 0:31 · nr 155 (52789702326): 0:56 · nr 153 (52781270236): 0:55 |
| msrv.yml | MSRV 1.88 check (rust-port/view-model) | nr 166 (52810260885): 0:30 · nr 156 (52791791061): 0:39 · nr 155 (52789702326): 0:59 · nr 153 (52781270236): 0:58 |
| msrv.yml | civ-desktop on MSRV 1.88 (default features and gpu3d) | nr 166 (52810260885): 3:55 · nr 156 (52791791061): 3:44 · nr 155 (52789702326): 2:57 · nr 153 (52781270236): 2:55 |
| msrv.yml | MSRV 1.88 check (rust-port/client) | nr 166 (52810260885): 1:28 · nr 156 (52791791061): 1:02 · nr 155 (52789702326): 1:03 · nr 153 (52781270236): 1:29 |
| tauri-windows-check.yml | Shared direct dependency versions match across lockfiles | nr 199 (52791791145): 0:28 · nr 198 (52789702275): 0:19 · nr 196 (52781270467): 0:46 |
| tauri-windows-check.yml | cargo check --locked on Windows (default and gpu3d) | nr 199 (52791791145): 4:28 · nr 198 (52789702275): 4:41 · nr 196 (52781270467): 5:20 |
| code-language.yml | Lint added lines for Polish letters (blocking) | nr 251 (52810262987): 2:30 · nr 238 (52791791024): 3:33 · nr 237 (52789702325): 2:26 |
| tools-testy.yml | Tools tests (node --test, every tools/**/*.test.mjs) | nr 35 (52814125932): 1:19 · nr 33 (52812806546): 1:04 · nr 31 (52810260836): 1:16 |

## (b) Co sprawdza każdy workflow i kiedy się uruchamia

Źródło: nazwa, `on:` i `paths:` w plikach `.github/workflows/*.yml` w commicie `73626cdcf` (tip gałęzi w chwili Final Control). W tipie `c102d6819` bloki `on:`/`paths:` tych plików są bez zmian; zmieniły się tylko kroki w `rust-engine.yml` i `rust-renderer.yml`.

- **actionlint** (`actionlint.yml`): sprawdza składnię wszystkich plików workflow; uruchamia się przy zmianie czegokolwiek w `.github/**` (w tym we własnym pliku `actionlint.yml`), w push i pull request, oraz ręcznie.
- **Bridge contract** (`bridge-contract.yml`): sprawdza kontrakt mostu (lista handlerów, test silnika, sonda powłoki Tauri, kontrakt frontu); uruchamia się przy zmianach w `tests/bridge_contract.cjs`, `tests/frontend_contract.cjs`, `src-tauri/**`, `rust-port/{engine,view-model,client,renderer,i18n}/**`, `locales/**` oraz we własnym pliku `bridge-contract.yml`.
- **Cargo --locked guard** (`cargo-locked.yml`): sprawdza, czy każde polecenie cargo rozwiązujące zależności ma `--locked` i czy `Cargo.lock` jest aktualny (`tools/cargo-locked-check.mjs`); uruchamia się przy zmianach w `.github/workflows/**` (w tym we własnym pliku `cargo-locked.yml`), `**/Cargo.toml`, `**/Cargo.lock` i `tools/cargo-locked-check*.mjs`.
- **Code language** (`code-language.yml`): sprawdza, czy nowe linie kodu i komentarzy są po angielsku, w trybie ostrzeżeń (nie blokuje); uruchamia się przy zmianach w `rust-port/**`, `src-tauri/**`, `tools/**` i `.github/**` (w tym we własnym pliku `code-language.yml`).
- **Frontend v2** (`frontend-v2.yml`): sprawdza typecheck frontu i harness mapy 168x120 w Chromium; uruchamia się przy zmianach w `src-tauri/frontend-v2/**`, danych testowych gpu3d (`src-tauri/src/gpu3d/testdata/{ui-focus,main-keys,map3d-input}.json`), `locales/**`, `rust-port/engine/data/{ui-params,terrain-improvements}.json` oraz we własnym pliku `frontend-v2.yml`.
- **Rust engine** (`rust-engine.yml`): testy parzystości silnika na Linuksie i Windows, clippy i benchmarki oraz job civ-i18n (fmt, test, clippy); uruchamia się przy zmianach w `rust-port/engine/**`, `rust-port/i18n/**` i we własnym pliku `rust-engine.yml`.
- **Rust lint** (`rust-lint.yml`): sprawdza fmt i clippy dla view-model, client i src-tauri (civ-desktop z cechami domyślnymi i gpu3d) oraz web-compare-engine-inputs, a straznik pokrycia uruchamia `node --test` dla `tools/rust-lint-coverage*.mjs`; uruchamia się przy zmianach w `rust-port/{engine,i18n,renderer,view-model,client}/**`, `src-tauri/**`, `**/Cargo.toml`, `tools/rust-lint-coverage*.mjs` i we własnym pliku `rust-lint.yml`.
- **Rust renderer** (`rust-renderer.yml`): fmt, clippy i testy bez GPU, build i testy MSRV 1.88 z cechą gpu (`rust-renderer.yml:139`, `:156-157`; w starszych przebiegach z tabeli historii, np. 50849363609, job nazywał się „MSRV 1.87”) oraz porównanie zrzutów web i Rust (lavapipe + Chromium); uruchamia się przy zmianach w `rust-port/renderer/**`, `rust-port/engine/**`, `rust-port/view-model/**` i we własnym pliku `rust-renderer.yml`.
- **Tauri gpu3d** (`tauri-gpu3d.yml`): testy gpu3d na Mesa lavapipe z `REQUIRE_GPU=1`, bez pomijania; uruchamia się przy zmianach w `src-tauri/**`, `rust-port/{engine,renderer,view-model,client,i18n}/**` i we własnym pliku `tauri-gpu3d.yml`.
- **Tauri Windows check** (`tauri-windows-check.yml`): `cargo check --locked` na Windows (cechy domyślne i gpu3d) oraz zgodność wspólnych wersji zależności między lockfile; uruchamia się przy zmianach w `src-tauri/{src,Cargo.toml,Cargo.lock,build.rs,tauri.conf.json,capabilities}`, w `rust-port/{client,engine,renderer,view-model,i18n}/` (`src/**`, `Cargo.toml`, `Cargo.lock`, `engine/data/**`, `renderer/assets/**`), w `locales/**`, w `tools/cargo-lock-wersje*.mjs` i we własnym pliku `tauri-windows-check.yml`, a nie przy zmianach w `src-tauri/frontend-v2/**` (to robi Frontend v2).
- **Tauri Windows x64** (`tauri-windows.yml`): buduje niepodpisane instalatory MSI i NSIS; uruchamia się ręcznie albo przy pushu na gałąź `autobot/real24-staging`, ale tylko przy zmianie `src-tauri/**` lub własnego pliku `tauri-windows.yml`; w próbie jest jeden przebieg (run 50624195667, nr 3, uruchomiony ręcznie, `workflow_dispatch`), zielony, 23:44.

## (c) Czerwone i anulowane przebiegi od poprzedniego odczytu (Y2)

Zakres: 10 czerwonych przebiegów z próby tabeli (a) (odczyt 2026-12-30T18:11:22Z; wszystkie od 2026-12-24T16:12:47Z, czyli po poprzednim odczycie 2026-12-24T05:43:08Z). Poza tym zbiorem są dwa przebiegi: 51614562233 (anulowany; job „Format, clippy and tests (no GPU)” ma failure; wiersz poniżej) i 52810260896 (po odczycie; wiersz poniżej). Zasada dla przebiegów anulowanych: przebieg z conclusion `cancelled`, w którym job ma conclusion `failure`, liczy się jako czerwony dla tego joba. Przyczyny: z logów joba (`gh api actions/jobs/<id>/logs`, odczyt), krok z `conclusion = failure` z `gh api actions/runs/<id>/jobs`.

Kody przyczyn w tym odczycie: N1–N3.

- **N1**: `tests/bridge_contract.cjs`, AssertionError „Tauri handler list differs from EXPECTED_TAURI_HANDLERS”. Lista handlerów w `src-tauri` ma 6 pozycji `save_slots::*` (allocate_save_slot, delete_save, list_saves, read_save, set_last_played, write_save), których nie ma w liście oczekiwanej. Asercja: `tests/bridge_contract.cjs:104-108` (`assert.deepStrictEqual`, komunikat w linii 108).
- **N2**: krok `tools/check-frontend-ci-paths.mjs --dynamic`, komunikat „read outside paths: src-tauri/src/lib.rs (read by src/controller/saveSlots.test.mjs)”. Testy node (`# fail 0` we wszystkich pięciu jobach) przeszły; czerwony jest tylko krok sprawdzania ścieżek.
- **N3**: `cargo clippy` w jobie „Format, clippy and tests (no GPU)”, błąd `manually filling a slice` w teście `gpu_web_compare`, kod wyjścia 101.

| Przebieg (id) | nr w workflow | SHA | Data UTC | Workflow / job | Krok z błędem | Przyczyna (z logu) | Naprawiona? |
| --- | ---: | --- | --- | --- | --- | --- | --- |
| 51622272167 | 396 | f97088a64 | 2026-12-24 16:12 | Rust renderer / Format, clippy and tests (no GPU) | Clippy (feature gpu) | N3 | Tak w sensie „późniejszy zielony przebieg tego joba”: 52735996429 (nr 457, 5f18d6efd, 2026-12-30 11:00Z). Commit poprawki nieustalony. |
| 51739765903 | 248 | d52318cd7 | 2026-12-25 06:29 | Frontend v2 / Typecheck i harness mapy 168x120 | Check the reads of the node steps against paths | N2 | Tak: commit 669cadd722 (2026-12-30 07:48Z, dodaje lib.rs do paths frontend-v2.yml). Zielony od 52762989052 (nr 274, 16de03b37). |
| 51739766045 | 160 | d52318cd7 | 2026-12-25 06:29 | Bridge contract / bridge contract (handler list…) | Bridge contract (node tests/bridge_contract.cjs) | N1 | Tak: commit fba0026e82 (2026-12-25 07:40Z, D3-42 r5). Zielony od 52789702378 (nr 198, aebcc5908), który zawiera fba0026e82. |
| 51744067436 | 163 | 9a9e641bf | 2026-12-25 07:02 | Bridge contract | Bridge contract (node tests/bridge_contract.cjs) | N1 | Jak wyżej. |
| 51744067444 | 251 | 9a9e641bf | 2026-12-25 07:02 | Frontend v2 / Typecheck | Check the reads of the node steps against paths | N2 | Jak wyżej. |
| 51749781269 | 255 | a1e5bf630 | 2026-12-25 07:45 | Frontend v2 / Typecheck | Check the reads of the node steps against paths | N2 | Jak wyżej. |
| 51752410247 | 256 | 6bc94828d | 2026-12-25 08:06 | Frontend v2 / Typecheck | Check the reads of the node steps against paths | N2 | Jak wyżej. |
| 52705425613 | 167 | 7130befa7 | 2026-12-30 07:43 | Bridge contract | Bridge contract (node tests/bridge_contract.cjs) | N1 | Tak: aebcc5908 (zielony) zawiera fba0026e82; 7130befa7 tego commita nie zawiera (merge-base sprawdzony; w tym SHA lista `bridge_contract.cjs` nie ma `save_slots`). |
| 52714011517 | 261 | 02f740b8f | 2026-12-30 08:41 | Frontend v2 / Typecheck | Check the reads of the node steps against paths | N2 | Tak: aebcc5908 zawiera 669cadd722; 02f740b8f nie zawiera (merge-base sprawdzony). |
| 52714011577 | 171 | 02f740b8f | 2026-12-30 08:41 | Bridge contract | Bridge contract (node tests/bridge_contract.cjs) | N1 | Jak wyżej (02f740b8f nie zawiera fba0026e82). |
| 51614562233 | 391 | 9748e0722 | 2026-12-24 15:26 (run anulowany; job failure) | Rust renderer / Format, clippy and tests (no GPU) | Clippy (feature gpu) | N3: `manually filling a slice`, tests/web_compare_marks/mod.rs:652:13, test `gpu_web_compare`, kod wyjścia 101 (log joba 159535072843, 2026-12-24T15:55:55Z) | Tak w sensie jak przy N3: późniejszy zielony przebieg tego joba 52735996429 (nr 457). Commit poprawki nieustalony. |
| 52810260896 | 484 | fa4c965b5 | 2026-12-30 18:11 (po odczycie tabel (a) i (c)) | Rust renderer / Web vs Rust screenshot comparison (lavapipe + Chromium) | Web compare: scena `map_flat` z FAIL (ROI zloze_sol@16,7#1, SSIM 0,8906; log joba 163469898664, linie 3458 i 3657) | Przyczyna z logu: porównanie zrzutów przekroczyło progi dla sceny `map_flat`. Czy to regresja kodu, czy niestabilność runnera: nie ustalono | Nie; nie naprawiano w tym temacie |

Uwagi do „Naprawiona?”: to stwierdzenie, że późniejszy przebieg tego samego joba jest zielony, z podaniem SHA. Nie jest to dowód przyczynowości. Dla N3 nie ustalono commita poprawki. Commity 669cadd722 i fba0026e82 są z tej samej sesji D3-42 (r5) i zostały sprawdzone w historii git, nie w CI.

Uwaga do N2: w logu jobu z 2026-12-30 (163142986149) widać też linie `not ok` z kroków harnessu (np. `src/main.viewRefresh.error.test.mjs`). Te kroki mają konkluzję success, więc nie są przyczyną czerwieni. Nie analizowano ich dalej.

**Luka 2026-12-24T05:43:08Z–15:07:11Z (Y2, przyczyny czerwonych przebiegów spoza próby):** od odczytu 2026-12-24T05:43:08Z do początku próby są cztery czerwone przebiegi (wszystkie z created 06:12:13Z–15:01:39Z; odczyt `gh api`, `conclusion = failure`). Przyczyny z logów (`gh api actions/jobs/<id>/logs`):
- 51524394013 (created 2026-12-24T06:12:13Z, push), job Bridge contract (`159235479123`): **N4** panic w teście Rust `tauri_shell_wires_the_same_command_and_event_contract`, `tests/bridge_contract.rs:1626:9` (59 zaliczonych, 1 nieudany). Treść asercji nie odczytana.
- 51524394030 (created 2026-12-24T06:12:13Z, push), Rust engine: job Linux (`159235479375`) i job Windows (`159235479917`): ta sama przyczyna **N4** (Windows: `tests\bridge_contract.rs:1626:9`).
- 51536482600 (created 2026-12-24T07:30:33Z, push), Bridge contract (`159274885487`): ta sama przyczyna **N4**.
- 51610314403 (created 2026-12-24T15:01:39Z, push), Rust engine: job Linux (`159520665294`, krok Clippy, kod wyjścia 101) i job Windows (`159520665752`, krok Clippy, kod wyjścia 1): **nie ustalono** (zwykły filtr logu nie znalazł linii `error`/`panicked`; kroku nie zbadano dalej).

Kody N4 i „nie ustalono” są poza N1–N3 niżej. Luka nie ma zmierzonego kosztu (patrz (d)).

Anulowane (Y2, pozycja zbiorcza wg decyzji działu 2026-12-30, runda 4): od odczytu 2026-12-24T05:43:08Z do 2026-12-30T18:18:00Z jest 84 przebiegi `cancelled` (liczba z listy gałęzi, odczyt 2026-12-30T18:53:58Z, licznik po polu `conclusion` i `created_at`; 21 w luce 06:12:13Z–15:07:11Z, 63 w oknie próby). Przyczyna: nie ustalono (logi tych przebiegów nie były czytane; hipoteza nie jest podawana jako fakt). Wiersz z przyczyną per ID ma tylko 51614562233 (N3, tabela poniżej).

## (d) Czas jobów w minutach (odczyt 2026-12-30T18:53:58Z, jeden zbiór)

Wszystkie liczby tej sekcji pochodzą z jednego zapisanego odczytu `gh api` (tylko GET) i są policzone skryptem z tego pliku; nie poprawiano ich ręcznie. Plik odczytu leży poza repo (scratchpad operatora r4).

- Lista: 817 przebiegów gałęzi `rust-port-wip/civ3-claude-20261220` (paginacja, `total_count` 817).
- Zbiór: przebiegi z `created_at` ≤ 2026-12-30T18:18:00Z, sortowane po `created_at` malejąco, remis po `run_number` malejąco, pierwsze 337. Zakres: od 2026-12-24T15:26:30Z (granica: run 391, id 51614562233; na tej sekundzie w liście jest 9 przebiegów i wchodzi tylko run 391) do 2026-12-30T18:11:50Z. Wynik zbioru: 337 = 269 success + 11 failure + 57 cancelled.
- Czas jobów: suma `completed_at − started_at` jobów o wyniku success, failure lub timed_out, dla 280 przebiegów success + failure ze zbioru (wszystkie mają joby). Systemy wg etykiet runnera (`linux`, `windows`, `macos`, `inne`). Anulowane pominięte. Filtr zdarzenia (push/PR/ręczny) nie jest stosowany.
- Liczba przebiegów w tabeli = 280 (suma kolumny). Podpis tabeli: czas jobów w minutach, nie minuty rozliczeniowe GitHub; bez mnożników runnera; anulowane pominięte; wartości z jedną cyfrą po przecinku.

| Workflow | Przebiegi | Linux (min) | Windows (min) |
| --- | ---: | ---: | ---: |
| actionlint (składnia workflow) | 19 | 14.3 | 0.0 |
| Bridge contract (engine test, Tauri shell probe, frontend contract) | 26 | 279.5 | 0.0 |
| Cargo --locked guard (workflows + lockfiles) | 20 | 19.2 | 0.0 |
| Code language (new lines in English, blocking) | 39 | 83.1 | 0.0 |
| Code language (new lines in English, warn mode) | 4 | 9.8 | 0.0 |
| Frontend v2 (typecheck + harness mapy 168x120 w Chromium) | 29 | 250.3 | 0.0 |
| MSRV 1.88 (declaration guard, engine, src-tauri, client, view-model, i18n) | 28 | 278.6 | 0.0 |
| Rust engine (Linux + Windows parity) | 12 | 512.0 | 660.2 |
| Rust lint (fmt + clippy: view-model, client, src-tauri; straznik pokrycia) | 10 | 71.8 | 0.0 |
| Rust lint (fmt, clippy, tests: view-model, client, src-tauri; straznik pokrycia) | 16 | 315.2 | 0.0 |
| Rust renderer (scaffold, CPU + GPU feature build) | 18 | 789.2 | 0.0 |
| Tauri gpu3d tests (Mesa lavapipe, REQUIRE_GPU=1) | 23 | 460.8 | 0.0 |
| Tauri Windows cargo check (--locked, default and gpu3d) | 24 | 15.5 | 101.7 |
| Tools tests (node --test, every tools/**/*.test.mjs) | 12 | 14.3 | 0.0 |
| **Suma** | **280** | **3113.6** | **761.9** |

Y3 (koszt na zbiorze): tabela i sumy są policzone na jednym zbiorze 280 przebiegów success + failure.

Szacunek per push (osobny odczyt narzędzia `tools/ci-raport.mjs`, 2026-12-30T18:11:22Z, mediana per workflow, tylko `event = push`): Linux 167.4 min, Windows 59.2 min. To szacunek, nie pomiar i nie minuty rozliczeniowe GitHub.

Porównanie (ta sama metryka: szacunek per push z `tools/ci-raport.mjs`, mediana pełnego przebiegu na workflow, tylko `event = push`; źródło starego odczytu: `runs/R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224/ci-raport-koszt-push-odczyt-2.json`, pole `cost.perOs`, wartości w sekundach, `ci-raport.mjs` dzieli przez 60): 2026-12-24T06:33:18Z, okno 2026-12-20T15:29:28Z–2026-12-24T06:12:13Z: Linux 5669 s = 94,48 min, Windows 3207 s = 53,45 min. 2026-12-30T18:11:22Z (szacunek powyżej): Linux 167,4 min, Windows 59,2 min. Okna są rozłączne (luka 116 przebiegów, której koszt nie zmierzono), więc różnicy (Linux ok. 1,8×, Windows ok. 1,1×) nie przypisuje się zmianom w CI: nie zmierzono, który workflow ją powoduje.


## Granice i status

- K6: przebieg CI po pushu wykonuje dział. W tym raporcie NIE WYKONANO: nic nie uruchomiono ponownie, nie dodano komentarzy, nie pushowano.
- Odczyt tylko do odczytu: `gh api -X GET`. Logi jobów pobrano przez endpoint logów (odczyt).
- Nie zmieniano `gra/`, workflow, kodu silnika ani rejestru.
- Odczyt 2026-12-30 (R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230): wyłącznie odczyty `gh api` i `gh api …/logs`; bez rerunów, komentarzy i pushów.
- Runda 2 obrony (2026-12-30): dodatkowe odczyty wyłącznie `gh api` (GET): metadane i joby przebiegów 52810260946, 52810260870, 52810260885, 52810260764, 52810260779, 52810260896, 51614562233 oraz logi jobów 159535072843 i 163469898664; pełna lista przebiegów gałęzi do przeliczenia zbioru w (d). Bez rerunów, komentarzy i pushów.
