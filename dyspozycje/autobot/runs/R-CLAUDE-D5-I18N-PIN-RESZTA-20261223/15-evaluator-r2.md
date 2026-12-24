# 15-evaluator-r2 — R-CLAUDE-D5-I18N-PIN-RESZTA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PIN-RESZTA-20261223
GOAL: każdy plik portu będący adaptacją pliku z weba ma bramkę: różnice wobec przypiętego weba są policzone i uzasadnione, a nowa różnica bez wpisu czerwieni `npm run check`.
ZMIANY/COMMIT: oceniany commit 24b534b344f1d234ede93632139ed58c0f3a77d8 (claude-wip/d5-pin-reszta). Zakres względem bazy a472ae7f6: 14 plików, wszystkie w allowliście (`git diff --name-status`). Runda r2 (24b534b34) dotyka tylko: runs/.../14-operator-r2.md, runs/.../k4-kandydaci.txt, tools/repin-r4-exclusions.json, tools/verify-repin-r4-exclusions.mjs i .test.mjs. Zmiany z rund r1/obrona r1 (d3a6c34c9, a865e4325), już w bazie oceny: package.json (tylko skrypt check, dopisany verify-port-completeness), tools/repin-ui3-manifest.json (tylko pole note, N1/N2), tools/verify-repin-ui3-copies.mjs i .test.mjs (N3), tools/verify-port-completeness.mjs i .test.mjs (nowe). Brak zmian w src/, locales/, gra/ i w workflow. `git diff --check a472ae7f6..24b534b34` RC=0.

