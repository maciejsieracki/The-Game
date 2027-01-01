# 20-obrona-r3 — R-CLAUDE-D5-HARNESS-REPIN-CI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-20261230
GOAL: Obrona rundy 3. Odpowiedź na zarzuty 1–7 Evaluatora (19-evaluator-r3.md), naprawa zarzutów 1, 2, 5, 6, weryfikacja zarzutu 7, decyzje 3 i 4 zostawione orkiestratorowi (zgodnie z dispatchem r3).
ZMIANY/COMMIT: baza rundy b5e8750b81; commit tej rundy na gałęzi claude-wip/d5-repin-ci (pełny SHA w polu `commit` odpowiedzi strukturalnej). Pliki allowlisty zmienione w commicie: `.github/workflows/frontend-v2.yml`; `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui3b.mjs`; `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2c.mjs`; `src-tauri/frontend-v2/tools/dom-harness/mutate-repin-ui3b.mjs`; `src-tauri/frontend-v2/tools/dom-harness/expected-repin-ui3b-diffs.json`; ten raport. Bez zmian w `gra/`, w kodzie aplikacji (`src-tauri/frontend-v2/src/**` bez zmian: mutacje przywrócone bajtowo, `cmp` OK, `git status src` czysty), w `package.json`, `web-pins.tsv`, mapie bramek. `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` NIE jest w tym commicie.

## Odpowiedzi na zarzuty (numer = numer zarzutu z 19-evaluator-r3.md)

1. PRZYJMUJĘ. Mutacja N4 (`MAX_TYPY_CYWILIZACJI_MENU`, `gra/src/ui/newGameFlow.ts` na pinie 9b019a7d8 / `src/ui/newGameFlow.ts` portu) teraz czerwieni.
   - Scena `ng-pusta-lista-start` (`run-repin-ui3b.mjs`, `NG_SCEN` i `NG_DRIVER`, op `showEmpty`): dane `civs.cywilizacje = []` (gałąź fallbacku `civRosterRows().length > 0 ? … : MAX_TYPY_CYWILIZACJI_MENU`), a `getCivs` zwraca jedną cywilizację. Bez `getCivs` krok „Epoka” blokuje „Dalej” (`canNext = epochHasCivs(selEpoch)`, web `newGameFlow.ts:2413-2416`), więc fallback nie jest osiągalny. Ustawienie „Liczba cywilizacji” (`row`, 3 kliknięcia w prawo) przekracza limit, a `onStart` podaje `civTypesCount`.
   - Zgodność web = port: pełny bieg ui3b EXIT 0, `BAZA-ODSTEPSTW: zaobserwowano=37 dopasowano=37 nieoczekiwanych=0 nieaktualnych=0`, `asercji_pokrycia=57/57`, `błędów_strony=0`, `różnic=0` (log: `r3-full.log`).
   - Mutacja N4 (kopia pliku, `sed` na stałej, bieg ui3b, przywrócenie, `cmp` OK): EXIT 1. `NIEOCZEKIWANA ng-pusta-lista-start DOM #0`: web `civTypesCount":7`, port `civTypesCount":2` (log: `r3-N4.log`).
   - Mutacja N1 (`DEFAULT_PLAYER_CIV_ID = 'grecy'`), ten sam tryb `--kinds ng`: EXIT 1, 39 wierszy NIEOCZEKIWANA (log: `r3-N1.log`).
   - Nowa mutacja N5 w `mutate-repin-ui3b.mjs` (stała limitu, fallback): `WYKRYTA #19` (EXIT 1 względem bazy `--kinds ng`, log: `r3-mut-n5.log`).
   - Uwaga o numeracji: w `mutate-repin-ui3b.mjs` numer N4 oznacza inną mutację (usunięcie parametru `autoBuildEnabled`). Mutacja z poz. 54 (MAX) ma numer N4 w `mutate-newgame.mjs`. To kolizja nazw; nie ujednolicano jej w tej rundzie (decyzja orkiestratora, czy ujednolicić).
   - Nie odtworzono: pełnego przebiegu `mutate-repin-ui3b.mjs` (28 mutacji), wykonano tylko zakres [19,20).

