# 15-evaluator-r2 — R-CLAUDE-D5-HARNESS-REPIN-CI-20261230

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-20261230
GOAL: Regresja wykrywana przez harnessy repin-ui2c/3b/3c/3d czerwieni CI; porównanie z bazą różnic ma własny test jednostkowy. Runda 2: naprawa czerwonego kroku „Harnesy repin” (run 52827421726) z ustaleniem przyczyny na dowodzie.
ZMIANY/COMMIT: oceniany commit 0b5d209e7a94c5d4f08f312a10ca7962e7034b4e (claude-wip/d5-repin-ci). Zakres r2 vs baza 308c7182cd: 10 plików, +232/-14, wszystkie w allowliście (`.github/workflows/frontend-v2.yml`, `tools/dom-harness/{baseline-compare(.test).mjs, pix-gate(.test).mjs, run-repin-ui3b/3c/3d.mjs}`) oraz katalog runu. Brak zmian w `gra/`, kodzie aplikacji, `expected-repin-ui3b-diffs.json`, `package.json`, `web-pins.tsv`, mapie bramek. `git diff --check` zielone.
Poza zakresem r2 (uwaga, nie wada r2): względem bazy z dispatchu b26a563 zakres zawiera też `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` (commity trackera `916db9b532` i wcześniejsze, sprzed bazy r2, poza allowlistą). Patrz ustalenie 4.

TESTY (świeży worktree `/tmp/claude-0/s/978716030049/scratchpad/eval-ARNESS-REPIN-CI-20261230-r2`, detached 0b5d209e7a):
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` (repo root): 683/683 zielone.
- `src-tauri/frontend-v2/tools/dom-harness/pix-gate.test.mjs` + `baseline-compare.test.mjs`: 16/16 zielone (w tym 5 testów PIX i 3 nowe testy `ignoreKinds`).
- Pozostałe `tools/dom-harness/*.test.mjs` (11 padów: `plural-variants`, `unit-type-names`, testy EN/PL): `Cannot find package 'esbuild'` w świeżym worktree bez `npm ci`. Środowiskowe, nie dotyczą plików r2 i nie były uruchamiane z node_modules (nie wykonano npm ci).
- `tools/check-web-pins-ci.test.mjs`: 9/9. `tools/check-frontend-ci-paths.test.mjs`: 11/11. `tools/check-dom-harness-ci.test.mjs`: 15/15; `check-dom-harness-ci.mjs`: ok (12 harnessów z CI).
- `check-frontend-ci-paths.mjs` wymaga `--dynamic <probe-log>` (log z przebiegu CI), nie uruchomiono. Ścieżka `src-tauri/frontend-v2/**` w `paths:` obejmuje `pix-gate.mjs`, więc filtr nie wymaga zmiany.
- `actionlint .github/workflows/frontend-v2.yml`: OK.
- `node tools/i18n/check-new-code-en.mjs --base 308c7182cd…`: 0 trafień, 138 linii, mode=error. (Z bazą b26a563: 0 trafień, 265 linii.)
- `tools/bramki-przed-push.test.mjs`: 66/66.
- Pomiar harnessów (ui2c, ui3b, ui3c, ui3d) nie był powtórzony przez Evaluatora: w worktree brak esbuild (npm ci) i brak zgodnego środowiska Playwright w CI. Wyniki weryfikuję na podstawie logu CI i pomiaru Operatora (14-operator-r2.md), który podaje tabelę czasów i EXIT. Rozbieżność do wyjaśnienia: lokalnie gated ui3b to `zaobserwowano=35`, w CI `zaobserwowano=36`. Nie wyjaśniono, która obserwacja różni się (prawdopodobnie PIX siege-m0).

BLOKADY: brak blokad technicznych. Blokada merytoryczna: przyczyna czerwieni nie jest ustalona na dowodzie (ustalenie 1), a fallback PIX został zastosowany szerzej, niż dowód pozwala (ustalenia 2-3).

RUNDY: 2/5. Ostatni werdykt: runda 1 (11-evaluator-r1.md). Decyzja wymagana: brak (poprawki mieszczą się w allowliście i w zakresie tematu).

## Ustalenia

1. `.github/workflows/frontend-v2.yml:266-273` oraz `pix_reason` w `:289` podają przyczynę jako ustaloną: „PNG bytes depend on the browser build and the system fonts … web/port pairs identical on the dev box differed on CI with no code change”. Dowód z Operatora to hipoteza: (a) w CI nie zapisano żadnego PNG (krok bez `--png-dir`, `:296`), więc nie ma obrazu z runnera; (b) `siege-m0-g0-snull@1280x720` różni się web/port na CI i jest identyczny lokalnie, a Operator sam pisze „Nierozstrzygnięte: czy … jest realną różnicą wizualną”; (c) nie sprawdzono hipotezy „Chromium/fonty”, np. przez uruchomienie ui3b lokalnie na tej samej przeglądarce co CI (Playwright Chromium z `PLAYWRIGHT_DIR`) i porównanie sha PIX z bazą. Oczekiwana poprawka: (1) wykonać test hipotezy na Playwright Chromium lokalnie (ui3b, sha PIX web/port vs baza); (2) do kroku CI dodać `--png-dir` i `actions/upload-artifact` dla przebiegu z `--pix-report-only`, żeby para siege-m0 dała się obejrzeć; (3) do czasu tego zmienić tekst `pix_reason` i komentarz na „hipoteza, nie ustalone”.

2. `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui3c.mjs:889` oraz `run-repin-ui3d.mjs:509-510` oraz linia kroku `.github/workflows/frontend-v2.yml:294-296`: bramka PIX wyłączona dla ui3c i ui3d bez dowodu z CI. Operator sam pisze, że ui3c i ui3d „NIE doszły do wykonania w CI” i przełączył je „prewencyjnie”. Dispatch r2 wymagał: „sprawdź … czy krok w ogóle do nich doszedł w CI (jeśli nie, zmierz)”. Zmierzono tylko lokalnie (PIX 0 różnych). Oczekiwana poprawka: ui3c i ui3d zostają przy domyślnej bramce PIX (bez `--pix-report-only`), aż CI pokaże faktyczną rozbieżność; jeśli padną, to jest uczciwy sygnał i wtedy decyzja o raporcie z powodem na podstawie dowodu.

3. Warunek fallbacku z dispatchu („jeśli zrzutów PIX nie da się uczynić przenośnymi, rozdziel”) nie jest wykazany. Operator nie wykonał żadnej próby uczynienia PIX przenośnym (ustalenie 1 pkt 1) ani nie sprawdził wariantu zgodnego z przeglądarką runnera. Skutek: w CI rozbieżności PNG w ui3b/c/d nie czerwienią i nie są dostępne do obejrzenia. Dla ui3b to 10 nieoczekiwanych i 9 nieaktualnych wpisów PIX, których realnej przyczyny nikt nie zna. Oczekiwana poprawka: najpierw test z ustalenia 1; fallback dopiero po jego wyniku, z tekstem powodu opartym na wyniku testu.

4. `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` (poza allowlistą tematu, zmiany trackera `916db9b532` i wcześniejsze, sprzed bazy r2): nie jest częścią r2 i nie wymaga zmiany w tej rundzie, ale przed integracją trzeba potwierdzić, że to commity orkiestratora, a nie Operatora. Kategoria: pre_existing, poziom informacyjny.

5. Co zostało zweryfikowane i jest poprawne: `pix-gate.mjs` odrzuca flagę bez powodu (exit 2) i flagę z `--` na miejscu powodu; `reconcileBaseline` z `ignoreKinds` filtruje PIX z obu stron, a stale DOM nadal czerwieni (testy); w `run-repin-ui3b.mjs` PIX nie wchodzi do `diffs` w trybie raportu, a DOM/VEC/ERR/COVER zostają bramkowane; ui2c bez zmian (PNG bramkowane, CI run 52827421726 EXIT 0, 0 różnic); `actionlint` i KOD-EN zielone; baza `expected-repin-ui3b-diffs.json` nie przeklasyfikowana i bez nowych wpisów.

DEFENSE: tak. Do naprawy: ustalenia 1-3. Ustalenie 4 bez poprawki w tej rundzie.

NASTĘPNY KROK: Obrona r2 (ustalenia 1-3): przeprowadzić test hipotezy przeglądarki na Playwright Chromium, dodać zapis PNG i artefakt dla przebiegu raportowego, przywrócić bramkę PIX dla ui3c/ui3d, przeformułować powód na hipotezę albo na wynik testu. Następnie Evaluator r3 na tym samym ID.

DEPLOY/PUSH: NIE WYKONANO
