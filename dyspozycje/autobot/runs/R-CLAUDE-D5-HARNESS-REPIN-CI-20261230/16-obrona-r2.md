# 16 — Obrona, runda 2/5 — R-CLAUDE-D5-HARNESS-REPIN-CI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-20261230
GOAL: krok „Harnesy repin” ma dawać ten sam wynik lokalnie i na runnerze, a nadal czerwienić przy prawdziwym odstępstwie. Wynik tej rundy: bramka DOM/VEC/ERR/COVER bez zmian; PIX ui2c, ui3c, ui3d bramkowane; PIX ui3b nadal niebramkowane (dowód z CI: różnica bajtów PNG), z dowodem zrzutów w artefakcie CI. Równość lokalna z runnerem NIE jest osiągnięta i nie jest twierdzona.
ZMIANY/COMMIT: allowlista: `.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/tools/dom-harness/pix-gate.mjs` (komentarz nagłówka), `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-REPIN-CI-20261230/16-obrona-r2.md`. Kod aplikacji i `gra/` bez zmian. SHA commita: pole `commit` wyniku (SHA nie może być wpisany w plik, który sam jest w tym commicie).

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ. Przyczyna czerwieni jest oznaczona jako hipoteza we wszystkich miejscach (komunikat `pix_reason`, komentarz kroku, nagłówek `pix-gate.mjs`). Dodano `--png-dir "$RUNNER_TEMP/repin-pix/<harness>"` dla wszystkich czterech harnessów oraz krok `Upload the PNG evidence of the repin harnesses` (`actions/upload-artifact@v4`, `if: always()`, nazwa `repin-pix-<run_id>-<run_attempt>`, retencja 7 dni). Test hipotezy wykonany lokalnie (ui3b, Playwright Chromium z `/opt/pw-browsers/chromium-1243`, UA `HeadlessChrome/159.0.0.0`): `BAZA-ODSTEPSTW: zaobserwowano=35 dopasowano=35 nieoczekiwanych=0 nieaktualnych=0`, `PIX_różnych=9`, wszystkie w bazie (log: `/tmp/claude-0/s/978716030049/scratchpad/r2-ui3b-pw.log`). Na CI (`fe55.log`, linie 6531–6543 i 6785) przeglądarka to Chrome for Testing 153.0.8010.12 (`HeadlessChrome/153.0.0.0`), czyli inny build niż lokalny 159. Pomiar bajtów web-strony tego samego pinu (sha256 pierwszych 16 znaków):
   - `siege-m0-g0-snull@1280x720`: CI `520dfbb69e201af6`, 102862 B; lokalnie `dd75836bca223cca`, 177390 B.
   - `ng-k4-ustawienia@1280x720`: CI `09af7290eae7e8e4`, 609567 B; lokalnie `06f134947a705368`, 808392 B.
   - `ng-k4-ustawienia@360x640`: CI `bfe9c89ee9a19226`, 143659 B; lokalnie `33ea781860ca793a`, 186471 B.
   Bajty web-PNG tego samego pinu różnią się między środowiskami. Przyczyna (build przeglądarki, fonty, czy oba) NIE jest ustalona. Zakres testu: nie udało się uruchomić Chrome 153 lokalnie, więc hipotezy „ten sam build = te same bajty” nie przetestowano. Pozostaje to jako DO ZROBIENIA w następnym przebiegu CI (artefakt `repin-pix-*`).

2. PRZYJMUJĘ. Bramka PIX przywrócona dla ui2c, ui3c i ui3d; `--pix-report-only` zostaje tylko dla ui3b. Dowód w pliku `.github/workflows/frontend-v2.yml`: `if [ "$h" = "run-repin-ui3b" ]; then pix_args=(--pix-report-only "$pix_reason"); fi`. Lokalny przebieg końcowej pętli (bez zmian w kodzie harnessów):
   - ui3c: `PIX_różnych=0 png=12 asercji=14/14 różnic=0`, EXIT 0 (`r2-yml-run-repin-ui3c.log`).
   - ui3d: `PIX_różnych=0 asercji_pokrycia=40/40 różnic=0`, EXIT 0 (`r2-yml-run-repin-ui3d.log`).
   - ui2c: `różnic=0`, EXIT 0.
   Linie `run-repin-ui3c.mjs:889` i `run-repin-ui3d.mjs:509-510` nie wymagały zmian: bramka domyślna działa bez flagi, a flaga jest tylko w workflow.

