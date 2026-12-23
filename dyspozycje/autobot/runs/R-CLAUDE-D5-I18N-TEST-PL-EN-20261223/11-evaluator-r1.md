STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEST-PL-EN-20261223
GOAL: Harness DOM przełącza język PL→EN→PL na prawdziwych panelach frontendu i czerwieni się, gdy panel pokaże brakujący klucz, surowy identyfikator albo tekst w poprzednim języku.
ZMIANY/COMMIT: ocenianie 1ca4e65c0126b848291706b314f377914375b384 (gałąź claude-wip/d5-i18n-test-pl-en), baza 37787fad2. Diff względem bazy: 7 plików, +794/-1, wszystkie w allowliście: tools/dom-harness/i18n-panels.mjs, i18n-panels-entry.ts, i18n-panels.exceptions.json, mutate-i18n-panels.mjs (nowe); src-tauri/frontend-v2/package.json (tylko +2 skrypty harness:i18n, harness:i18n:mutate i przecinek); runs/R-CLAUDE-D5-I18N-TEST-PL-EN-20261223/00-dispatch.md i 10-operator-r1.md. Brak zmian w src/, locales/, .github/, gra/, WERSJE.md, parity-v2. git diff --check: czysto (EXIT 0). Commit 229347380 (dispatch) i 1ca4e65c0 (harness) bez git add -A (lista plików zgodna z allowlistą).
TESTY (świeży worktree detach na 1ca4e65c0, npm ci w src-tauri/frontend-v2, EXIT 0; worktree usunięty po badaniu):
- npm run typecheck: EXIT 0 (tsc --noEmit).
- npm run check: EXIT 0 (check-no-logic-imports self-test + src, verify-pin-copies, verify-repin-ui2/ui3-copies: niezgodnych=0).
- npm run test:i18n: 7/7 pass.
- node --test $(find src tools -name '*.test.mjs'): 209 tests, 209 pass, 0 fail (przed zmianą: operator podaje 209/209; diff nie dotyka plików *.test.mjs, więc zbiór testów jest ten sam).
- npm run harness:i18n: EXIT 0, WYNIK: PASS; 6 scen; wyjątki użyte 22/22 (stale 22, untranslated 0); klucze en=4707 pl=4603, tylko en=104 (wszystkie w en/data.ftl, nagłówek pliku potwierdza brak pl/data.ftl celowo), tylko pl=0; użyte w src/: 4463, brak w en: 0, brak w pl (bez data-*): 0; czas wall 907 ms, CPU 668 ms (budżet 60 s, K7 OK).
- npm run harness:i18n:mutate: M1 CZERWONY („[language-label]” w start-language-switch), M2 CZERWONY („po przełączeniu na EN żaden tekst się nie zmienił”), M3 CZERWONY („Załóż miasto” w found-first-city). Wszystkie EXIT 1, nie 2; oryginał nietknięty (mutacje na kopii w tmpdir).
- git diff --check 37787fad2..1ca4e65c0: EXIT 0.
- Nie uruchamiano cargo ani natywnego Tauri (zgodnie z dispatchem); CARGO_TARGET_DIR nie był potrzebny.

KRYTERIA (ocena Evaluatora):
- K1 NIE SPEŁNIONE w pełni: patrz ustalenie 3 (grupa „panel miasta” to lista miast, nie panel miasta).
- K2 SPEŁNIONE (potwierdzone harnessem i własnym uruchomieniem).
- K3 CZĘŚCIOWO: wyjątki „stale” są jawne i mają reason; ale mechanizm nie mierzy wiringu aplikacji i nie wykrywa wszystkich polskich słów (ustalenia 1, 2, 4).
- K4 SPEŁNIONE dla kluczy literalnych (ustalenie 5 o kluczach dynamicznych).
- K5 CZĘŚCIOWO: 3 mutacje czerwienią, ale mutacja „przełącznik bez odświeżenia panelu” dotyczy wewnętrznego refresh() w src/ui/languageSwitch.ts, a nie wiringu aplikacji (ustalenie 1).
- K6 SPEŁNIONE (liczby zweryfikowane: typecheck, check, test:i18n, node --test 209/209).
- K7 SPEŁNIONE (budżet 60 s; wpięcie CI poza allowlistą, zostaje kandydatem).

