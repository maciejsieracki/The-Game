# 27-evaluator-r5 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę (dispatch, GOAL bez zmian).
ZMIANY/COMMIT: ocenione 4c4e7f790cf90ce54de539068aedbf9d59671782 (gałąź claude-wip/d5-resztki-46). Evaluator nie zmienia kodu ani nie commituje. Worktree oceny: /tmp/claude-0/s/978716030049/scratchpad/eval-N-RESZTKI-PO-46-20261225-r5 (detached, usuwany na końcu).

Zakres diffu: dispatch podaje bazę 099b82819, ale gałąź zawiera już cudze wdrożenia (414 plików względem 099b82819). Zgodnie z dopiskiem działu z 2026-12-30 zakres tematu liczę względem wip e5fad4d3f: 39 plików, z czego 9 to raporty runu (dyspozycje/). Pozostałe 30 plików, wszystkie w allowliście:
- locales/en/{ui-cards,ui-cards2,ui-city,ui-city2,ui-diplomacy,ui-notices,ui-panels2,ui-shared}.ftl, locales/pl/{newgame,ui-cards,ui-cards2,ui-notices,ui-shared}.ftl (klucze T1–T5 i nowe klucze z odmianą) — OK
- src-tauri/frontend-v2/src/ui/{cityAttackChoice,empireOverlayHud}.ts, src/ui/cityPanel/k05b-jednostki.ts (T2, T3) — OK
- src-tauri/frontend-v2/src/ui/entityCards/technologyAdapter.ts (rozszerzenie allowlisty, dopisek działu pkt 1) — OK
- tools/: pin-manifest.json, repin-ui3-manifest.json, i18n-web-divergence.json, i18n-nazwy-z-kodu.exceptions.json, i18n-ticket-number/i18n-plural/i18n-plural-call/verify-repin-ui3-copies testy, dom-harness/{i18n-resztki-46.test.mjs (nowy), k4-dom-expand.mjs, run-repin-ui2e.mjs, plural-variants.test.mjs, i18n-panels-entry.ts} — OK (testy i manifesty; skrypty dom-harness tylko filtr domK4 i jedna wartość oczekiwana)
- brak zmian w gra/, WERSJE.md, Rust, Cargo.lock — potwierdzone (diff nie zawiera tych ścieżek)

TESTY (wykonane przeze mnie w świeżym worktree na 4c4e7f790c; npm ci w src-tauri/frontend-v2, 53 pakiety):
- node --test tools/dom-harness/i18n-resztki-46.test.mjs: 28/28 pass
- npm run test:i18n: 7/7 pass, 0 fail
- npm run typecheck: rc 0; npm run typecheck:harness: rc 0
- npm run check: rc 0 (verify-port-completeness bez_wpisu=0; verify-repin-r4-exclusions niezgodnych=0; verify-repin-ui3-copies overlayDomPorts plików=18, niezgodnych=0)
- npm run harness:i18n: WYNIK PASS; npm run harness:i18n:mutate: rc 0 (mutacje M1–M32 czerwone zgodnie z oczekiwaniem)
- wszystkie *.test.mjs z src/ i tools/ jednym node --test (jak bramka frontend-v2-testy-node, bez check-frontend-ci-paths): tests 813, pass 812, skipped 1, fail 0
- harness:newgame-rust-path (pin edb8fb56, git archive): exit 0, przypadków 24, niespełnionych 0
- KOD-EN: check-new-code-en.mjs --mode error --base e5fad4d3f6: 0 trafień, rc 0 (6 ostrzeżeń nieblokujących: „jednostk” w k05b-jednostki.ts i i18n-resztki-46.test.mjs)
- git diff --check e5fad4d3f6 HEAD (bez dyspozycje/): rc 0
- Repin, web z git archive, Chromium (google-chrome, playwright z /opt/node-tools):
  - run-repin-ui3b (web 9b019a7d8): scen=173, asercji 55/55, błędów strony 0, różnic=0; BAZA-ODSTEPSTW zaobserwowano=39 dopasowano=39 nieoczekiwanych=0 nieaktualnych=0
  - run-repin-ui3c (web 9b019a7d8): przypadków 696, asercji 14/14, różnic=0
  - run-repin-ui3d (web 9b019a7d8): scen 10×2, asercji 40/40, różnic=0
  - run-repin-ui2e (web 9b019a7d8): wektorów 183, scen 30, różnic=0
  - run-repin-ui2c: web 9b019a7d8 → różnic=0; web 86d510c66 (pin tego harnessu, jak w rundzie 3) → różnic=557, dokładnie tyle co udokumentowana różnica sprzed zmiany (brak nowych)
