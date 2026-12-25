# 10-operator-r1 — R-CLAUDE-D5-WEB-COMPARE-TREND-20261225, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-TREND-20261225
GOAL: Wynik web_compare pokazuje, które sceny i ROI pogorszyły się względem ostatniego zielonego przebiegu rust-renderer na wip, zanim przekroczą próg. Progi (MAE 8, BAD% 12, SSIM 0,90) i wynik joba bez zmian.
ZMIANY/COMMIT: Commit na gałęzi claude-wip/d5-wc-trend (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wc-trend), baza c30a5820539ef0788df415a3f3cdd7f370e09ce6. SHA końcowego commita: pole `commit` wyniku. Allowlista: .github/workflows/rust-renderer.yml; tools/web-compare-podsumowanie.mjs i .test.mjs; tools/bramki-przed-push.map.json; katalog runu. Bez zmian w compare.mjs, run.sh, kodzie renderera i w gra/.
TESTY: zob. sekcja 5.
BLOKADY: Ścieżka pobrania bazy w CI nie została uruchomiona (agenci nie pushują i nie odpalają CI; artefakty są zablokowane przez proxy 403 z tej maszyny). Do potwierdzenia po mergu do wip. Próg ostrzeżenia jest przyjęty, nie zmierzony (sekcja 3).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator R1: przegląd commita względem allowlisty i kryteriów T1–T7, w szczególności decyzji T1 i przyjętych progów.
DEPLOY/PUSH: NIE WYKONANO

## 1. Pomiar PRZED

- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 359/359, 12,8 s wall, 10,5 s user.
- `actionlint .github/workflows/rust-renderer.yml`: exit 0.
- `tools/web-compare-podsumowanie.test.mjs`: 18/18.

## 2. T1 — źródło bazy (decyzja techniczna)

Wybrano wariant (a): osobny mały artefakt `web-compare-baseline-<run_id>` z samymi plikami `metrics.json` i `info.json` (runId, headSha). Wysyła go push-run zielonego przebiegu na wip, po web-compare. PR pobiera ostatni taki artefakt przez `gh run list --event push --status success` i `gh run download`. Uprawnienie `actions: read` jest dodane tylko w jobie web-compare.

Porównanie:
- (a) Artefakt z metrics.json. Koszt: 114 plików. Średni rozmiar prawdziwego metrics.json z dyspozycje/autobot/runs to ok. 2,3 KB (272 528 B / 120 plików), czyli ok. 0,26 MB przed kompresją. Termin: retention 30 dni. Brak ręcznej aktualizacji, a baza jest wspólna dla działów, bo to ostatni zielony wip. Ryzyko: brak bazy, gdy przez 30 dni nie było zielonego pusha, albo błąd API. Wtedy summary pisze „No baseline” z powodem, a job pozostaje zielony.
- (b) Plik bazowy w repo. Wymaga ręcznej aktualizacji po każdej celowej zmianie obrazu i daje konflikty przy równoległych PR-ach. Automatyczna aktualizacja z CI wymagałaby `contents: write`, czyli nowego uprawnienia poza zakresem. Odrzucone.
- (c) Pełny artefakt `web-compare-<run_id>` (ok. 26 MB wg dispatchu). Około 100 razy większy transfer przy tym samym terminie. Odrzucone.

Niezmierzone: czas pobrania w CI. Artefakty są zablokowane przez proxy, a `gh run download` sprawdzono tylko na atrapie `gh` (sekcja 5).

## 3. T2 — szum (dane z logów)

Logi joba „Web vs Rust screenshot comparison” pobrano przez `gh api repos/.../actions/jobs/<id>/logs` dla 10 zielonych przebiegów na wip: 51568070388, 51575480121, 51582413534, 51598345661, 51657566815, 51670077299, 51682977901, 51686292978, 51696516916, 51719566092. Wartości MASKED i ROI wyciągnięto skryptem z katalogu scratchpad (wc-trend-tools). Log drukuje MAE i BAD% z dokładnością 0,01, a SSIM z dokładnością 0,0001.

