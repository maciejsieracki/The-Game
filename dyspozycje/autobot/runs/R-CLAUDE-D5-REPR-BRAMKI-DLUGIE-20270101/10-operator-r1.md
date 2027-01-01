STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REPR-BRAMKI-DLUGIE-20270101
GOAL: Usunąć czerwień `node --test tools/bramki-dlugie.test.mjs` ("no long frontend group", D5-165) bez osłabiania testu i bez zmiany progów; wszystkie tools/*.test.mjs i tools/i18n/*.test.mjs zielone; actionlint 0; git diff --check czysto; bramka języka 0 trafień.
ZMIANY/COMMIT: brak zmian kodu ani mapy. Jedyny zapis: ten raport (dyspozycje/autobot/runs/R-CLAUDE-D5-REPR-BRAMKI-DLUGIE-20270101/10-operator-r1.md). Baza 776679320ada980a54be693c22d055d74eb9a7d7, HEAD claude-wip/d5-rpfx = 784b10a8e2 (dispatch). Worktree tematu nieusunięty. Cargo nie był uruchamiany (CARGO_TARGET_DIR nie utworzony, nic do usunięcia).
TESTY:
- K1 odtworzenie czerwieni (PRZED): `node --test tools/bramki-dlugie.test.mjs` -> pass 10, fail 1. Test 11 "repository: the real map has long gates for client and bridge, frontend-* gates are all quick, and --lista exits 0", plik tools/bramki-dlugie.test.mjs:139 (`assert.equal(names.some((n) => n.startsWith('frontend-')), false, 'no long frontend group')`), komunikat "no long frontend group / true !== false".
- Przyczyna (udokumentowana, nie zgadywana): w tools/bramki-przed-push.map.json:266-275 gate `frontend-v2-harnesy-repin` ma `"szybka": false` (narzedzia node, git, bash; wymagaObiektowGit obu pinów; Chromium/Playwright). Dodany commitem 4935268274 ("D5 repin: wpięcie zielonych harnesów UI-2/UI-3 w CI i bramkę lokalną", 2027-01-01), po commitach D5-165 (0702d29124, 7fa876d8b8). Wybrano tam świadomie szybka:false (pomiar ok. 2,6 min, wymaga Chromium), a raport tamtego tematu (R-CLAUDE-D5-HARNESS-REPIN-CI-RESZTA-20270101/10-operator-r1.md pkt 3, 11-evaluator-r1.md) zaakceptował to jako długą bramkę.
- Historia D5-165: 7fa876d8b8 ustawił szybka:true tylko dla `frontend-v2-testy-node` (cel: zmiana frontendu uruchamia testy node domyślnie). 0702d29124 dopisał test mapy "no long frontend group" z założeniem, że wszystkie gates o prefiksie frontend-* są szybkie — w tamtym stanie prawdziwe, bo repin jeszcze nie istniał. Test zakłada więc więcej, niż D5-165 faktycznie wymagał.
- Sprawdzone warunki: test tools/bramki-przed-push.test.mjs "D5-165: ..." (linie 1051-1071) wymaga tylko, żeby frontend-v2-szybkie i frontend-v2-testy-node były szybkie; nie wymaga szybkości repin. Stąd konflikt między dwiema zaakceptowanymi decyzjami, a nie błąd kodu.
- Dwie drogi naprawy, obie zamknięte dispatchem:
  (a) szybka:true dla frontend-v2-harnesy-repin: przechodzi test, ale domyślna bramka szybka zaczyna uruchamiać ok. 2,6 min harnesów Chromium przy każdej zmianie frontendu i wymaga Chromium lokalnie (brak = NIE SPRAWDZONO w szybkiej bramce). To zmiana klasyfikacji/progu, nie naprawa defektu.
  (b) zawężenie asercji testu do frontend-v2-szybkie / frontend-v2-newgame-rust-path / frontend-v2-testy-node: to osłabienie testu, zakazane w K2.
  Żadna z tych dróg nie jest zgodna z K2 bez decyzji właściciela, więc nie wprowadzono żadnej z nich.
- Pozostałe testy (PRZED, zmiany zero): 27 plików tools/*.test.mjs i tools/i18n/*.test.mjs uruchomionych osobno; 26 z fail 0, jedyny fail to bramki-dlugie.test.mjs (pkt wyżej). Wyniki: /tmp/claude-0/s/978716030049/scratchpad/rpfx-tests-przed.txt
- actionlint: rc 0 (/usr/local/bin/actionlint -no-color).
- git diff --check 776679320a..HEAD: rc 0.
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --mode error --base 776679320a... --push`: 0 trafień, 0 dodanych linii w zakresie, rc 0.
- `node tools/bramki-dlugie.mjs --lista`: rc 0.
- PO: brak zmian kodu, więc pomiar PO = PRZED; nie uruchamiano pełnych harnessów repin (zgodnie z dispatchem).
BLOKADY: brak możliwości zamknięcia K1-K3 bez decyzji właściciela co do klasyfikacji frontend-v2-harnesy-repin (szybka vs długa). Decyzja nie wynika z webu: gra/ nie zawiera tych bramek (sprawa procesu CI, nie gry); zgodnie z dispatchem to sprawa spoza gry / zmiana progu.
RUNDY: 1/10. Werdykt: DECISION_REQUIRED (nie FAIL): defekt jest konfliktem dwóch zaakceptowanych decyzji, nie błędem wykonania.
NASTĘPNY KROK: Właściciel wybiera jedną z dróg:
  1. szybka:true dla frontend-v2-harnesy-repin (wymaga akceptacji kosztu ok. 2,6 min w domyślnej bramce szybkiej i Chromium lokalnie); po decyzji Operator zmienia wyłącznie map.json i sprawdza K2-K3;
  2. zmiana testu na nazwane gates D5-165 (to świadome osłabienie asercji, wymaga wyraźnej zgody; nie jest zwykłą naprawą);
  3. inny wariant wskazany przez właściciela.
  Po wyborze: Operator -> Evaluator -> Final Control z tym samym ID; integracja dopiero po Final Control.
DEPLOY/PUSH: NIE WYKONANO
