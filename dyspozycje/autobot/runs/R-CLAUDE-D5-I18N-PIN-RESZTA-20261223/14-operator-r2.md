# 14-operator-r2 — R-CLAUDE-D5-I18N-PIN-RESZTA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PIN-RESZTA-20261223
GOAL: każdy plik portu będący adaptacją pliku z weba ma bramkę: różnice wobec przypiętego weba są policzone i uzasadnione, a nowa różnica bez wpisu czerwieni `npm run check`.
ZMIANY/COMMIT: gałąź claude-wip/d5-pin-reszta, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-pin-reszta. Poprawka ustaleń FC rundy 1 (ustalenia 1–7). Pliki w allowliście:
- src-tauri/frontend-v2/tools/repin-r4-exclusions.json: uzasadnienia dla 80 par (klasa ≤40 linii × 21 plików D5-33) z mechanizmem; uzasadnienie DAB kod_webu z wynikiem próby 20/20 i listą funkcji. Liczby klas i wpisów onlyPort bez zmian (2204).
- src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.mjs: kontrola liczności specyfikatorów `Nazwa,` w klasie importy (wpis musi mieć nadmiarowe wystąpienie w bloku import { … } po tej samej stronie diffu).
- src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs: 10 testów K2 z asercją WYŁĄCZENIA-DIFF dla plików z dispatchu oraz test M15 (zdublowany specyfikator poza blokiem importu).
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/k4-kandydaci.txt: kolumna port w 498/498 wierszach (plik:linia albo brak odpowiednika z mechanizmem); plik:linia webu i statusy bez zmian.
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/14-operator-r2.md: ten raport.
Nie zmieniono: src/, locales/, gra/, workflow, package.json, manifestów (repin-*.json poza ledgerem), żadnej linii portu. SHA końcowego commita: w polu `commit` wyniku (commit nie może zawierać własnego SHA).

ZAKRES SKUMULOWANY względem bazy a472ae7f6 (15 plików z `git diff --name-status a472ae7f6 HEAD` na HEAD 66698cf91, czyli przed commitem rundy 3; `git diff --name-status a472ae7f6 HEAD | wc -l` = 15, `git diff --stat` = 15 files changed; w nawiasie commit i runda wejścia; A = dodany, M = zmieniony):
- cf97582c4 (dispatch): runs/…/00-dispatch.md (A).
- d3a6c34c9 (runda 1): runs/…/10-operator-r1.md (A); runs/…/k4-kandydaci.txt (A); src-tauri/frontend-v2/package.json (M, tylko skrypt check: dopisany verify-port-completeness); tools/repin-r4-exclusions.json (M); tools/repin-ui3-manifest.json (M, pole note N1/N2); tools/verify-port-completeness.mjs i .test.mjs (A, strażnik kompletności K3); tools/verify-repin-r4-exclusions.mjs i .test.mjs (M); tools/verify-repin-ui3-copies.mjs i .test.mjs (M, N3).
- a865e4325 (obrona r1): runs/…/12-obrona-r1.md (A); runs/…/k4-kandydaci.txt (M); tools/repin-r4-exclusions.json (M); tools/repin-ui3-manifest.json (M); tools/verify-port-completeness.test.mjs (M); tools/verify-repin-r4-exclusions.mjs i .test.mjs (M).
- 24b534b34 (runda 2, ten raport): runs/…/14-operator-r2.md (A); runs/…/k4-kandydaci.txt (M); tools/repin-r4-exclusions.json (M); tools/verify-repin-r4-exclusions.mjs i .test.mjs (M).
- commit obrony r2 (SHA w 16-obrona-r2.md; runda wejścia: zarzuty Evaluatora r2): tools/verify-repin-ui3-copies.mjs i .test.mjs (M, zarzut 1: kontekst importu wg znaku wpisu, testy M21 i M22/M23); tools/repin-r4-exclusions.json (M, zarzut 3: kotwice :3049 i :1108); runs/…/k4-kandydaci.txt (M, zarzut 4: nagłówek statusu); runs/…/14-operator-r2.md (M, zarzuty 5–6); runs/…/16-obrona-r2.md (A).
- Raporty Evaluatora i Final Control (11-, 13-, 15-, 17-) są poza commitem (untracked).