2. PRZYJMUJĘ. Krok „Harnesy repin” w `.github/workflows/frontend-v2.yml` (linie ok. 264–309):
   - `--pix-report-only "$pix_reason"` dla wszystkich czterech harnessów (ui2c, ui3b, ui3c, ui3d), z tym samym powodem. DOM, VEC, ERR i COVER nadal bramkowane.
   - Pętla bez fail-fast: każdy harness biegnie; błąd zbierany przez `node … || { echo "::error::…"; repin_rc=1; }`; na końcu `exit "$repin_rc"`. Krok `upload-artifact` (`if: always()`) dostaje PNG wszystkich czterech.
   - `run-repin-ui2c.mjs` dostał `pixGate` (ten sam wzorzec co ui3b: import, parsowanie z EXIT 2 przy pustym powodzie). Przy `--pix-report-only` różnica PNG nie kończy biegu, ale wpis nieaktualny w odmianie liczebnika (`odm`, eq) nadal liczy się jako różnica.
   - Lokalny przebieg w układzie CI (te same cztery harnessy, ta sama kolejność, flagi `--pix-report-only` i `--png-dir`, pin 9b019a7d8 przez `git archive`, Chromium 159): wszystkie EXIT 0. Czasy real: ui2c 36 s, ui3b 152 s, ui3c 42 s, ui3d 77 s (razem ok. 307 s). `PIX-REPORTED`: ui3b `differing=9` (zgodne z bazą), ui2c/ui3c/ui3d `differing=0`. Logi: `r3-ci-like/*.log`.
   - Wybór: PNG report-only także dla ui2c/ui3c/ui3d to zastosowanie reguły r2 (ta sama hipoteza, ten sam runner i potok PNG). Przywrócenie bramki PNG dla któregokolwiek z nich po ustaleniu przyczyny jest decyzją właściciela. Ten punkt jest zapisany w komentarzu YAML.

3. PRZYJMUJĘ (bez zmiany kodu). `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` nie należy do commita tej rundy (`git show --stat` commita: pięć plików, wszystkie w allowliście). Wykluczenie z zakresu integracji wynika z pkt 3 dispatchu r3 i jest decyzją orkiestratora. Commitów 916db9b532, ae48a3724c, 5542828bea, e958e9c9b7, 74af1607b4, abef54c152 nie rozstrzygam i nie traktuję ich jako dowodu zakresu.

4. DO DECYZJI CZŁOWIEKA. Sprzeczność limitu rund jest w materiałach wejściowych, nie w wytworze:
   - `00-dispatch.md` (gałąź claude-wip/d5-repin-ci): `RUNDA: 1/5`, procedura „Po 5 rundach LIMIT-5-EXCEEDED”.
   - Dispatch r3: `Runda 3/10`.
   Numer rundy w tym raporcie to 3 (zgodnie z dispatchem r3). Rozstrzygnięcie należy do orkiestratora.

5. PRZYJMUJĘ. Komentarze dodane w tej rundzie są po angielsku. Nazwa sceny z polskim członem nie występuje już w komentarzach YAML (zastąpiono opisem „settings scene @WxH”). `node tools/i18n/check-new-code-en.mjs --base b26a56325f2764beceadc4d986d2fb9e2ebfb7b9` na commicie tej rundy: `new-code-en: 0 hit(s); 0 warning(s)`, mode=error.

6. PRZYJMUJĘ jako „nieweryfikowane”. Progi `timeout-minutes: 12` (krok, YAML ok. linii 285) i `timeout-minutes: 25` (job, ok. linii 88) pozostają z pomiaru na 4-rdzeniowym komputerze deweloperskim (ok. 5,2 min). W komentarzu YAML są jawnie oznaczone jako NIEZWERYFIKOWANE na runnerze (2 vCPU) z poleceniem korekty z logu pierwszego przebiegu CI. Lokalny przebieg CI-like tej rundy (ok. 5,1 min) to nie jest pomiar runnera. Brak przebiegu CI w tej rundzie (agenci nie pushują).

7. PRZYJMUJĘ (zweryfikowane, baza bez zmian). Tolerancja `NOT_IMPLEMENTED_DISABLED` dla `autoBuildEnabled` jest zawężona do trzech wpisów DOM `#0` (log startu): `ng-k4-autobuild-wl-start`, `ng-k4-autobuild-lewo-start`, `ng-k4-wl-wstecz-dalej`.
   - Web (`gra/src/ui/newGameFlow.ts` @9b019a7d8:2187): `autoBuildEnabled: settingValue('auto_build_enabled') === 'Włączona'`. Po kliknięciu wiersza web daje `true`.
   - Port (`src/ui/newGameFlow.ts:1856`): `auto_build_enabled: 'ng-unsupported-auto-build'` w `unsupportedStartSetting`. Przy `:2096-2097` strzałki wiersza są wyłączone (`left.disabled = right.disabled = !!unsupportedStart`), więc port nie może zmienić wartości; `onStart` portu zostaje `false`.
   - To świadoma luka portu (wiersz wyłączony w porcie), nie błąd harnessu. Harness pokazuje ją w bazie zamiast ją ukrywać.
   - `ng-k4-start-domyslne`, `ng-prefs-wl`, `ng-prefs-zle`: wpis `log #0` jest zgodny (brak wpisu w bazie). Pilnuje tego dump (`--dump-diffs`) i asercje `expect` po stronie weba.
   - Decyzję, czy akceptować tę lukę jako odstępstwo, zostawiam Final Control (zgodnie z pkt 7 Evaluatora).

