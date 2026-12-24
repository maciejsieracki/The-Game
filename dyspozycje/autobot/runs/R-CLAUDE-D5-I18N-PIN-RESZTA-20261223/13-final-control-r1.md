# 13-final-control-r1 — R-CLAUDE-D5-I18N-PIN-RESZTA-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PIN-RESZTA-20261223
GOAL: Każdy plik portu będący adaptacją pliku z weba ma bramkę: różnice wobec przypiętego weba są policzone i uzasadnione, a nowa różnica bez wpisu czerwieni npm run check.
ZMIANY/COMMIT: stan oceniany: a865e4325ac6123ea8063ccee809f39325bb9733 (claude-wip/d5-pin-reszta), merge-base z bazą a472ae7f6 = a472ae7f6. Zakres (git diff --name-status a472ae7f6..HEAD) = 13 plików, wszystkie w allowlist: 4 pliki runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/ (00-dispatch, 10-operator-r1, 12-obrona-r1, k4-kandydaci.txt), src-tauri/frontend-v2/package.json (zmiana tylko skryptu check), tools/repin-r4-exclusions.json, tools/repin-ui3-manifest.json, tools/verify-port-completeness.mjs (nowy), tools/verify-port-completeness.test.mjs (nowy), tools/verify-repin-r4-exclusions.mjs, tools/verify-repin-r4-exclusions.test.mjs, tools/verify-repin-ui3-copies.mjs, tools/verify-repin-ui3-copies.test.mjs. Brak zmian w src/, locales/, gra/ i workflow. FC nie wprowadził zmian w repo (worktree tymczasowy, usunięty po raporcie). git diff --check a472ae7f6..HEAD RC=0; d3a6c34c9..HEAD RC=0.

TESTY:
- npm ci w worktree FC (src-tauri/frontend-v2): OK.
- npm run check na HEAD: EXIT 0. Kroki: self-test 33/15/1 błędów 0; check-no-logic-imports trafień 0; verify-pin-copies niezgodnych 0; verify-repin-ui2-copies niezgodnych 0; verify-repin-ui3-copies OK; verify-repin-r4-exclusions plików=33 wyłączeń=2204 niezgodnych=0; verify-port-completeness src=268 z_odpowiednikiem=123 bez_wpisu=0 wyjątków=1.
- node --test: verify-repin-r4-exclusions 42/42; verify-repin-ui3-copies 22/22; verify-port-completeness 6/6 (razem 70/70).
- Bramki z .github/workflows/frontend-v2.yml (kolejno, lokalnie): npm run test:i18n EXIT 0; node --test (lista 8 plików z workflow) 42/42; node --test src/controller/cameraFocus.test.mjs 16/16; npm run harness:i18n WYNIK PASS EXIT 0; npm run typecheck:harness EXIT 0; npm run typecheck EXIT 0; npm run harness:i18n:mutate EXIT 0; npm run harness:mapa-duza EXIT 0 (mutate false, clickMismatches 0); npm run harness:newgame EXIT 0 (nieoczekiwane=0). Chromium harnessów uruchomione lokalnie: PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright, CHROMIUM_PATH=/usr/bin/google-chrome (odstępstwo od CI: brak PLAYWRIGHT_BROWSERS_PATH z runner.temp; zmiany nie dotykają src/ ani wejść harnessów).
- Cargo: nie uruchamiano (brak zmian w Rust); nie tworzono ani nie usuwano CARGO_TARGET_DIR.
- Pomiary K2 i K3 opisane niżej.

