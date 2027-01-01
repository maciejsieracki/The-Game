# 11-evaluator-r1 — R-CLAUDE-D5-CI-CACHE-FIXTURE-20270101

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-FIXTURE-20270101
GOAL: Poz. 218: skrócić job Fixture generators przez cache; pomiar przed i po (K1–K3 z 00-dispatch.md).
ZMIANY/COMMIT: ocenione 009262847e (gałąź claude-wip/d5-cfix, rodzic c6808270ba, baza 993da216e1). Diff względem bazy: 5 plików, +106/−6.
  - .github/workflows/tools-testy.yml (+10): nowy krok actions/cache@caa296126883cff596d87d8935842f9db880ef25 (v5) z path `${{ runner.temp }}/fixtures-pin-cache`, key `fixtures-pins-${{ hashFiles('.github/scripts/web-pins.tsv') }}`; env FIXTURES_PIN_CACHE w kroku Reproduce.
  - tools/fixtures-generatory.mjs (+1/−1): przekazanie pinCacheDir z env do reproduction.
  - tools/fixtures-repro.mjs (+32/−6): fetchPins z pinCacheDir; plik pin-<SHA>.tar kopiowany z cache, pusty plik = brak trafienia; isNonEmptyFile.
  - tools/fixtures-repro.test.mjs (+44): test „pin cache” (trafienie bez sieci, pusty plik pobierany ponownie).
  - dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-FIXTURE-20270101/00-dispatch.md (+23): dispatch.
  Allowlista (.github/**, tools/**, katalog runu): ZACHOWANA. Zmian w gra/ brak. Kod zweryfikowany: trasa pinCacheDir (generatory → reproduction=runReproduction → fetchPins) jest kompletna; SHA pinów pochodzą z .github/scripts/web-pins.tsv (pełne SHA), więc klucz cache jest związany z listą pinów; token pinu nie trafia do archiwum (archive przez withoutPinToken).
TESTY:
  - Każdy plik tools/**/*.test.mjs osobno (`node --test`, świeży worktree 009262847e): 28/28 plików exit 0, 0 fail, 0 skipped, 0 todo. W tym fixtures-repro.test.mjs 28/28 (w tym nowy test „pin cache”, 1/1 ok osobno).
  - actionlint .github/workflows/tools-testy.yml: exit 0, 0 ostrzeżeń.
  - git diff --check 993da216e1 009262847e: czysto (exit 0).
  - Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 993da216e1… --head 009262847e… --mode error` oraz wariant `--push`: 0 trafień, 0 ostrzeżeń, 83 linie w zakresie, exit 0.
  - K1 (pomiar CI, gh api, run 53164479143 job „Fixture generators”, gałąź wip; czas własny Evaluatora, bez zmian w repo): cały job 3 min 33 s. Kroki: checkout 45 s, setup-node 3 s, cache three/esbuild 1 s, Playwright+Chromium 44 s, Reproduce every fixture generator 117 s (log: „reproduction: 28 recipes; wall 116.9 s”). Log nie rozdziela czasu pobierania pinów od reszty reprodukcji.
  - Nie uruchamiano natywnej aplikacji Tauri, nie uruchamiano npm run build/dev w gra/, nie uruchamiano rerunów CI (zakaz).
  - Cargo: nie użyto (brak zmian w Rust); CARGO_TARGET_DIR nie powstał.
BLOKADY: brak bloków technicznych. Braki dowodowe opisane w ustaleniach 1–3.
RUNDY: 1/10
NASTĘPNY KROK: Operator (ten sam ID, ta sama gałąź) uzupełnia dowody K1/K2 i koryguje komentarz w YAML wg ustaleń 1–3; następnie Evaluator r2 i Final Control. Kod (fixtures-repro.mjs, test, krok YAML) nie wymaga zmiany logiki.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (dla Obrony / Operatora)

1. K1 — brak rozbicia czasu przed zmianą w artefaktach tematu. Katalog runu na claude-wip/d5-cfix zawiera wyłącznie 00-dispatch.md; żaden raport Operatora nie podaje kroków z gh api (checkout, apt, Chromium, reprodukcja). Poprawka: dodać raport Operatora (np. 01-operator-r1.md) z tabelą kroków z konkretnego runu (ID runu, job, czasy start/koniec) — dane z runu 53164479143: checkout 45 s, Playwright+Chromium 44 s, Reproduce 117 s, cały job 213 s. Dowód, że pobieranie pinów jest najdroższą częścią kroku Reproduce, wymaga danych z logu (np. czas do pierwszego/ostatniego wpisu fetch pinów albo pomiar lokalny z opisaną komendą), których obecny log nie zawiera.

2. Komentarz w .github/workflows/tools-testy.yml, linie 236–237 (komentarz nad krokiem „Cache the pinned web sources…”): zdanie „Measured locally before this change: the pin fetch took 79 s of the 148 s reproduction step.” podaje pomiar bez źródła — nie ma go w repo ani w raporcie, a wartości 79 s / 148 s nie zgadzają się z pomiarem CI (reprodukcja 117 s w całym jobie). Poprawka: albo usunąć zdanie, albo podać dokładnie: kiedy, jaka komenda, jaki wynik, i oznaczyć jako pomiar lokalny niereprezentatywny dla CI.

3. K2 — brak opisu pomiaru PO zmianie. Dispatch wymaga „opisać jak zmierzyć, nie podawać szacunku jako pomiaru”. W żadnym artefakcie nie ma procedury pomiaru (np. które runy porównać: mediana z ostatnich N runów przed i po na wip, metryka: czas kroku Reproduce i całego jobu, warunki: równoległe tematy). Poprawka: dopisać procedurę w raporcie Operatora; nie podawać w kodzie ani w komentarzu żadnego szacunku skrócenia.

4. (nit, kod) tools/fixtures-repro.mjs, fetchPins, gałąź trafienia (ok. linii 401–405): trafienie cache sprawdza tylko niepusty plik; nie sprawdza, czy to kompletne archiwum tar. Ryzyko jest niskie (cache zapisywany po sukcesie joba, klucz to lista pinów), ale przerwany zapis mógłby dać niepełny plik, który zostanie użyty bez ponownego pobrania. Opcjonalnie: zapis do pliku tymczasowego i rename po udanym archive, albo `tar -tf` przed użyciem. Nie jest to wada blokująca.

5. (nit, kod) Trafienie cache pomija `git cat-file -e ${sha}^{commit}` (tools/fixtures-repro.mjs, ok. linii 401–405). Akceptowalne dla SHA niezmiennego, ale warto to zapisać w komentarzu funkcji, żeby kontrola nie zniknęła bez świadomej decyzji.

6. (informacja, poza zakresem K1 tylko jako kontekst) Krok „Checkout” zajmuje 45 s — największy pojedynczy krok poza reprodukcją — a dispatch wymaga rozbicia czasu właśnie po to, żeby to uwzględnić. Operator powinien w raporcie jawnie uzasadnić, czemu checkout i Playwright/Chromium (K1: „np. Playwright Chromium, klucz z wersją”) nie są objęte cache, albo je ująć.

Uwagi do procesu: 00-dispatch.md wskazuje do oceny commit 009262847e; w katalogu runu nie ma żadnego raportu Operatora. Ten raport (11-evaluator-r1.md) zapisany w worktree tematu wip/d5-cfix jako plik nieśledzony; nie został scommitowany.
