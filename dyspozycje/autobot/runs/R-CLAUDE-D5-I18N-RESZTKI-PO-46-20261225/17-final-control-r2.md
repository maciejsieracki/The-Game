# 17 Final Control, runda 2/5: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę (dispatch, GOAL bez zmian).
ZMIANY/COMMIT: Badany stan f9f4fa98bddf85bf040fea383541182ff0af8f7f (gałąź claude-wip/d5-resztki-46). Baza 099b82819a9565c69edb308763b65a0bf3064ea7, merge-base z HEAD = baza. Zakres: 26 plików. gra/: 0 zmian. Poza allowlistą: 0 (poza katalogiem runu). Zmiany kodu: src/ui/cityAttackChoice.ts, src/ui/cityPanel/k05b-jednostki.ts, src/ui/empireOverlayHud.ts; locales/{pl,en} (ui-cards, ui-diplomacy, ui-notices, ui-panels2, ui-shared, newgame); tools/ (divergence, exceptions, manifesty, testy). Final Control nic nie commitował ani nie pushował.
TESTY: patrz tabela K1 i sekcja R6 niżej.
BLOKADY: (1) Regresja w bramce repin-ui3b (zarzut 1, sekcja „Ustalenia”). (2) R1 i R3 nie są mierzalne z tej roli (tabela i oceny leżą w raportach Operatora/Evaluatora w katalogu runu, którego FC nie czyta). (3) Pełny `node tools/bramki-przed-push.mjs --pelne` nie uruchomiony w całości (patrz R6).
RUNDY: 2/5. Wynik rundy 1 (PASS-WITH-NOTES, wg dispatchu) nie jest tu oceniany ponownie.
NASTĘPNY KROK: Operator (ta sama gałąź, to samo ID) usuwa regresję repin-ui3b opisaną w ustaleniu 1; potem Evaluator i Final Control. Zarzut 1 zostaje rozstrzygnięty jako NAPRAW, nie jako usunięcie wpisu.
DEPLOY/PUSH: NIE WYKONANO

## Zarzut 1 (ng-sum-easy w tools/i18n-web-divergence.json:1526): NAPRAW

Rozstrzygnięcie: zarzut w części merytorycznej jest błędny, odpowiedź jest trafna w tezie o treści, ale wpis ma skutek uboczny w bramce, który trzeba usunąć. Wpis nie zostaje usunięty.

Weryfikacja tez (pin 07d2fbd72, świeży worktree na f9f4fa98b):
- (a) gra/data/ui-params.json:88 = `"Łatwy",` (zarzut miał rację, że dowód z zarzutu był zły co do ogonka w tym miejscu, a poprawna wartość to „Łatwy”). gra/src/ui/newGameFlow.ts:733 = `row.opts.indexOf('Łatwy')`. Potwierdzone.
- (b) Klucz ng-sum-easy w porcie jest używany tylko w src/ui/newGameFlow.ts:2413 (wiersz „Barbarzyncy”). Potwierdzone (grep po src).
- (c) Web w wierszu Barbarzyńców składa bLabel: gra/src/ui/newGameFlow.ts:2249 to `const bLabel = ...latwy...`, a literał `? 'Latwy'` jest w linii 2250 (odpowiedź podaje 2249; to drobna nieścisłość, patrz nit 2). Wiersz `['Barbarzyncy', bLabel]` jest w linii 2292. Port pokazuje „Łatwy”. Odstępstwo od weba jest realne; teza zarzutu „po T4 port = web” jest w tym wierszu fałszywa. Potwierdzone.
- (d) Selektor trudności w porcie używa ng-level-easy (newGameFlow.ts:1917, 2441; pl/newgame.ftl:125 = `Łatwy`), web używa „Łatwy” (newGameFlow.ts:1757, 1775). Zgodne. Potwierdzone.
- Testy: `node --test tools/i18n-ticket-number.test.mjs` 8/8 pass; `node --test tools/i18n-plural.test.mjs` 11/11 pass (po npm ci we froncie worktree FC). Potwierdzone.
- Liczniki: HEAD = 156 rekordów, 56 plural, 2 diakrytyki. Baza = 152, 54, 0. Różnica to 4 nowe rekordy (hex-liczba, cac-garrison-units-count, ng-sum-easy, spr-nie-udalo-sie-odswiezyc). Sformułowanie odpowiedzi „liczniki bez zmian” odnosi się do stanu z wpisem, więc jest prawdziwe.
- Web pin sciencePicker.ts:1452 = „Nie udalo sie odswiezyc drzewka. Zamknij i otworz ponownie.” (bez diakrytyków). Potwierdzone.

