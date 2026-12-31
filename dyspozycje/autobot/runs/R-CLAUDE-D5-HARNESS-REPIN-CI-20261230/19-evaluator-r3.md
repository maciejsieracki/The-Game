# 19-evaluator-r3 — R-CLAUDE-D5-HARNESS-REPIN-CI-20261230

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-20261230
GOAL: Ocena rundy 3 (Evaluator) na commicie b5e8750b81e9c58bfef02bd4ce27a3a83578dc30 (gałąź claude-wip/d5-repin-ci), baza zakresu r2 308c7182cd, baza dispatchu b26a56325f. Sprawdzenie zakresu diffu, kryteriów Z1–Z5 i dopisków r2 w świeżym worktree.
ZMIANY/COMMIT: Ocenianego commita nie zmieniano. Diff r3 (b5e8750b81 vs 77f40613f9): `.github/workflows/frontend-v2.yml` (komentarz i `pix_reason`), `src-tauri/frontend-v2/tools/dom-harness/pix-gate.mjs` (nagłówek). Diff od bazy dispatchu b26a56325f: wszystko z allowlisty poza `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` (patrz ustalenie 3). Świeży worktree `eval-ARNESS-REPIN-CI-20261230-r3` usunięty; `npm ci --ignore-scripts` w jego `src-tauri/frontend-v2` (potrzebne do testów z esbuild).
TESTY:
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` (src-tauri/frontend-v2): 207 testów, 202 pass, 0 fail, 5 skipped. Bez `npm ci` 21 testów padało na brakującym `esbuild`; to brak środowiska, nie wada kodu.
- `node --test tools/dom-harness/*.test.mjs`: 61/61 pass (w tym baseline-compare 11 i pix-gate 5, łącznie 16/16 w dwóch plikach testowych).
- `node tools/check-dom-harness-ci.mjs`: ok, harness files reached from CI: 12; `check-dom-harness-ci.test.mjs` 15/15 pass.
- Repo root: `node tools/check-web-pins-ci.test.mjs` 9/9 pass; `bash .github/scripts/web-pins.test.sh` rc 0; `web-pins.sh sha repin-ui3-9b019a7d` = 9b019a7d89090c7491a4c2ad75278a7a60d42a90 (zgodny z web-pins.tsv).
- `check-frontend-ci-paths.test.mjs` 11/11 pass.
- `node --test tools/bramki-przed-push.test.mjs`: 66/66 pass.
- `actionlint .github/workflows/frontend-v2.yml`: rc 0.
- `git diff --check b26a56325f b5e8750b81 -- . ':!dyspozycje'`: rc 0.
- `node tools/i18n/check-new-code-en.mjs --base b26a56325f2764beceadc4d986d2fb9e2ebfb7b9`: 0 trafień, rc 0, 2 ostrzeżenia (ustalenie 5).
- Pomiar własny ui3b (HeadlessChrome 159, Chromium z /usr/bin/google-chrome, pin 9b019a7d8 przez git archive, tryb bramkowany, bez `--pix-report-only`): EXIT 0; `BAZA-ODSTEPSTW: zaobserwowano=35 dopasowano=35 nieoczekiwanych=0 nieaktualnych=0`; `scen=173 kroków=1049 zrzutów=22 PIX_różnych=9 asercji_pokrycia=55/55 błędów_strony=0 różnic=0`; `webVectorsSha256=08e0c960…` (zgodny z operatorem). Czas 2 min 35 s real, 23,6 s user.
- Nie odtworzone przeze mnie: mutacje N1/N4, przebieg ui2c/ui3c/ui3d, powtarzalność (2 przebiegi), czasy na runnerze. Podaję wartości operatora jako niezweryfikowane.
BLOKADY: brak blokad technicznych. Dwie wady w zakresie tematu (ustalenia 1 i 2) wymagają poprawki przed Final Control.
RUNDY: 3/10 wg dispatchu r3 (nagłówek 00-dispatch mówi „1/5”, sprzeczność nierozstrzygnięta, patrz ustalenie 4).
NASTĘPNY KROK: Operator r4 (ten sam ID): poprawki ustaleń 1–2 i decyzje 3–4; potem Evaluator r4.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. [Z4, wada] Mutacja N4 nie czerwieni. Dispatch wymaga, aby mutacje N1 i N4 z poz. 54 czerwieniły po zmianie. Operator zmierzył N4 jako EXIT 0 (zaobserwowano=32 dopasowano=32), bo gałąź `MAX_TYPY_CYWILIZACJI_MENU` (`gra/src/ui/newGameFlow.ts`, fallback przy pustej `civRosterRows()`) nie jest osiągana w żadnym scenariuszu ui3b. Dispatch dopuszcza „opisz, czego brakuje” tylko wtedy, gdy porównanie nie mieści się w allowliście. Tu mieści się w `src-tauri/frontend-v2/tools/dom-harness/**` (scenariusz z pustą listą cywilizacji wzorem `__ngEmpty` z `run-repin-ui2f.mjs:237,255`, plus porównanie web vs port). Oczekiwana poprawka: dodać scenariusz z pustą listą w `run-repin-ui3b.mjs` (sekcja `NG_SCEN` i `NG_DRIVER`), uzgodnić zachowanie strony web przy pustej liście i sprawdzić, że N4 daje EXIT 1. Jeśli operator uważa, że to poza zakresem, to wymaga decyzji orkiestratora, a nie cichego „częściowo”.

2. [CI, wada względem r2] PNG nieprzenośne, a bramka PNG nadal włączona dla trzech z czterech harnessów. Dopisek r2 wymagał: jeśli zrzutów PIX nie da się uczynić przenośnymi, PIX raportowany z jawnym powodem i testem. Przyczyna różnicy PNG na runnerze nie jest ustalona (operator sam to pisze w `frontend-v2.yml` i `pix-gate.mjs`). Mimo to:
   - `.github/workflows/frontend-v2.yml:298-301`: `--pix-report-only` dostaje tylko ui3b. ui2c (`run-repin-ui2c.mjs`, PIX z progiem 0 w pętli porównań, nie zmieniany w tym temacie), ui3c (`run-repin-ui3c.mjs`) i ui3d (`run-repin-ui3d.mjs`) bramkują PNG.
   - Pętla jest fail-fast (set -e). Jeśli ui2c, które biegnie pierwsze, czerwieni na PNG z tej samej nieustalonej przyczyny, to ui3b, ui3c i ui3d się nie wykonują i artefakt `repin-pix` (`upload-artifact`, `if: always()`) zawiera tylko część dowodu, którego workflow ma dostarczyć.
   - Operator uzasadnia bramkę ui3c/ui3d tym, że lokalnie PNG są zgodne. Lokalny przebieg nie dowodzi zgodności na runnerze, bo runner już raz dał inne bajty dla tego samego builda Chrome 153.
   Oczekiwana poprawka: albo (a) `--pix-report-only "<powód>"` dla ui2c, ui3c, ui3d z tym samym powodem co ui3b (PNG raportowane, DOM/VEC/ERR/COVER bramkowane), albo (b) jawna decyzja właściciela, że ui2c/ui3c/ui3d bramkują PNG mimo nieustalonej przyczyny, z zapisem tej decyzji w raporcie. W obu przypadkach: zmienić pętlę tak, by wszystkie cztery harnessy zostały uruchomione i zebrały PNG nawet po czerwonym kroku (np. zbieranie kodu wyjścia zamiast przerywania), albo uzasadnić fail-fast. Dla ui2c komentarz w YAML już mówi, że jest czerwony na starym pinie, więc PNG-gate może czerwienić od pierwszego przebiegu.

3. [zakres, decyzja] Diff od bazy dispatchu b26a56325f zawiera `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` (poza allowlistą) z commitów 916db9b532, ae48a3724c, 5542828bea, e958e9c9b7, 74af1607b4, abef54c152 (i starszych, dotyczących innych tematów). To nie jest commit tego tematu w sensie dispatchu. Ocena kodu nie zmienia się, ale integracja nie może objąć tego pliku bez potwierdzenia orkiestratora. Oczekiwana decyzja: potwierdzić, że pliku nie integrujemy w tym temacie (wyłączyć z diffu integracji), i nie traktować tych commitów jako dowodu zakresu. Operator sam to zgłosił w pkt 6 raportu r3.

4. [proces, decyzja] Sprzeczność limitu rund: nagłówek `00-dispatch.md` mówi „RUNDA: 1/5” i „po 5 rundach LIMIT-5-EXCEEDED”, dopisek i dispatch r3 mówią „Runda 3/10”. Decyzja orkiestratora, nie Evaluatora. Do czasu decyzji numer rundy w raportach zostaje 3.

5. [KOD-EN, nit] `check-new-code-en` zwraca 2 ostrzeżenia (nie blokują, rc 0): `.github/workflows/frontend-v2.yml:273-274`, polskie słowo „ustaw” w komentarzu w nazwie sceny `ng-k4-ustawienia`. Oczekiwana poprawka: w komentarzu opisać scenę po angielsku (np. „settings scene”) zamiast nazwy polskiej, albo zostawić nazwę w `frontend-v2.yml` tylko w kodzie, nie w komentarzu.

6. [Z2, nit, niezweryfikowane] `timeout-minutes: 12` dla kroku (`frontend-v2.yml:285`) i `timeout-minutes: 25` dla joba (`:88`) wynikają z pomiaru na czterordzeniowym komputerze deweloperskim pod obciążeniem (suma ok. 5,2 min real, 48 s CPU), nie z runnera (2 vCPU). Operator to zaznacza w komentarzu. Kryterium Z2 („próg uzasadniony pomiarem”) jest spełnione tylko częściowo, do czasu pierwszego przebiegu CI. Oczekiwana poprawka: po pierwszym CI skorygować progi z logu albo wprost wpisać, że próg jest nieweryfikowany. Bez zmian kodu w tej rundzie.

7. [baseline, uwaga] `expected-repin-ui3b-diffs.json` vs baza dispatchu: 39 → 35 wpisów, dodane 17, usunięte 21 (wszystkie usunięte to DOM `RUST_START_STEP` z hashami sprzed zmiany kroku startu; wszystkie dodane to DOM `RUST_START_STEP` (14) i `NOT_IMPLEMENTED_DISABLED` (3 w `#0` scen `*-start`, `ng-prefs`/`wstecz-dalej`) plus wpisy PIX bez zmian w liczbie 9). Kategoria `NOT_IMPLEMENTED_DISABLED` zapisuje, że port daje `autoBuildEnabled:false` tam, gdzie web daje `true` (różnica parametru startu, nie tylko UI). To znane odstępstwo, uzasadnione w `purpose`, ale znaczy, że porównanie parametrów startu dla tych scen jest świadomie tolerowane przez bazę. Nie wada, ale Final Control powinien to zobaczyć jawnie. Nie zweryfikowałem, czy `ng-k4-start-domyslne` i `ng-prefs-*` mają w web odpowiedni `onStart` (operator podaje `web starts on the last nav` bez wskazania linii; nie sprawdzałem w gra/src).

8. [pozytywne, potwierdzone] Pliki `pix-gate.mjs`, `baseline-compare.mjs` i ich testy są czyste funkcjonalnie: domyślnie PIX bramkowany, `--pix-report-only` wymaga niepustego powodu (błąd, EXIT 2), pusta wartość i kolejna flaga są odrzucane; NIEOCZEKIWANA i NIEAKTUALNY liczone wg tej samej reguły co przed zmianą. Zmiana r3 nie zmienia logiki (tylko komentarz i `pix_reason`).