3. PRZYJMUJĘ Z ZASTRZEŻENIEM. Test z pkt 1 wykonany (wyniki wyżej). Z testu wynika: lokalnie krok nie czerwienieje (0 nieoczekiwanych), a bajty web-PNG różnią się między środowiskami w 3 z 3 porównywalnych par. To pokazuje, że bajtów PNG nie da się porównać między środowiskami bez dodatkowych warunków. NIE pokazano, że przypięcie buildu przeglądarki lub fontów to rozwiązuje. Fallback dla ui3b zostaje wyłącznie dlatego, że CI z 52827421726 pokazał 10 nieoczekiwanych różnic PIX przy zgodnych DOM/VEC (26/26). Fallback zawęziono do ui3b, a pola ui2c/ui3c/ui3d są bramkowane. Tekst powodu w kodzie nazywa to hipotezą.

4. DO DECYZJI CZŁOWIEKA. Nie dotyczy tej rundy: `git diff --stat 308c7182cd84a4fdb9183e577d0bf548a59b907e..HEAD` (zakres r2) nie zawiera `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`. Commity trackera (np. `916db9b532`) są przodkami HEAD tematu oraz `origin/rust-port-wip/civ3-claude-20261220` (tip `539e8fcf9d`), sprawdzone `git merge-base --is-ancestor`. Autor commitów to `Claude <noreply@anthropic.com>` bez oznaczenia roli orkiestratora. Czy to commity orkiestratora, wytwór nie rozstrzyga; potwierdzenie przed integracją po stronie człowieka/orkiestratora.

## Testy (wynik dokładny)

- `node --test tools/dom-harness/pix-gate.test.mjs tools/dom-harness/baseline-compare.test.mjs`: 16/16 pass.
- `node --test src-tauri/frontend-v2/tools/dom-harness/*.test.mjs`: 61/61 pass.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 683/683 pass.
- `node --test tools/bramki-przed-push.test.mjs tools/i18n/*.test.mjs`: 183/183 pass.
- Strażniki CI: `check-frontend-ci-paths.test.mjs` 11/11; `check-dom-harness-ci.test.mjs` 15/15 oraz `check-dom-harness-ci.mjs`: `ok; harness files reached from CI: 12`; `check-web-pins-ci.test.mjs` 9/9. Same skrypty `check-frontend-ci-paths.mjs` i `check-web-pins-ci.mjs` wymagają logu sondy z CI (`--dynamic`, `--log`), więc lokalnie uruchomiono tylko ich testy i użycie.
- `actionlint .github/workflows/frontend-v2.yml`: czysto.
- KOD-EN: `node tools/i18n/check-new-code-en.mjs --mode error --base 308c7182cd84a4fdb9183e577d0bf548a59b907e`: `0 hit(s); 0 warning(s); 138 in-scope added line(s) in 8 file(s)`, exit 0.
- `git diff --check`: czysto.
- Przebieg końcowej pętli harnessów (ui2c, ui3b, ui3c, ui3d, na Playwright Chromium, 4 EXIT 0), 72 pliki PNG zapisane do katalogu `--png-dir`.
- Cargo: nie użyto (nie było potrzeby); katalog `.target` nie powstał.

## Pomiar czasu

Lokalnie: ui3b 2 min 35 s real, 24 s user (`r2-ui3b-pw.log`). Pozostałe harnessy nie mierzone osobno w tej rundzie. Krok 12 min w workflow pozostaje niezweryfikowany na runnerze.

## Uwaga procesowa

- Nagłówek dispatchu podaje `RUNDA: 1/5`, a dopisek r2 mówi „Runda 2/10”. Raport używa 2/5 wg kontraktu raportu i `PROCEDURA NAPRAWCZA` (limit 5). Do potwierdzenia przez orkiestrator.
- Nie uruchomiono reruna CI; nie pushowano.

## BLOKADY

- Przyczyna różnic PIX na runnerze nieustalona; ui3b PIX nadal niebramkowane do czasu dowodu z artefaktu CI.
- Test na buildzie Chrome 153 lokalnie niewykonany.
- Pkt 4: potwierdzenie autorstwa commitów trackera jest decyzją po stronie człowieka/orkiestratora.

RUNDY: 2/5 (ostatni werdykt: runda 1 wymagała odpowiedzi na zarzuty Evaluatora)
NASTĘPNY KROK: Evaluator r2 weryfikuje odpowiedzi 1–4 i zmiany w `.github/workflows/frontend-v2.yml`; następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO
