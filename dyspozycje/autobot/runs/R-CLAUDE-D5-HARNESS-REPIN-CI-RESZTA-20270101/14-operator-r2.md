STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-RESZTA-20270101
GOAL: Poz. 127: wpiąć w CI zielone harnessy repin (ui2a, ui2e, ui2g na 86d510c; ui3a, ui3e na 9b019a7d) i naprawić defekt z rundy 1 (brak katalogu PNG) bez osłabiania asercji.
ZMIANY/COMMIT: commit f2ca86673b (gałąź claude-wip/d5-repr, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-repr); 3 pliki, allowlista: src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2g.mjs, src-tauri/frontend-v2/tools/dom-harness/run-repin-ui3e.mjs, tools/bramki-przed-push.map.json. Zmiany:
  - pkt 1: run-repin-ui2g.mjs:308 i run-repin-ui3e.mjs:263 — dodany mkdirSync(PNG_DIR, { recursive: true }) przed zapisem PNG (wzorzec jak run-repin-ui2e.mjs:270); import mkdirSync z node:fs. Asercje bez zmian.
  - pkt 2: tools/bramki-przed-push.map.json, bramka frontend-v2-harnesy-repin — dla ui2g i ui3e --png-dir to teraz "$png_root/run-repin-ui2g" i "$png_root/run-repin-ui3e" (png_root=$(mktemp -d), nieistniejący podkatalog, sprzątany w trap). Argv zgodny z CI. ui2e i ui3a bez zmian (już tworzą katalog).
  - Krok CI (.github/workflows/frontend-v2.yml) nie zmieniony; pkt 1 rozwiązany po stronie harnessu.
  - pkt 3: pomiar po poprawce z nieistniejącym --png-dir (pin 86d510c66 i 9b019a7d8, git archive gra/src gra/data): ui2g EXIT 0, 0 różnic, 9216 wektorów, DOM identyczny, 0 błędów strony; ui3e EXIT 0, 0 różnic, 507 wektorów, DOM identyczny, 0 błędów strony. Zgodne z oczekiwaniem z ustaleń Final Control.
  - Dowód defektu przed poprawką: ui3e z kopią oryginału i nieistniejącym --png-dir → EXIT 2, "BŁĄD harnessu: ENOENT ... repin_ui3e-web-1280x720.png" (kopia tymczasowa usunięta po pomiarze).
  - pkt 4 (check-frontend-ci-paths --dynamic z logu CI): NIE zmieniane. Lokalnie niemierzalne (wymaga logu READ_PROBE z CI). Do decyzji człowieka po pierwszym przebiegu CI.
  - pkt 5 (dowód zielonego CI po pushu): NIE zmieniane. Push zakazany w tym temacie. Do decyzji człowieka.
  - pkt 6 (PNG report-only): NIE zmieniane. Komentarz w .github/workflows/frontend-v2.yml (ok. linii 409-412) przypisuje decyzję właścicielowi. Do decyzji człowieka.
  - pkt 7 (czasy lokalne): odrzucony przez Final Control; bez zmian.
TESTY:
  - Bramka lokalna frontend-v2-harnesy-repin (polecenie z mapy, uruchomione z src-tauri/frontend-v2): EXIT 0. ui2a 0 różnic, 2292 wektorów; ui2e 0 różnic, 183 wektorów; ui2g 0 różnic, 9216 wektorów; ui3a 0 różnic, 360 kroków; ui3e 0 różnic, 507 wektorów. Czas: real 3m00s, user 15,1 s (na wspólnym 4-rdzeniowym hoście, inne tematy równolegle).
  - Czas pojedynczych harnessów (ui2g, ui3e, po poprawce): real ok. 24 s, user 1,9 s (ui2g) i 1,3 s (ui3e).
  - node --check obu zmienionych plików: OK.
  - node --test tools/i18n/check-new-code-en.test.mjs: 126 pass, 0 fail.
  - node --test check-dom-harness-ci.test.mjs + dom-harness-run-helpers.test.mjs: 29 pass, 0 fail.
  - node src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs: ok (72 harnessów osiągalnych z CI; 12 run-*.mjs poza CI z wpisem).
  - Bramka języka: node tools/i18n/check-new-code-en.mjs --mode error --base 95d9b530 --push: 0 trafień, 0 ostrzeżeń, 101 dodanych linii w 6 plikach.
  - actionlint: 0 błędów (plik workflow nie zmieniany, weryfikacja ogólna).
  - git diff --check: czysto.
  - Cargo nie był uruchamiany w tej rundzie; brak katalogu .target do usunięcia.
  - Natywna aplikacja Tauri nie była uruchamiana. gra/ nie zmieniana (web tylko przez git archive/show).
BLOKADY: brak blokad technicznych. Pkt 4, 5, 6 czekają na decyzję człowieka (wymaga pierwszego przebiegu CI i decyzji właściciela o PNG). Niniejsza runda nie wykonuje pushu, PR ani merge.
RUNDY: 2/10; poprzednie werdykty: Final Control r1 — naprawa pkt 1-3 i decyzje właściciela dla 4-6; pkt 7 odrzucony.
NASTĘPNY KROK: Evaluator r2 (sprawdzić commit f2ca86673b: diff trzech plików, ponowne pomiary ui2g/ui3e z nieistniejącym --png-dir, bramkę harnesy-repin), następnie Final Control r2.
DEPLOY/PUSH: NIE WYKONANO