PEŁNA LISTA 15 ŚCIEŻEK (repo-relative; wejście = commit, w którym ścieżka pojawiła się lub została zmieniona; kolejność jak w `git diff --name-status`):
1. A `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/00-dispatch.md` — dispatch (cf97582c4)
2. A `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/10-operator-r1.md` — runda 1 (d3a6c34c9)
3. A `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/12-obrona-r1.md` — obrona r1 (a865e4325)
4. A `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/14-operator-r2.md` — runda 2 (24b534b34); M — obrona r2 (66698cf91, zarzuty 5–6)
5. A `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/16-obrona-r2.md` — obrona r2 (66698cf91)
6. A `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/k4-kandydaci.txt` — runda 1 (d3a6c34c9); M — obrona r1, runda 2, obrona r2
7. M `src-tauri/frontend-v2/package.json` — runda 1 (d3a6c34c9, tylko skrypt check)
8. M `src-tauri/frontend-v2/tools/repin-r4-exclusions.json` — runda 1; M — obrona r1, runda 2, obrona r2
9. M `src-tauri/frontend-v2/tools/repin-ui3-manifest.json` — runda 1; M — obrona r1
10. A `src-tauri/frontend-v2/tools/verify-port-completeness.mjs` — runda 1 (d3a6c34c9)
11. A `src-tauri/frontend-v2/tools/verify-port-completeness.test.mjs` — runda 1 (d3a6c34c9); M — obrona r1
12. M `src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.mjs` — runda 1; M — obrona r1, runda 2
13. M `src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs` — runda 1; M — obrona r1, runda 2
14. M `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs` — runda 1 (N3); M — obrona r2 (zarzut 1)
15. M `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs` — runda 1 (N3); M — obrona r2 (zarzut 1, testy M21–M23)

Commit rundy 3 (ten raport i korekta tej sekcji) dodaje `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/18-operator-r3.md` (A); po nim zakres względem a472ae7f6 wynosi 16 ścieżek, a `14-operator-r2.md` jest już na liście (pozycja 4). Liczba 15 powyżej dotyczy wyłącznie HEAD 66698cf91, nie stanu po commicie rundy 3.