Różnice max − min między przebiegami dla tego samego klucza (scena lub ROI):
- Ten sam kod renderera, silnika i view-model (51686292978 i 51696516916; identyczne drzewa rust-port/renderer, engine i view-model): 113 wartości scen i 1479 wartości ROI, różnica 0 we wszystkich (MAE, BAD%, SSIM).
- 6 przebiegów z różnym kodem (51657566815, 51670077299, 51682977901, 51686292978, 51696516916, 51719566092): wartości scen (111 kluczy) bez różnic. ROI: MAE różni się najwyżej o 0,01 (2 z 1409 kluczy), SSIM najwyżej o 0,0001 (1 z 1409 kluczy).
- 10 przebiegów (łącznie ze starszym kodem): scena SSIM max 0,0106 (p90 0,0013), scena MAE max 0,38 (p90 0,08), ROI SSIM max 0,0056 (p90 0,0001). Te różnice pochodzą z różnic w kodzie między commitami, nie z szumu, więc są górnym ograniczeniem, a nie pomiarem szumu.
- Wszystkie 10 logów podaje ten sam sterownik: Mesa 26.2.4, llvmpipe. W próbie nie widać zmiany środowiska.

Wniosek: szum przy tym samym kodzie wynosi 0 w rozdzielczości druku. Próg ostrzeżenia nie jest więc zmierzonym limitem szumu. Przyjęto próg ostrożny (przyjęty, nie zmierzony):
- MAE wzrost ≥ 0,05, czyli 5 razy największa zaobserwowana różnica ROI MAE (0,01);
- SSIM spadek ≥ 0,001, czyli 10 razy największa zaobserwowana różnica ROI SSIM (0,0001).

Ograniczenia: tylko jedna para przebiegów tego samego kodu; brak danych o zmianach obrazu runnera poza jedną wersją Mesa; próg nie jest wartością statystyczną.

## 4. Zmiany

- `tools/web-compare-podsumowanie.mjs`: opcja `--baseline <dir>`. Funkcje `loadBaseline`, `compareWithBaseline`, `trendMarkdown`. Progi `TREND_MAE_WORSE = 0.05` i `TREND_SSIM_WORSE = 0.001`, przyjęte. Tabela „Worse than the last green run” (scena lub ROI, było, jest, różnica) i jedno ostrzeżenie `trend: ...` przy pogorszeniach. Poprawy i zmiany poniżej progu nie są wymieniane. Nowe sceny są wymienione osobno. Uszkodzona baza daje osobne zdanie i ostrzeżenie. Brak bazy daje zdanie „No baseline: <powód>” i nigdy „bez pogorszeń”. Werdykt i kod wyjścia (0) bez zmian.
- `tools/web-compare-podsumowanie.test.mjs`: 10 nowych testów (18 → 28).
- `.github/workflows/rust-renderer.yml`, job web-compare:
  - `permissions: contents: read, actions: read`, tylko w tym jobie;
  - krok „Baseline of the last green run on wip” (zawsze `exit 0`, powód w `reason.txt` przy błędzie);
  - krok summary z `--baseline "$RUNNER_TEMP/web-compare-baseline"`;
  - na końcu, tylko dla zielonego push na `rust-port-wip/civ3-claude-20261220`: kopiowanie metrics.json i info.json oraz upload `web-compare-baseline-<run_id>` (retention 30 dni). Oba kroki mają `continue-on-error: true`, więc błąd bazy nie czerwieni joba.
- `tools/bramki-przed-push.map.json`: rozbieżność K2 dla wywołania z `--baseline` (lokalna bramka uruchamia skrypt bez bazy) i opis bramki testów podsumowania.

## 5. Testy PO i bramki

- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 369/369 (359 + 10), 29,3 s wall, 11,3 s user. Czasy zmierzone przy obciążeniu rdzeni przez inne tematy, więc porównanie z PRZED jest orientacyjne.
- `actionlint .github/workflows/rust-renderer.yml`: exit 0 (po poprawkach SC2115 i SC2231 w nowych krokach).
- `node tools/check-web-compare-high.mjs`: exit 0 (57 scen w SCENES, 57 w kroku high, 0 wyjątków).
- `node tools/rust-testy-po-lint.mjs`: exit 0. `node --test tools/web-compare-pin.test.mjs`: 3/3. `node --test tools/bramki-przed-push.test.mjs`: 63/63, w tym K2.
- `git diff --check`: exit 0.
- KOD-EN: `node tools/i18n/check-new-code-en.mjs --base c30a5820539ef0788df415a3f3cdd7f370e09ce6` (wynik po commicie, sekcja 6).

Pokrycie próbkami (T6):
- brak zmian (bez wierszy, „None of the 6 compared scenes…”);
- pogorszenie sceny (SSIM −0,02);
- pogorszenie jednego ROI przy dobrej scenie (scena nie jest wymieniona);
- poprawa i szum poniżej progu (SSIM −0,0005, MAE +0,01): bez wierszy;
- MAE +0,10;
- nowa scena wymieniona osobno;
- brak bazy: brak katalogu, brak info.json, wygasły artefakt z reason.txt, zły info.json, brak opcji. Każdy daje zdanie „No baseline” z powodem i brak ostrzeżenia trend;
- baza bez wspólnej sceny: „Nothing was compared”;
- uszkodzona scena w bazie: nazwana, nieporównywana;
- CLI z `--baseline`: exit 0 i jedno `::warning::`; błędna opcja: exit 2.

Mutacja: `for (const roi of row.rois) {` zmienione na `for (const roi of []) {`. Wynik: 1 test czerwony (test ROI), 26 zielonych. Plik przywrócono z kopii (cmp zgodny), potem 28/28.

Dane prawdziwe: 190 metrics.json z dyspozycje/autobot/runs przechodzi `readScene` (177 PASS, 13 FAIL, 0 „no data”).

Atrapa `gh` (skrypt shell wyciągnięty z workflow, uruchomiony w sandboksie): ścieżka sukcesu zapisuje info.json i metrics.json; ścieżka błędu pobrania zapisuje reason.txt; krok przygotowania uploadu tworzy układ `<quality>/<scene>/metrics.json` i info.json; summary wypisuje „Baseline: run 51670077299, commit b0c0a948b74b”. To nie testuje API GitHub ani uprawnień w CI.

Cargo nie był uruchamiany: nie utworzono CARGO_TARGET_DIR i nie było nic do usunięcia. Natywnej aplikacji nie uruchamiano.

## 6. Commit i KOD-EN

Commit w worktree tematu, `git add` konkretnych plików, bez `git add -A`. Trailery: `Co-Authored-By` i `Claude-Session` zgodnie z ustawieniem atrybucji harnessu (Claude Haiku 5.5), a nie wiersz `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Wynik KOD-EN po commicie (`--base c30a5820…`): 0 trafień, 364 dodane linie w 3 plikach objęte kontrolą. Pierwsza wersja testu zawierała polską frazę w asercji; usunięto ją w poprawce tego samego commita (amend).

## 7. Ryzyka i ograniczenia

- Ścieżka pobrania w CI (`gh run download` z `GITHUB_TOKEN` i `actions: read`) nie została uruchomiona. Pierwszy przebieg po mergu do wip pokaże w logu kroku „baseline: run <id>” albo powód.
- Do pierwszego zielonego pusha na wip każdy PR dostanie „No baseline”.
- Próg ostrzeżenia jest przyjęty, nie zmierzony (sekcja 3).
- Bez merge, PR, push, deployu, zmian w gra/, compare.mjs i run.sh.
