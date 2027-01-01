STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231
GOAL: Poz. 196: pozostałe harnessy k04* (w tym k04b z poz. 170): stan, naprawa i wpięcie w CI albo nazwana przeszkoda.
ZMIANY/COMMIT: Stan zweryfikowany na c5a904f0a4030af5caa044f36e6524292d6fb905 (gałąź claude-wip/d5-k04r). Delta względem wip 042b459c79 (baza wip, przodek HEAD; merge-base = 042b459c79): 5 plików kodu i katalog runu, wszystko w allowlistcie:
  - .github/workflows/frontend-v2.yml (+1: krok run-logged.sh dom-k04b-units, linia 263)
  - src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (-1: wpis wyjątku run-k04b-units)
  - src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs (+2 wpisy dla run-k04b-units, REJESTR-RUST.md:4233 pozycja 4)
  - src-tauri/frontend-v2/tools/dom-harness/run-k04b-units.mjs (ROZNICA_ZALOZONA, applyOdstepstwa, martweWpisy)
  - src-tauri/frontend-v2/tools/dom-harness/mutate-k04b-units.mjs (3 mutanty celują w stockResourceText)
  - tools/bramki-przed-push.map.json (+1 krok w frontend-v2-harnesy-k; +1 wzorzec rozbieżności CI dla kroku)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231/ (katalog runu)
  Zmiany w gra/: 0. Zmiany w src-tauri/frontend-v2/src/: 0 (port 1:1, tekst portu nietknięty). Merge 339a068891 ma rodziców d395f358f8 (temat) i 042b459c79 (wip). git merge-tree HEAD z wip: czysto (exit 0).
  Uwaga o zakresie: git diff 4351c79dff..HEAD pokazuje 105 plików, ale większość to wcześniej scalone tematy D5 i D4 już obecne w wip 042b459c79 (m.in. rust-port/engine, ZADANIA-DZIALOW.md, REJESTR-RUST.md, workflows code-language/tools-testy). Względem wip delta tematu to powyższe 5 plików. Nie są to zmiany tego tematu.