USTALENIA FC RUNDY 1 — ODPOWIEDZI:
1. (K2, ważne) NAPRAWIONO. Stwierdzenie FC „0 z 10 plików w testach automatycznych” wynika z grepu po nazwach literalnych. Pętla `D5-33 K2 mutacja <plik>` (runda 1) obejmuje wszystkie 21 plików, w tym 10 z dispatchu, ale asertuje tylko czerwień SHA. Dodano: test zakresu 10 plików z dispatchu oraz 10 testów `D5-33 K2 (r2) <plik>` z asercją `WYŁĄCZENIA-DIFF <plik>:` i treścią mutacji. Wynik: 10/10 zielone. Mutacja CLI (dopisana linia bez wpisu, przywrócenie przez kopię): 10/10 rc=1 z `WYŁĄCZENIA-DIFF <plik>:` w wyjściu.
2. (K4) NAPRAWIONO. Kolumna port w 498/498 wierszach: `plik:linia (ta sama treść)` — 26 wierszy (przy wielu identycznych liniach w porcie podano pierwszą, z adnotacją liczby trafień); `plik:linia (ta sama nazwa deklaracji: X)` — 70 wierszy, to wskazanie, nie dowód równoważności; `brak odpowiednika; funkcja web: F; w porcie: …` — 343 wierszy (mechanizm: funkcja F nie występuje w porcie albo występuje, a linii brak w jej treści); 32 linie strukturalne; 27 pustych linii. Przykład FC (quickDealBasket) nie ma wiersza na liście K4, więc nie został użyty.
3. (nit, zarzut 4, importy) NAPRAWIONO. Dodano kontrolę liczności: wpisy klasy importy postaci `Nazwa,` po stronie „+” mogą być tylko nadmiarem wystąpień tej linii w blokach import { … } portu ponad web (analogicznie po stronie „−”). Test M15 (specyfikator wspólny z webem, dopisany poza blokiem) daje czerwień KLASA-TREŚĆ z nazwą pliku. Aktualny ledger przechodzi (0 błędów). Klasy `typy` i `kod_portu_lokalny` nadal nie mają kontroli treści — zob. BLOKADY.
4. (nit, zarzut 5) NAPRAWIONO. Dla 80 par (klasa ≤40 linii w 21 plikach) uzasadnienia przepisane: każde nazywa konkretne identyfikatory z linii (funkcje, importy, pola DTO, stałe). Klasa kod_webu_bez_portu ≤40 linii odsyła do K4; wszystkie takie wiersze w K4 mają status KANDYDAT-K4. Żadne uzasadnienie nie ma etykiety „pozostałość”. Zastrzeżenie: mechanizm opisano na podstawie treści linii i sąsiedztwa w pliku, nie każdej linii z pełnym kontekstem; zgodność danych staticCatalog z plikami JSON nie jest objęta tą bramką.
5. (nit, ledger DAB) NAPRAWIONO. Próba 20 linii (seed 20250519, losowanie z 216 wierszy kod_webu DAB w k4-kandydaci.txt), każda sprawdzona z kodem weba (pin 07d2fbd72) i portu. Wynik: 20/20 zgodne z mechanizmem: 18 linii logiki w funkcjach relationDealText, relationRowFromBalance, pickPrimaryNegotiationRow, balancePanelDataFromRow, filterActionableNegotiationRows, balancePanelDataFromRows, renderPnBalancePanelForTreaty, renderPnBalancePanelForPeace (wartości z RelationDealDto albo DiplomacyTreatyBasketPreviewDto); 2 linie strukturalne (pusta, `}`). Dla pickPrimaryNegotiationRow i filterActionableNegotiationRows potwierdzono brak definicji w porcie oraz opis przeniesienia w nagłówku portu (linie 9–10), bez osobnego porównania treści. Lista funkcji i wynik są w uzasadnieniu DAB kod_webu.
6. (DO DECYZJI CZŁOWIEKA) NIE ROZSTRZYGANE w tym temacie, poza allowlistą, bez zmian w `.github/workflows/frontend-v2.yml`. Podpięcie `tools/verify-port-completeness.mjs` do CI wymaga decyzji działu. Stan: strażnik działa w `npm run check`; workflow nie uruchamia `npm run check` ani `tools/verify-*`. Guard w CI (checkout depth 1, tylko pin 86d510c6) wymagałby czterech pinów.
7. (nit, BLOKADY) ODNOTOWANE, bez zmiany kodu. `collectCovered` w `tools/verify-port-completeness.mjs` zalicza każdą wzmiankę kluczy path/src/file w dowolnym `tools/*.json` jako pokrycie, nie tylko wpis pinu. Luka: plik wymieniony w innym manifeście uchodzi za objęty. Zob. BLOKADY.

TESTY (dokładnie):
- `npm run check` (src-tauri/frontend-v2): rc 0. Kroki: verify-pin-copies niezgodnych=0; verify-repin-ui2-copies niezgodnych=0; verify-repin-ui3-copies niezgodnych=0 (ui3d portów=2, overlayDomPorts wyłączeń=287); verify-repin-r4-exclusions plików=33 wyłączeń=2204 web_sprawdzone=33 niezgodnych=0; verify-port-completeness src=268 z_odpowiednikiem_w_webie=123 bez_wpisu=0 wyjątków=1.
- `node --test tools/verify-repin-r4-exclusions.test.mjs`: 54/54 (w rundzie 1: 42/42).
- `node --test tools/verify-repin-ui3-copies.test.mjs`: 22/22 w rundzie operatora; po obronie r2 24/24 (M21 rename, M22/M23 nowe, zob. 16-obrona-r2.md).
- `node --test tools/verify-port-completeness.test.mjs`: 6/6.
- Mutacja CLI K2 dla 10 plików z dispatchu (dopisanie linii, uruchomienie `node tools/verify-repin-r4-exclusions.mjs`, przywrócenie z kopii, cmp): 10/10 rc=1 z nazwą pliku w `WYŁĄCZENIA-DIFF`; wszystkie pliki przywrócone bajt w bajt.
- Bramki z `.github/workflows/frontend-v2.yml`, po kolei, lokalnie:
  - `npm run test:i18n`: rc 0 (7/7).
  - `node --test` (8 plików z workflow): rc 0 (42/42).
  - `node --test src/controller/cameraFocus.test.mjs`: rc 0 (16/16).
  - `npm run harness:i18n`: rc 0.
  - `npm run typecheck:harness`: rc 0.
  - `npm run harness:i18n:mutate`: rc 0.
  - `npm run typecheck`: rc 0.
  - `npm run harness:mapa-duza` (Chromium /usr/bin/google-chrome, PLAYWRIGHT_DIR z /opt/node-tools): rc 0 (clickMismatches 0, consoleErrors 0).
  - `npm run harness:newgame` (ten sam Chromium, pin 86d510c6 obecny w obiekcie git): rc 0 (oczekiwane=124 known_bug=6 nieoczekiwane=0). Odstępstwo od CI: PLAYWRIGHT_BROWSERS_PATH nieustawiony (jak w rundzie 1 FC).