## Zmiany w bazie różnic (`expected-repin-ui3b-diffs.json`)

- Dodano 2 wpisy `RUST_START_STEP` dla sceny `ng-pusta-lista-start` (`DOM #1`, `DOM #2`, id d17894b7…). Różnica to ten sam kształt co w innych scenach `*-start`: web w kroku generowania, port w kroku podsumowania „Utwórz grę”. Wpis `#0` (log `onStart`) jest zgodny, bez wpisu.
- Łącznie 37 wpisów (było 35). `webVectorsSha256` zmienił się z `08e0c960…` na `a0222251…` po dodaniu sceny (nowe wektory). Fixtura `fixtures/repin_ui3b-web-vectors.json` nie została odświeżona; nic w repo jej nie czyta (przeszukano `*.mjs`, `*.json`, `*.yml`, `*.sh`, `*.ts`).

## Testy (stan commita tej rundy)

- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` (src-tauri/frontend-v2): 207 testów, 202 pass, 0 fail, 5 skipped.
- `node --test tools/dom-harness/*.test.mjs`: 61/61 pass.
- `node tools/check-dom-harness-ci.mjs`: ok, harness files reached from CI: 12. `check-dom-harness-ci.test.mjs`: 15/15.
- `node --test tools/check-frontend-ci-paths.test.mjs`: 11/11. Dynamiczny strażnik (`--dynamic <probe-log>`) wymaga logu CI, nie uruchomiono.
- Repo root: `node --test tools/check-web-pins-ci.test.mjs`: 9/9. `bash .github/scripts/web-pins.test.sh`: rc 0. Dynamiczny `check-web-pins-ci.mjs --job … --log …` wymaga logu CI, nie uruchomiono.
- `node --test tools/bramki-przed-push.test.mjs`: 66/66.
- `actionlint .github/workflows/frontend-v2.yml`: rc 0.
- `git diff --check`: rc 0.
- `check-new-code-en --base b26a56325f…`: 0 trafień, 0 ostrzeżeń.
- ui3b pełny (Chromium 159, `/usr/bin/google-chrome`): EXIT 0; `scen=174 kroków=1052 zrzutów=22 PIX_różnych=9 asercji_pokrycia=57/57 błędów_strony=0 różnic=0`.
- Cztery harnessy w układzie CI-like (sekcja odpowiedzi 2): wszystkie EXIT 0.
- Cargo: nie używany; katalog `.target` nie powstał.

## Nieodtworzone / ryzyka

- Powtarzalność (2 przebiegi) i czasy na runnerze: bez CI (push zakazany w tym temacie).
- Przyczyna różnicy PNG na runnerze: nieustalona (hipoteza z r3 bez zmian: fonty lub stos renderowania runnera). Artefakt `repin-pix-<run>` z pierwszego przebiegu CI da dowód.
- Mutacje N1/N4 z `mutate-repin-ui3b.mjs` (autoBuild, numery N1–N4 tamtego harnessu) nie były ponownie uruchomione w tej rundzie; pełny `mutate-repin-ui3b.mjs` nie był uruchamiany.
- `expected-repin-ui3b-diffs.json`: wpisy `NOT_IMPLEMENTED_DISABLED` w scenach `*-start` (sekcja 7) to świadoma tolerancja luki portu, do decyzji Final Control.

## Pytania do orkiestratora (nie rozstrzygane przez Obronę)

- Pkt 4: limit rund (1/5 czy 10).
- Pkt 3: potwierdzenie wykluczenia ZADANIA-DZIALOW.md z integracji.
- Pkt 2 (opcjonalnie): czy przywrócić bramkę PNG dla ui2c, ui3c, ui3d.
- Kolizja numerów N4 między `mutate-newgame.mjs` a `mutate-repin-ui3b.mjs`.

## NASTĘPNY KROK

Final Control r3 (ten sam ID, ta sama gałąź): sprawdzić N1/N4/N5, zmiany w `frontend-v2.yml` (pętla i `--pix-report-only`), wpisy bazy (w tym tolerancję `NOT_IMPLEMENTED_DISABLED`, sekcja 7) oraz rozstrzygnięcia pkt 3 i 4. Po autoryzacji push właściciela: przebieg CI dla nowego SHA (czasy kroku, artefakt `repin-pix`, skorygowanie progów z logu).

ODPOWIEDZI (Obrona): patrz sekcja „Odpowiedzi na zarzuty” powyżej.

BLOKADY: brak blokad technicznych lokalnie. Zewnętrzne: push i CI (zakazane w tym temacie); decyzje z pkt 3, 4 (i opcjonalnie 2) należą do orkiestratora/właściciela.

RUNDY: 3/10 wg dispatchu r3 (nagłówek 00-dispatch: 1/5, sprzeczność, pkt 4).

DEPLOY/PUSH: NIE WYKONANO
