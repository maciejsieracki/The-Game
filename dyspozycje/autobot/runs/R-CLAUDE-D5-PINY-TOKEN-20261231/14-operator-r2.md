STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PINY-TOKEN-20261231
GOAL: Poz. 162: pobranie pinów z origin obsługuje token z env w CI, bez wycieku tokenu do procesów potomnych, logów, argumentów i .git/config. Runda 2: naprawa ustaleń Final Control 1-3 z rundy 1.
ZMIANY/COMMIT: cf858d7e56 (gałąź claude-wip/d5-piny, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-piny), commit tylko konkretnych plików (bez git add -A):
- tools/fixtures-repro.mjs: nowy helper withoutPinToken(base); generatorEnv korzysta z niego; spawn git archive (ok. l.397) i npm install (ok. l.421) dostają env bez tokenu.
- tools/fixtures-generatory.mjs: runGenerator (l.342, źródło ustalenia 1) dostaje env bez tokenu; npm pack (l.310) i tar (l.315) też (ustalenie 2).
- tools/fixtures-generatory.test.mjs: nowy test „CI generator child process gets no pin token…” (generator w kopii drzewa zgłasza wartość tokenu i kończy się błędem; oczekiwane token=undefined).
- tools/fixtures-repro.test.mjs: test withoutPinToken (kopia bez tokenu, środowisko rodzica nietknięte).
- .github/workflows/tools-testy.yml: komentarz l.248-249 opisuje teraz wszystkie procesy potomne (generatory, npm, tar, git archive), a nie tylko generatory.
Poza zakresem (ocenione): resolvePin (fixtures-repro.mjs ok. l.332) uruchamia web-pins.sh sha; podkomenda sha tylko czyta lokalny plik, nie robi fetcha, więc token nie jest potrzebny i env nie zmieniono. pinFetchEnv (fetch pinów) zostaje jedynym miejscem, które widzi token.
Ustalenie 3 (informacyjne): 10-operator-r1.md i 11-evaluator-r1.md nadal nieśledzone (nie dodano ich do commita, bo nie są częścią tej poprawki). Wpis Operatora o permissions jest błędny w sensie tematu: w .github/workflows/tools-testy.yml l.43-44 jest `permissions: contents: read`, co potwierdzono. Zarzut 2 z rundy 1 (asercje tokenu w ścieżce sukcesu) pozostaje zrobiony w ba1d5e3e28; test publiczny bez tokenu bez zmian (K1).
TESTY (wykonane w worktree, node v22.24.0):
- node --test tools/fixtures-repro.test.mjs: 26/26 pass.
- node --test tools/fixtures-generatory.test.mjs: 19/19 pass (w tym nowy test CI).
- Mutacja: usunięto env: withoutPinToken z runGenerator, nowy test czerwony („generator failed: token=tok-ci-7c2”); przywrócono z kopii, diff potwierdzony.
- node --test tools/ci-persist-credentials.test.mjs tools/check-web-pins-ci.test.mjs: 20/20 pass.
- node --test tools/bramki-przed-push.test.mjs: 69/69 pass.
- actionlint .github/workflows/tools-testy.yml: exit 0.
- git diff --check (HEAD): exit 0.
- node tools/i18n/check-new-code-en.mjs --base ba1d5e3e28: 0 trafień, 0 ostrzeżeń (bez --base skrypt kończy się błędem o brakującej bazie; uruchomiono z bazą rundy 1).
- Cargo: nie uruchamiano (zmiany tylko w tools/ i workflow; brak zmian Rust). Brak CARGO_TARGET_DIR do usunięcia. Natywnej aplikacji Tauri nie uruchamiano. gra/ nie zmieniano.
BLOKADY: brak technicznych. Nie wykonano pełnego workflow CI (zakaz rerunów przez agentów); bramki lokalne jak wyżej.
RUNDY: 2/10 (werdykt: naprawa po FC r1; Final Control r2 do wydania)
NASTĘPNY KROK: Evaluator r2 weryfikuje cf858d7e56 (K1-K5, mutacja, pkt 1-3 ustaleń); potem Final Control r2. Integracja i READY_FOR_DEPLOY dopiero po Final Control.
DEPLOY/PUSH: NIE WYKONANO
