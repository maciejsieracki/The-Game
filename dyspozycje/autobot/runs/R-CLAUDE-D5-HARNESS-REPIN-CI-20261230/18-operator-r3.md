# 18-operator-r3 — R-CLAUDE-D5-HARNESS-REPIN-CI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-20261230
GOAL: Regresja wykrywana przez repin-ui2c/3b/3c/3d czerwieni CI; porównanie z bazą różnic ma własny test jednostkowy; parametry startu („Utwórz grę”) porównane albo opisano, czego brakuje (Z4). Runda 3: naprawa zarzutów 1–8 z 17-final-control-r2.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-repin-ci, gałąź claude-wip/d5-repin-ci, baza rundy 308c7182cd. Zmienione pliki (allowlista): `.github/workflows/frontend-v2.yml` (komentarz hipotezy PIX i wartość `pix_reason`), `src-tauri/frontend-v2/tools/dom-harness/pix-gate.mjs` (nagłówek: hipoteza zawężona, przeglądarka wykluczona). Brak zmian w `gra/`, kodzie aplikacji, bazie różnic (`expected-repin-ui3b-diffs.json`), mapie bramek, `package.json`, `web-pins.tsv`. Commit: SHA końcowego commita tej rundy w polu `commit` odpowiedzi strukturalnej. Plik `17-final-control-r2.md` pozostaje nieśledzony (nie dodawany do commita tej rundy, bo to wytwór Final Control).

## Odpowiedzi na zarzuty (numer = numer zarzutu z 17-final-control-r2)

1. Z4 (premisa). Premisa dispatchu „harness nie klika Utwórz grę” jest FAŁSZYWA. Klika ją `run-repin-ui3b.mjs:473-476` (op `start`, tylko strona port: `$$('.nb.next')` z tekstem „Utwórz grę”) oraz `run-repin-ui2f.mjs:264-266` (nav, strona port). Parametry trafiają do logu jako `onStart(<JSON>)` (`run-repin-ui3b.mjs:455-461`) i są porównywane web vs port w kroku VEC. Harness więc porównuje parametry startu, ale nie wszystkie ścieżki danych (patrz pkt 2).
   Mutacje z poz. 54 (`mutate-newgame.mjs`, `src/ui/newGameFlow.ts` frontend-v2), każda na kopii pliku, przywracane bajtowo (`cmp` OK), harness `run-repin-ui3b.mjs --kinds ng` na pinie 9b019a7d8 (`git archive`, poza worktree):
   - N1 (`newGameFlow.ts:60`, `DEFAULT_PLAYER_CIV_ID = 'grecy'`): EXIT 1. Wykryta: `NIEOCZEKIWANA ng-k4-start-domyslne DOM #0..#2` (web „Stolica (start) Rzym”, port „Ateny”) oraz `ng-k4-ustawienia DOM #1/#2`. Teza „N1 przeżywa” obalona.
   - N4 (`newGameFlow.ts:63`, `MAX_TYPY_CYWILIZACJI_MENU = 2`): EXIT 0, NIE wykryta (zaobserwowano=32 dopasowano=32, różnic=0). Przyczyna: stała jest używana wyłącznie w `newGameFlow.ts:2296-2298` jako fallback, gdy `civRosterRows()` (= `gameData().civs.cywilizacje`) jest pusta. Każdy scenariusz ui3b ma niepustą listę cywilizacji, więc gałąź nie jest osiągana. Domknięcie wymaga scenariusza z pustą listą (port-only nadpisanie danych, wzorem `__ngEmpty` w `run-repin-ui2f.mjs:237,255`) i decyzji, jak web ma się zachować przy pustej liście. NIE dodano tego w tej rundzie: wymaga zmiany porównania (poza zakresem 2 pkt naprawy), a dopisanie bez porównania strony web byłoby pustym scenariuszem. **Z4 częściowo: N1 wykryta, N4 otwarta.**

