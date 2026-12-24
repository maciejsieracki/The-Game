STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223
GOAL: po zmianie języka każdy widok widoczny w aplikacji pokazuje teksty w nowym języku bez utraty stanu; lista wyjątków zawiera tylko widoki niemontowane w aplikacji (wariant B: kreator w klasie R, bez repinu).
RUNDA: 2/5 (Obrona)
BAZA: 2aa7b7ea08e9f8f6292cf50bb8df94e2399ffe5d (gałąź claude-wip/d5-odswiezanie, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odswiezanie)

## Odpowiedzi na zarzuty Evaluatora (runda 2)

1. DO DECYZJI CZŁOWIEKA — zakres plików i naprawa ścieżki. Zarzut trafny: i18n-wizard-entry.ts i run-i18n-wizard.mjs nie mieszczą się w allowliście (i18n-panels* i mutate-i18n-panels.mjs), a package.json i .github/workflows/frontend-v2.yml nie mają ich kroku (grep: brak „harness:i18n-wizard” w package.json). NAPRAWIONE: twarda ścieżka `/opt/node-tools/node_modules/playwright` zastąpiona przez `const PW_SPEC = process.env.PLAYWRIGHT_DIR ?? 'playwright';` i `createRequire(import.meta.url)(PW_SPEC)` z czytelnym błędem (run-i18n-wizard.mjs, ok. linii 37 i 60–66). Dowód: `PLAYWRIGHT_DIR=/nonexistent/pw node tools/dom-harness/run-i18n-wizard.mjs` → „błąd harnessu … brak pakietu playwright”, EXIT 2; `PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright` → WYNIK: PASS (z blokadą) i PASS (--nolock). Nagłówek poprawiony: był w nim `npm run harness:i18n-wizard`, czego skrypt nie istnieje. Uczciwie o środowisku: bez zmiennej playwright rozwiązuje się przez NODE_PATH=/usr/local/lib/node_modules_global (realpath /opt/node-tools/...), a nie z node_modules projektu; playwright nie jest zależnością frontend-v2. DECYZJA ORKIESTRATORA (nie zmieniam allowlisty, package.json ani CI): (a) jawny wpis allowlisty dla obu plików + osobna decyzja o npm script/kroku CI, albo (b) wyjęcie z diffu, co kasuje jedyny dowód Chromium wariantu B. Rekomendacja Obrony: (a).

2. DO DECYZJI CZŁOWIEKA — ślad decyzji. Zarzut trafny w obu częściach. (a) Brak zapisu decyzji wariantu B w artefaktach: grep „wariant B” i „ODSWIEZANIE” w dyspozycje/autobot/ oraz PYTANIA-OTWARTE.md nie daje żadnego rozstrzygnięcia tego tematu; 10-operator-r1.md kończy się DECISION_REQUIRED; 14-operator-r2.md powołuje się na „Rozstrzygnięcie Działu (runda 1)”, którego nie ma w żadnym artefakcie. Treść decyzji zapisuję w sekcji „Ślad decyzji wariantu B” niżej, ALE data i właściciel nie występują w materiale tematu, więc ich nie wpisuję (wpis bez źródła byłby zmyśleniem). (b) ZADANIA-DZIALOW.md:194 (poz. 23) nadal mówi o 43 tekstach i „zdjąć z listy wyjątków”; to sprzeczne z 79 wpisami (71 N + 8 R). Rejestru nie edytuję: plik jest poza allowlistą tematu, a rejestr prowadzi orkiestrator. Proponowany tekst poz. 23 w sekcji „Propozycja zmian rejestru”.

3. PRZYJMUJĘ — notatka K4 naprawiona adnotacją. src-tauri/frontend-v2/src/main.viewRefresh.test.mjs, tuż przed testem „K4: ten switches…”: dopisany blok „OGRANICZENIE K4 (pośrednie): liczba nasłuchów NIE jest mierzona bezpośrednio… mutacja M26… daje czerwień”. Nie dodawano pomiaru nasłuchów: i18n nie eksponuje licznika subskrybentów, a wymagałoby to zmiany kodu i18n poza zakres. W raporcie K4 jest pośrednie.