Ustalenie 1 (wada, FAIL): wpis ng-sum-easy psuje harness repin-ui3b.
- Wynik: `node tools/dom-harness/run-repin-ui3b.mjs --web-dir <gra/src+gra/data @9b019a7d8>` na HEAD: EXIT 1, różnic=16 (NIEOCZEKIWANA 8: ng-k4-ustawienia, ng-k4-autobuild-wl, ng-k4-ziemia, ng-k4-zaawansowane, DOM #1 i #2; NIEAKTUALNY-WPIS 8 tych samych). BAZA-ODSTEPSTW: zaobserwowano=39 dopasowano=31 nieoczekiwanych=8 nieaktualnych=8. Na bazie: EXIT 0, dopasowano=39/39, nieoczekiwanych=0.
- Mechanizm (potwierdzony pomiarem): tools/dom-harness/k4-dom-expand.mjs buduje BASE_ENTRIES z i18n-web-divergence.json (wszystkie wpisy pl inne niż plural) i wywołuje expandDivergence z tools/i18n-overlay.mjs. Ta funkcja robi `out.replace(new RegExp(pattern,'g'), ...)` na całym tekście portu, więc wpis o value „Łatwy” zamienia każde wystąpienie „Łatwy” w DOM na „Latwy”. Ten sam napis jest etykietą selektora trudności (ng-level-easy), który w ekranie ustawień jest w DOM porównania.
- Pomiary:
  - Usunięcie tylko wpisu ng-sum-easy z divergence (plik w kopii, potem przywrócony): EXIT 0, zaobserwowano=36, dopasowano=36, nieoczekiwanych=0, nieaktualnych=0.
  - Przywrócenie i18n-web-divergence.json do bazy (reszta HEAD bez zmian): EXIT 0, idy zgodne z bazą (0 różnic id), nieoczekiwanych=0.
  - Przywrócenie samego locale ng-sum-easy do „Latwy” (wpis zostaje): nadal 16 różnic. Czyli sama wartość locale nie jest przyczyną, przyczyną jest wpis w K4.
  - Przywrócenie src/ui (3 pliki) i locales: nadal 8 różnic id. Przywrócenie tools/ (bez divergence) nadal 8. Przyczyna siedzi w divergence.
- Wniosek: wpis jest realnym odstępstwem (zgodnie z odpowiedzią), ale jego forma (zamiana tekstu bez zakresu) zmienia także etykietę selektora trudności, której w web-owym DOM nie ma w tej postaci. Harness zgłasza to jako nowe, nieopisane różnice. R6 (repin ui2c/3b/3c/3d bez nowych różnic nieopisanych) jest niespełnione.
- Naprawa (wybrać jedną; każda musi dać EXIT 0 dla repin-ui3b bez NIEOCZEKIWANYCH i NIEAKTUALNYCH):
  (a) Zawęzić zamianę K4 dla tego wpisu do wiersza „Barbarzyńców” (zmiana w tools/dom-harness/k4-dom-expand.mjs lub tools/i18n-overlay.mjs; tools/ jest w allowliście), albo
  (b) Zostawić wpis w divergence jako dokumentację i wyłączyć go z zamiany tekstowej K4 (np. kind inny niż „diakrytyki” albo jawna lista wyłączeń), a różnicę wiersza opisać w tools/dom-harness/expected-repin-ui3b-diffs.json z identyfikatorami DOM.
  Wpis w divergence musi w każdym wariancie zostać z poprawionym uzasadnieniem (wzmianka o skutku w harnessie).
- Dodatkowo: w uzasadnieniu wpisu zdanie „Selektor trudności ... nie jest odstępstwem” jest prawdziwe dla tekstu weba, ale nie dla harnessu. Trzeba to uwzględnić przy poprawce.

## Pozostałe ustalenia

Nit 2: uzasadnienie wpisu ng-sum-easy w tools/i18n-web-divergence.json:1526 cytuje „newGameFlow.ts:2249” jako miejsce `? 'Latwy'`. Literał jest w linii 2250 (2249 to `const bLabel`). Poprawić cytat na 2250 przy okazji poprawki z ustalenia 1.

Stan pre-existing (nie z tego tematu): repin-ui2c daje EXIT 1 zarówno na bazie, jak i na HEAD, z identycznym wynikiem 557 różnic i identycznym plikiem fixtury (--out). Nie jest to nowa różnica w tym temacie. Nie oceniam, czy wymaga osobnego tematu.

## Tabela K1 (kryteria z dispatchu i dopisku rundy 2), pomiar na f9f4fa98b

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| R1: tabela PRZED/PO dla T1–T5 w PL i EN (1, 2, 5, 22), pin weba plik:linia | Tabela leży w raporcie Operatora w katalogu runu; FC nie czyta katalogu raportów (zakaz zadania). Nie zmierzone przeze mnie. | NIE ZMIERZONE (osobno, powód wyżej) |
| R2: T1–T4 przez klucze z odmianą, bez sklejania liczby poza kluczem | `grep` po src/ui/techTreeView.ts, empireOverlayHud.ts, cityAttackChoice.ts, cityPanel/k05b-jednostki.ts na wzorce `} hex`, `' hex'`, `oddz`, `unit(s)`, `Era`: 0 trafień. Nowe klucze: hex-liczba (ui-shared, EN i PL, odmiana 1/2–4/5+), cac-garrison-units-count (ui-notices, EN i PL). Oba wywoływane z countNum. | SPEŁNIONE |
| R2: PL zgodne z webem poza odmianą i polskimi znakami | T1 PL bez zmian (Epoka Brązu); T3 PL „Garnizon: N oddz.” zgodne z webem; T4: spr-nie-udalo-sie-odswiezyc i ng-sum-easy z diakrytykami (web bez). Zgodne z kryteriami. | SPEŁNIONE |
| R2: wyjątek T3 usunięty, jeśli zbędny | tools/i18n-nazwy-z-kodu.exceptions.json: wpis en:cac-garrison-units usunięty; en:k07b-p1-pierscien-e zachowany; JSON poprawny (5 kluczy). | SPEŁNIONE |
| R3: siedem tekstów EN oceniono osobno po złożonym wyniku; „zostaje” lub wariant z powodem; termin ze słowniczka poz. 46 | Zmienione w HEAD: dae-na-stole-przyjmij-w (EN) i shhd-technologie-epoki (przecinek zamiast dwukropka; złożenie: „Technologies of the era, Bronze Age: all discovered”, bez podwójnego dwukropka). Pozostałe pięć bez zmian w HEAD. Uzasadnienia ocen są w raporcie Operatora; słowniczek poz. 46 nie jest w repo. | NIE ZMIERZONE w pełni (osądy i słowniczek poza zakresem FC); sprawdzone złożenia dwóch zmienionych kluczy |
| R4: spójna nazwa epoki w EN (etykieta „Era: Bronze”, samodzielna „Bronze Age”) | Samodzielne formy: ui-cards.ftl:104–106, 111, 113, 117–118 i newgame.ftl:29–33 — „Stone Age”, „Bronze Age”, „Iron Age”. Etykieta: ttvw-epoka = „Era:” + ttvw-brazu = „Bronze” (techTreeView.ts:615–616 — jedyne miejsce użycia ttvw-epoka). Konkatenacje ttvw-konczy/ttvw-kamien/ttvw-braz w techTreeView.ts:150–157 dają formę „Age”. Nie sprawdziłem źródła EPOCH_LABEL (techDiscoveryNotice.ts, scienceHubHud.ts) — lista miejsc z raportu nie jest zweryfikowana. | CZĘŚCIOWO (formy kluczy spójne; pełna lista miejsc nie zweryfikowana) |
| R5: test czerwony po przywróceniu każdego błędu T1–T3 | tools/dom-harness/i18n-resztki-46.test.mjs: 16/16 pass na HEAD. Mutanty (kopia pliku, przywrócenie, cmp): T1-etykieta (ttvw-epoka = „Era”) → 1 fail; T1-samodzielna (ttvw-braz = „Bronze”) → 1 fail; T2-k05b (literał `${n} hex`) → 1 fail; T2-HUD (literał ' hex') → 1 fail; T3 (rozbicie na cac-garrison-count + cac-garrison-units) → 1 fail. Worktree po mutacjach czysty (git status). | SPEŁNIONE |
| R6: bramki (typecheck, check, harness:i18n, mutate, testy node, KOD-EN, git diff --check, repin) | Wyniki w sekcji R6 niżej. Repin-ui3b niezaliczony. | NIESPEŁNIONE (repin-ui3b) |
| R6: manifesty repin i wyjątki r4 zaktualizowane z uzasadnieniem | verify-repin-r4-exclusions: 33 pliki, 0 niezgodnych; verify-repin-ui3-copies: overlayDomPorts plików=18, 0 niezgodnych; wpis empireOverlayHud w repin-ui3-manifest.json z uzasadnieniem, usunięty z pin-manifest.json. | SPEŁNIONE |
| Dopisek r2, pkt 1 (T2 empireOverlayHud: ledger repin-ui3, wariant A) | pin-manifest.json: −6 linii (wpis empireOverlayHud); repin-ui3-manifest.json: +wpis z onlyPortCount 8 i opisem różnicy; check (verify-repin-ui3-copies) przechodzi. | SPEŁNIONE |
| Dopisek r2, pkt 2 (dae-na-stole EN: termin PW) | EN: „on the table — Accept at the PW panel”. dae-ta-umowa-juz-lezy (EN, ui-diplomacy.ftl:403) używa „PW”; dabe-exchange-tooltip (EN, :457) definiuje „Exchange points (PW)”. Decyzja zrealizowana; ocena Evaluatora poza zakresem FC. | SPEŁNIONE (zrealizowanie decyzji) |
| R6 wymóg `node tools/bramki-przed-push.mjs --pelne --base <BAZA>` | Nie uruchomiony w całości (patrz R6 niżej). | NIE ZMIERZONE w całości |

## R6: bramki (uruchomione ręcznie, z planu `--plan --base 099b828...`)

- `git diff --check 099b828 HEAD` (bez katalogu runu): EXIT 0.
- `node tools/i18n/check-new-code-en.mjs --mode error ...`: 0 trafień, 5 ostrzeżeń (nie blokują). EXIT 0.
- `npm run typecheck`: EXIT 0. `npm run typecheck:harness`: EXIT 0.
- `npm run check`: EXIT 0 (self-test, no-logic-imports, verify-pin-copies, verify-repin-ui2/ui3-copies, verify-repin-r4-exclusions, verify-port-completeness).
- `npm run harness:i18n`: WYNIK PASS, EXIT 0 (klucze en=5060 pl=4698; użyte w src 4525, brak w en 0).
- `npm run harness:i18n:mutate`: EXIT 0 (mutanty M28–M32 czerwone zgodnie z oczekiwaniem).
- Testy node wszystkich *.test.mjs z src/ i tools/ (82 pliki, bez check-frontend-ci-paths): 771 testów, 770 pass, 0 fail, 1 skipped, EXIT 0 (2 min 12 s real).
- `node --test tools/check-frontend-ci-paths.test.mjs`: 11/11 pass.
- `node --test tools/dom-harness/i18n-resztki-46.test.mjs`: 16/16 pass.
- `npm run harness:newgame-rust-path -- --pin-dir <gra/ z edb8fb56>`: EXIT 0, przypadków 24, niespełnionych 0.
- `cargo test --locked --all-targets` w rust-port/i18n (CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0): EXIT 0, tests/i18n.rs 6 passed. Katalog target usunięty.
- Repin (web: 86d510c6 dla ui2c, 9b019a7d dla ui3b/ui3c/ui3d; gra/src+gra/data z git archive):
  - repin-ui2c: HEAD EXIT 1 / 557 różnic; baza EXIT 1 / 557; fixtury identyczne. Brak nowych różnic (pre-existing).
  - repin-ui3b: HEAD EXIT 1 / 16 różnic (8 nieopisanych, 8 nieaktualnych); baza EXIT 0 / 0. NIEZALICZONE (ustalenie 1).
  - repin-ui3c: HEAD EXIT 0 / 0; baza EXIT 0 / 0; fixtury identyczne. OK.
  - repin-ui3d: HEAD EXIT 0 / 0. OK (baza nie mierzona).
- NIE URUCHOMIONE (z planu bramek; długie lub tylko CI): bridge-contract-cjs (~20 min, CI), harnessy Playwright mapa-duza i newgame (CI), gpu3d/Tauri/MSRV/Windows (tylko CI), pełny `--pelne` jako całość.

## Sprzątanie i zastrzeżenie

- Usunięte: worktree FC (f9f4fa98b) i worktree bazy (099b828) wraz z node_modules; katalog CARGO_TARGET_DIR; pliki pośrednie w katalogu scratchpad.
- Zastrzeżenie: przy sprzątaniu użyłem zbyt szerokiego wzorca (fc-*.json, fc-*.log, fc-*.txt, fc-*.fx) w katalogu scratchpad. Mogły zostać usunięte pliki o takich nazwach, które nie należą do tej rundy. Nie mam ich listy i nie odzyskam ich. Pliki tej rundy nie są potrzebne do werdyktu, bo wszystkie pomiary są zapisane powyżej.
- Sam raport jest jedynym nowym plikiem w katalogu runu (nieśledzony, nic nie commitowane).