2. Przyczyna czerwieni ui3b na runnerze — test hipotezy z Chrome for Testing 153.0.8010.12 (build z CI, pobrany z `storage.googleapis.com/chrome-for-testing-public/153.0.8010.12/linux64/chrome-linux64.zip`; `cdn.playwright.dev` odrzucony przez proxy, nie użyto). Uruchomienie `run-repin-ui3b.mjs` z `CHROMIUM_PATH` na pinie 9b019a7d8, tryb bramkowany (bez `--pix-report-only`):
   - przeglądarka: HeadlessChrome/153.0.0.0; EXIT 0; `BAZA-ODSTEPSTW: zaobserwowano=35 dopasowano=35 nieoczekiwanych=0 nieaktualnych=0`; `scen=173 kroków=1049 zrzutów=22 PIX_różnych=9 asercji_pokrycia=55/55 błędów_strony=0 różnic=0`; `webVectorsSha256=08e0c960…` (ten sam co na HeadlessChrome 159).
   - bajty PNG web (lokalnie): `ng-k4-ustawienia@1280x720` = 06f13494 (808392 B), `ng-k4-ustawienia@360x640` = 33ea7818 (186471 B) — IDENTYCZNE z wynikami lokalnego HeadlessChrome 159 (Final Control r2 pkt 1).
   - CI (ten sam build 153, runner): `ng-k4-ustawienia@1280x720` = 09af7290 (609567 B), `@360x640` = bfe9c89e (143659 B).
   Wniosek: sama wersja przeglądarki NIE tłumaczy różnicy bajtów PNG. Ten sam build 153 lokalnie daje bajty jak 159, a runner daje inne. Hipoteza zawężona do: systemowe fonty lub stos renderowania runnera (nieustalone; bez zrzutów z CI, bez instalacji fontów runnera lokalnie). Hipoteza jest oznaczona jako hipoteza w `frontend-v2.yml` i `pix-gate.mjs` (zmienione w tej rundzie, patrz sekcja ZMIANY W TEJ RUNDZIE). Przyczyna NIE jest ustalona.

3. Fallback report-only dla ui3b — NIE zmieniono zachowania (bez decyzji właściciela nie wolno wyłączać bramki). Stan: w `--pix-report-only` znika wykrywalność różnicy web≠port na runnerze dla `siege-m0-g0-snull@1280x720` (brak wpisu w bazie i brak wyjaśnienia). Lokalnie ta scena jest identyczna web/port (także na Chrome 153: PIX_różnych=9, wszystkie w bazie). Czy różnica na CI jest realna, rozstrzygnie tylko zrzut z CI (artefakt `repin-pix-<run>` z tej rundy, po push). **DO DECYZJI CZŁOWIEKA**: utrzymać raport-only dla ui3b do czasu danych z CI, czy od razu bramkować PNG dla tej jednej sceny (wtedy ryzyko czerwieni CI na znanej różnicy runnera).

4. Brak przebiegu CI dla SHA z tej rundy — NIE rozstrzygnięte. Agenci nie pushują i nie uruchamiają CI (dispatch). Czas kroku ui3c/ui3d na runnerze i działanie `upload-artifact repin-pix` wymagają pierwszego przebiegu CI po osobnej autoryzacji push.

5. Nit (poprawka sformułowania z r2). W odpowiedzi r2 napisano „run-repin-ui3c.mjs:889, run-repin-ui3d.mjs:509-510 bez zmian”. Poprawnie: w tych plikach zmieniono warunek na `PIX_GATE.reportOnly` (domyślna gałąź bez zmian). Ta runda nie zmienia kodu ui3c/ui3d.

6. DO DECYZJI CZŁOWIEKA (ZADANIA-DZIALOW.md i commity). Poza zakresem r2 potwierdzone (diff 308c7182cd..HEAD nie zawiera tego pliku). Commity `916db9b532`, `ae48a3724c`, `5542828bea`, `e958e9c9b7` są przodkami 308c7182cd i `origin/rust-port-wip/civ3-claude-20261220` (tip 48edb40030 po świeżym fetch w tej rundzie), nie są przodkami b26a56325f. Autor: Claude <noreply@anthropic.com>. Czy to commity orkiestratora: nie rozstrzyga ten wytwór; wymagane potwierdzenie przed integracją.