TESTY (własny świeży worktree na 24b534b34, usunięty po ocenie; npm ci: 53 pakiety, rc 0):
- `npm run check` (src-tauri/frontend-v2): rc 0. Kroki: verify-pin-copies niezgodnych=0; verify-repin-ui2-copies niezgodnych=0; verify-repin-ui3-copies bez błędów (wyłączeń overlayDomPorts=287); verify-repin-r4-exclusions plików=33 wyłączeń=2204 web_sprawdzone=33 niezgodnych=0; verify-port-completeness src=268 z_odpowiednikiem_w_webie=123 bez_wpisu=0 wyjątków=1.
- `node --test`: verify-repin-r4-exclusions.test.mjs 54/54; verify-repin-ui3-copies.test.mjs 22/22; verify-port-completeness.test.mjs 6/6.
- Kroki CI z frontend-v2.yml uruchomione ponownie: `npm run test:i18n` rc 0; lista 8 plików `node --test` rc 0 (42/42); `npm run typecheck` rc 0. NIE uruchamiano ponownie: harness:mapa-duza, harness:newgame, harness:i18n, harness:i18n:mutate, typecheck:harness (zmiany dotyczą tools/ i skryptu check; operator raportuje rc 0 dla wszystkich).
- K2 mutacja CLI (dopisanie linii `const MUTACJA_K2_EVAL = 1;` na końcu pliku, `node tools/verify-repin-r4-exclusions.mjs`, przywrócenie kopią, cmp): 11/11 rc=1, nazwa pliku w `WYŁĄCZENIA-DIFF <plik>:` w 11/11 (10 z dispatchu + unitMiniPreview.ts). Wszystkie pliki przywrócone bajt w bajt.
- K3 na BAZIE (rzeczywisty checkout a472ae7f6, do którego skopiowano nowy verify-port-completeness.mjs): EXIT 1, `src=268 z_odpowiednikiem_w_webie=123 bez_wpisu=21`; lista 21 nazw = 10 z dispatchu + 11 z punktu 2 dispatchu.
- Niezależne liczenie poza skryptem (git ls-tree dla 4 pinów + grep po tools/*.json): 268 plików src (bez testów), 123 z odpowiednikiem w gra/src, jedyny bez wpisu to src/main.ts (wyjątek z powodem). Zgodne ze strażnikiem.
- Spot-check uzasadnień i kotwic (piny z ledgera: DAB 07d2fbd72, DTB 9b019a7d8, diplomacyAudience 86d510c6):
  - DTB web: 1130 sideDisplayOfferPw, 1138 treatyEffectivePn, 2073 tradeFairnessPreview, 2772 proposalPnTurnsMultiplier, 3061 computeQuickDealBasket, 448, 1358, 2057, 2091, 2061, 200 zgodne z opisem. Port: validateTradeBasketSidesQ :35 zgodne; quickDealBasket :3049 (wywołanie), treatyBasketSummary :1108 (wywołanie), :2543 i :1105 to komentarze (patrz ustalenie 3).
  - DAB: hasTreatyComponent 0 trafień w porcie; pickPrimaryNegotiationRow i pozostałe funkcje oznaczone „w porcie: brak tej funkcji” (15 nazw) występują w porcie wyłącznie w komentarzach/nagłówku.
  - diplomacyAudience.ts: reklasyfikacja linii `    incoming,` z klasy importy do wywolanie_logiki_web (46→45, 14→15) poprawna: w pinie 86d510c6 linia 1943 to argument wywołania, nie import.
- Liczby ledgera: wpisy 12 plików DECYZJA-4 bez zmian poza wyżej opisaną reklasyfikacją; N1/N2 w notach: newGameFlow 630 wpisów − 2×5 par = 620 netto; siegeMapPanel 72 − 2 = 70 netto — zgodne z ledgerem.
- K4 counts: k4-kandydaci.txt ma 498 wierszy danych = suma kod_webu_bez_portu z ledgera (216+104+96+82); statusy: UDOKUMENTOWANE 216 (204+12 wierszy z końcowym „|”), KANDYDAT-K4 282 (267+15); zgodne z nagłówkiem. Kolumna port: 96 wierszy z plik:linia (26 „ta sama treść”, 70 „ta sama nazwa deklaracji”), pozostałe z „brak odpowiednika” i nazwą funkcji web.
- Usunięte po ocenie: worktree eval (24b534b34) i worktree bazy (a472ae7f6), wraz z node_modules.

KRYTERIA KOŃCA:
- K1 SPEŁNIONE: 21 wpisów z sekcją `brak-wpisu-manifestu` (10 z dispatchu + 11 z punktu 2); dla 33/33 wpisów suma reason.klasy = onlyPortCount = len(onlyPort); klasy mają uzasadnienia ≥40 znaków.
- K2 SPEŁNIONE: 10/10 mutacji (CLI, oraz 10 testów `D5-33 K2 (r2)` z asercją `WYŁĄCZENIA-DIFF <plik>:`) czerwienią z nazwą pliku; dodatkowo 21 testów SHA z nazwą pliku.
- K3 SPEŁNIONE: HEAD zielony (bez_wpisu=0, wyjątek main.ts z powodem); baza czerwona z 21 nazwami (zmierzone na prawdziwym checkoutcie bazy, nie tylko symulacją w teście).
- K4 SPEŁNIONE: 498 linii kod_webu w k4-kandydaci.txt, każda z plik:linia web i pinem, kolumna port wypełniona; src/ nietknięte; 282 wiersze KANDYDAT-K4 bez poprawek kodu. Ustalenie 2 (poniżej) dotyczy tylko opisu statusu.
- K5 CZĘŚCIOWO: N1 i N2 poprawione i zweryfikowane liczbowo; N3 naprawione częściowo (ustalenie 1); N4 — patrz ustalenie 5.
- K6 NIE WYKONANO (wymaga pusha; poza zakresem oceny i zgodnie z dispatchem).

USTALENIA (plik:linia, oczekiwana poprawka):
1. (important, K5/N3) src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs:328 — `trescBlad` dla gołego specyfikatora `Nazwa,` w klasie IMP sprawdza przynależność do bloku `import { … }` w OBU źródłach naraz (`zrodla()` zwraca [port, web], wywołania w liniach 392 i 396). Wpis „+” (port) przechodzi, jeśli ta sama linia jest w bloku importu webu, i odwrotnie dla „−”. Przy wpisie „+” dodany poza blokiem importu portu, z tą samą nazwą w bloku webu, błąd nie zostanie zgłoszony. Verifier r4 (verify-repin-r4-exclusions.mjs, zliczanie po stronie) jest już poprawny. Oczekiwana poprawka: dla „+” sprawdzać tylko tekst portu, dla „−” tylko tekst weba; dodać test negatywny (wpis „+” bare `Nazwa,` poza blokiem portu, nazwa obecna w bloku webu → KLASA-TREŚĆ z nazwą pliku).
2. (nit) src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs:435 — nowy test nosi nazwę „M19 (N3)”, a istniejący test „M19: znak wpisu ASCII …” jest w linii 408. Oczekiwana poprawka: przemianować na M21 (zaktualizować odwołania w raporcie Obrony).
3. (nit) src-tauri/frontend-v2/tools/repin-r4-exclusions.json, wpis `src/ui/diplomacyTradeBasket.ts`, reason.uzasadnienia.kod_webu_bez_portu: kotwica „zapytanie quickDealBasket (port :2543)” wskazuje komentarz; wywołanie jest w diplomacyTradeBasket.ts:3049 (`diplomacyQueries().quickDealBasket({`). Kotwica „treatyBasketSummary (port :1105)” to komentarz, wywołanie w :1108. Oczekiwana poprawka: :2543 → :3049, :1105 → :1108 (kotwice web pin 9b019a7d8 są poprawne i nie wymagają zmiany).
4. (nit) dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/k4-kandydaci.txt, linia 4 (definicja UDOKUMENTOWANE: „sprawdzony w tym przebiegu”): dla 196 z 216 wierszy DAB (kod_webu_bez_portu) potwierdzeniem jest próba 20 linii na klasę, nie kontrola linia po linii. Oczekiwana poprawka: doprecyzować w nagłówku, że status wiersza odpowiada klasie potwierdzonej próbą 20/20 (seed i wynik), a nie każdej linii osobno.
5. (nit) 14-operator-r2.md, BLOKADY, pozycja „N4 … nadal niemierzalne”: N4 nie dotyczy pliku w repo, tylko zdania w odpowiedzi na zarzut 3 (onlyWeb siegeMapPanel = 9 wpisów: 8 „+”, 1 „−”, suma +7). Pomiar jest w repo: runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/29-final-control-r5.md:57 (już zmierzony). Oczekiwana poprawka: zamienić blokadę na odniesienie do tego pomiaru; zmiany w repo nie wymaga.
6. (nit) 14-operator-r2.md, sekcja ZMIANY: opisuje tylko zmiany rundy r2. Zakres skumulowany względem bazy obejmuje też package.json, repin-ui3-manifest.json, verify-repin-ui3-copies.mjs/.test.mjs i verify-port-completeness.mjs/.test.mjs (rundy r1 i obrona r1). Oczekiwana poprawka: dopisać krótką listę zakresu skumulowanego z rundą wejścia, żeby Final Control nie musiał liczyć diffu sam.

Zarzut znany i zaakceptowany przez operatora (bez zmiany w tej rundzie): collectCovered w verify-port-completeness.mjs zalicza wzmiankę klucza path/src/file w dowolnym tools/*.json. Nie zmienia wyniku K3 w tym przebiegu. Podpięcie guardu do CI to decyzja działu.

RUNDY: 2/5. Poprzedni werdykt FC r1: FAIL (K2, K4). Ta runda: K2 i K4 spełnione, zarzuty FC r1 1–5 rozstrzygnięte.
NASTĘPNY KROK: Obrona r2 (ustalenie 1 obowiązkowe, 2–6 do rozstrzygnięcia), potem Evaluator/Final Control r2 z tym samym ID. Integracja wyłącznie przez orkiestratora po Final Control. Dział: K6 (CI po pushu) oraz decyzja o podpięciu verify-port-completeness do CI.
DEPLOY/PUSH: NIE WYKONANO