TESTY: (wszystko na świeżym worktree detached c5a904f0a4, npm ci w src-tauri/frontend-v2, pin edb8fb56 przez git archive gra/src gra/data; worktree usunięty na końcu; brak cargo, bo temat nie dotyka Rust; brak natywnego Tauri)
  - Harnesy K-series przy pinie (exit): run-k03 0; run-k02-breakdown 0 (asercji=12 różnic=0); run-k02-units 0 (asercji=50 roznic=0); run-k04-units 0 (przypadkow=22 OK=21 ROZNICA=0 ROZNICA_ZALOZONA=1); run-k04-units-b2 0 (PRZYPADKI=17 OK=17); run-k04b-units 0 (PRZYPADKI=98 OK=97 ROZNICA=0 ROZNICA_ZALOZONA=1); run-k04c-units 0 (wektory=85 zielone=85); run-k04d-units 0 (wektory=81 zielone=81).
  - Wszystkie node --test tools/**/*.test.mjs i src-tauri/frontend-v2/tools/**/*.test.mjs: 63 plików, 63 z exit 0, 0 czerwonych (~219 s).
  - check-dom-harness-ci.test.mjs: pass 22, fail 0. check-dom-harness-ci.mjs: ok, 62 harnessów osiąganych z CI, 19 run-*.mjs poza CI z wpisem, exit 0.
  - bramki-przed-push.test.mjs: pass 83 (przy pełnym pliku mapy; z usuniętym nowym wzorcem rozbieżności: fail 1, test 46 „K2 ... documented difference”; patrz ustalenie 2).
  - src-tauri/frontend-v2: node src/i18n/i18n.test.mjs exit 0; npm run check exit 0 (verify-pin-copies, verify-repin-ui2/ui3-copies, verify-repin-r4-exclusions 2304 wyłączeń, verify-port-completeness bez_wpisu=0).
  - actionlint .github/workflows/*.yml: exit 0 (wszystkie pliki).
  - Mutacje mutate-k04b-units.mjs --pin-dir: MUTACJI=36 WYKRYTYCH=36 PRZEZYTYCH=0, exit 0 (w tym strip-label-raw-key, recruit-label-raw-key, btn-missing-raw-label na nowych celach).
  - Bramka języka check-new-code-en.mjs --mode error --base 042b459c79 --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*': 0 trafień, 0 ostrzeżeń, 46 linii objętych kontrolą w 4 plikach, allowed 2, exit 0.
  - Mutacja założenia ROZNICA_ZALOZONA: port „Epoka 9” zmieniony na „Epoka 8” → exit 1, ROZNICA=1 (zalozenie czerwieni), ROZNICA_ZALOZONA=0; po przywróceniu exit 0, ROZNICA_ZALOZONA=1.
  - Punkt odniesienia wip 042b459c79 (run-k04b-units, ten sam pin): exit 1, PRZYPADKI=98 OK=94 ROZNICA=4.
BLOKADY: brak. Nie wykonano: cargo i natywna aplikacja Tauri (poza zakresem, temat JS/CI). Nie wykonano: rerun CI na GitHub (zakaz tematu).
RUNDY: 4/10 (ten werdykt: runda 4). Zarzuty: brak (dispatch: „brak”; odpowiedzi: „brak (nie była potrzebna)”). Nic do rozstrzygnięcia przez NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

KRYTERIA KOŃCA (tabela, pomiar na c5a904f0a4):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 lista run-k04*: w CI czy poza | grep run-k04 w .github/workflows/frontend-v2.yml: run-k04-units (261), run-k04-units-b2 (262), run-k04b-units (263), run-k04c-units (309), run-k04d-units (310); wszystkie przez run-logged.sh | spełnione |
| K1 kod wyjścia przy pinie | tabela w TESTY: wszystkie 5 run-k04* exit 0 | spełnione |
| K1 przyczyna czerwieni plik:linia (stan startowy) | wip 042b459c79, run-k04b-units exit 1, ROZNICA=4: (a) PODGLĄD hak: pin gra/src/ui/cityPanel.ts:3711 vs port k04b-surowce.ts:100 (renderSurowce compact=false/true); (b) „Wymaga wpiecia onPurchaseBuilding” pin gra/src/ui/cityPanel.ts:6318 vs appendBuildActionButtons (k04b-queue.ts); (c) „Epoka Epoka 9” pin gra/src/ui/cityPanel.ts:6237-6240 vs port k04b-stock.ts:99 (Epoka 9) | spełnione |
| K2 błędy harnessu w tools naprawione | mutate-k04b-units.mjs:52 (stock strip-label) i linie recruit-label-raw-key, btn-missing-raw-label celują w stockResourceText (k04b-stock.ts:38, :104); 36/36 wykryte | spełnione |
| K2 różnice portu od weba tylko z rejestru / k-odstepstwa | 2 wpisy w k-odstepstwa.mjs (run-k04b-units) z komentarzem REJESTR-RUST.md:4233 pozycja 4; tekst portu nietknięty (0 zmian w src/); REJESTR-RUST.md nie zmieniony w delcie wip | spełnione |
| K2 epoka: bez cofania decyzji właściciela | ROZNICA_ZALOZONA z dokładnym porównaniem (pinCount=1, port!=pin, replace==v2), bez wpisu w rejestrze/k-odstepstwa (dopisek r3); mutacja założenia → czerwień | spełnione |
| K2 krok wpięty w CI z run-logged.sh | frontend-v2.yml:263 run-logged.sh dom-k04b-units; bramka frontend-v2-harnesy-k (bramki-przed-push.map.json) zawiera node tools/dom-harness/run-k04b-units.mjs --pin-dir | spełnione |
| K2 wpis wyjątku usunięty | dom-harness-ci-exceptions.json: wpis run-k04b-units usunięty (grep k04 w pliku: pusto); check-dom-harness-ci exit 0 | spełnione |
| K2 wpis rozbieżności CI dla kroku (nowy wzorzec w mapie) | patrz ustalenie 2 (wymagany przez test K2 bramki; nie jest wpisem wyjątku harnessu) | spełnione (z notą) |
| K3 tools/**/*.test.mjs zielone | 63/63 exit 0 | spełnione |
| K3 frontend-v2 testy zielone | i18n.test.mjs exit 0; npm run check exit 0 | spełnione |
| K3 check-dom-harness-ci zielony | exit 0; test pass 22 fail 0 | spełnione |
| K3 actionlint zielony | actionlint .github/workflows/*.yml exit 0 | spełnione |
| K3 mutacja czerwieni | mutate-k04b-units 36/36 WYKRYTE; plus mutacja założenia ROZNICA_ZALOZONA → exit 1 | spełnione |
| r2 run-k04b-units zielony, wpięty z run-logged.sh i bramką, wyjątek usunięty | exit 0, PRZYPADKI=98 OK=97 ROZNICA=0 ROZNICA_ZALOZONA=1; wiring i wyjątek jak wyżej | spełnione |
| r2 wpis w tools/i18n-web-divergence.json (reason poz. 100) | NIE wykonano w delcie (plik nietknięty). Dopisek r3 zastąpił to mechanizmem ROZNICA_ZALOZONA „bez wpisu w rejestrze ani w k-odstepstwa”. Zob. ustalenie 1 | spełnione wg r3 (nadpisane) |
| r3 ROZNICA_ZALOZONA wzorem run-k04-units, dokładne porównanie, mutacja czerwieni | kod run-k04b-units.mjs (checkZalozona); run-k04-units też ma ROZNICA_ZALOZONA=1; mutacja portu → exit 1 | spełnione |
| r3 mutate-k04b-units.mjs:52 poprawione | linia 52 (stock strip-label-raw-key) celuje w `stockResourceText(e.k, stockLabels)`, która istnieje w k04b-stock.ts:38 | spełnione |
| r4.1 merge --no-ff z wip, konflikt obu stron | merge 339a068891, rodzice d395f358f8 i 042b459c79; merge-tree czysty; map zawiera wzorce z obu stron (frontend-v2 JSON poprawny) | spełnione |
| r4.2 bramka języka 0 trafień | check-new-code-en exit 0, 0 hit(s) | spełnione |
| r4 tools testy, frontend-v2 testy, actionlint, merge-tree czyste | jak wyżej | spełnione |
| Gra/ nietknięte | git diff --name-only 042b459c79 HEAD | grep ^gra/ : 0 | spełnione |
| Brak push/PR/merge | nie wykonano przez Final Control; DEPLOY/PUSH: NIE WYKONANO | spełnione |
| Nie ma kryteriów niemierzalnych | — | — |

USTALENIA (brak wymaganej naprawy przed integracją):
1. Dopisek r2 żądał wpisu w tools/i18n-web-divergence.json (reason poz. 100). Plik nie został zmieniony. Dopisek r3 wprost zastąpił to mechanizmem ROZNICA_ZALOZONA „bez wpisu w rejestrze ani w k-odstepstwa” i jest późniejszy, więc to uznaję za zgodne z poleceniem. Nota dla integracji: rozbieżność epoki jest udokumentowana w komentarzu run-k04b-units.mjs (ZALOZONE), nie w rejestrze.
2. Nowy wpis w tools/bramki-przed-push.map.json (wzorzec „node tools/dom-harness/run-k04b-units.mjs --pin-dir”, powód: krok CI vs bash -c w bramce) jest dokładnie tym samym mechanizmem co wpisy dla run-k04-units, run-k04-units-b2, run-k04c/d. Bez niego test K2 bramki pada (sprawdzone: pass 83, fail 1, test 46). Dispatch mówi „wpisy wyjątków usunięte”; to odnosi się do wpisu w dom-harness-ci-exceptions.json (usunięty). Nie traktuję nowego wzorca jako naruszenia.
3. Dwa wpisy k-odstepstwa z r1 (PODGLĄD hak getResourceAccess; „Wymaga wpiecia onPurchaseBuilding”) zostają. Są oparte na pozycji 4 rejestru (REJESTR-RUST.md:4233, decyzja właściciela D5-41 → D5-44) i przechodzą martweWpisy. Zgodne z K2.
4. Poza zakresem tematu, nie blokuje: w wip są nadal pozostałości innych tematów (np. ZADANIA-DZIALOW.md, REJESTR-RUST.md) — już scalone, nie dotyczą tego werdyktu.

DO DECYZJI CZŁOWIEKA: brak.
NASTĘPNY KROK: integracja orkiestratora (gałąź claude-wip/d5-k04r, c5a904f0a4) po Final Control; READY_FOR_DEPLOY wystawia wyłącznie orkiestrator. Bez push, merge i PR przez tę rolę.
DEPLOY/PUSH: NIE WYKONANO