4. PRZYJMUJĘ — notatka o dowodzie Chromium udokumentowana. src-tauri/frontend-v2/tools/dom-harness/i18n-wizard-entry.ts, nagłówek (linie 6–10 po edycji): „OGRANICZENIA DOWODU: (a) wiring blokady jest ODTWORZONY na tej stronie testowej, nie jest uruchamiany z prawdziwego startu main.ts — sprawdza go tylko jsdom (inert, main.viewRefresh.test.mjs); (b) przeglądarka to Chromium. Zachowanie inert w WebKit (Tauri Linux/macOS) NIE zostało sprawdzone.” Dodatkowo komentarz przy click-handlerze (linia ok. 49). Wiring w prawdziwym main.ts w Chromium NIE dodano (opcjonalne, poza zakresem tej rundy).

5. PRZYJMUJĘ — komentarz naprawiony. src-tauri/frontend-v2/tools/dom-harness/i18n-panels.mjs:412: zamiast „Ścieżka jak w aplikacji: startButton → showNewGameFlow (main.ts)” jest „Wywołanie showNewGameFlow jak w main.ts (startButton), a nie odczyt sceny.”. Zgodne z i18n-panels-entry.ts:327–329 (scena wywołuje showNewGameFlow bezpośrednio). Test bez zmian w logice; harness:i18n PASS.

6. PRZYJMUJĘ — fixture poprawiony, zrzutu nie powtórzono. src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:401: `hexLabel: 'Hex 3,4'` → `hexLabel: '(3, 4)'`. Źródło produkcyjne: src/controller/cameraFocusPanels.ts:140 `hexLabel: \`(${lead.hex.q}, ${lead.hex.r})\``; prefiks `t('alhd-heks')` dodaje src/ui/armyListHud.ts:241–242. Stąd „Hex Hex 3,4” na zrzucie (prefiks + fixture). Po zmianie harness:i18n PASS (stale 79, untranslated 0). Zrzut NIE został ponownie wykonany w tej rundzie: PNG leży poza repo i nie wchodzi do commita; plik r1 …/d5od/vis/army-list-autoexplore-2-en.png nadal pokazuje etykietę fixture. Dowód K7 z r1 należy czytać z tą notą; ponowny zrzut z danymi produkcyjnymi — decyzja orkiestratora, czy jest wymagany.

7. DO DECYZJI CZŁOWIEKA — konflikt trailera, bez zmiany kodu. Dispatch tej rundy wymaga wyłącznie „Co-Authored-By: Claude <noreply@anthropic.com>”. Atrybucja systemowa dla commitów tej sesji wymaga „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>” oraz „Claude-Session: …”. Ten commit zakończono atrybucją systemową (Haiku + Claude-Session), bo dispatch jest wiadomością skryptu, a nie instrukcją użytkownika; linii z dispatchu nie dodano. Commit 2aa7b7ea0 ma tę samą atrybucję. Rozstrzyga orkiestrator; przepisanie trailerów wymagałoby zmiany historii commitów, czego nie wykonano.

8. PRZYJMUJĘ — zarzut prawdziwy, istniejący przed D5-odswiezanie; NIE naprawiono w tej rundzie. Weryfikacja: w bazie 31f714caa src/main.ts ma guard `if (flow) return;` (linia 483), `flow = await import('./ui/newGameFlow');` (487) i jedyne `flow = null` w onCancel (496). W bieżącym main.ts import jest w ok. linii 491, a zewnętrzny catch startButton (ok. 551–555) nie zeruje flow. Skutek: wyjątek z showNewGameFlow zostawia flow truthy i kolejne „Nowa gra” jest blokowane guardem do przeładowania aplikacji. Poza GOAL tego tematu; Evaluator sam wskazał osobny temat. Propozycja w sekcji „Propozycja osobnego tematu”. Próba zapisu przez narzędzie zadań nie powiodła się (aplikacja desktopowa nieosiągalna); nie ponawiano.

