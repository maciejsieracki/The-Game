# 17-final-control-r2 — R-CLAUDE-D5-HARNESS-REPIN-CI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-20261230
GOAL: Regresja wykrywana przez repin-ui2c/3b/3c/3d czerwieni CI; porównanie z bazą różnic ma własny test jednostkowy; parametry startu (Utwórz grę) porównane albo opisano, czego brakuje (Z4). Runda 2: czerwień ui3b na runnerze (PIX) bez przyczyny z dowodem.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Badany stan: 77f40613f9 (claude-wip/d5-repin-ci), merge-base z r2 (308c7182cd) i z bazą (b26a56325f) potwierdzony. Zakres r2 (308c7182cd..77f40613f9): 11 plików, wszystkie w allowliście: .github/workflows/frontend-v2.yml; src-tauri/frontend-v2/tools/dom-harness/{baseline-compare.mjs, baseline-compare.test.mjs, pix-gate.mjs, pix-gate.test.mjs, run-repin-ui3b.mjs, run-repin-ui3c.mjs, run-repin-ui3d.mjs}; dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-REPIN-CI-20261230/ (dopiski 00, 14, 16). gra/ i kod aplikacji nietknięte. Zakres całej gałęzi względem b26a563 zawiera 8 plików spoza tego zakresu (dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md, patrz pkt 6). Worktree weryfikacyjny usunięty; node_modules w nim usunięte razem z worktree.
TESTY: patrz tabela K1 poniżej. Wszystkie wyniki zmierzone na 77f40613f9 w tej rundzie.
BLOKADY:
- Z4 (parametry startu) niespełnione: w 77f40613f9 nie ma porównania parametrów startu ani podłączenia mutacji N1/N4 do harnessu repin.
- Przyczyna czerwieni ui3b na runnerze nieustalona (wymóg „ustal przyczynę z dowodem” niespełniony; zostaje hipoteza oznaczona w kodzie).
- Brak przebiegu CI dla SHA 77f40613f9: krok ze zmianami (--png-dir, upload-artifact, bramka PIX) nie zweryfikowany na runnerze. Agenci nie pushują i nie uruchamiają CI.
- Sprzeczność limitu rund: nagłówek 00-dispatch podaje RUNDA 1/5 i LIMIT-5-EXCEEDED po 5 rundach, dispatch r2 podaje „Runda 2/10”.
RUNDY: 2/10 wg zadania Final Control; nagłówek 00-dispatch: 1/5 (sprzeczność do rozstrzygnięcia przez orkiestratora).
NASTĘPNY KROK: Operator, runda 3 (ten sam ID): (1) Z4: podłączyć porównanie parametrów startu albo opisać brak; najpierw sprawdzić premisę, bo run-repin-ui3b.mjs:474 i run-repin-ui2f.mjs:264 klikają „Utwórz grę”; (2) pkt 1: test hipotezy z Chrome for Testing 153.0.8010.12 (ten sam build co CI, pobieralny z cdn.playwright.dev) albo jawne pozostawienie hipotezy; (3) po push właściciela: przebieg CI dla nowego SHA (czas runnera ui3c/ui3d, artefakt repin-pix); (4) rozstrzygnąć limit rund (5 czy 10). Gate-check przed integracją: pkt 6.
DEPLOY/PUSH: NIE WYKONANO

