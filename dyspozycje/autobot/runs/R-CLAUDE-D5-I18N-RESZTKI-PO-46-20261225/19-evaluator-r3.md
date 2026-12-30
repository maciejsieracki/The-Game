STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę (dispatch, GOAL bez zmian).
ZMIANY/COMMIT: ocena commita d40efb0378023fb1f439a74465b589f6a4df97b5 (gałąź claude-wip/d5-resztki-46), baza 099b82819a9565c69edb308763b65a0bf3064ea7. Świeży worktree Evaluatora: /tmp/claude-0/s/978716030049/scratchpad/eval-N-RESZTKI-PO-46-20261225-r3 (usunięty na końcu). Nie zmieniono kodu i nie commitowano.
  - Diff względem bazy (bez dyspozycje/): 23 pliki, wszystkie w allowliście: locales/{pl,en}/{ui-cards,ui-notices,ui-shared,ui-panels2,ui-diplomacy,newgame}.ftl; src-tauri/frontend-v2/src/ui/{cityAttackChoice,empireOverlayHud}.ts; src-tauri/frontend-v2/src/ui/cityPanel/k05b-jednostki.ts; src-tauri/frontend-v2/tools/ (i18n-web-divergence.json, pin-manifest.json, repin-ui3-manifest.json, i18n-nazwy-z-kodu.exceptions.json, testy plural/ticket/verify-repin, dom-harness/*). techTreeView.ts nie jest zmieniany: T1 rozwiązano kluczami (ttvw-epoka, ttvw-braz, ttvw-kamien, ttvw-awans-*), zgodnie z R2.
  - Diff rundy 3 (d40efb0378 względem f9f4fa98bd): 4 pliki, w allowliście: tools/i18n-web-divergence.json (wpis ng-sum-easy, pole domK4 false), tools/dom-harness/k4-dom-expand.mjs, tools/dom-harness/i18n-resztki-46.test.mjs, runs/…/18-operator-r3.md.
  - gra/: 0 zmian (git diff base..HEAD -- gra = pusty).
TESTY (wykonane przez Evaluatora w swoim worktree, npm ci w src-tauri/frontend-v2 EXIT 0):
  - node --test: i18n-resztki-46, plural-variants, i18n-plural-call, i18n-plural, i18n-ticket-number, verify-repin-ui3-copies: 82/82 pass.
  - node --test: pełny zestaw bramki (find src tools -name '*.test.mjs', 82 pliki): tests 772, pass 771, skipped 1, fail 0.
  - node --test tools/i18n-nazwy-z-kodu.test.mjs i testy overlay/visible-text: 18/18 pass.
  - npm run typecheck: EXIT 0. npm run typecheck:harness: bez błędów.
  - npm run check: wszystkie weryfikatory zielone (verify-pin-copies, verify-repin-ui2/ui3 niezgodnych=0, verify-repin-r4-exclusions niezgodnych=0, verify-port-completeness bez_wpisu=0).
  - npm run harness:i18n: WYNIK PASS. npm run harness:i18n:mutate: EXIT 0.
  - run-repin-ui3b --web-dir (git archive 9b019a7d8): EXIT 0, BAZA-ODSTEPSTW zaobserwowano=39 dopasowano=39 nieoczekiwanych=0 nieaktualnych=0, różnic=0, asercje pokrycia 55/55. Zgodne z raportem operatora.
  - Mutacja ui3b (usunięty warunek e.domK4 !== false w k4-dom-expand.mjs, plik przywrócony, git status czysty): EXIT 1, różnic=16 (8 NIEOCZEKIWANYCH ng-k4-*, 8 NIEAKTUALNYCH). Potwierdza przyczynę podaną w uzasadnieniu wpisu.
  - run-repin-ui2c (web 86d510c66): EXIT 1, różnic=557. Liczba zgodna z raportem operatora; zachowania „przed” na bazie nie powtarzałem.
  - Mutacje R5 (przywrócenie błędów z bazy w kopii, po teście plik przywrócony): T3 (stare sklejanie cac-garrison-count + liczba + cac-garrison-units) → 1 test czerwony; T2 (`${n} hex` w k05b, `+ ' hex'` w empireOverlayHud) → 2 testy czerwone; T1 (ttvw-epoka = Era, ttvw-braz = Bronze w locales/en/ui-cards.ftl) → 2 testy czerwone.
  - git diff --check base..HEAD i d40efb0378~1..HEAD: czysty.
  - tools/i18n/check-new-code-en.mjs --mode error --base 099b82819a: EXIT 1, 4 błędy (patrz ustalenie 1). Raport operatora (EXIT 0, 0 trafień) jest nieprawdziwy dla tego commita.
  - Nie uruchamiano: bramki tylko-CI (Playwright, cargo/bridge-contract, MSRV, Windows), harness:newgame-rust-path (rozstrzygnięcie rundy 3 go nie dotyka), natywnej aplikacji Tauri. Pełnego bramki `node tools/bramki-przed-push.mjs --pelne` nie uruchamiano jako całości; uruchomiono jej składowe z tematu.
BLOKADY: bramka KOD-EN w trybie error jest czerwona na d40efb0378 (ustalenie 1). Blokuje READY. Ustalenia 2–4 są do naprawy w tej samej rundzie 4.
RUNDY: 3/5 (ocena rundy 3). Limit nie przekroczony.
NASTĘPNY KROK: Operator rundy 4 (to samo ID, ta sama gałąź): naprawić ustalenia 1–4, uruchomić check-new-code-en w trybie error i run-repin-ui3b, zaktualizować 18-operator-r3 lub zapisać poprawkę w 20-operator-r4. Potem Evaluator rundy 4 i Final Control.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA (plik:linia, oczekiwana poprawka)

1. [FAIL, bramka KOD-EN] src-tauri/frontend-v2/tools/dom-harness/k4-dom-expand.mjs:16: komentarz nowej linii zawiera „Łatwy” z polskimi znakami. Bramka `tools/i18n/check-new-code-en.mjs --mode error` zgłasza: „Polskie znaki (komentarz)”. Komentarze i nazwy testów nie mają dopuszczenia, więc przepisać komentarz po angielsku bez polskich znaków (np. „the Polish difficulty label”).
   Ta sama bramka zgłasza też:
   - src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs:104: komentarz z „Łatwy” → przepisać po angielsku bez diakrytyków.
   - src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs:105: nazwa testu „T4 (harness DOM): the difficulty selector label "Łatwy" …” → przepisać nazwę po angielsku bez diakrytyków.
   - src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs:112: `assert.match(entry.reason, /selektora trudności/)` → kod z polskim słowem; dopisać na tej linii `// i18n-allow: <powód>` (dopuszczenie w kodzie jest dozwolone) albo wpis w tools/i18n/kod-en-dopuszczenia.tsv.
   Po poprawce uruchomić `node tools/i18n/check-new-code-en.mjs --mode error --base 099b82819a9565c69edb308763b65a0bf3064ea7` z korzenia repo: oczekiwane EXIT 0, 0 błędów. Zmienić w 18-operator-r3.md zdanie o KOD-EN na wynik rzeczywisty.

2. [ważne, spójność mechanizmu domK4] src-tauri/frontend-v2/tools/i18n-web-divergence.json:1526 (wpis ng-sum-easy) oraz src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2e.mjs:43-44: flaga domK4 jest honorowana tylko w k4-dom-expand.mjs (k4DomText: ui2c, ui3b, ui3c). run-repin-ui2e.mjs filtruje wyłącznie `e.lang === 'pl'` i wywołuje expandDivergence z tego pliku. Zmierzone: expandDivergence na fragmencie `<div class="sv">Łatwy</div>` z wpisami pl daje `Latwy`, a k4DomText daje `Łatwy`. Globalna zamiana, którą runda 3 wyłączyła w ui3b, nadal działa w ui2e. Uzasadnienie wpisu (linia 1526) mówi, że tekstowa zamiana K4 w DOM tego wpisu nie obejmuje, a to jest prawdziwe tylko dla ścieżki k4DomText. Ui2e wynik 0 różnic może wynikać z tego, że jego scenariusze nie renderują selektora trudności; tego nie sprawdzono.
   Oczekiwana poprawka, jedna z dwóch: (a) w run-repin-ui2e.mjs filtr `e.lang === 'pl' && e.domK4 !== false`, a bajtowe bramki w i18n-overlay.mjs (linia 94) pozostawić świadomie i opisać to w uzasadnieniu; albo (b) zawęzić uzasadnienie wpisu do „k4-dom-expand.mjs (ui2c, ui3b, ui3c)”. Przy (a) dodać asercję w i18n-resztki-46.test.mjs, że ui2e stosuje ten sam filtr.

3. [nit, dokumentacja w kodzie] src-tauri/frontend-v2/tools/i18n-ticket-number.test.mjs:127-131: nowa funkcja foldPl (129–131) została wstawiona między JSDoc „K4: each declared divergence …” (linia 127) a divergenceViolations (linia 133), więc ten JSDoc opisuje teraz foldPl. Oczekiwana poprawka: przenieść blok foldPl nad linię 127.

4. [nit, raport] dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225/18-operator-r3.md, sekcja TESTY: wpis „check-new-code-en (KOD-EN): EXIT 0, 0 trafień” jest nieprawdziwy (ustalenie 1). Poprawić na wynik rzeczywisty po naprawie.

NOTATKI BEZ DEFEKTU (ocena pozycji z dispatchu)
  - T4 web: dispatch podawał, że web summary pokazuje „Łatwy”; to błąd dispatchu. W 07d2fbd72 gra/src/ui/newGameFlow.ts:2250 ma literał 'Latwy' (gałąź barbariansLevel 'latwy'), a linia 2292 składa wiersz ['Barbarzyncy', bLabel]. Selektor trudności (locales/pl/newgame.ftl:125, ng-level-easy) i gra/data/ui-params.json:88 mają „Łatwy”. Uzasadnienie wpisu cytuje poprawne linie 2250 i 2292; sprawdzone.
  - Zmiana ng-sum-easy na „Łatwy” jest poprawą polskich znaków (R2) i mieści się w zakresie.
  - T5 dae-na-stole-przyjmij-w (EN) = „on the table — Accept at the PW panel”: oceniono na złożonym znaczniku (diplomacyAudience.ts:68). „Accept” to etykieta przycisku (dae-przyjmij); termin PW jest wyjaśniony w dabe-exchange-tooltip („Exchange points (PW)”) i używany w dae-dodaj-kolejna-umowe-z („one PW balance”). Wariant przyjęty.
  - PL dae-na-stole-przyjmij-w = „na stole — Przyjmij w PN” (pin weba diplomacy-audience-actions.ts:101), a PL dabe-exchange-tooltip mówi „Punkty wymiany (PW)”. Rozjazd PN/PW w PL istnieje w pinie weba i nie jest defektem tej rundy; do odnotowania jako otwarta sprawa słownikowa.
  - T5 shhd-technologie-epoki = „Technologies of the era, Stone: all discovered” (zmiana z dwukropka na przecinek, by nie było podwójnego dwukropka): przyjęte.
  - T3: wyjątek en:cac-garrison-units usunięty; wpis en:k07b-p1-pierscien-e tylko zmienia przecinek na końcu listy JSON (wartość bez zmian).
  - Wpis ng-sum-easy i jego uzasadnienie: mechanizm potwierdzony mutacją (16 różnic bez filtra, 0 z filtrem w ui3b).
  - Zgodność z allowlistą, brak zmian w gra/, poprawny git diff --check: OK.
