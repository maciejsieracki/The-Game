STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223
GOAL: po zmianie języka każdy widok widoczny w aplikacji pokazuje teksty w nowym języku bez utraty stanu; lista wyjątków zawiera tylko widoki niemontowane w aplikacji (runda 2, wariant B: kreator w klasie R, bez repinu).
RUNDA: 2/5 (Evaluator)
OCENIANY COMMIT: 2aa7b7ea08e9f8f6292cf50bb8df94e2399ffe5d (gałąź claude-wip/d5-odswiezanie); baza 31f714caa; runda 1 = 4fa96357b.
WORKTREE OCENY: świeży, --detach na 2aa7b7ea0, usunięty po bramkach.

## ZMIANY/COMMIT (zakres diffu względem bazy 31f714caa)

15 plików, +1207/-121. Każdy w allowliście dispatchu, z jednym wyjątkiem (pkt 1 ustaleń):
- src-tauri/frontend-v2/src/main.ts (+13/-1: createStartScreenLock, keepViewState, newGame.focus() przy anulowaniu)
- src-tauri/frontend-v2/src/viewRefresh.ts (nowy, 79 l.; port-only, nie kopia pinowana)
- src-tauri/frontend-v2/src/viewRefresh.test.mjs, viewRefresh.fixture.mjs, main.viewRefresh.test.mjs, main.viewRefresh.error.test.mjs (nowe testy)
- tools/dom-harness/i18n-panels.mjs, i18n-panels-entry.ts, i18n-panels.exceptions.json, mutate-i18n-panels.mjs (allowlista: i18n-panels* i mutate-i18n-panels.mjs)
- tools/dom-harness/i18n-wizard-entry.ts (nowy, 48 l.) i run-i18n-wizard.mjs (nowy, 173 l.): POZA dosłowną allowlistą (pkt 1)
- dyspozycje/.../14-operator-r2.md, 10-operator-r1.md, 00-dispatch.md (raporty)
Nie zmieniono: src/ui/**, kopii pinowanych, locales/, gra/, Rust, workflow, package.json, .github/. git diff --check: OK.

## TESTY (dokładne wyniki, świeży worktree na 2aa7b7ea0)

- node --test wszystkich *.test.mjs (find src tools: 48 plików): EXIT 0, 401 tests / 401 pass / 0 fail.
- npm run check: EXIT 0 (verify-pin-copies, verify-repin-ui2/ui3, verify-repin-r4-exclusions, verify-port-completeness: bez_wpisu=0).
- npm run harness:i18n: EXIT 0, PASS. Wiring 8/8 statycznie; wyjątki użyte 79 (stale 79, untranslated 0); klucze en=4721, pl=4617; kreator ponownie otwarty: „tekstów 17, zmienionych EN 9, polskich po EN 0, PL wraca TAK (OK)”.
- npm run typecheck:harness: EXIT 0. npm run typecheck: EXIT 0.
- npm run harness:i18n:mutate: EXIT 0, 27/27 CZERWONE (M1–M27, w tym M21 i M22 harnessu oraz M23–M27 testów zachowania).
- npm run harness:mapa-duza: EXIT 0 (1062 kliknięć, 0 niezgodności).
- npm run harness:newgame: EXIT 0 (nieoczekiwane 0, nieaktualne 0, known_bug 6 jak w bazie).
- node tools/dom-harness/run-i18n-wizard.mjs (Chromium, z blokadą): EXIT 0, PASS (mysz nie zmienia języka; Tab, Shift+Tab i fokus programowy nie docierają do przełącznika; anulowanie zwraca fokus na „Nowa gra” i zdejmuje blokadę).
- ... --nolock (kontrola): EXIT 0, PASS (Tab, Shift+Tab i fokus programowy DOCIERAJĄ do przełącznika, więc kontrola ma moc).
- Playwright i Chromium: z /opt/node-tools i /opt/pw-browsers (środowisko, nie repo).
- Niezależny zasięg importów od src/main.ts (index.html ładuje tylko src/main.ts): 78 plików (w tym viewRefresh.ts). Moduły scen N (cityListHud, bottomBarHud, cityPanel/*, diplomacyPanel, empireDetailPanel, entityCards/buildingAdapter) NIE są osiągalne. Symbol armyStatusBadge nie jest importowany przez kod osiągalny (osiągalny armyListHud importuje tylko sideListBadgeHtml).

## OCENA KRYTERIÓW KOŃCA (zmierzona samodzielnie)

- K1 SPEŁNIONE: 5 scen M (start-language-switch, session-settings, found-first-city, rivals, army-list-autoexplore) bez wpisów „stale”; appWiring zgodny z WIRING (army-list: focus-panels-redraw ma regex dopasowany do keepViewState w main.ts:350).
- K2 SPEŁNIONE (z pkt 2 i 5): 16 scen N i 1 scena R z konkretnymi uzasadnieniami; SCENE_MOUNT (i18n-panels.mjs:234-256) obejmuje dokładnie 16 scen N; mutacja M22 czerwieni. Uzasadnienia zgodne z zasięgiem importów.
- K3 SPEŁNIONE: main.viewRefresh.test.mjs: fokus przełącznika (start i sesja), otwarte rozwinięcie session-settings, fokus przycisku „Załóż miasto”, przewinięcie 40 px i fokus wiersza armii, fokus po anulowaniu kreatora. rivals: brak elementów interaktywnych i stanu DOM (zweryfikowane grepem na rivalsPanel.ts), więc brak testu jest uzasadniony. Brak pola tekstowego w M.
- K4 SPEŁNIONE POŚREDNIO (pkt 3): 10 przełączeń, invoke tylko ['set_language_setting'] na każdy; liczba zmian DOM stała (MutationObserver). Liczba nasłuchów NIE jest mierzona wprost. Zweryfikowano źródła subskrypcji: jedna onLanguageChange w main.ts:204, a redraws budowane raz przez bindText.
- K5 SPEŁNIONE: M21 (wpięcie listy armii) i M22 (N zamontowane) czerwone z nazwą sceny.
- K6 SPEŁNIONE: npm run check EXIT 0; żadna kopia pinowana nie zmieniona; viewRefresh.ts to moduł portu.
- K7 SPEŁNIONE Z ZASTRZEŻENIEM (pkt 6): zrzuty z rundy 1 (5 widoków M, PL→EN→PL) istnieją w /tmp/claude-0/s/978716030049/scratchpad/d5od/vis/; obejrzałem army-list-autoexplore-2-en.png: „ARMIES”, „auto-exploring”, podpowiedź po angielsku. Zrzutów nie powtórzono po rundzie 2 (operator uzasadnił brak zmian wyglądu; zgodnie z dispatchem nie jest to błąd).
- K8 NIE OCENIANY (CI po pushu; poza zakresem Ewaluatora; NIE WYKONANO).

## BLOKADY

Brak blokad technicznych. Bramki zielone. Status PASS-WITH-NOTES, bo są ustalenia do obrony (defenseNeeded=true): pkt 1 (allowlista) i pkt 2 (zapis decyzji wariantu B i korekta rejestru). Pozostałe pkt są notatkami.

## USTALENIA (plik:linia, oczekiwana poprawka)

1. [ważne, zakres] Dwa nowe pliki poza dosłowną allowlistą dispatchu: src-tauri/frontend-v2/tools/dom-harness/i18n-wizard-entry.ts (nowy, 48 l.) i src-tauri/frontend-v2/tools/dom-harness/run-i18n-wizard.mjs (nowy, 173 l.). Allowlista nazywa tools/dom-harness/i18n-panels* i mutate-i18n-panels.mjs; słowo „testy” jest ogólne i nie obejmuje tych plików jednoznacznie. Oba nie są podpięte w package.json ani w .github/workflows/frontend-v2.yml, więc dowód zachowania fokusu (K-wariant B) nie jest odtwarzany przez CI. run-i18n-wizard.mjs:33 ma twardą domyślną ścieżkę /opt/node-tools/node_modules/playwright (środowiskowa, nadpisywalna PLAYWRIGHT_DIR). Poprawka: orkiestrator rozstrzyga, czy te pliki wchodzą do allowlisty; jeśli tak, dopisać jawny wpis allowlisty i (osobną decyzją) npm script + krok CI; jeśli nie, wyjąć je z diffu i zostawić dowód jako udokumentowany ręczny krok. Ścieżkę domyślną zastąpić względną do repo lub wymagać zmiennej.

2. [ważne, ślad decyzji] Wariant B opisany w 14-operator-r2.md jako „Rozstrzygnięcie Działu (runda 1)”, ale decyzja nie jest zapisana w żadnym artefakcie, który Ewaluator może odczytać w gałęzi (dispatch 00 nie zawiera wariantów; brak wpisu w dyspozycje/). Rejestr dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:194 (poz. 23) nadal mówi: „43 teksty zostają po polsku po przełączeniu na EN bez odświeżenia (lista miast 15, kreator 8, dolny pasek 7, panel miasta 13); zdjąć z listy wyjątków harnessu”. To jest sprzeczne z dowodem: lista miast, dolny pasek i panel miasta nie są osiągalne z main.ts, więc w aplikacji nie zostają po polsku (klasa N). Kreator jest zdjęty z klasy M (K1) na podstawie decyzji, której nie widać. Poprawka: zapisać decyzję wariantu B (z datą i właścicielem) w rejestrze lub w dispatchu tematu oraz poprawić poz. 23 w ZADANIA-DZIALOW.md (przeliczenie: 79 wyjątków = N 71 + R 8). Bez tego zapisu klasyfikacja kreatora jako R jest niezweryfikowana.

3. [notatka, K4] src-tauri/frontend-v2/src/main.viewRefresh.test.mjs:98-121 mierzy liczbę zmian DOM na przełączenie i listę invoke, a nie liczbę nasłuchów. Ryzyko narastania nasłuchów jest niskie (jedna subskrypcja: main.ts:204), ale kryterium K4 mówi „jeden zestaw nasłuchów”. Poprawka opcjonalna: asercja liczby subskrybentów albo jawna adnotacja w raporcie, że K4 jest pośrednie.

4. [notatka, dowód Chromium] src-tauri/frontend-v2/tools/dom-harness/i18n-wizard-entry.ts:14 i :46 odtwarza wiring blokady na stronie testowej (`if (useLock) lock.lock()`), a nie w prawdziwym starcie main.ts. Dowód Tab/Shift+Tab dotyczy repliki; prawdziwy main.ts jest sprawdzany w jsdom tylko przez atrybut inert (main.viewRefresh.test.mjs:28-45). Zachowanie inert w silnikach WebKit (Tauri na Linux/macOS) nie zostało sprawdzone (natywna aplikacja nie była uruchamiana). Poprawka: udokumentować to ograniczenie w raporcie; opcjonalnie uruchomić wiring main.ts w Chromium.

5. [nit, komentarz] src-tauri/frontend-v2/tools/dom-harness/i18n-panels.mjs:412 mówi „Ścieżka jak w aplikacji: startButton → showNewGameFlow (main.ts)”, ale scena wywołuje showNewGameFlow bezpośrednio (i18n-panels-entry.ts:327-329), bez blokady i zarządzania flow z main.ts. Test jest poprawny (kreator renderuje się przy każdym otwarciu), tylko komentarz przesadza. Poprawka: zmienić komentarz na „wywołanie showNewGameFlow jak w main.ts”.

6. [nit, artefakt K7] Zrzut /tmp/claude-0/s/978716030049/scratchpad/d5od/vis/army-list-autoexplore-2-en.png pokazuje „Hex Hex 3,4”. Źródło to dane fixture harnessu: src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:401 (hexLabel: 'Hex 3,4'). W aplikacji hexLabel to „(q, r)” (src/controller/cameraFocusPanels.ts:140), a prefiks „Hex” dodaje t('alhd-heks') (src/ui/armyListHud.ts:241). To nie jest defekt produktu, ale zrzut nie reprezentuje produkcyjnej etykiety; przy ponownym zrzucie użyć danych produkcyjnych.

7. [nit, atrybucja] Commit 2aa7b7ea0 ma trailery „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>” oraz „Claude-Session: …”. Dispatch wymaga wyłącznie „Co-Authored-By: Claude <noreply@anthropic.com>”. Konflikt między dispatchem a atrybucją sesji; decyzja orkiestratora, bez zmiany kodu.

8. [pre_existing, poza zakresem rundy] src-tauri/frontend-v2/src/main.ts:491 `flow = await import('./ui/newGameFlow');` ustawia `flow` na wartość truthy. Jeśli showNewGameFlow rzuci wyjątek, zewnętrzny catch (main.ts:551-555) nie zeruje `flow`, a guard `if (flow) return;` (main.ts:487) blokuje wszystkie późniejsze kliknięcia „Nowa gra”. Linie nie były zmieniane w rundzie 2. Poprawka (osobny temat, nie blokuje): w catch zerować `flow = null`.

9. [nit, rzetelność raportów] Dispatch i tabela r1 mówią o „18 scenach”, a harness ma 22 sceny (5 M + 1 R + 16 N). Operator r1 podaje „N = 71 (17 scen)”, a scen N z wyjątkami jest 16 (79 − 8 = 71 wpisów N). Liczby wpisów (86 → 79, rozbicie per scena) są poprawne; korekta tylko w opisie.

## RUNDY

2/5. Bramki zielone; zakres: 2 pliki poza allowlistą (pkt 1) i brak zapisu decyzji wariantu B (pkt 2) do naprawy przed FC. Rundy 1 i 2 nie zawierają FAIL ani BLOCK technicznego.

## NASTĘPNY KROK

Defence (obrona) i orkiestrator: (a) rozstrzygnąć allowlistę dla i18n-wizard-entry.ts i run-i18n-wizard.mjs (pkt 1); (b) zapisać decyzję wariantu B i poprawić poz. 23 w ZADANIA-DZIALOW.md (pkt 2); (c) opcjonalnie pkt 3–7. Następnie Final Control, wszystkie bramki jak wyżej. Integracja, merge i push poza Ewaluatorem.

DEPLOY/PUSH: NIE WYKONANO
