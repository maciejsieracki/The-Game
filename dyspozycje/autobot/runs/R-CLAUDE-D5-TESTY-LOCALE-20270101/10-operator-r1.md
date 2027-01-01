# 10-operator-r1 — R-CLAUDE-D5-TESTY-LOCALE-20270101

STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-LOCALE-20270101
GOAL: Poz. 203: testy node uruchomione pod locale pl_PL.UTF-8 i en_US.UTF-8 (niesprawdzone w poz. 198); naprawić testy/narzędzia zależne od locale.
ZMIANY/COMMIT: Brak zmian kodu. Dodany tylko raport runu (dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-LOCALE-20270101/10-operator-r1.md). Baza: ddca2bbeeb6030f1cf8e72ca79c1256546edefa6. Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-locl, gałąź claude-wip/d5-locl. Allowlista (tools/**, src-tauri/frontend-v2/tools/**, testy node, katalog runu) nie wymagała żadnej zmiany, bo żaden test nie zależy od locale procesu. Poza raportem nie zmieniono gra/ ani żadnego pliku śledzonego. Bez git add -A; nie użyto cargo (brak zmian w Rust, brak CARGO_TARGET_DIR do usunięcia). `npm ci` w src-tauri/frontend-v2 worktree (node_modules, nieśledzone).

## Sprawdzenie locale (K1)

Środowisko: `locale -a` pokazuje tylko C, C.utf8, POSIX, więc pl_PL.UTF-8 i en_US.UTF-8 nie są zainstalowane jako locale glibc. Node/ICU czyta jednak zmienne LANG/LC_ALL i zachowuje się zgodnie z nimi:

- domyślnie (LANG/LC_ALL nieustawione): `Intl.DateTimeFormat().resolvedOptions().locale` = en-US, `(1234.5).toLocaleString()` = `1,234.5`
- LANG=pl_PL.UTF-8 LC_ALL=pl_PL.UTF-8: pl-PL, `1234,5`, sort `ą` po `a`
- LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8: en-US, `1,234.5`

Dla każdego pliku dodatkowo `env -u LANG -u LC_ALL` przed ustawieniem zmiennych, więc każdy przebieg ma jawnie zadane locale.

## Pomiar PRZED (= jedyny pomiar, brak zmian)

Zakres: 27 plików tools/**/*.test.mjs (root) + 109 plików *.test.mjs w src-tauri/frontend-v2 (src i tools), łącznie 136 plików; każdy plik osobno `node --test <plik>`, jak w tools-testy.yml i frontend-v2.yml. Te 136 plików to zakres uruchamiany przez workflow CI. Repo ma 138 śledzonych plików `*.test.mjs` (`git ls-files '*.test.mjs' | wc -l`); dwa pozostałe nie są uruchamiane przez żaden workflow CI (sprawdzone: brak ich nazw i ścieżek w `.github/workflows/*.yml`, a `find tools` i `find src tools` nie obejmują katalogów `dyspozycje/` ani `rust-port/`):
- `dyspozycje/autobot/workflow/autobot-temat-wf.test.mjs`: pl_PL.UTF-8 `# pass 55 # fail 0 # skipped 0`; en_US.UTF-8 `# pass 55 # fail 0 # skipped 0`; domyślne locale `# pass 55 # fail 0`;
- `rust-port/renderer/tools/web_compare/reference.test.mjs`: pl_PL.UTF-8 `# pass 6 # fail 0 # skipped 0`; en_US.UTF-8 `# pass 6 # fail 0 # skipped 0`; domyślne locale `# pass 6 # fail 0`.
Oba są zielone pod wszystkimi trzema locale, więc wniosek o braku różnic zależnych od locale obejmuje też je. Nie wliczono ich do tabeli poniżej, bo tabela dotyczy zakresu CI. Skrypt: /tmp/claude-0/s/978716030049/scratchpad/locl/run-all.sh; wyniki per plik: /tmp/claude-0/s/978716030049/scratchpad/locl/res-{default,pl,en}.tsv; logi: /tmp/claude-0/s/978716030049/scratchpad/locl/log-*.txt.

| Przebieg | Pliki | exit != 0 | Testy | pass | fail | skip | Czas ściany (suma) |
|---|---|---|---|---|---|---|---|
| domyślne locale (en-US) | 136 | 0 | 1996 | 1989 | 0 | 7 | 588,1 s |
| pl_PL.UTF-8 | 136 | 0 | 1996 | 1989 | 0 | 7 | 625,2 s |
| en_US.UTF-8 | 136 | 0 | 1996 | 1989 | 0 | 7 | 610,9 s |

Wynik per plik jest identyczny we wszystkich trzech przebiegach (diff kolumn exit/tests/pass/fail/skip: brak różnic między default a pl oraz default a en). Czasy są ze współdzielonej maszyny (inne tematy działają równolegle), więc nie służą do porównań wydajności.

Siedem pominiętych testów to skipy warunkowe, nie locale: `main.cityPanel` (zrzut na żądanie, `D5_DUMP_FILE`), `main.mapState` (pomiar na żądanie), `tools/testdata-gen.test.mjs` (5 generatorów wymagających `CIV_TESTDATA_EXTERNAL=1` albo wejścia z testu cargo). Nie ma żadnego skipu wynikającego z locale.

Uwaga dotycząca poz. 198 (z dispatchu): czerwonego testu pod locale nie znaleziono.

## Przegląd kodu pod kątem zależności od locale

- Testy, które zależą od locale, podają je jawnie: `perf-report-pl-en.test.mjs` (pl-PL, en-GB), `tools/i18n/locale-format.test.mjs` (`localeForLanguage`, `'pl-PL'`, `'en-GB'`), `formatPlOdmiana.test.mjs` (`Intl.PluralRules('pl')`). Żadna asercja nie opiera się na domyślnym locale procesu.
- Wywołania bez jawnego locale w kodzie narzędzi: `tools/ci-raport.mjs:220,224`, `src-tauri/frontend-v2/tools/i18n-dto-text-fields.mjs:313`, `tools/dom-harness/measure-*.mjs` (sort `localeCompare` bez argumentu). Sortują wyłącznie klucze ASCII (nazwy workflow/job, identyfikatory K), więc kolejność jest taka sama pod każdym locale. Zmiana nie jest potrzebna.
- `src-tauri/frontend-v2/src/ui/saveLoadDialog.ts:167` sortuje `savedAt` (ISO 8601) przez `localeCompare`; dla ciągów cyfrowo-ISO wynik nie zależy od locale. Poza zakresem tego runu (kod produkcyjny, nie test).
- Brak odczytu LANG/LC_ALL/TZ w testach i narzędziach (grep po tools/ i src-tauri/frontend-v2/{src,tools}).

Wniosek: w tym repo żaden test ani narzędzie tools/ nie zależy od locale procesu; różnic do naprawy brak.

## Bramki (K3)

- `git diff --check` w worktree: czysto (exit 0).
- `node tools/i18n/check-new-code-en.mjs --base ddca2bbeeb6030f1cf8e72ca79c1256546edefa6`: `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked`, exit 0. Uwaga: bramka NIE objęła żadnego pliku kodu. Zakres tego runu (ddca2bb..HEAD) to wyłącznie pliki `.md` w katalogu runu, a bramka sprawdza tylko dodane linie plików kodu, więc "0 trafień" nie jest dowodem czystości kodu. Dla tego runu kod nie został zmieniony, więc wynik jest trywialnie zgodny z K3, ale nie jest to pokrycie kodu. (Bez `--base` gate kończy się błędem użycia: wymagany jest --base albo LANG_LINT_BASE.)
- Cargo: nie uruchamiano (brak zmian w Rust; brak katalogu .target do usunięcia).

## Granice

Nie uruchomiono natywnej aplikacji Tauri. Nie uruchomiono `npm run build`/`dev` w gra/. Nie zmieniono gra/. Brak push, merge, PR, deployu. Web tylko przez `git show` (nie potrzebny).

BLOKADY: brak. Jedyny komunikat proxy dotyczył hosta productionresultssa17.blob.core.windows.net (403), który nie był potrzebny do testów; nie użyto go i nie zmieniano ustawień sieci.

RUNDY: 1/10 (pierwsza runda; brak FAIL, więc brak poprawek i brak rundy 2).

NASTĘPNY KROK: Evaluator weryfikuje przebiegi (pliki res-*.tsv w scratchpad) i sprawdza, czy 0 różnic między locale jest prawdziwe. Po PASS: Final Control, potem integracja przez orkiestratora. Nie wymaga żadnej decyzji właściciela.

DEPLOY/PUSH: NIE WYKONANO
