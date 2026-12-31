# 23-evaluator-r4 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę (dispatch, GOAL bez zmian).
ZMIANY/COMMIT: ocena commita 5461e733d1cfc7617eff1820f1f19aacdf88ce32 (gałąź claude-wip/d5-resztki-46), baza 099b82819a9565c69edb308763b65a0bf3064ea7 (merge-base zgodny). Świeży worktree Evaluatora (detach na 5461e733d1), usunięty na końcu. Nie zmieniono kodu i nie commitowano. Diff: 36 plików; gra/ i WERSJE.md bez zmian. Poza allowlistą jeden plik kodu: src-tauri/frontend-v2/src/ui/entityCards/technologyAdapter.ts (ustalenie 3).
TESTY: (wykonane przez Evaluatora w swoim worktree, npm ci w src-tauri/frontend-v2 EXIT 0)
  - npm run typecheck: EXIT 0. npm run typecheck:harness: EXIT 0.
  - npm run check: EXIT 0 (verify-port-completeness src=295 bez_wpisu=0; verify-repin-r4-exclusions plików=33 niezgodnych=0; verify-repin-ui3-copies plików=18 niezgodnych=0).
  - npm run test:i18n: EXIT 0. npm run harness:i18n: EXIT 0, WYNIK: PASS. npm run harness:i18n:mutate: EXIT 0 (M31, M32 czerwone zgodnie z oczekiwaniem).
  - node --test tools/dom-harness/i18n-resztki-46.test.mjs: 23/23 pass.
  - node --test wszystkich 82 plików *.test.mjs z src/ i tools/ (bez check-frontend-ci-paths): tests 778, pass 777, skipped 1, fail 0.
  - tools/i18n/check-new-code-en.mjs --mode error --base 099b82819a (korzeń repo): EXIT 0, 0 trafień, 5 ostrzeżeń nieblokujących (k05b-jednostki.ts:130, :131, :134; i18n-resztki-46.test.mjs:59, :60).
  - git diff --check 099b82819a HEAD: czysty, EXIT 0.
  - cargo test --locked --all-targets (rust-port/i18n, prywatny CARGO_TARGET_DIR, usunięty po bramce): EXIT 0, 6 passed.
  - Repin (web = git archive 9b019a7d8 gra/src gra/data, --web-dir na katalog z gra/): run-repin-ui3b EXIT 0 (scen=173, różnic=0, BAZA-ODSTEPSTW zaobserwowano=39 dopasowano=39 nieoczekiwanych=0 nieaktualnych=0; surowa linia grupy ng różnic=30 rozliczona rejestrem, jak w raportach operatora); run-repin-ui2e EXIT 0 (wektorów=183, różnic=0); run-repin-ui2c EXIT 0 (różnic=0); run-repin-ui3c EXIT 0 (różnic=0); run-repin-ui3d EXIT 0 (różnic=0).
  - Cytaty web sprawdzone na 9b019a7d8: gra/src/ui/empireOverlayHud.ts (6333 B, sha256 c5fd7d46…, zgodny z ledgerem repin-ui3); empireOverlayHud.ts:98 `borderRadius + ' hex'`; cityPanel.ts:8049–8053 `${n} hex`; empireDetailPanel.ts:4208 `+${c.borderRadius} hex`.
  - Pomiar EN z realnych źródeł locale (createI18n(localeSources(), 'en')): bar-epoka = "Era", val-bronze = "Bronze", tdne-epoka = "Era:", iar-epoka = "Era:". Złożone wyniki: budynek (buildingAdapter.ts:336) = "Era Bronze"; karta budynku (k05b-karty.ts:176) = "Era bronze".
  - Nie wykonano w tej rundzie: ponownej mutacji R5 (FC r3 zmierzył M-T1..T3 jako czerwone), bramek tylko-CI (bridge-contract-cjs, frontend-v2.yml/Playwright, tauri-*, msrv), natywnej aplikacji Tauri.
BLOKADY: R4 (nazwa epoki w całym EN) niespełnione: dwa miejsca składają nazwę epoki bez dwukropka (ustalenia 1–2). Zmiana poza allowlistą bez zgłoszenia (ustalenie 3). Raport operatora twierdzi odwrotnie (ustalenia 4–5).
RUNDY: 4/5 (ocena rundy 4). Po tej rundzie zużyte 4 z 5; runda 5 jest ostatnia.
NASTĘPNY KROK: Operator rundy 5 (to samo ID, ta sama gałąź) naprawia ustalenia 1 i 5 w allowliście; ustalenie 2 (k05b-karty.ts:176) i ustalenie 3 (technologyAdapter.ts:369) wymagają decyzji FC/właściciela o rozszerzeniu allowlisty albo o udokumentowanym wyjątku, zanim operator je zrobi. Ustalenie 4 to korekta raportu. Potem Evaluator r5 i Final Control. Jeśli runda 5 nie zamknie R4, wynik LIMIT-5-EXCEEDED z decyzją wymaganą.
DEPLOY/PUSH: NIE WYKONANO