- `git diff --check`: rc 0.
- Cargo: nie uruchamiano (brak zmian w Rust); CARGO_TARGET_DIR nie tworzono.
- Czas i CPU: nie mierzono (bramki sekwencyjnie, bez obciążania innych tematów).

BLOKADY:
- K6: przebieg CI na gałęzi nie wykonany; wymaga pusha. NIE WYKONANO (po stronie działu).
- Decyzja działu (ustalenie 6): podpięcie `verify-port-completeness.mjs` do CI. DO DECYZJI CZŁOWIEKA.
- Testy `verify-repin-r4-exclusions.test.mjs`, `verify-repin-ui3-copies.test.mjs`, `verify-port-completeness.test.mjs` nie są na liście `node --test` w `frontend-v2.yml`; `check` uruchamia weryfikatory, nie testy. Decyzja działu jak wyżej.
- K4: 282 wiersze KANDYDAT-K4 nierozstrzygnięte (m.in. unitMiniPreview 96, diplomacyTradeBasket kod_webu 104, sciencePicker 22, preBattle 19, pozostałe pliki 1–7 wierszy). Wymagają właściwego działu; kod nie został poprawiony (K4).
- K4, kolumna port: 70 wierszy wskazuje nazwę deklaracji, a nie treść; 343 wierszy nie ma odpowiednika tekstowego i nie zostało semantycznie zweryfikowane linia po linii.
- Luka KLASA-TREŚĆ: klasy `typy` i `kod_portu_lokalny` nie mają kontroli treści. Klasa `importy` jest kontrolowana tylko dla specyfikatorów `Nazwa,` (licznością); inne linie importu są sprawdzane przynależnością do bloku.
- Ustalenie 7: `collectCovered` zalicza wzmiankę w dowolnym `tools/*.json` jako pokrycie.
- Rozbieżność trailera: dispatch każe `Co-Authored-By: Claude <noreply@anthropic.com>`, a nagłówek atrybucji sesji każe `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wariantu z nagłówka atrybucji; linia `Claude-Session` jest taka sama. Do potwierdzenia przez orkiestratora.
- N4 (poz. 10): nie jest blokadą tego tematu. Zdanie „9 onlyWeb tłumaczy 8 różnic” (odpowiedź na zarzut 3 rundy MANIFEST-2) jest już zmierzone w `runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/29-final-control-r5.md:57`: onlyWeb siegeMapPanel.ts = 9 wpisów (8 „+”, 1 „−”), suma znakowana +7, baza−web86 = 60 linii, odziedziczone = 67; bramka zgodna (0 rozbieżności). Zmiana repo nie jest potrzebna.

RUNDY: 2/5. Poprzedni werdykt Final Control rundy 1: FAIL (K2: 0 z 10 w teście automatycznym; K4: brak plik:linia portu). Ta runda: ustalenia 1–5 naprawione, 6 do decyzji człowieka, 7 odnotowane.

NASTĘPNY KROK: Evaluator rundy 2 (ten sam ID; przegląd ledgera, verifiera, testów M15 i K2 (r2), k4-kandydaci.txt, uzasadnień i próby DAB), potem Final Control rundy 2 z tym samym ID. Integracja wyłącznie przez orkiestratora po Final Control. Dział: K6 (CI po pushu) i decyzja z ustalenia 6.

DEPLOY/PUSH: NIE WYKONANO
