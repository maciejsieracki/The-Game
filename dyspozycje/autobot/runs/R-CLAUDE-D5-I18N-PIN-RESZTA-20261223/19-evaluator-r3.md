# 19-evaluator-r3 — R-CLAUDE-D5-I18N-PIN-RESZTA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PIN-RESZTA-20261223
GOAL: każdy plik portu będący adaptacją pliku z weba ma bramkę: różnice wobec przypiętego weba są policzone i uzasadnione, a nowa różnica bez wpisu czerwieni `npm run check`.
ZMIANY/COMMIT: Evaluator nie zmienia kodu i nie commituje. Oceniony commit: 114bf86f3d45b8c83e4b4051067a7c1f7fd174c1 (claude-wip/d5-pin-reszta). Świeży worktree EVAL (detached) został usunięty po ocenie. Zakres względem bazy a472ae7f6: 16 ścieżek, wszystkie w allowliście: runs/ (00-dispatch, 10, 12, 14, 16, 18, k4-kandydaci.txt), package.json (tylko linia `check`), tools/repin-r4-exclusions.json, tools/repin-ui3-manifest.json (tylko pola note), tools/verify-port-completeness.mjs + .test.mjs (nowe), tools/verify-repin-r4-exclusions.mjs + .test.mjs, tools/verify-repin-ui3-copies.mjs + .test.mjs. Brak zmian w src/, locales/, gra/ i workflow. Od 66698cf91 (ocena FC r2) zmieniły się wyłącznie 14-operator-r2.md i 18-operator-r3.md, więc wyniki bramek kodu z FC r2 pozostają aktualne.

TESTY (dokładnie, w świeżym worktree na 114bf86f3, `npm ci` rc 0):
- `git diff --check a472ae7f6 HEAD`: rc 0.
- `npm run check`: rc 0. Wynik: check-no-logic-imports 0 trafień; verify-pin-copies niezgodnych=0; verify-repin-ui2-copies niezgodnych=0; verify-repin-ui3-copies pin=9b019a7d8 kopii=12 niezgodnych=0, portDomUI3B web_sprawdzone=5 delta_sprawdzone=5; verify-repin-r4-exclusions plików=33 wyłączeń=2204 niezgodnych=0; verify-port-completeness src=268 z_odpowiednikiem_w_webie=123 bez_wpisu=0 wyjątków=1.
- `node --test`: verify-port-completeness.test.mjs 6/6; verify-repin-r4-exclusions.test.mjs 54/54; verify-repin-ui3-copies.test.mjs 24/24.
- `npm run test:i18n` rc 0; `npm run typecheck` rc 0; `npm run typecheck:harness` rc 0.
- Nie uruchomiono (świadomie): harness:i18n, harness:i18n:mutate, harness:mapa-duza, harness:newgame, cameraFocus, language-choice oraz kroki Playwright. Powód: zmiana dotyczy tools/ i skryptu check w package.json, a nie src/ ani harnessów; wyniki tych kroków z FC r2 (rc 0) dotyczą kodu, który się nie zmienił. Cargo: nie dotyczy (brak zmian w Rust), CARGO_TARGET_DIR nie utworzono.
- Mutacje realne (w worktree EVAL, cofnięte kopią, `cmp` zgodne): dopisana linia `const mutacjaEvalR3 = 1;` w src/ui/preBattle.ts oraz src/ui/entityCards/unitAdapter.ts → `node tools/verify-repin-r4-exclusions.mjs` rc 1, komunikaty SHA i WYŁĄCZENIA-DIFF z nazwą pliku, „bez wpisu: +…mutacjaEvalR3”. K2 potwierdzone dla 2 z 10 plików, pozostałe 8 przez testy automatyczne (pętla DISPATCH_10, 54/54).
- K3 na BAZIE: worktree a472ae7f6 z nowym skryptem verify-port-completeness.mjs: rc 1, `bez_wpisu=21`, lista z nazwami. Potwierdzone na realnym drzewie, nie tylko w teście symulacyjnym.
- K4 (k4-kandydaci.txt): 498 wierszy `plik:linia (web pin) | port | status | treść`, 18 plików; UDOKUMENTOWANE 216, KANDYDAT-K4 282 (suma zgodna z nagłówkiem). Każdy wiersz z niepustą treścią (471) porównany z linią `gra/<plik>` w pinie z wiersza: 471/471 zgodne. 27 wierszy z pustą treścią: linia webu w każdym przypadku pusta (27/27). Pin każdego wiersza zgodny z pinem wpisu w ledgerze.
- K1 (sprawdzone ręcznie na ledgerze): 10 plików z dispatchu w zakresie ZAKRES_PIN_RESZTA; suma klas = onlyPortCount dla wszystkich 21 nowych wpisów; suma nowych wpisów 1256 = przyrost wyl. 2204 − 948. Żadna etykieta „pozostałe”/„pozostałość” w uzasadnieniach (0 trafień).
- Spot-check twierdzeń z uzasadnień względem kodu (wszystkie zgodne): diplomacyAcceptanceBalance.ts port: `hasTreatyComponent` 0 trafień, `pickPrimaryNegotiationRow` tylko w komentarzu nagłówka (linia 9); diplomacyTradeBasket.ts port: importy z game/, data/, audio/, render/ = 0, `unitsJson` = 0; port kotwice `validateTradeBasketSidesQ` :35, `treatyBasketSummary` :1108, `quickDealBasket` :3049 to kod, :2543 i :1105 to komentarze; unitMiniPreview.ts port: `three`/`scene` tylko w komentarzu nagłówka (linie 4-8); web 9b019a7d8 `defaultUnitOptions`: 1 wystąpienie (definicja, 0 wywołań).
- N1 (newGameFlow.ts): 467 onlyPort + 163 odziedziczone = 630 wpisów, 5 par +/− o tej samej treści, netto 620. Zgodne z notą. N2 (siegeMapPanel.ts): 72 wpisy = 70 netto (1 para). Zgodne z notą. N4 nie mierzone ponownie (zrobił to FC r2, zgodnie z jego raportem).
- Zmiana liczb K5 w diplomacyAudience.ts (importy 46→45, wywolanie_logiki_web 14→15): web pin 86d510c6, linia 1943 `    incoming,` jest argumentem wywołania w ciele funkcji (jedyne wystąpienie tej linii w pliku), nie jest w bloku import. Reklasyfikacja uzasadniona pomiarem, dozwolona przez K5.
- Uwaga o próbach „PRÓBA 20 z N (seed …)”: sposób losowania nie jest zapisany w repo, więc wynik 20/20 nie da się odtworzyć. Sprawdzono tylko zgodność struktury (20 linii, liczby klas) i twierdzenia faktyczne z powyższego spot-checku.

BLOKADY:
- K6 (CI na gałęzi): NIE ZMIERZONO. Wymaga pusha i uruchomienia przez dział.
- Decyzja działu: podpięcie `npm run check` (w tym verify-port-completeness) do CI. Sprawdzono: żaden plik w .github/workflows nie uruchamia `npm run check` ani żadnego verify-* z tools/. Bramka K3 działa więc lokalnie, a nie w CI. Nie blokuje oceny, bo GOAL mówi o `npm run check`, ale bez CI nie ma wymuszenia.
- Trailer: commity używają `Co-Authored-By: Claude Haiku 5.5` zgodnie z nagłówkiem atrybucji sesji (rozbieżność z dispatchem zgłoszona przez Operatora, do potwierdzenia przez orkiestratora).

RUNDY: 3/5. Poprzedni werdykt FC rundy 2: FAIL (zarzut 6: liczba 14 zamiast 15). Runda 3 naprawia to: lista ZAKRES SKUMULOWANY w 14-operator-r2.md (15 ścieżek) i 18-operator-r3.md (16 ścieżek po commicie rundy 3) zgodna z `git diff --name-status a472ae7f6 114bf86f3` (sprawdzone: 16 wierszy).

FINDINGS (do Obrony; pozycje numerowane):
1. [nit, w zakresie tematu, latentne] src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs:335 — reguła KLASA-TREŚĆ dla klasy IMP- sprawdza gołe „Nazwa,” przez `importBlockLines(t).has(key)` (obecność w jakimkolwiek bloku import { … } z źródła strony wpisu). Ta sama reguła w verify-repin-r4-exclusions.mjs (linia 249, `importBlockCounts`) została już zliczana (poprawka zarzutu 4 rundy 2), a ui3 nie. Przypadek, którego ui3 nie wykrywa: linia ciała funkcji `  X,` zaklasyfikowana jako import, gdy `X,` stoi też w bloku import tego pliku. Oczekiwana poprawka: zliczanie wystąpień jak w r4 (wpis „+” przechodzi tylko, gdy liczba wystąpień w blokach importu portu minus weba pokrywa liczbę wpisów) oraz test negatywny w verify-repin-ui3-copies.test.mjs (kopia M22-stylu: linia ciała zgodna z blokiem importu po obu stronach). Stan obecny: wszystkie 21 wpisów „+” z gołym specyfikatorem klasy IMP- przechodzą też regułą liczności (port 1 / web 0), więc bieżący wynik `npm run check` się nie zmienia.
2. [pre_existing, poza zakresem tej rundy, nie blokuje] Reguła „próba 20 linii na klasę powyżej 40 linii” z dispatchu nie jest zachowana dla 7 klas wpisów bazowych (z a472ae7f6): src/ui/diplomacyAudience.ts komentarze=45 i importy=45; src/ui/empireDetailPanel.ts komentarze=46; src/ui/hexContextTooltip.ts komentarze=106, importy=50, wyrazenie_logiki_web=76, wywolanie_logiki_web=63. Oczekiwana poprawka: próba 20 z adnotacją albo jawne odnotowanie w osobnym temacie (zgodnie z ustaleniem FC r2, pkt 5).

DEFENSE NEEDED: tak (pkt 1, w zakresie K5/N3; pkt 2 tylko do odnotowania).

NASTĘPNY KROK: Obrona rundy 3 może poprawić pkt 1 (opcjonalnie, z testem) albo jawnie uzasadnić jego odłożenie. Następnie Final Control rundy 3 z tym samym ID. Integracja wyłącznie przez orkiestratora po Final Control. Dział: K6 (CI po pushu) i decyzja o podpięciu `npm run check` do CI.

DEPLOY/PUSH: NIE WYKONANO