BLOKADY: brak blokad technicznych. Dwa ustalenia wymagają poprawki w allowliście (tools/dom-harness/**), bez wchodzenia w src/.

RUNDY: 1/5 (Evaluator r1). Po FAIL wraca do Operatora z tym samym ID (r2).

NASTĘPNY KROK: Operator r2 (ten sam TEMAT) usuwa defekty 1–3 w allowliście (albo jawnie zmienia K1/K5 na NIE SPEŁNIONE z uzasadnieniem), następnie Evaluator r2 i Final Control. Ustalenia 4–6 są do poprawy w tej samej rundzie (opis lub wąska zmiana), nie blokują samodzielnie.

DEPLOY/PUSH: NIE WYKONANO

USTALENIA (plik:linia, oczekiwana poprawka):

1. [important, K3/K5, GOAL] Wiring odświeżenia aplikacji nie jest mierzony, tylko zadeklarowany. src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:67, :83, :100, :124 ustawiają appRefresh: 'wired' z dowodem tekstowym (appRefreshEvidence), a kolumna raportu „app odświeża: tak” jest stała. Runner sam podpina odświeżenie: tools/dom-harness/i18n-panels.mjs:171 (onLanguageChange(() => m.redraw())). Entry nie importuje src/main.ts (grep: 0 trafień). Skutek: usunięcie src/main.ts:192 (onLanguageChange(refreshTranslatedViews)), src/main.ts:189 (refreshSessionView()) albo src/main.ts:300–304 (refreshSessionView: settingsPanel.refresh i redraws) zostawia harness ZIELONYM, a realne panele w aplikacji pokażą tekst z poprzedniego języka. To jest dokładnie scenariusz z GOAL i K5 („przełącznik bez odświeżenia panelu”). Poprawka: (a) dodać statyczną weryfikację wiringu, która czyta src/main.ts i wymaga wywołań refreshTranslatedViews/refreshSessionView/startLanguageSwitch.refresh oraz subskrypcji onLanguageChange(refreshTranslatedViews), a flagę 'wired' ustawiać z tego sprawdzenia, nie z deklaracji; (b) dodać mutację M4 usuwającą linię z src/main.ts (mutate-i18n-panels.mjs kopiuje już cały src/, więc da się), która ma czerwienić harness; albo (c) jeśli wariant (a)/(b) nie wejdzie, przemianować kolumnę na „zadeklarowane, nie mierzone” i zapisać w raporcie wprost, że K5 w wersji „odświeżenie aplikacji” nie jest spełnione.

2. [important, K3] Wyjątki „stale” dla scen appRefresh: 'none' nie zmieniają się, gdy aplikacja zostanie naprawiona. tools/dom-harness/i18n-panels.mjs:171 nie podpina scen 'none', więc tekst PL zostaje i wyjątek zawsze pasuje. Poprawka wiążąca z ustaleniem 1: wyjątek ma czerwienić, gdy scena przestaje pokazywać PL po przełączeniu, także po zmianie w main.ts/hud.ts (np. przez mierzoną flagę z pkt 1), albo w _opis (i18n-panels.exceptions.json:2) i w raporcie napisać, że wyjątek znika tylko przy zmianie samego modułu, nie aplikacji.

3. [important, K1] Grupa „panel miasta” w tabeli wyników (tools/dom-harness/i18n-panels-entry.ts:161, mount przez createCityListHud z src/ui/cityListHud.ts:160–170) to lista miast w HUD, nie panel miasta. Prawdziwy panel miasta (src/ui/cityPanel/**, cityUxFrame.ts) nie jest objęty, co report przyznaje w BLOKADACH, ale K1 wymaga „panel miasta” jako punktu binarnego. Poprawka: objąć co najmniej jeden realny moduł z src/ui/cityPanel/ prawdziwym renderem (jak rivals/foundFirstCity), albo przemianować grupę na „lista miast (HUD)” i zapisać K1 jako NIE SPEŁNIONE. Analogicznie „HUD” (entry :145) to tylko pasek dolny (bottomBarHud.ts); podpisać to wprost jako „pasek dolny HUD”.

4. [nit, K3, overclaim] Detektor polskiego tekstu (tools/dom-harness/i18n-panels.mjs:71–85) uznaje słowo za polskie tylko, gdy występuje w katalogu pl, a nie występuje w żadnej wartości katalogu en. Polskie słowo, które pojawi się w jakiejkolwiek wartości EN (np. identyfikator w tekście EN, jak „P-PRACA-…” czy „koszt_surowce”), nie zostanie wykryte. Sprawdzenie pomocnicze (poza repo, tylko odczyt): z 4978 fragmentów katalogu pl 179 nie jest flagowanych, m.in. pl/common.ftl:18 „tile-yield-labor = Praca” (EN: Labor) i pl/newgame.ftl:197 „ng-sum-resources = Surowce” (EN: Resources). Raport twierdzi „każdy polski tekst po EN jest wykrywany” (K3) — to nieprawda. Poprawka: skorygować twierdzenie w raporcie i w nagłówku pliku wyjątków albo wykluczyć z zbioru słów EN tokeny będące identyfikatorami (wzorzec z myślnikami/podkreśleniami, wielkie litery z myślnikiem).

5. [nit, K4] scanUsedKeys (tools/dom-harness/i18n-panels.mjs:292–307) wyłapuje tylko literalne klucze t/tryT/tx/i18nT. Klucze dynamiczne (szablony z ${…}, zmienne) nie są sprawdzane. Poprawka: dopisać w raporcie i w K4 zakres „tylko klucze literalne”.

6. [nit, opis mutacji] mutate-i18n-panels.mjs:37 (M2) opisuje „caption nie czytany ponownie”, ale usuwana linia (src/ui/languageSwitch.ts:46) jest w refresh(), który jest też wołany przy konstrukcji (languageSwitch.ts:62). Mutacja usuwa więc podpis w całości. Wynik poprawny (czerwony), tylko opis do poprawy.

Zakres i ślad: wszystkie pliki w allowliście; bez gra/, bez push, merge, PR, bez zmian src/ i locales/. Operator poprawnie zgłosił 22 wyjątki stale (7 HUD + 15 city-list) z uzasadnieniem; liczby z raportu operatora (scena, „PL po EN”, 0 untranslated, 209/209) zgadzają się z moim uruchomieniem.
