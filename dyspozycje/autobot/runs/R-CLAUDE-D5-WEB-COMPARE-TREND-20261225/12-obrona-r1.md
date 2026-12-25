# 12-obrona-r1 — R-CLAUDE-D5-WEB-COMPARE-TREND-20261225, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-TREND-20261225
GOAL: Podsumowanie web_compare pokazuje, które sceny i ROI pogorszyły się względem ostatniego zielonego przebiegu rust-renderer na wip, zanim przekroczą próg. Progi (MAE 8, BAD% 12, SSIM 0,90) i wynik joba bez zmian.
ZMIANY/COMMIT: Commit poprawek e302a81cbee380b29cfd84bb85deff0850675199 na gałęzi claude-wip/d5-wc-trend (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wc-trend), baza c30a5820539ef0788df415a3f3cdd7f370e09ce6. Plik z tym raportem jest w osobnym commicie; SHA końcowego commita jest w polu `commit` wyniku. Allowlista: .github/workflows/rust-renderer.yml; tools/web-compare-podsumowanie.mjs i .test.mjs; katalog runu (12-obrona-r1-wc-extract.py, 12-obrona-r1-wc-stats.py, 12-obrona-r1-wc-szum.txt, 12-obrona-r1.md). Bez zmian w compare.mjs, run.sh, kodzie renderera, gra/, progach i tools/bramki-przed-push.map.json. Zarzuty 1–6 przyjęte i naprawione w tej rundzie.
TESTY: zob. sekcja 2.
BLOKADY: Ścieżka pobrania bazy w prawdziwym CI nie została uruchomiona (agenci nie pushują i nie odpalają CI; artefakty są zablokowane przez proxy 403 z tej maszyny). Sprawdzone atrapą gh i jq, nie GitHubem. Do potwierdzenia po mergu do wip i pierwszym zielonym przebiegu.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator R2 nad commitem e302a81cb i tym raportem (zarzuty 1–6 i ich dowody), potem Final Control. Integracja i READY_FOR_DEPLOY wyłącznie przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

## 1. Odpowiedzi na zarzuty Evaluatora (11-evaluator-r1.md)

1. PRZYJMUJĘ — tools/web-compare-podsumowanie.mjs:207–215 (`worseMetrics`): gdy baza ma liczbę, a bieżąca wartość to null, wiersz jest dopisywany z „n/a” (warunek `now.mae === null` w linii 209, `now.ssim === null` w linii 212). Różnica w tabeli: linia 277 (`const diff = row.now === null ? 'n/a' : …`). Przykład z zarzutu (baza SSIM 0,96, bieżąca null) daje wiersz `| \`medium/terrain\` | scene | SSIM | 0.9600 | n/a | n/a |`. Test: tools/web-compare-podsumowanie.test.mjs:512 („a value that is null now…”, sprawdza scenę SSIM, scenę MAE i ROI SSIM oraz brak „None of the”). Przed poprawką test nr 29 był czerwony (uruchomione na skrypcie z HEAD), po poprawce zielony.

2. PRZYJMUJĘ — tools/web-compare-podsumowanie.mjs:242–246: ROI bieżącego przebiegu bez pary w bazie nie są już pomijane po cichu; trafiają do `trend.newRois` (linia 244) i do linii „New ROI without a baseline (not compared): <scena> <etykieta>” (linia 289), analogicznie do scen. Test: tools/web-compare-podsumowanie.test.mjs:548 (przesunięty ROI city@13,13 → linia z nazwą; brak wiersza trendu; brak ostrzeżenia trend; „None of the 6 compared scenes”). Przed poprawką test nr 31 był czerwony.

3. PRZYJMUJĘ — tools/web-compare-podsumowanie.mjs:39–44: nagłówek progów to teraz „Trend thresholds: adopted, not measured” z danymi z logów w liczbach: MAE do 0,01, SSIM do 0,0001; para tego samego kodu 114 scen i 1566 ROI bez różnic; sześć przebiegów 112 wspólnych scen bez różnic i 1496 ROI z różnicą MAE 0,01 i SSIM 0,0001; jeden sterownik Mesa 26.2.4 (sprawdzone w logach wszystkich sześciu przebiegów). Dowód: `grep -n "Measured\|measured"` w obu plikach tematu nie zwraca już etykiety „Measured on the wip logs”; w pliku skryptu zostało „adopted, not measured” (linie 39 i 43). Próg pozostaje przyjęty, nie zmierzony (zgodnie z regułą z dispatchu).