- Mutacje Evaluatora (na kopii pliku, przywracane przez cp; po każdej mutacji node --test i18n-resztki-46):
  - M1 T1: ttvw-epoka = „Era” w locales/en/ui-cards.ftl → 2 testy czerwone
  - M2 T2: k05b-jednostki.ts `${n} hex` → 1 test czerwony
  - M3 T2: empireOverlayHud.ts `c.borderRadius + ' hex'` → 1 test czerwony
  - M4 T3: cityAttackChoice.ts rozbite klucze cac-garrison-count/units → 1 test czerwony
  - M5 T2: EN hex-liczba bez formy mnogiej („hex” zamiast „hexes”) → 2 testy czerwone
  - po przywróceniu: 28/28 pass

KONTROLA KRYTERIÓW (dispatch R1–R6, dopiski rundy 2 i 4):
- R1 (tabele PRZED/PO, pin weba): tabele w 10-operator-r1 (T1–T4 i T5 z n=1,2,5,22), 14-operator-r2 (T2 empireOverlayHud, dae-na-stole) i 22-operator-r4 (T1 i tar-epoka). Runda 5 nie zmienia tekstu widzianego przez gracza, więc tabele pozostają aktualne. Piny weba sprawdziłem: sciencePicker.ts:1452 („Nie udalo sie odswiezyc…”), newGameFlow.ts:2250 („Latwy”), cityAttackChoice.ts:180 („Garnizon: N oddz.”), techTreeView.ts:599 („Epoka Brązu”), hud.ts:1611 („Epoka: ”), empireDetailPanel.ts:4208 (`+N hex`), cityPanel.ts (k05b-karty, toLowerCase w Epoka ${…}). PASS.
- R2 (T1–T4 naprawione kluczami z odmianą, bez sklejania liczby poza kluczem; wyjątek T3 usunięty; polskie znaki): zrobione. cac-garrison-units usunięty z i18n-nazwy-z-kodu.exceptions.json. PASS.
- R3 (T5, każdy tekst po złożeniu): zrobione (10-operator-r1 pkt 1–7; dae-na-stole w 14-operator-r2). Złożone wyniki EN, które sprawdziłem: „Advance to era: Bronze”, „Milestone — advance to era: Bronze”, „Advance to era: Bronze — locked”, „Technologies of the era, Stone: all discovered” (jeden dwukropek), „on the table — Accept at the PW panel” (PW wyjaśnia dabe-exchange-tooltip: „Exchange points (PW)”), „Militia if stormed: 3”, „Storming through the breach ignores the wall bonus.”. PASS.
- R4 (jedna forma EN nazwy epoki; lista miejsc): w kodzie znalazłem składania nazwy po etykiecie (grep tx|t|i18nT(…epoka…) + valueLabel/esc/epochLabelNum) w: techDiscoveryNotice.ts (3× tdne-epoka, 2× tdne-awans-do-epoki, 2× tdne-kamien-milowy-awans-do), scienceHubHud.ts (shhd-awans-do-epoki, 2× shhd-technologie-epoki), techTreeView.ts:615, technologyAdapter.ts:369, improvementAdapter.ts:251, wonderAdapter.ts:137, buildingAdapter.ts:336, k04b-stock.ts:97, k05b-karty.ts:176, hud.ts:1639. Lista w teście pokrywa je wszystkie; sciencePicker.ts:938 (SVG „ERA BRONZE”) jest wyjątkiem. PASS-WITH-NOTES (ustalenie 1).
- R5 (test czerwony po przywróceniu T1–T3): mutacje M1–M5 powyżej. Testy składające łączą klucze z locales/ i pinują kod źródła regexem (nie renderują modułu w jsdom); dopuszcza to kryterium „test funkcji składającej”. PASS.
- R6 (bramki frontendu i i18n, manifesty, wyjątki, KOD-EN, diff --check): część frontendowa i i18n wykonana w całości (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate, testy node, newgame-rust-path, repin ui2c/ui2e/ui3b/ui3c/ui3d, KOD-EN, diff --check). Pełnej bramki `tools/bramki-przed-push.mjs --pelne` jako jednego polecenia nie uruchamiałem: plan obejmuje 414 plików względem 099b82819 (cudze tematy, cargo, Tauri, CI-only), a runda 5 nie zmienia Rust. Cargo rust-port/i18n z rundy 4 (6 passed) pozostaje ważne, bo runda 5 zmieniła tylko plik testu node. PASS-WITH-NOTES.

