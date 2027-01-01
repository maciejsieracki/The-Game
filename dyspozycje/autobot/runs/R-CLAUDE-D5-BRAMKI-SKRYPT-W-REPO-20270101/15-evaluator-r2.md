STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-W-REPO-20270101
GOAL: Poz. 209: jeden skrypt w repo uruchamiający lokalnie bramki CI, z opisem w README narzędzi (ocena Evaluatora, runda 2, commit 269ebbb3a872bf93635dd58dfa6c86aecdf23234).
ZMIANY/COMMIT: 269ebbb3a8 (claude-wip/d5-bsr) względem bazy 06de08b323: 4 pliki (00-dispatch.md, tools/README.md, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs). Allowlista tools/** i katalog runu zachowane; gra/ nietknięte; git diff --check czysty. Zmiana rundy 2 (względem 997b5a8fcb): tylko tools/README.md (1 wiersz).
TESTY:
- Świeży worktree --detach 269ebbb3a8, usunięty po ocenie.
- Każdy plik tools/**/*.test.mjs osobno, jak bramka tools-testy-wszystkie (find + node --test + guard 0 testów / nazwany po pliku): 27/27 plików OK, suma 932 testów (806 w plikach najwyższego poziomu + 126 w tools/i18n). Zgodne z liczbą w README:63. Czas real 63,6 s (user 36,8 s).
- node --test tools/bramki-przed-push.test.mjs: 88/88. Negatywna kontrola K2 (tools-testy.yml z dopisanym krokiem node --test tools/nowy-krok.test.mjs) przechodzi; guard k2Problems jest jedynym miejscem reguły, więc osłabienie guardu czerwieni kontrolę.
- node --test tools/bramki-przed-push.mjs --wszystkie --bez-dlugich --base 06de08b323: WYNIK NIEPELNY (frontend-v2-* i testdata-gen-testy NIE SPRAWDZONO z powodu braku src-tauri/frontend-v2/node_modules; nie dotyczą zmienionych plików). Wszystkie pozostałe zebrane bramki ZIELONE, w tym i18n-kod-en (0 trafień, 59,3 s), git-diff-check, bramki-testy, bramki-dlugie-testy, actionlint, shellcheck-sledzone, cargo-locked, clean-test-binaries-testy. Długie bramki (tools-testy-wszystkie, web-compare-lokalnie, gpu3d-lokalnie, bridge-contract-cjs, silnik clippy/testy, client/view-model/renderer/i18n/src-tauri clippy) POMINIĘTE przez --bez-dlugich; tools-testy-wszystkie uruchomiono osobno (powyżej). Cargo nie uruchamiano poza bridge-contract-engine (251 s, ZIELONA), CARGO_TARGET_DIR nie pozostawił katalogu.
- Liczby w tabeli tools/README.md (kolumny „Bramki lokalne”/„Rozbieżności”) zgodne z mapą dla wszystkich 14 workflowów (policzone z workflowy.lokalne i workflowy.rozbieznosci).
- Ustalenia rundy 1 (Final Control) sprawdzone w kodzie: 1. k2Problems wspólna funkcja, test i kontrola negatywna ją wywołują; 2. plik bez testów jest odrzucany w bramce (warunek tests=0 / ok 1 - plik); 3. krok root clean-test-binaries opisany w tylkoCI i w tabeli README; 4. README podaje zakres czasu pod obciążeniem.
BLOKADY: brak blokad w zakresie tematu. Poza zakresem: frontend-v2-* i testdata-gen-testy wymagają npm ci w src-tauri/frontend-v2 (nie wykonywano, zgodnie z zakazem ciężkich bramek; diff ich nie dotyka).
RUNDY: 2/10 (poprzednia runda: 1, werdykt PASS-WITH-NOTES, ustalenia przyjęte w 997b5a8fcb/269ebbb3a8).

USTALENIA (defenseNeeded=true):
1. tools/README.md:68 — pozycja „`node --test tools/*.test.mjs` — wszystkie testy narzędzi” jest nieprawdziwa: glob powłoki bez `**` nie schodzi do tools/i18n/, więc pomija check-new-code-en.test.mjs (126 testów; łącznie 806 zamiast 932). Sam README (linia 63) i gate tools-testy-wszystkie (find -type f rekurencyjnie) podają 932/27. Oczekiwana poprawka: zmienić komendę na `find tools -name '*.test.mjs' -print0 | xargs -0 -n1 node --test` albo wprost `node --test tools/*.test.mjs tools/i18n/*.test.mjs` i podać 932 testy w 27 plikach (zgodnie z linią 63); alternatywnie napisać „bez tools/i18n/ — pełny zestaw to bramka tools-testy-wszystkie”.
NASTĘPNY KROK: Obrona r2 poprawia tools/README.md:68 (jedna linia, allowlista tools/**); Evaluator r3 lub Final Control r2 ponownie zmierzy glob i bramkę. Kod skryptu i mapy nie wymagają zmian.
DEPLOY/PUSH: NIE WYKONANO

Uwaga (nota, bez zmiany wymaganej): tools/README.md:61 „Stan na 2027-01-01 (wygenerowany z mapy…)” — nie istnieje skrypt generujący tabelę; testy nie pilnują jej zgodności z mapą. Dopuszczalne jako opis stanu; można zmienić na „zgodny z mapą na dzień” lub dodać test.
