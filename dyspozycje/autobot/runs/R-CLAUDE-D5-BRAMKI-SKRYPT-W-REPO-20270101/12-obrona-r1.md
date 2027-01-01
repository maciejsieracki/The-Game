STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-W-REPO-20270101
GOAL: Poz. 209: jeden skrypt w repo uruchamiający lokalnie bramki CI, z opisem w README narzędzi; K1 inwentarz bez dublowania, K2 pokrycie jobów CI z kontrolą negatywną, K3 testy zielone. Ta runda: usunięcie zarzutów Evaluatora 1-4 z 11-evaluator-r1.md.
ZMIANY/COMMIT: commit 997b5a8fcb (gałąź claude-wip/d5-bsr, parent 2f9a42d552). Allowlista zachowana: tools/README.md, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs. Bez zmian w gra/, .github/ i bez zmian progów. git diff --check czysto. Nie pushowano, nie mergowano, nie tworzono PR. Worktree tematu nie usunięty. Raporty 10 i 11 pozostają niezacommitowane (jak w rundzie 1).

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ — negatywna kontrola K2 używała lokalnej kopii logiki, nie produkcyjnego guardu. Naprawa: wydzielona funkcja `k2Problems(file, text, entry, gates)` (tools/bramki-przed-push.test.mjs:770). Jest jedynym miejscem reguły "polecenie CI bez bramki lokalnej albo odstępstwa" (plus brak powodu i odstępstwo bez dopasowania). Test K2 z linii 805-809 wywołuje ją dla każdego realnego workflow i wymaga `[]`. Kontrola negatywna (linie 868-875) wywołuje tę samą funkcję na tekście z dopisanym krokiem `node --test tools/nowy-krok.test.mjs` i wymaga problemu z tą ścieżką. Usunięta stara `uncoveredChecks`.
   Dowód mutacji: w kopii testu zastąpiono `if (!difference) {` przez `if (false) {` (osłabienie guardu). Wynik: `not ok 51 - K2 tools-testy (negative control)`, `# fail 1`. Plik przywrócony z kopii, `cmp` zgodny. Po poprawce: `node --test tools/bramki-przed-push.test.mjs`: 88/88 pass, 0 fail.

2. PRZYJMUJĘ — README twierdziło, że bramka robi to samo co krok CI; plik bez testów przechodził. Naprawa w kodzie (wariant preferowany przez Evaluatora): polecenie bramki `tools-testy-wszystkie` (tools/bramki-przed-push.map.json:11-16) dla każdego pliku zapisuje wynik `node --test`, liczy `# tests` i odrzuca plik, gdy `tests = 0` albo wynik zawiera `ok 1 - <plik>` (logika jak w tools-testy.yml:140-147). Liczniki pominiętych i todo oraz zgodność z indeksem git zostają tylko w CI, co mówi opis i komunikat bramki.
   Dowód: tymczasowy plik `tools/zz-bez-testow.test.mjs` z samym komentarzem → bramka: `FAIL (plik bez testow) tools/zz-bez-testow.test.mjs`, EXIT=1. Plik usunięty, `git status tools/` czyste poza trzema plikami allowlisty. Pełna bramka na realnym repo: EXIT=0 (wynik `UWAGA-BRAMKI: liczniki pominietych i todo oraz zgodnosc z indeksem git sprawdza tylko CI (tools-testy.yml)`). README (tools/README.md:67) opisuje teraz dokładnie: odrzuca plik bez testów; pominięte/todo i indeks git tylko CI.

3. PRZYJMUJĘ — krok `Test clean-test-binaries.sh (as root; a SKIP fails the step)` (.github/workflows/tools-testy.yml:170) nie był opisany. Naprawa: w wpisie `tools-testy.yml` mapy dopisano do `tylkoCI` (tools/bramki-przed-push.map.json:852) zdanie o kroku root: SKIP = czerwono, robi tylko CI; lokalna `clean-test-binaries-testy` uruchamia testy jako zwykły użytkownik, więc testy root są SKIP. W tools/README.md tabela (wiersz tools-testy.yml, linia 55) w kolumnie „Część tylko CI” ma teraz „testy clean-test-binaries.sh jako root, SKIP = czerwono”. Kolumna „Bramki lokalne” bez zmian (zgodna z mapą, `lokalne` = ["tools-testy-wszystkie"]; zmiana tej kolumny byłaby niezgodna z mapą, więc nie wprowadzono jej).

4. PRZYJMUJĘ (nota) — README tools/README.md:61-63: „ok. 45 s bez obciążenia hosta, a 62,6 s real pod obciążeniem (zależnie od obciążenia hosta; 806 testów w tools/)”. Liczba 806 zgodna z pomiarem Evaluatora (node --test tools/*.test.mjs: 806/806).

DODATKOWA ZMIANA (nie była zarzutem): wpis rozbieznosci `node --test "$file"` (map:849) doprecyzowany: lokalna bramka sprawdza plik bez testów, nie liczy pominiętych i todo (patrz tylkoCI).

TESTY (po commicie 997b5a8fcb, worktree tematu):
- node --test tools/bramki-przed-push.test.mjs: 88/88 pass, 0 fail, 0 skipped, 0 todo.
- node --test tools/bramki-dlugie.test.mjs: 11/11 pass.
- Mutacja guardu (negatywna kontrola): czerwona, 1 fail (szczegóły w p. 1).
- Mutacja pliku bez testów: czerwona, EXIT=1 (szczegóły w p. 2).
- Pełna bramka tools-testy-wszystkie na realnym repo (node, spawnSync polecenia z mapy): EXIT=0, bez czerwonych plików.
- node tools/i18n/check-new-code-en.mjs --base 06de08b323 --head HEAD: 0 trafień, 50 dodanych linii w zakresie w 1 pliku, mode=error (po commicie).
- git diff --check: czysto (przed commitem i HEAD~1..HEAD).
- Nie uruchamiano cargo, npm ci, builda gra/ ani natywnej aplikacji Tauri (zmiany tylko w tools/). Nie użyto CARGO_TARGET_DIR (brak kompilacji). Web tylko przez git show: nie użyto.

BLOKADY: brak blokad zewnętrznych.
UWAGA O TRAILERACH COMMITU: dispatch prosił o `Co-Authored-By: Claude <noreply@anthropic.com>`. Obowiązująca w sesji reguła atrybucji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i linii `Claude-Session`. Zastosowano regułę sesji, druga linia `Claude-Session` jest identyczna jak w dispatchu. Do decyzji orkiestratora, czy to akceptować.

RUNDY: 1/10 (obrona; runda 2 zostanie zaliczona po ponownej ocenie Evaluatora)
NASTĘPNY KROK: ponowna ocena Evaluatora (K2 guard, bramka tools-testy-wszystkie, README, mapa), potem Final Control, integracja przez orkiestratora. Bez push, merge i PR.
DEPLOY/PUSH: NIE WYKONANO