ZNALEZIONE USTALENIA (nic nie poprawiałem):

1. Era w fallbackach liczbowych: podwójna etykieta i błędny opis w raporcie (nit, nieosiągalne przy 3 epokach; w zakresie R4).
   - src-tauri/frontend-v2/src/ui/cityPanel/k04b-stock.ts:94 i :97. Klucz k04b-stock-epoka został zmieniony na EN „Era:” (locales/en/ui-city.ftl:252). Fallback na :94 daje „Era: 3”, a :97 składa „Era: Era: 3”. Raport 26-operator-r5.md §2b pisze, że k04b-stock.ts:94 daje „Era 3” bez dwukropka. To jest nieprawda.
   - src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:91 i :336: to samo, „Era: Era: 4” (raport zauważa tylko „Era: 4” z :91).
   - src-tauri/frontend-v2/src/ui/cityPanel/k05b-karty.ts:176 przez fallback k01a-fundament.ts:726: „Era: era 4”.
   - Nieosiągalne w danych: EPOCH_LABEL ma epoki 1–3 (k01a-fundament.ts:721), a gra ma 3 epoki (gra/src/game/era-gate-ui.ts:24 at 07d2fbd72).
   - Oczekiwana poprawka: (a) poprawić komentarz w src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs:256 („The EN labels of these keys are not changed by this round” jest mylące, bo k04b-stock-epoka i bar-epoka zmieniły EN w tym temacie) oraz opis w raporcie; (b) opcjonalnie fallbacki w k04b-stock.ts:94 i buildingAdapter.ts:91 przełączyć na klucz bez dwukropka (k01a-fundament-epoka „Era”), wtedy numeryczne formy wrócą do „Era 4”. Bez (b) to pozostaje znany, nieosiągalny przypadek.

2. Numer linii w cytacie webu (nit).
   - src-tauri/frontend-v2/tools/repin-ui3-manifest.json:6787 (pole reason, odmiana_liczby_klucz dla empireOverlayHud.ts): „gra/src/ui/empireOverlayHud.ts:98 (9b019a7d8)”. W 9b019a7d8 linia to :97 (`c.borderRadius + ' hex</td></tr>'`). Oczekiwana poprawka: :98 → :97.

UWAGI (poza tematem, bez wpływu na werdykt):
- Te same „N hex” bez odmiany pozostają poza wymienionymi miejscami T2: src/ui/unitInfoCard.ts:299, src/ui/entityCards/unitAdapter.ts:186–199, src/ui/empireDetailPanel.ts (web 9b019a7d8:4208). Dispatch wymienia tylko k05b-jednostki.ts:130–134 i empireOverlayHud.ts:98, więc nie są wadą tego tematu. Orkiestrator decyduje o osobnym temacie.
- Decyzje działu z dopisku 2026-12-30 (technologyAdapter.ts, k05b-karty toLowerCase, bar-epoka „Era:”) potwierdzone: web cityPanel.ts:7305 at 07d2fbd72 składa „Epoka ${…}.toLowerCase()”.
- ng-sum-easy z domK4 false: udokumentowane w polu reason; w summary-wierszu harness nie porównuje tej wartości. Wartość „Łatwy” jest celowo różna od webu „Latwy”, zgodnie z decyzją właściciela o diakrytykach (R2).

Usunięte po ocenie: worktree eval-N-RESZTKI-PO-46-20261225-r5 (git worktree remove) oraz tymczasowe kopie webu w scratchpadzie. Nie powstał katalog CARGO_TARGET_DIR (cargo nie uruchamiano).

RUNDY: 5/5 (ostatnia runda; werdykt PASS-WITH-NOTES, więc limit nie jest przekroczony). Ustalenia 1–2 są nieblokujące i mogą wejść do Obrony lub do FC jako nota.
NASTĘPNY KROK: Final Control na 4c4e7f790c z uwzględnieniem ustaleń 1–2 (korekta komentarza i raportu, cytatu w manifeście). Następnie integracja orkiestratora. Pełną bramkę --pelne (jedno polecenie, base e5fad4d3f) uruchomić w CI lub osobno przed integracją.
DEPLOY/PUSH: NIE WYKONANO