## USTALENIA (plik:linia, oczekiwana poprawka)

1. [FAIL, R4 niespełnione, allowlista] src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:336 składa `${tx('bar-epoka')} ${epochLabelNum(building.epokaWejscia)}`. Zmierzona wartość EN: "Era Bronze" (bar-epoka = "Era", locales/en/ui-cards2.ftl:4; epochLabelNum zwraca nazwę dla epok 1–3: buildingAdapter.ts:90–91 wywołuje valueLabel(EPOCH_LABEL[n]), a src/ui/i18nValues.ts:14 mapuje 'Brąz' na 'val-bronze' = "Bronze"). Forma bez dwukropka, dokładnie ta klasa, którą R4 miało zamknąć. Użytkownicy klucza bar-epoka: tylko buildingAdapter.ts:91 (fallback) i :336, sprawdzone grep. Oczekiwana poprawka: locales/en/ui-cards2.ftl:4 `bar-epoka = Era:` (w allowlist; wynik "Era: Bronze"). Dodać asercję złożonego wyniku dla tego miejsca (patrz ustalenie 5).

2. [FAIL, R4 niespełnione, poza allowlistą] src-tauri/frontend-v2/src/ui/cityPanel/k05b-karty.ts:176 składa `${tx('k05b-karty-epoka')} ${epochLabelNum(def.epokaWejscia).toLowerCase()}`. Zmierzona wartość EN: "Era bronze". Są dwa elementy: (a) klucz locales/en/ui-city2.ftl:91 `k05b-karty-epoka = Era` ma jednego użytkownika (k05b-karty.ts:176), więc zmiana na `Era:` mieści się w allowlist; (b) `.toLowerCase()` w kodzie daje małą literę w EN ("bronze"). Usunięcie `.toLowerCase()` wymaga zmiany src/ui/cityPanel/k05b-karty.ts, czyli pliku poza allowlistą, i zmieniłoby też PL (dziś "Epoka brąz" zależy od tego wywołania). Oczekiwana poprawka: albo decyzja FC/właściciela o rozszerzeniu allowlisty o k05b-karty.ts:176 (z uwzględnieniem PL), albo udokumentowany wyjątek w raporcie z decyzją, że ta karta zostaje z małą literą; w obu przypadkach klucz EN `k05b-karty-epoka` ustawić na `Era:`. Nie wolno zostawić tego miejsca jako „residuum, nie składa nazwy epoki”.

3. [FAIL, zmiana poza allowlistą] src-tauri/frontend-v2/src/ui/entityCards/technologyAdapter.ts:369 (nowy klucz tar-epoka-podtytul w locales/{pl,en}/ui-cards2.ftl:119). Plik nie należy do allowlisty z dispatchu (techTreeView, empireOverlayHud, cityAttackChoice, k05b-jednostki; locales; testy; tools). Final Control r3 (21-final-control-r3.md, §3 pkt 1) wyraźnie wymagał poprawki „bez zmian w plikach spoza allowlisty”. Operator w 22-operator-r4.md:7 napisał „Allowlista zachowana” i nie zgłosił wyjątku. Oczekiwana poprawka, jedna z dwóch: (a) przywrócić technologyAdapter.ts do stanu bazy i rozwiązać podpis tylko w locales (np. tar-epoka = "Era:"), co zmienia etykietę komórki siatki w technologyAdapter.ts:347 — to ocena FC, bo siatka nie ma dwukropków w sąsiednich etykietach; albo (b) uzyskać jawną decyzję FC/właściciela o rozszerzeniu allowlisty o ten plik, wpisać ją w ZMIANY i BLOKADY raportu i nie pisać „Allowlista zachowana”.

4. [pre-existing w raporcie, ważne, korekta raportu] 22-operator-r4.md:37 („Pełna lista miejsc, w których kod dokleja nazwę epoki po etykiecie”) jest niepełna: brak buildingAdapter.ts:336 i k05b-karty.ts:176. 22-operator-r4.md:56 twierdzi, że buildingAdapter.ts:336 „nie składa nazwy epoki”, co jest fałszywe (ustalenie 1). 22-operator-r4.md:7 („Allowlista zachowana”) jest fałszywe (ustalenie 3). Oczekiwana poprawka: poprawić listę i te zdania w raporcie, zgodnie z pomiarem.