7. Sprzeczność limitu rund — DO ROZSTRZYGNIĘCIA PRZEZ ORKIESTRATORA. Nagłówek `00-dispatch.md` (w gałęzi claude-wip/d5-repin-ci): „RUNDA: 1/5”, procedura „po 5 rundach LIMIT-5-EXCEEDED”; dopisek r2 i ta runda: „Runda 3/10”. Operator przyjmuje numer 3 z dispatchu r3 i nie rozstrzyga limitu sam.

8. Z2 — czas runnera niezmierzony (wymaga CI). Próg 12 min pozostaje z pomiaru lokalnego (r2: ui2c 39,8 s, ui3b 161,7 s, ui3c 47,9 s, ui3d 79,0 s; suma ok. 5,5 min). Dynamiczne strażniki `check-frontend-ci-paths.mjs --dynamic` i `check-web-pins-ci.mjs --log` wymagają logów probe z CI.

## Uzupełnienie: ui2c na Chrome 153 nie badano

Tylko ui3b na Chrome 153 (dowód z pkt 2). ui2c, ui3c, ui3d nie były uruchamiane na 153 w tej rundzie.

## Testy (na stanie po zmianach tej rundy)

- `node --test tools/dom-harness/*.test.mjs` (src-tauri/frontend-v2): 61/61 pass.
- `node tools/check-dom-harness-ci.mjs` (src-tauri/frontend-v2): ok, harness files reached from CI: 12; test `check-dom-harness-ci.test.mjs`: 15/15 pass.
- `node --test tools/check-web-pins-ci.test.mjs`: 9/9 pass.
- `actionlint .github/workflows/frontend-v2.yml`: rc 0.
- `node tools/i18n/check-new-code-en.mjs --base b26a56325f2764beceadc4d986d2fb9e2ebfb7b9`: 0 trafień, 280 linii w 8 plikach, mode=error, rc 0.
- `git diff --check`: rc 0.
- Cargo: nie używany; katalog `.target` nie powstał.
- Pomiary Chrome 153 i mutacje N1/N4: wykonane w `/tmp/claude-0/s/978716030049/scratchpad` (logi `z4-base.log`, `z4-N1.log`, `z4-N4.log`, `z2-153.log`); po pomiarach usunięto pliki PNG, pin i binarkę Chrome 153 (dysk).

## ZMIANY W TEJ RUNDZIE

- `.github/workflows/frontend-v2.yml`: komentarz hipotezy zawężony (przeglądarka wykluczona, fonty/stos runnera jako hipoteza), `pix_reason` zaktualizowany tym samym tekstem. Bez zmiany kroków, progów, flag, `continue-on-error`, bazy.
- `src-tauri/frontend-v2/tools/dom-harness/pix-gate.mjs`: nagłówek dokumentacji (ten sam wniosek). Bez zmiany logiki.

## Czego nie wykonano i ryzyka

- Z4 N4 otwarta (pkt 1): wymaga scenariusza z pustą listą cywilizacji i decyzji o zachowaniu strony web; zgłaszam jako osobny temat.
- Przyczyna czerwieni ui3b nieustalona (pkt 2); hipoteza zawężona, nie potwierdzona.
- Brak CI dla nowego SHA (pkt 4); bez tego nie wiadomo, czy `siege-m0-g0-snull@1280x720` jest różne na runnerze (pkt 3).
- Decyzja o raporcie PIX dla ui3b (pkt 3) i limit rund (pkt 7) należą do człowieka/orkiestratora.

## NASTĘPNY KROK

Final Control r3 (ten sam ID): zweryfikować N1/N4 i wpisy pkt 1 oraz zmiany w dwóch plikach; rozstrzygnąć pkt 6 i 7. Po autoryzacji push właściciela: przebieg CI dla nowego SHA (czas kroku, artefakt `repin-pix`, zachowanie `siege-m0-g0-snull@1280x720`). Osobny temat: scenariusz pustej listy cywilizacji dla N4.

ODPOWIEDZI (Obrona): nie dotyczy (raport operatora).

BLOKADY: brak blokad technicznych lokalnie. Blokady wymagające zewnętrznych działań: push i CI (zakazane w tym temacie), decyzje z pkt 3, 6, 7.

RUNDY: 3/10 wg dispatchu r3 (nagłówek 00-dispatch: 1/5 — sprzeczność, pkt 7).

DEPLOY/PUSH: NIE WYKONANO