4. PRZYJMUJĘ — liczby były błędne z powodu metody, nie kodu. Operator liczył klucze bez rozróżnienia wystąpień: w logach ta sama etykieta ROI (`cloud@N#0` w scenie clouds_medium, 87 kluczy ROI) i jeden klucz sceny (fog_edge) są drukowane dwa razy, z różnymi wartościami; przy kluczu bez numeru wystąpienia drugie wystąpienie nadpisuje pierwsze. Poprawne liczby, z numerem wystąpienia (zgodne z odczytem Evaluatora): para 51686292978/51696516916 = 114 scen i 1566 ROI, różnice 0 (drzewa rust-port/renderer 9275a921, engine 9ab7b980, view-model aea691d4 są identyczne, sprawdzone `git rev-parse`); sześć przebiegów 112 wspólnych kluczy scen (0 różnic) i 1496 wspólnych kluczy ROI (2 klucze MAE, maks. 0,01; 1 klucz SSIM, maks. 0,0001). Liczby w kodzie (komentarz progów) są już poprawione. Metoda, lista ID przebiegów z head SHA i wynik ekstrakcji są w katalogu runu: 12-obrona-r1-wc-szum.txt (lista i wynik), 12-obrona-r1-wc-extract.py (ekstrakcja), 12-obrona-r1-wc-stats.py (statystyki). Pliku 10-operator-r1.md nie zmieniam (to raport Operatora); korekta liczb jest w 12-obrona-r1-wc-szum.txt i w komentarzu skryptu.

5. PRZYJMUJĘ — .github/workflows/rust-renderer.yml:379–405 (krok „Baseline of the last green run on wip”): przed pobraniem `gh api repos/…/actions/runs/<run>/artifacts?name=<artefakt>` (linie 389–391) zwraca stan „missing” (brak artefaktu w przebiegu, linia 396), „expired” (linia 397) albo „present”; błąd API daje osobny powód (linia 392). Powód „artifact … not downloaded” pozostał tylko dla przypadku „present, ale pobranie nie działa” (linia 403). Ponadto rozdzielono błąd listy przebiegów od braku przebiegu (linie 378–385). Dowód: atrapa gh w 7 scenariuszach (list-error, no-run, missing, expired, api-error, download-fail, ok) daje po jednym właściwym powodzie; w scenariuszu ok powstaje info.json i plik metrics.json (wynik w sekcji 2). Filtr jq sprawdzony na przykładowym JSON: pusta lista → missing, expired → expired, nie wygasły → present.

6. PRZYJMUJĘ — .github/workflows/rust-renderer.yml:444–462 (krok „Baseline artifact for the next wip runs”): licznik `count` zlicza skopiowane metrics.json; przy zerze krok zapisuje `scenes=0`, pomija info.json i wypisuje ostrzeżenie (linie 456–460). Krok wysyłki ma dodatkowy warunek `steps.baseline-out.outputs.scenes > 0` (linia 465), więc baza bez żadnej sceny nie jest wysyłana i kolejny PR dostaje „No baseline” z powodem zamiast „New scenes without a baseline”. Dowód: atrapa kroku z 0 plikami daje `scenes=0`, 0 plików w katalogu wyjściowym i brak info.json; z 2 plikami daje `scenes=2` i 3 pliki (2 × metrics.json, info.json). Warunek `> 0` oceniony według semantyki wyrażeń GitHub (pusty wynik i „0” są fałszem); GitHub tego nie wykonał, bo nie odpalamy CI.

## 2. Testy i bramki (po commicie e302a81cb i przed nim na tym samym drzewie)