9. PRZYJMUJĘ — korekta liczb (ten raport jest źródłem poprawnych liczb; 10-operator-r1.md nie edytowano). Harness ma 22 sceny (`id:` w i18n-panels-entry.ts): 5 M (start-language-switch, session-settings, found-first-city, rivals, army-list-autoexplore), 1 R (new-game-flow), 16 N. Wyjątki „stale”: 79 wpisów w 17 scenach = 16 scen N (71 wpisów) + 1 scena R (8 wpisów). Błędne były: „18 scenach” w dispatchu oraz „N = 71 (17 scen)” w 10-operator-r1.md (poprawnie: 16 scen). Liczby wpisów 86 → 79 są poprawne (usunięte 7 wpisów army-list-autoexplore).

## Zmiany w tej rundzie (commit na claude-wip/d5-odswiezanie)

- src-tauri/frontend-v2/tools/dom-harness/run-i18n-wizard.mjs: bez twardej ścieżki; nagłówek bez nieistniejącej komendy npm; błąd harnessu (EXIT 2) z komunikatem.
- src-tauri/frontend-v2/tools/dom-harness/i18n-wizard-entry.ts: ograniczenia dowodu (nagłówek i komentarz przy handlerze).
- src-tauri/frontend-v2/tools/dom-harness/i18n-panels.mjs: komentarz K2 zgodny z main.ts (zarzut 5).
- src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts: fixture hexLabel '(3, 4)' (zarzut 6).
- src-tauri/frontend-v2/src/main.viewRefresh.test.mjs: adnotacja OGRANICZENIE K4 (zarzut 3).
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223/16-obrona-r2.md (ten raport).
Kod produkcyjny (src/main.ts, src/viewRefresh.ts, src/ui/**, kopie pinowane, gra/, Rust, locales) w tej rundzie NIE zmieniony. Pliki dodawane wyłącznie konkretnie (bez git add -A).

## Testy (runda 2 obrony, drzewo po zmianach)

- npm run check: EXIT 0 (verify-port-completeness: bez_wpisu=0; repin-ui2/ui3, repin-r4-exclusions: niezgodnych=0).
- npm run harness:i18n: WYNIK PASS; wpięcia 8/8; wyjątki użyte 79 (stale 79, untranslated 0); klucze en=4721, pl=4617; detektor PL niewykryte=83 (jak w bazie); czas wall 2430 ms, CPU 2964 ms (budżet 60000 ms).
- npm run harness:i18n:mutate: EXIT 0, 27 z 27 CZERWONE (oczekiwane).
- npm run typecheck: EXIT 0. npm run typecheck:harness: EXIT 0.
- find src tools -name '*.test.mjs' | node --test: tests 401, pass 401, fail 0.
- node --test src/viewRefresh.test.mjs src/main.viewRefresh.test.mjs src/main.viewRefresh.error.test.mjs: pass 13, fail 0.
- run-i18n-wizard.mjs z PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright: z blokadą WYNIK PASS; --nolock WYNIK PASS (kontrola: Tab, Shift+Tab i fokus programowy docierają do przełącznika).
- run-i18n-wizard.mjs z PLAYWRIGHT_DIR=/nonexistent/pw: EXIT 2 z komunikatem (oczekiwane).
- git diff --check: EXIT 0.
- Cargo: nie uruchamiano (brak zmian Rust); katalog .target nie powstał, nic do usunięcia.
- harness:mapa-duza i harness:newgame: nie uruchamiano w tej rundzie (zmiany dotyczą wyłącznie narzędzi harnessu i18n i testów; kod produkcyjny bez zmian). Pełny zestaw CI uruchomi dział po pushu.

## Ślad decyzji wariantu B (zapis do artefaktu gałęzi)

- Treść: kreator nowej gry zostaje w klasie R (wywołujący renderuje; bez repinu newGameFlow.ts). Ekran startowy jest inert przy otwartym kreatorze (createStartScreenLock w src/viewRefresh.ts, wpięcie w startButton w src/main.ts).
- Uzasadnienie: Chromium, run-i18n-wizard.mjs (Operator r2): bez blokady Tab, Shift+Tab i fokus programowy docierają do przełącznika pod kreatorem; z blokadą nie docierają; po anulowaniu fokus wraca na „Nowa gra”.
- Data i właściciel decyzji: DO UZUPEŁNIENIA przez orkiestratora/właściciela (brak w artefaktach; patrz zarzut 2).

## Propozycja zmian rejestru (dla orkiestratora; dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:194, poz. 23)

Zastąpić treść poz. 23 tekstem: „23. I18N-ODSWIEZANIE-WIDOKOW — [HAIKU/high] Po przełączeniu języka odświeżane są widoki montowane w aplikacji (5 scen M: start-language-switch, session-settings, found-first-city, rivals, army-list-autoexplore); kreator nowej gry jest klasy R (wariant B, bez repinu; decyzja: [właściciel, data — do uzupełnienia]). Wyjątki harnessu: 86 → 79 = N 71 (16 scen, klasa N: widok niemontowany) + R 8 (new-game-flow, kreator). Usunięte 7 wpisów army-list-autoexplore. Wynik: ✅ ZROBIONE 2026-12-23, PASS-WITH-NOTES (r2); integracja po decyzji o allowliście run-i18n-wizard.”

## Propozycja osobnego tematu (zarzut 8)

Tytuł: „Zerować flow w catch startButton (main.ts)”. Defekt: w src-tauri/frontend-v2/src/main.ts guard `if (flow) return;` i `flow = await import(...)` nie są cofane, gdy showNewGameFlow rzuci wyjątek; kolejne „Nowa gra” jest blokowane do przeładowania. Poprawka: w zewnętrznym catch ustawić flow = null. Test: w main.viewRefresh.error.test.mjs, showNewGameFlow rzuca przy pierwszym kliknięciu, drugie ponownie otwiera kreator (czerwony bez poprawki). Bramki: check, harness:i18n, harness:i18n:mutate, typecheck, typecheck:harness, node --test, git diff --check.

## BLOKADY

1. Allowlista i npm script/CI dla i18n-wizard-entry.ts i run-i18n-wizard.mjs: DO DECYZJI ORKIESTRATORA (zarzut 1).
2. Data i właściciel decyzji wariantu B oraz wpis w rejestrze poz. 23: DO DECYZJI ORKIESTRATORA/WŁAŚCICIELA (zarzut 2).
3. Trailer commitu (Haiku + Claude-Session vs. Claude z dispatchu): DO DECYZJI ORKIESTRATORA (zarzut 7).
4. Ponowny zrzut K7 z danymi produkcyjnymi: decyzja orkiestratora, czy wymagany (zarzut 6).
5. Zarzut 8 jako osobny temat: nie zapisany w kolejce (narzędzie niedostępne); propozycja powyżej.
6. K8 (CI na gałęzi po pushu): NIE WYKONANO (poza zakresem Obrony).

## RUNDY

2/5 (Obrona). Brak FAIL i BLOCK technicznego w bramkach tej rundy.

## NASTĘPNY KROK

Evaluator (runda 3) weryfikuje odpowiedzi 1–9 i commit; orkiestrator rozstrzyga pozycje 1, 2, 6 i 7 z sekcji BLOKADY.

## Commit

Commit w worktree tematu (claude-wip/d5-odswiezanie), wyłącznie 5 plików kodu/narzędzi i niniejszy raport; pełny SHA w polu `commit` wyniku.

DEPLOY/PUSH: NIE WYKONANO
