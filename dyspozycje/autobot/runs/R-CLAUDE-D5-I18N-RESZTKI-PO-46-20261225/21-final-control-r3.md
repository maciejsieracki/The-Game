# 21-final-control-r3 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę.
ZMIANY/COMMIT: stan 982e6da9a5d42e82206e70e2627e092632b52a90 (gałąź claude-wip/d5-resztki-46), baza 099b82819a9565c69edb308763b65a0bf3064ea7, merge-base zgodny. Zakres zmian mieści się w allowlist (locales/{pl,en}/*.ftl, src/ui/{cityAttackChoice,empireOverlayHud}.ts, src/ui/cityPanel/k05b-jednostki.ts, src-tauri/frontend-v2/tools/ testy i manifesty, katalog runu). Brak zmian w gra/ i w WERSJE.md. FC nie commitował ani nie poprawiał kodu. Worktree FC do odczytu: fc-3-RESZTKI-PO-46-20261225-r3 (usuwany na końcu).
RUNDA: 3/5 (Final Control r3). Po tej rundzie zużyte 3 z 5.
NASTĘPNY KROK: Operator r4 na tej samej gałęzi i z tym samym ID: naprawić ustalenie 1 (R4) i ponownie uruchomić Final Control. Pozostałe zarzuty są rozstrzygnięte (patrz niżej).
DEPLOY/PUSH: NIE WYKONANO

## 1. Orzeczenia per zarzut (numer = numer zarzutu z dispatchu)

1. NAPRAW (potwierdzone). Pomiar: `node tools/i18n/check-new-code-en.mjs --mode error --base 099b82819a9565c69edb308763b65a0bf3064ea7` z korzenia repo: EXIT 0, „new-code-en: 0 hit(s)”, 5 ostrzeżeń nieblokujących (patrz ustalenie 2). Odtworzenie przed poprawką: `--head d40efb0378` daje EXIT 1 i 4 błędy (k4-dom-expand.mjs:16; i18n-resztki-46.test.mjs:104, :105, :112), zgodnie z odpowiedzią. Wpis `i18n-allow` jest na i18n-resztki-46.test.mjs:112.
2. NAPRAW (potwierdzone, wariant a). run-repin-ui2e.mjs:45-46 ma filtr `e.lang === 'pl' && e.domK4 !== false`. Test i18n-resztki-46.test.mjs:116-119 asertuje oba pliki. Test T4 (linie 105-113) asertuje `k4DomText` dla selektora „Łatwy” i wpis `domK4 false`. Bajtowe bramki (i18n-overlay.mjs, webPolishMessages) nadal używają wpisu świadomie, a uzasadnienie w reason wpisu to opisuje. Pomiar: `harness:repin-ui2e` EXIT 0, wektorów=183 scen=30 błędów_strony=0 różnic=0. Odtworzyłem też `ng-sum-easy` w web: newGameFlow.ts:2250 (`? 'Latwy'`) i ui-params.json:88 (`"Łatwy"`) na pinie 07d2fbd72, potwierdzone.
3. NAPRAW (potwierdzone). i18n-ticket-number.test.mjs: `foldPl` w liniach 127-130, JSDoc „K4: each declared divergence …” w linii 132, `export function divergenceViolations` w linii 133. Kod funkcji bez zmian.
4. NAPRAW (fakt potwierdzony, treść raportu nie oceniona). Odtworzony pomiar KOD-EN na d40efb0378 zgadza się z odpowiedzią (EXIT 1, 4 błędy), a po poprawce EXIT 0. Zgodnie z zakresem FC nie czytałem katalogu raportów, więc zapis wpisu w 18-operator-r3.md nie został zweryfikowany. Operator r4 powinien sprawdzić, czy sekcja TESTY w 18-operator-r3.md odpowiada wynikom z tego raportu.

## 2. Tabela kryteriów końca (K1)

Kryteria z dispatchu (R1-R6) i z dopisku rundy 2 zmierzone ponownie na 982e6da9a5.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| R1: tabela PRZED/PO dla T1-T5, próbki 1, 2, 5, 22, pin weba plik:linia | PO zmierzone przez createI18n(localeSources(), lang) (testTranslator): EN hex „1 hex / 2 hexes / 5 hexes / 22 hexes”; PL „1 heks / 2 heksy / 5 heksów / 22 heksy”; EN garnizon „Garrison: 1 unit / 2 units / 5 units / 22 units”; PL „Garnizon: 1 / 2 / 5 / 22 oddz.”; EN strefa „Era: Bronze” (PL „Epoka Brązu”); PL ng-sum-easy „Łatwy”; PL spr-nie „Nie udało się odświeżyć drzewka. Zamknij i otwórz ponownie.”. PRZED z git diff; tabela z pinami w raporcie operatora (katalog, nie czytany) | NIE ZMIERZONE w całości (PO zmierzone, tabela w katalogu) |
| R2: T1-T4 przez klucze z odmianą, bez sklejania liczby poza kluczem, wyjątek T3 usunięty, PL zgodne z webem poza odmianą i diakrytykami | git diff: k05b-jednostki.ts (3 wywołania hex-liczba), empireOverlayHud.ts:98 (hex-liczba), cityAttackChoice.ts:183 (cac-garrison-units-count), wpis `en:cac-garrison-units` usunięty z i18n-nazwy-z-kodu.exceptions.json; ng-sum-easy i spr-nie w PL poprawione. Web pin: cityAttackChoice.ts:180 (9b019a7d8) `'Garnizon: ' + N + ' oddz.'` potwierdzone; cityPanel.ts:8049-8053 (9b019a7d8) `${n} hex` potwierdzone. Ten sam defekt `hex` poza wymienionymi miejscami: ustalenie 4 | SPEŁNIONE dla wymienionych miejsc |
| R3: każdy z 7 tekstów T5 oceniony na złożonym wyniku; termin zgodny ze słowniczkiem | i18n-resztki-46.test.mjs:121-143 asertuje złożony wynik dla wszystkich 7 kluczy (wynik: zielone). EN dae-na-stole = „on the table — Accept at the PW panel”; PW wyjaśnione w dabe-exchange-tooltip („Exchange points (PW)”). EN shhd-technologie-epoki zmienione na „Technologies of the era,” i złożone „Technologies of the era, Stone: all discovered” (jedna dwukropka). Pięć pozostałych bez zmiany w diffie. Uzasadnienia „zostaje” w raporcie operatora (katalog, nie czytany) | CZĘŚCIOWO (kompozycja zmierzona, uzasadnienia poza zakresem) |
| R4: nazwa epoki spójna w całym EN; jedna forma „Era: X” i jedna „X Age”; lista miejsc | NIESPEŁNIONE. EN składa „Era X” bez dwukropka w: techDiscoveryNotice.ts:378, :551, :897 (tdne-epoka = „Era”, locales/en/ui-panels2.ftl:74; wynik „Era Bronze”, „Era Stone”); entityCards/technologyAdapter.ts:369 (tar-epoka = „Era”); entityCards/improvementAdapter.ts:251 (iar-epoka = „Era”); entityCards/wonderAdapter.ts:137 (war-epoka = „Era”); cityPanel/k04b-stock.ts:97 (k04b-stock-epoka = „Era”). Dwukropek jest już w: ttvw-epoka (techTreeView.ts:615), spr-epoka-2 (sciencePicker.ts:1101), hd-epoka. Test T1 (i18n-resztki-46.test.mjs:22-27) obejmuje tylko techTreeView | NIESPEŁNIONE |
| R5: test czerwieni się po przywróceniu każdego z T1-T3 | `node --test tools/dom-harness/i18n-resztki-46.test.mjs`: baseline 18/18 pass. Mutacje w kopii (każda EXIT 1, plik przywrócony): ttvw-epoka = „Era” (test 1 not ok); ttvw-braz = „Bronze” (test 2); k05b `${n} hex` (test 6); empireOverlayHud ` hex` (test 7); cityAttackChoice stare klucze (test 11) | SPEŁNIONE |
| R6: bramki (typecheck, check, harness:i18n, mutate, testy node, i18n, KOD-EN, diff --check, repin, manifesty r4) | Patrz tabela bramek poniżej | SPEŁNIONE dla zakresu z dispatchu |
| Dopisek r2, pkt 1: T2 empireOverlayHud przechodzi z pin-manifest do ledgera repin-ui3 | git diff: pin-manifest.json −6 linii, repin-ui3-manifest.json +49. verify-repin-ui3-copies: overlayDomPorts plików=18 niezgodnych=0. verify-repin-r4-exclusions: plików=33 niezgodnych=0 | SPEŁNIONE |
| Dopisek r2, pkt 2: termin PW w EN | jak w R3 (test T5, dabe-exchange-tooltip) | SPEŁNIONE |
| Granice: brak zmian w gra/, WERSJE.md; brak push/merge/PR | `git diff --name-only 099b82819a 982e6da9a5 | grep -c '^gra/\|WERSJE.md'` → 0 | SPEŁNIONE |
| Cargo: prywatny CARGO_TARGET_DIR, usunięty po bramce | target w scratchpad/fc3-cargo-target, usunięty (ls: brak katalogu) | SPEŁNIONE |

### Tabela bramek R6 (pomiar na 982e6da9a5)

| Bramka | Polecenie | Wynik |
|---|---|---|
| typecheck | `npm run -s typecheck` (src-tauri/frontend-v2) | EXIT 0 |
| typecheck:harness | `npm run -s typecheck:harness` | EXIT 0 |
| check | `npm run -s check` | EXIT 0 (verify-port-completeness: src=295 bez_wpisu=0) |
| harness:i18n | `npm run -s harness:i18n` | EXIT 0, WYNIK: PASS |
| harness:i18n:mutate | `npm run -s harness:i18n:mutate` | EXIT 0 (M31, M32 czerwone zgodnie z oczekiwaniem) |
| testy node frontendu | pełna lista *.test.mjs z src/ i tools/ (bez check-frontend-ci-paths) | EXIT 0, tests 773, pass 772, skipped 1, fail 0 |
| i18n-testy (cargo) | `cargo test --locked --all-targets` w rust-port/i18n | EXIT 0, 6 passed |
| KOD-EN | jak w zarzucie 1 | EXIT 0, 0 trafień |
| git diff --check | `git diff --check 099b82819a 982e6da9a5` | EXIT 0 |
| repin ui2e | run-repin-ui2e.mjs --web-dir (git archive 9b019a7d8 gra/src gra/data) | EXIT 0, wektorów=183 scen=30 błędów_strony=0 różnic=0 |
| repin ui2c | run-repin-ui2c.mjs (web 9b019a7d8) | EXIT 0, różnic=0 |
| repin ui3b | run-repin-ui3b.mjs (web 9b019a7d8) | EXIT 0, BAZA-ODSTEPSTW zaobserwowano=39 dopasowano=39 nieoczekiwanych=0 nieaktualnych=0, różnic=0 |
| repin ui3c | run-repin-ui3c.mjs (web 9b019a7d8, bez WEB86U3) | EXIT 0, różnic=0 |
| repin ui3d | run-repin-ui3d.mjs (web 9b019a7d8) | EXIT 0, różnic=0 |
| bramki szybkie | `node tools/bramki-przed-push.mjs --base 099b82819a` | zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy |
| bramki tylko CI (nie uruchamiane lokalnie) | bridge-contract-cjs (ok. 20 min), frontend-v2.yml (Chromium), tauri-gpu3d, tauri-windows, msrv, tauri-windows-check | NIE URUCHOMIONO, zrobi CI. Nie uruchamiałem natywnej aplikacji Tauri |

## 3. Ustalenia do naprawy (dla Operatora r4)

1. [ważne, R4] Nazwa epoki w EN nie jest spójna: składane teksty dają „Era Bronze” / „Era Stone” bez dwukropka w techDiscoveryNotice.ts:378, :551, :897; entityCards/technologyAdapter.ts:369; entityCards/improvementAdapter.ts:251; entityCards/wonderAdapter.ts:137; cityPanel/k04b-stock.ts:97. Przyczyna: klucze tdne-epoka, tar-epoka, iar-epoka, war-epoka, k04b-stock-epoka mają wartość „Era” (locales/en/*.ftl), a w techTreeView, sciencePicker i hud jest „Era:”. Poprawka: ujednolicić formę w EN dla kluczy składanych inline (zmiana w locales/en/*.ftl mieści się w allowlist, bez zmian w plikach spoza allowlisty), sprawdzić etykiety-komórki (gridDetailRow), gdzie „Era” jest samodzielną etykietą, i rozstrzygnąć formę samodzielną (tdne-braz = „Bronze” w EPOCH_LABEL, techDiscoveryNotice.ts:102, wobec „Bronze Age” w ttvw-braz). Dodać test asertujący złożony wynik dla każdego miejsca z listy (nie tylko techTreeView). Po poprawce: testy node, harness:i18n, repin ui3b (39/39), KOD-EN.
2. [nit, bramka KOD-EN] Pięć ostrzeżeń nieblokujących: „jednostk” w nowych liniach (k05b-jednostki.ts:130, :131, :134 to istniejące klucze t(); i18n-resztki-46.test.mjs:59, :60). Nie blokuje. Zalecane wyrównanie po angielsku, jeśli nie koliduje z kluczami.
3. [nit, dokumentacja] Wpis hex-liczba w i18n-web-divergence.json (reason) cytuje gra/src/battle/manualBattle.ts jako miejsce „N hex”. Główne miejsca w webie to cityPanel.ts:8049-8053 (9b019a7d8) i empireDetailPanel.ts:4208 (9b019a7d8). Uzupełnić odnośnik.
4. [poza zakresem GOAL, do osobnego tematu] Ten sam defekt `N hex` bez odmiany poza wymienionymi miejscami: entityCards/unitAdapter.ts:186, :187, :197, :199; unitInfoCard.ts:299; empireDetailPanel.ts:4235 (web: empireDetailPanel.ts:4208 i 4231 mają tę samą frazę). GOAL ogranicza się do wymienionych miejsc, więc nie blokuje tej rundy.

## 4. Nie zmierzone w zakresie FC (osobno, z powodem)

- R1: tabela PRZED/PO z pinami plik:linia znajduje się w raporcie operatora w katalogu runu. Zgodnie z instrukcją nie czytałem katalogu raportów. PO zmierzone sam (patrz tabela).
- R3: uzasadnienia „zostaje” dla pięciu niezmienionych tekstów T5 i dla zmienionych dwóch są w raporcie operatora (katalog). Złożone wyniki zmierzone.
- R4 (lista miejsc): lista z raportu operatora w katalogu. Zastąpiona własnym pomiarem (ustalenie 1).
- Zarzut 4 (treść wpisu w 18-operator-r3.md): fakt pomiaru potwierdzony, zapis w raporcie nie oceniony z powodu zakresu odczytu.
- Bramki tylko CI (bridge-contract-cjs, frontend-v2.yml, tauri-*, msrv): nie uruchamiane lokalnie, zgodnie z mapą bramek.

## 5. Werdykt

FAIL. Zarzuty 1-4 są rozstrzygnięte zgodnie z odpowiedziami i potwierdzone pomiarem. Wszystkie bramki z dispatchu są zielone. Blokuje jedno kryterium: R4 (nazwa epoki w całym EN) nie jest spełnione, bo zostały składane formy „Era X” bez dwukropka w pięciu miejscach kodu. Wymagana jest kolejna runda (r4) z poprawką ustalenia 1. defenseNeeded = true.