5. [test, ważne] src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs:147–152 (test „every inline era composition”) sprawdza wyłącznie pięć kluczy z pustym wywołaniem en(key) + ' ' + en('val-bronze'). Nie obejmuje tar/iar/war poza tymi kluczami, bar-epoka ani k05b-karty-epoka. Test :154–165 liczy wystąpienia wzorca w pięciu plikach i też nie obejmuje dwóch miejsc z ustaleń 1–2. Tym samym nie spełnia prośby FC r3 („test asertujący złożony wynik dla każdego miejsca z listy”). Oczekiwana poprawka: dla każdego miejsca z pełnej listy (po poprawce ustaleń 1–4) test złożonego wyniku w EN i PL (tekst zwracany przez moduł albo dokładne złożenie z tego samego klucza i funkcji), plus strażnik źródła, który wykryje nową składaną formę „Era X” w src/ui/.

## NOTATKI BEZ DEFEKTU (zmierzone i przyjęte)

- R2: hex-liczba (k05b-jednostki.ts:130–134, empireOverlayHud.ts:98) i cac-garrison-units-count (cityAttackChoice.ts:183) składają liczbę w kluczu z odmianą; wyjątek en:cac-garrison-units usunięty z i18n-nazwy-z-kodu.exceptions.json. PL zgodne z webem poza odmianą; ng-sum-easy i spr-nie-udalo-sie-odswiezyc z poprawnymi diakrytykami. Przyjęte.
- R2 (dopisek r2, pkt 1): empireOverlayHud.ts przeniesiony z pin-manifest.json do repin-ui3-manifest.json (odmiana_liczby_klucz, 2 linie onlyPort), verify-repin-ui3-copies niezgodnych=0. Przyjęte.
- ng-sum-easy z domK4 false: mechanizm potwierdzony w raporcie operatora (16 różnic bez filtra w ui3b; ui2e ten sam filtr, test asertuje oba pliki). Wiersz Barbarzyńców nie jest objęty harnessem ui3b; wpis to dokumentuje. Przyjęte.
- T1 (techTreeView.ts:615, :151, :157): „Era: Bronze”, „advances to Bronze Age”, „ends Bronze Age” po zmianie kluczy. Składanie w kodzie bez zmian. Przyjęte.
- T5 (ocena na złożonym wyniku, decyzje z r1–r3): advance-to-era (tdne-awans-do-epoki, tdne-kamien-milowy-awans-do, shhd-awans-do-epoki) zostają; „Technologies of the era, Stone: all discovered” (scienceHubHud.ts:371–376) — przecinek zamiast podwójnego dwukropka, czytelne, przyjęte; smpl-milicja-przy-szturmie i bpan-breach-hint zostają. dae-na-stole-przyjmij-w EN „on the table — Accept at the PW panel” (diplomacyAudience.ts:68) przyjęte zgodnie z dopiskiem r2 i wyjaśnieniem PW w dabe-exchange-tooltip. Otwarte, poza zakresem EN: PL tego samego klucza mówi „Przyjmij w PN” (pin weba diplomacy-audience-actions.ts:101), a PL dabe-exchange-tooltip mówi „Punkty wymiany (PW)”. Rozjazd słownikowy PL, nie defekt tej rundy.
- Kosmetyka, bez wpływu na GOAL: sciencePicker.ts:938 („ERA” w nagłówku SVG) i buildModeHud.ts:557 (liczba epoki, nie nazwa) nie składają nazwy epoki w formie objętej R4.

## KRYTERIA DISPATCHU (werdykt)

- R1 (tabela PRZED/PO, próbki 1, 2, 5, 22, pin weba): tabela w raporcie r1 jest kompletna dla T1–T5; tabela r4 pokrywa tylko etykiety epok i pomija dwa miejsca z ustaleń 1–2. Częściowo.
- R2: spełnione dla wymienionych miejsc.
- R3: siedem tekstów ocenionych na złożonym wyniku; uzasadnienia w raportach r1–r3. Spełnione.
- R4: NIESPEŁNIONE (ustalenia 1–2, 4, 5).
- R5: testy T1–T3 istnieją (źródło i złożony wynik); w tej rundzie nie powtarzano mutacji. Nie oceniono ponownie.
- R6: bramki lokalne zielone (patrz TESTY); bramki tylko-CI poza zakresem Evaluatora.
- Dopisek r2 pkt 1 i 2: spełnione.
- Granice: gra/ i WERSJE.md bez zmian; brak push, merge, PR; natywna aplikacja Tauri nie uruchamiana.