- `node --test tools/web-compare-podsumowanie.test.mjs`: 31/31 (przed: 28; +3 nowe testy: null, ROI bez pary, wartość której baza nie miała).
- Nowe testy na skrypcie z HEAD (przed poprawką): nr 29 (null) i nr 31 (ROI bez pary) czerwone; nr 30 zielony (zachowanie bez zmian). Nr 15 („real repository”) był czerwony tylko w kopii testu w katalogu tymczasowym, bo czyta ścieżki repo, których tam nie ma; nie jest to błąd repo.
- Mutacja (pętla ROI zamieniona na `for (const roi of []) {`): czerwone testy nr 21, 29 i 31 (nr 15 jak wyżej). Kopia w katalogu tymczasowym usunięta; plik w worktree nietknięty.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 372/372 (wcześniej 369 + 3 nowe).
- `node --test tools/bramki-przed-push.test.mjs`: 63/63.
- `node --test tools/rust-testy-po-lint*.test.mjs`: 23/23; `node tools/rust-testy-po-lint.mjs`: exit 0.
- `node tools/check-web-compare-high.mjs`: exit 0 (57 scen w SCENES, 57 w kroku high, 0 wyjątków).
- `actionlint .github/workflows/rust-renderer.yml`: exit 0.
- shellcheck obu bloków `run:` (wyciągniętych z YAML): exit 0.
- Atrapa gh i jq dla kroku pobierania bazy: 7 scenariuszy, patrz zarzut 5.
- KOD-EN: `node tools/i18n/check-new-code-en.mjs --base c30a5820539ef0788df415a3f3cdd7f370e09ce6`: 0 trafień, 0 ostrzeżeń, 462 dodane linie w 3 plikach, exit 0.
- `git diff --check c30a5820 HEAD`: exit 0; `git diff --cached --check` przed commitem: exit 0.
- Nie uruchomiono: web_compare (zgodnie z planem), Cargo (nie utworzono CARGO_TARGET_DIR, nic do usunięcia), natywnej aplikacji, CI, pobierania artefaktów z GitHuba (proxy 403 z tej maszyny).

## 3. Szum (T2) — dane

Źródło: logi joba „Web vs Rust screenshot comparison” dziesięciu zielonych przebiegów na wip (lista z head SHA w 12-obrona-r1-wc-szum.txt). Logi są w katalogu roboczym obrony poza repo (12 MB), wynik ekstrakcji jest w repo. Liczby są w sekcji 1, pkt 3–4.

Wniosek bez zmian w stosunku do przyjęcia: progi ostrzeżenia (MAE rise ≥ 0,05, SSIM drop ≥ 0,001) leżą 5× i 10× powyżej zaobserwowanej różnicy ROI w sześciu przebiegach. Są przyjęte, nie zmierzone, a w komentarzu skryptu jest to powiedziane wprost.

Dziesięć przebiegów łącznie (w tym kody różniące się o kilka commitów) ma różnice sceny MAE do 0,38 i SSIM do 0,0106, ROI SSIM do 0,0056. To nie jest szum, tylko górna granica zmian między kodami.

## 4. Uwagi i ryzyka (bez zmian w zakresie zarzutów)

- Ścieżka bazy w CI nie została uruchomiona. Pierwszy zielony przebieg po mergu do wip pokaże w logu kroku „baseline: run <id>” albo powód z reason.txt.
- Pobierany jest tylko najnowszy zielony push na wip. Jeśli ma brak artefaktu (np. upload z continue-on-error nie wyszedł), PR dostaje „No baseline” z powodem do następnego zielonego pusha; nie cofam się do starszego przebiegu. To decyzja projektowa, nie błąd zarzutu.
- Nie ma wzmianki o ROI obecnym w bazie, a nieobecnym w bieżącym przebiegu (usunięty albo przesunięty bez pary). Zarzut 2 dotyczył ROI bieżących, nie tego przypadku; zostawiam jako znaną lukę do decyzji Evaluatora.
- Progi są przyjęte na podstawie jednej pary tego samego kodu, sześciu przebiegów i jednego sterownika (Mesa 26.2.4). Zmiana obrazu runnera nie jest objęta logami.
- Trailery commitu: dispatch prosił o `Co-Authored-By: Claude <noreply@anthropic.com>`, a wytyczne atrybucji sesji wymagają `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i linii `Claude-Session`. Użyto wersji z wytycznych sesji (tak samo jak Operator). Orkiestrator może to ujednolicić.
- 11-evaluator-r1.md zostaje niezacommitowany w worktree (nie jest częścią commitów Obrony).
- 10-operator-r1.md nie został zmieniony; jego liczby w sekcji 3 są nieprawidłowe (patrz zarzut 4), poprawne są w 12-obrona-r1-wc-szum.txt.
- Nie zmieniano progów, compare.mjs, run.sh, kodu renderera ani gra/.