## Tabela K1 (kryteria z dispatchu i dopisków; pomiar na 77f40613f9)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Z1: czas i wynik każdego harnessu, piny, Chromium, deterministyczność (2 przebiegi) | `node tools/dom-harness/run-repin-ui2c.mjs --web-dir <pin> --playwright /opt/node-tools/node_modules/playwright` (pin = git archive 9b019a7d8 gra/src gra/data): EXIT 0, 38,5 s wall / 5,8 s user, różnic=0, webVectorsSha256 e8441162 w obu przebiegach. ui3b bez flagi (bramka domyślna) dwa przebiegi: EXIT 0 / EXIT 0, 150,9 s i 148,7 s wall (user ok. 23 s), BAZA 35/35 dopasowane, webVectorsSha256 08e0c960 w obu. ui3b z `--pix-report-only`: EXIT 0, 164,0 s. ui3c: EXIT 0 / EXIT 0, 40,5 s i 43,1 s, PIX_różnych=0, png=12, asercje 14/14, sha eda1732d w obu. ui3d: EXIT 0 / EXIT 0, 74,7 s i 76,1 s, PIX_różnych=0, zrzuty 18, asercje 40/40, sha c4b75cfa w obu. Pin repin-ui3-9b019a7d8 = 9b019a7d8 (web-pins.tsv:6), obiekt obecny. Czerwień na bazie lokalnie: brak. | spełnione |
| Z2: krok/job z progiem czasu z pomiaru; paths i strażniki web-pins zielone | frontend-v2.yml: timeout-minutes 12. Lokalnie suma czterech harnessów z bramką domyślną ok. 5,1 min (38+151+40+75 s). CI run 52827421726 (fe55.log, 20:00:24–20:03:25): krok ok. 3 min, fail-fast po ui3b, więc ui3c/ui3d nie biegły na runnerze. Testy strażnika web-pins (`node --test tools/check-web-pins-ci.test.mjs`): 9/9. Testy check-frontend-ci-paths i check-dom-harness-ci w pełnym zestawie frontendu: 0 fail. Pełny czas na runnerze niezmierzony. | spełnione z zastrzeżeniem (próg uzasadniony lokalnie; czas runnera niezmierzony) |
| Z3: test porównania z bazą: wpis nieaktualny i różnica spoza listy czerwienią | `node --test tools/dom-harness/baseline-compare.test.mjs tools/dom-harness/pix-gate.test.mjs`: 16/16 pass. Testy „difference outside the baseline is unexpected (red)” i „baseline entry without an observed difference is stale (red)” obecne i zielone. | spełnione |
| Z4: porównanie parametrów startu („Utwórz grę”), mutacje N1, N4 z poz. 54 czerwienią | Diff r2 i diff względem b26a563 w tools/dom-harness: brak zmian dotyczących porównania startu. N1/N4 istnieją w mutate-newgame.mjs:28 i :31, ale nie są podłączone do harnessu repin. Brak opisu braku w wytworze r2. Premisa dispatchu „harness nie klika Utwórz grę” wymaga sprawdzenia: run-repin-ui3b.mjs:474 i run-repin-ui2f.mjs:264 klikają ten przycisk. | niespełnione |
| Z5: node --test tools/*.test.mjs tools/i18n/*.test.mjs | 683 tests, 683 pass, 0 fail. | spełnione |
| Z5: testy frontendu dla zmienionych narzędzi | `find src tools -name '*.test.mjs'` (90 plików), `node --test` z całą listą: 847 tests, 841 pass, 0 fail, 6 skipped (SKIP „needs CIV_TESTDATA_EXTERNAL”, zgodnie z CI). | spełnione |
| Z5: strażniki workflow | check-web-pins-ci.test 9/9; testy check-frontend-ci-paths i check-dom-harness-ci w zestawie 847 zielone. | spełnione |
| Z5: mapa bramek | `node --test tools/bramki-przed-push.test.mjs`: 66/66. Plik bramki-przed-push.map.json nie zmieniony w r2. | spełnione |
| Z5: actionlint | `actionlint .github/workflows/frontend-v2.yml` rc 0; `actionlint .github/workflows/*.yml` rc 0. | spełnione |
| Z5: KOD-EN z --base b26a563 | `node tools/i18n/check-new-code-en.mjs --base b26a56325f2764beceadc4d986d2fb9e2ebfb7b9`: 0 trafień, 280 dodanych linii w 8 plikach, mode=error, rc 0. | spełnione |
| Z5: git diff --check | `git diff --check` dla 308c7182cd..HEAD i b26a563..HEAD: rc 0. | spełnione |
| Dopisek r2: przyczyna z dowodem | CI: 10 PNG nieoczekiwanych, 9 wpisów nieaktualnych, wszystkie 19 różnic to PIX; DOM/VEC 26/26. Dowód z tej rundy: web-PNG tej samej sceny różnią się bajtowo między CI i lokalnie. Nowe: ui2c, 8/8 zrzutów (CI vs lokalnie): różne sha przy identycznym web==port w każdym środowisku. Przyczyna (build przeglądarki, fonty) nieustalona; build Chrome 153 nie odtworzony lokalnie. | niespełnione (hipoteza oznaczona jako hipoteza) |
| Dopisek r2: ui2c, ui3c, ui3d — czy krok doszedł w CI | CI fe55.log:6802–6837: ui2c doszedł i zakończył się różnic=0 (linia 6837). ui3c i ui3d nie doszły (fail-fast po ui3b, brak ich linii). | spełnione (zmierzone) |
| Dopisek r2: przywrócona bramka PIX dla ui2c, ui3c, ui3d | frontend-v2.yml: pix_args tylko dla run-repin-ui3b; ui3c.mjs i ui3d.mjs bez zmian w domyślnej bramce (PIX_różnych=0 lokalnie). | spełnione |
| Dopisek r2: „Popraw tak, żeby krok dawał ten sam wynik lokalnie i na runnerze” | Lokalnie z r2 krok zielony w obu wariantach (bramka domyślna 2×, report-only 1×). Runner: brak przebiegu CI dla 77f40613f9. | nie do zmierzenia (patrz niżej) |
| Dopisek r2: zakaz wyłączania kroku, continue-on-error, szerokiej tolerancji | diff frontend-v2.yml r2: brak continue-on-error i brak wyłączenia kroku; tolerancja nie rozszerzona. | spełnione |
| Dopisek r2: bez zmian w kodzie aplikacji i gra/ | diff r2 bez gra/ i bez kodu aplikacji. | spełnione |

Kryteria niemierzalne lokalnie (wymienione osobno):
- Dynamiczne strażniki `check-frontend-ci-paths.mjs --dynamic` i `check-web-pins-ci.mjs --log` wymagają logów probe z przebiegu CI; lokalnie tylko testy jednostkowe (zielone).
- Zachowanie kroku na runnerze dla 77f40613f9 (czas pełny, zielony krok, artefakt repin-pix): wymaga przebiegu CI dla nowego SHA.

## Rozstrzygnięcie zarzutów (numer = numer zarzutu)

1. NAPRAW. Hipoteza oznaczona w pix_reason (frontend-v2.yml), w komentarzu kroku i w nagłówku pix-gate.mjs jako „hypothesis, not established”. Dodano --png-dir dla czterech harnessów i upload-artifact repin-pix-<run> z if: always(). Test hipotezy na Playwright Chromium wykonany i zweryfikowany (r2-ui3b-pw.log: 35/35, 0 nieoczekiwanych, HeadlessChrome/159; ponowny pomiar tej rundy: to samo). Zgodność cytowanych wartości z logami: CI 520dfbb6 (102862 B), lokalnie dd75836b (177390 B), ng-k4-ustawienia@1280x720 CI 09af7290 (609567 B) vs 06f13494 (808392 B), ng-k4-ustawienia@360x640 CI bfe9c89e (143659 B) vs 33ea7818 (186471 B), Chrome for Testing 153 w fe55.log:6531–6543 i HeadlessChrome/153 w fe55.log:6785 — zgodne. Uwaga: test nie odtwarza buildu 153, więc sam test hipotezy nie rozstrzyga przyczyny (patrz pkt 3).

2. NAPRAW. Bramka PIX przywrócona dla ui2c, ui3c, ui3d (pix_args tylko dla ui3b; ui3c.mjs i ui3d.mjs działają domyślnie). Zweryfikowano w diffie i lokalnie: ui3c PIX_różnych=0 png=12 asercje 14/14; ui3d PIX_różnych=0 asercje 40/40. Nit: odpowiedź podaje „run-repin-ui3c.mjs:889, run-repin-ui3d.mjs:509-510 bez zmian”; linie zmieniono (dodano warunek PIX_GATE.reportOnly), zachowanie domyślne bez zmian. Poprawić sformułowanie, nie kod.

3. NAPRAW (z otwartym punktem). Test z pkt 1 wykonany przed fallbackiem, fallback oparty na wyniku CI 52827421726 (DOM/VEC 26/26, 10 PIX nieoczekiwanych). Fallback obejmuje wyłącznie ui3b. Otwarte: w report-only znika też wykrywalność różnicy web≠port na runnerze dla siege-m0-g0-snull@1280x720, która nie ma wpisu w bazie ani wyjaśnienia tekstowego. Jest to jawnie opisane w komentarzu i w odpowiedzi, dlatego nie kwalifikuje się jako FAIL; wymaga pomiaru z CI (pkt 1 w NASTĘPNYM KROKU).

4. DO DECYZJI CZŁOWIEKA. Potwierdzone: ZADANIA-DZIALOW.md nie należy do zakresu r2 (diff 308c7182cd..HEAD bez tego pliku). Commity 916db9b532, ae48a3724c, 5542828bea, e958e9c9b7 są przodkami 308c718 (baza r2) i origin/rust-port-wip/civ3-claude-20261220 (tip 539e8fcf9d), a nie są przodkami b26a563. Autor: Claude <noreply@anthropic.com>. Czy to commity orkiestratora, ten wytwór nie rozstrzyga; potwierdzenie przed integracją.

## Ustalenia dodatkowe (nie z zarzutów)

- Dowód zmienności PNG między środowiskami jest szerszy niż ui3b: wszystkie 8 zrzutów ui2c różni się bajtowo CI vs lokalnie, przy zgodnym web==port w każdym środowisku. Warto dopisać do komentarza kroku jako dodatkowy dowód hipotezy (bez zmiany wniosku „nieustalona”).
- Bramka ui2c przechodzi na CI przez klasyfikację RÓŻNY-TEKST-ODMIANY (3 zrzuty), nie przez identyczność bajtów; ta klasyfikacja jest już w bazie testów ui2c i nie jest zmieniona w r2.
- Dla PIX w ui3b klucz wpisu bazy zawiera hash PNG (id = sha256 web+port), stąd pary NIEOCZEKIWANA + NIEAKTUALNY-WPIS dla tej samej sceny różnią się wyłącznie polem id. To potwierdza mechanizm, nie przyczynę.
- Report-only pomija też wpisy PIX bazy (ignoreKinds), więc w tym trybie wpis nieaktualny PIX nie czerwieni; zachowanie jest jawnie przetestowane (baseline-compare.test.mjs, testy ignored kind).

## Werdykt

PASS-WITH-NOTES, defenseNeeded=true. Wada wymagająca kolejnej rundy: Z4 niespełnione i bez opisu braku. Przed integracją wymagane: decyzja o pkt 4 i rozstrzygnięcie limitu rund. Brak fałszywych tez w komentarzach kroku ani w odpowiedziach. Przyczyna czerwieni pozostaje hipotezą, co jest jawnie oznaczone.