BLOKADY:
- K6 (przebieg CI na gałęzi) nie jest mierzalny: wymaga pusha, którego nie wykonano (NIE WYKONANO wg dispatchu).
- K5 pkt N4 nie jest mierzalny w tym przebiegu: treść N4 pochodzi z raportu FC poz. 10, którego katalogu FC nie czyta (dispatch). N2 zweryfikowane tylko pod kątem obecności i zgodności semantyki z liczeniem wpisów.
- Podpięcie verify-port-completeness do CI: żaden workflow nie uruchamia npm run check ani tools/verify-*; guard w CI (checkout depth 1, tylko pin 86d510c6) wymagałby czterech pinów. Decyzja dla działu (DO DECYZJI CZŁOWIEKA).
- Odpowiedź 4 odwołuje się do wpisu w BLOKADACH raportu obrony — nie zweryfikowano tego wpisu, bo katalogu raportów FC nie czyta. Stwierdzenie luki (pkt 4 ustaleń) pochodzi z pomiaru kodu.

## Kryteria końca (pomiar na a865e4325)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: 10 plików z dispatchu (i ewentualne z pkt 2) objęte licznikiem z klasami i uzasadnieniem, suma klas = liczba | node: dla wszystkich 33 wpisów ledgera sum(reason.klasy) = onlyPortCount = len(onlyPort); 10 plików z dispatchu obecnych w ledgerze z sekcją i klasami; 21 nowych plików = 10 z dispatchu + 11 wykrytych przez strażnika (zgodnie z reason.tekst ledgera); npm run check: r4 plików=33 wyłączeń=2204 niezgodnych=0; test r4 42/42. Uwaga (nit): uzasadnienie DAB kod_webu (216) nie podaje wyniku próby N/20. | spełnione |
| K2: mutacja w każdym z 10 plików (dopisana linia bez wpisu) → npm run check czerwony z nazwą pliku | Mutacja: dopisanie dwóch linii (pusta + komentarz) na końcu każdego z 10 plików, npm run check, przywrócenie cp (git status czysty po każdej iteracji). Wynik: rc=1 w 10/10, nazwa pliku w wyjściu 10/10 (WYŁĄCZENIA-DIFF ... bez wpisu 1–2, SHA ≠ ledger). | część 1 spełniona (10/10) |
| K2 (cd.): co najmniej 3 z nich w teście automatycznym | grep nazw 10 plików po tools/*.test.mjs i src/**/*.test.*: 0 z 10 w testach mutacyjnych. Testy M1–M14 i M19 używają innych plików (hud.ts, minimapHud.ts, diplomacyPanel.ts, unitReplacePicker.ts, buildModeHud.ts, diplomacyAudience.ts, ...). Jedyne trafienie w src: i18nValues.test.mjs (nie jest testem mutacyjnym). | niespełnione (0 z wymaganych 3) |
| K3: strażnik kompletności; plik src/** z odpowiednikiem w webie bez wpisu czerwieni check; wyjątki jawne (main.ts); czerwony na BAZIE | HEAD: node tools/verify-port-completeness.mjs EXIT 0, bez_wpisu=0, wyjątków=1 (src/main.ts). BAZA a472ae7f6 (ten sam strażnik skopiowany do worktree bazy): EXIT 1, bez_wpisu=21 (lista 21 plików, w tym 10 z dispatchu). Realna mutacja na HEAD: dopisany src/ui/cityPanel.ts (ma odpowiednik w gra/src na pinie 9b019a7d8, bez wpisu): EXIT 1, „BRAK WPISU src/ui/cityPanel.ts”; po usunięciu pliku check znów zielony. Testy 6/6. | spełnione |
| K4: rozbieżności niezamierzone → nie poprawiać kodu; osobna lista z plik:linia web i port, jako kandydaci | src/ nietknięte (git diff nazwy). k4-kandydaci.txt: 498 wierszy (216 UDOKUMENTOWANE, 282 KANDYDAT-K4), liczba na plik zgodna z ledgerem (suma 498). Każdy wiersz ma plik:linia web i pin. Kolumna „port” w 498/498 wierszach to stała wartość „brak (linia usunięta)”, bez wskazania odpowiednika w porcie. | częściowo spełnione (brak plik:linia portu) |
| K5: N1–N4 z poz. 10: opisy poprawione, rozpoznawanie linii importu (N3) z testem, bez zmiany liczb chyba że pomiar wykaże błąd | N1: grep -c 849 repin-ui3-manifest.json = 0; 620 odtworzone skryptem: 630 wpisów (467 onlyPort + 163 odziedziczone), pary +/− o tej samej treści = 5, netto = 620 (zgodne z notatką). N3: test M19 (verify-repin-ui3-copies.test.mjs) przechodzi (22/22); M13/M14 w r4. N2: notatka obecna, opisuje liczenie wpisów (zgodne z pomiarem). Zmiana liczb: DAB importy 46→45 oraz diplomacyAudience wywolanie 14→15 — uzasadnione pomiarem (linia `    incoming,` w klasie importy była argumentem wywołania). N4: nie mierzalne (BLOKADY). | spełnione dla N1, N2, N3; N4 nie mierzalne |
| K6: przebieg CI na gałęzi | Wymaga pusha; nie wykonywano. | nie mierzalne (NIE WYKONANO) |

## Zarzuty — orzeczenia

1. (usunięte końcowe spacje, k4-kandydaci.txt) — NAPRAW. Dowód: grep -c " $" na HEAD = 0 (na d3a6c34c9 = 27); git diff --check RC=0 dla obu zakresów.
2. (próba 20 linii dla 7 klas >40) — NAPRAW. Zweryfikowano wpisy ledgera i wybrane tezy na pinach: DTB importy — port nie ma importów z game/data/audio/render (grep 0); DTB kod_portu_lokalny — diplomacyZywnoscNaPn w porcie :46 zgodnie z tekstem; DAB komentarze — hasTreatyComponent 0 trafień w porcie; DTB kod_webu — tradeFairnessPreview w web :2073 (pin 9b019a7d8), 0 trafień w porcie. Niepotwierdzone linie DTB kod_webu (7 z próby + 84 nieprzebadane) są w K4. Wyniki prób (20/20 dla DAB komentarze, typy, kod_portu_lokalny; 13/20 i 7/20 dla DTB kod_webu) są podane w uzasadnieniach ledgera.
3. (96 wierszy unitMiniPreview.ts UDOKUMENTOWANE) — NAPRAW. Zweryfikowano: unitMiniPreview.ts:1-14 nagłówek portu (placeholder 80×80, atrapa MOCK); k4-kandydaci.txt: 0 wierszy UDOKUMENTOWANE dla unitMiniPreview, 96 KANDYDAT-K4; nagłówek 216/282 zgodny z liczbami wierszy (216+282=498); uzasadnienie w ledgerze mówi „wszystkie 96 linii to KANDYDAT-K4”.
4. (KLASA-TREŚĆ w r4 gate) — NAPRAW. Zweryfikowano: checkEntry sprawdza treść dla komentarze/importy/struktura_nawiasy (KLASA_TRESC), testy M13 i M14 przechodzą; reklasyfikacja diplomacyAudience `    incoming,` (web :1943 to argument wywołania) potwierdzona: importy 45, wywolanie_logiki_web 15. Nit (do odnotowania w BLOKADACH): reguła „Nazwa,” w klasie importy sprawdza przynależność treści do dowolnego bloku import w pliku, a nie do pozycji wpisu — gołe „Nazwa,” zdublowane w bloku i poza nim przejdzie. Klasy typy i kod_portu_lokalny nie mają kontroli treści.
5. (uzasadnienia szablonowe; kod_portu_lokalny „web czerpie z modułów zakazanych”) — NAPRAW (zakres zarzutu). Zdanie usunięte: grep -o 'zakazanych w src' w ledgerze = 0. Konkretne mechanizmy dla 7 klas z zarzutu 2 — zweryfikowane wyrywkowo (pkt 2). Nit (residual): klasy ≤40 linii w 21 plikach nadal mają szablony (np. UMP importy/typy/komentarze); UMP kod_portu_lokalny wprost mówi, że mechanizm nie był sprawdzany. Dispatch wymaga mechanizmu dla każdej klasy — do domknięcia (patrz findings 4).
6. (test strażnika bez asercji; brak pinów = ciche return) — NAPRAW (testy); DO DECYZJI CZŁOWIEKA (CI). Zweryfikowano: gitWebOrFail() asercją z nazwą pinów; node --test 6/6; CLI zwraca EXIT 1 przy brakującym pinie. Podpięcie do CI — decyzja działu (BLOKADY).
7. (notatka newGameFlow „849 → 620” bez metody) — NAPRAW. grep -c 849 = 0; metoda w notatce N1 (630 wpisów − 2×5 par = 620) odtworzona skryptem.

## Ustalenia ponad zarzuty (FC)

K2 — kryterium „co najmniej 3 z 10 plików w teście automatycznym” nie zostało spełnione i odpowiedź obrony go nie dotyczy. To realna luka wobec dispatchu.

## Werdykt

FAIL. Zarzuty 1–7 są rozstrzygnięte (6 — testy NAPRAW, CI DO DECYZJI CZŁOWIEKA). Otwarte pozostają: K2 (0 z 10 mutacji w teście automatycznym, wymagane 3) oraz K4 (brak plik:linia portu w kolumnie „port”).

Ustalenia do naprawy w rundzie 2 (plik:linia, oczekiwana poprawka):
1. (ważne, K2) src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs (albo nowy plik testu node --test): dodać co najmniej 3 testy mutacyjne dla plików z dispatchu (najlepiej wszystkich 10), które dopisują linię do portu w pamięci (przez io checkEntry/checkLedger) i oczekują błędu WYŁĄCZENIA-DIFF z nazwą pliku; wynik odnotować w raporcie.
2. (K4) dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/k4-kandydaci.txt: w 498 wierszach kolumna „port” to stała „brak (linia usunięta)”. Dodać plik:linia odpowiednika w porcie tam, gdzie istnieje (np. diplomacyTradeBasket.ts:2543 dla quickDealBasket), albo „brak odpowiednika” z opisem mechanizmu.
3. (nit, zarzut 4) tools/verify-repin-r4-exclusions.mjs, KLASA_TRESC.importy: sprawdzenie przynależności do zbioru linii wszystkich bloków importu w pliku, a nie do pozycji wpisu. Dodać test negatywny dla zdublowanej linii albo odnotować lukę w BLOKADACH.
4. (nit, zarzut 5) reason.uzasadnienia w tools/repin-r4-exclusions.json dla klas ≤40 linii (szablony w 21 plikach, np. unitMiniPreview.ts kod_portu_lokalny): wpisać mechanizm per klasa albo oznaczyć wprost jako niezweryfikowane i przenieść do K4.
5. (nit, ledger) uzasadnienie DAB kod_webu (216, klasa UDOKUMENTOWANE w k4-kandydaci.txt) w tools/repin-r4-exclusions.json mówi „linie z tych funkcji potwierdzone” bez wyniku próby N/20: dopisać wynik próby i listę funkcji. Wyrywkowa próba FC (20 linii, seed 7) dała: większość linii w funkcjach przeniesionych do Rust (pickPrimaryNegotiationRow, balancePanelDataFromRow(s), renderPnBalancePanelForTreaty), 5 linii ogólnych (pusta, `};`, `myOfferPn,`), które nie dają się przypisać bez kontekstu.
6. (DO DECYZJI CZŁOWIEKA) podpięcie verify-port-completeness.mjs do CI (frontend-v2.yml) — decyzja działu; poza allowlistą.
7. (nit, BLOKADY) collectCovered w verify-port-completeness.mjs zalicza wzmiankę klucza path/src/file w dowolnym tools/*.json, nie tylko wpis pinu. Odnotować w BLOKADACH.

NASTĘPNY KROK: runda 2 — Operator naprawia ustalenia 1 i 2 (oraz 3–5 według decyzji), Evaluator i Final Control r2 z tym samym ID; ustalenie 6 do decyzji człowieka.
RUNDY: 1/5; ostatni werdykt FAIL; decyzja wymagana: nie.
DEPLOY/PUSH: NIE WYKONANO
