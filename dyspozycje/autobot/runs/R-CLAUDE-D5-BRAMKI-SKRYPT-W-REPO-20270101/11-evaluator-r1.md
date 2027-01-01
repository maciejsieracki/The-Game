STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-W-REPO-20270101
GOAL: Poz. 209: jeden skrypt w repo uruchamiający lokalnie bramki CI, z opisem w README narzędzi; K1 inwentarz bez dublowania, K2 pokrycie jobów CI z kontrolą negatywną, K3 testy zielone.
ZMIANY/COMMIT: Oceniany commit 2f9a42d552 (gałąź claude-wip/d5-bsr, parent f2b1d45a04, baza 06de08b323). Diff względem bazy: tools/README.md (nowy), tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs oraz katalog runu (00-dispatch.md). Allowlista tools/** i katalog runu zachowana; gra/ i .github nietknięte. git diff --check: czysto. Nie commitowano niczego; worktree oceny usunięty.

TESTY (własny świeży worktree @2f9a42d552):
- node --test tools/*.test.mjs (tools/*.test.mjs): 806/806 pass, 0 fail, 0 skipped, 0 todo.
- node --test tools/bramki-przed-push.test.mjs: 88/88 pass.
- Test K2 tools-testy (negative control) i test K2 wrapper tools-testy: pass.
- Mutacja kontrolna: do kopii tools-testy.yml dopisano job z krokiem `node --test tools/nowy-krok.test.mjs`. Prawdziwy guard "K2: every cargo, node and actionlint check ... one of its local gates or a documented difference" (bramki-przed-push.test.mjs:766) czerwieni z komunikatem "tools-testy.yml: job nowy-krok runs ... no local gate of this workflow and no documented difference". Plik przywrócony z kopii, git status czyste.
- node tools/bramki-dlugie.mjs --bramka tools-testy-wszystkie: ZIELONA, EXIT 0 (real 1m2.6 s, user 35.4 s, sys 13.7 s; obciążenie hosta zmienne).
- node tools/i18n/check-new-code-en.mjs --base 06de08b323 --head 2f9a42d552: 0 trafień, 22 dodane linie w 1 pliku, mode=error. Polskie znaki tylko w tools/README.md (poza zakresem bramki).
- Cargo, npm ci, build gra/ i natywna aplikacja Tauri: nie uruchamiano (zmiany tylko w tools/). Web tylko przez git show: nie użyto.

KRYTERIA (ocena):
- K1 (inwentarz, bez dublowania): spełnione. Nie powstał nowy skrypt; luka w mapie (tools-testy.yml, krok "Run every tools test file" z lokalnie pustym polem lokalne) uzupełniona bramką tools-testy-wszystkie. Zgodne z raportem operatora.
- K2 (każdy job CI ma bramkę lub powód; test czerwieni przy nowym kroku bez odpowiednika): spełnione przez prawdziwy guard (bramki-przed-push.test.mjs:766), co potwierdziła mutacja. Zastrzeżenia w findings 1 i 3.
- K3 (node --test zielone; diff --check czysto; bramka języka 0 trafień): spełnione.
- Zgodność z raportem operatora (10-operator-r1.md): liczby testów (88/88, 806/806, 11/11), wynik bramki i bramki języka zgodne z moim pomiarem. Operator trafnie zapisał ograniczenie bramki (liczniki zerowych/pominiętych testów tylko w CI); w README sformułowanie to jest jednak przeciwstawione w finding 2.

BLOKADY: brak blokad zewnętrznych. Zastrzeżenia jakościowe poniżej.

RUNDY: 1/10
NASTĘPNY KROK: Obrona (poprawki findings 1-3 w tools/**, ten sam TEMAT i gałąź, bez zmian gra/ i .github), potem ponowna ocena Evaluatora, Final Control, integracja przez orchestratora. Bez push, merge i PR.
DEPLOY/PUSH: NIE WYKONANO

FINDINGS (numerowane, plik:linia, oczekiwana poprawka):
1. tools/bramki-przed-push.test.mjs:852-870 (test "K2 tools-testy (negative control)"): test używa lokalnej kopii logiki `uncoveredChecks`, a nie funkcji produkcyjnego guardu z linii 766-794. Gdyby ten guard został usunięty lub osłabiony, kontrola negatywna dalej byłaby zielona. Oczekiwana poprawka: wydzielić wspólną funkcję (np. `uncoveredChecks` używane zarówno przez test z linii 766, jak i przez kontrolę negatywną) albo w kontroli negatywnej wywołać bezpośrednio asercję z linii 766 na zmutowanym tekście workflowu.
2. tools/bramki-przed-push.map.json, wpis bramki "tools-testy-wszystkie" (ok. linii 11-15) oraz tools/README.md, sekcja "Testy tego katalogu" (pierwsza pozycja, ok. linii 67): README mówi, że bramka "robi to samo co krok CI". Nieprawda dla pustych plików: krok CI czerwieni plik z zerem testów ("Tools test file registers no tests"), a bramka go przepuszcza. Potwierdzone: tymczasowy plik z samym komentarzem w tools/ dał bramkę ZIELONĄ (EXIT 0), a node --test na nim pokazuje "# tests 1" (named-after-file), co CI liczy jako brak testów. Oczekiwana poprawka: w bramce sprawdzać co najmniej `# tests 0` i wynik "named after file" (jak w tools-testy.yml:~120-135), albo zmienić README na wprost: "bramka nie wykrywa plików bez testów; to robi tylko CI". Wariant z poprawką kodu preferowany.
3. .github/workflows/tools-testy.yml:170-184 (krok "Test clean-test-binaries.sh (as root; a SKIP fails the step)") nie jest ujęty we wpisie workflowy "tools-testy.yml" w mapie ani w tools/README.md (tabela, wiersz tools-testy.yml, kolumna "Część tylko CI" i tekst tylkoCI). Lokalny wpis clean-test-binaries-testy istnieje, ale uruchamia testy jako zwykły użytkownik, więc testy root są SKIP (mapa to zapisuje przy tej bramce). Oczekiwana poprawka: dopisać do tylkoCI w wpisie tools-testy.yml i w wierszu tabeli README, że krok root (SKIP = czerwono) robi tylko CI.
4. Nota (bez zmiany wymaganej): czas "ok. 45 s" w README (tools/README.md, sekcja tabeli i "Bramki dlugie") jest zgodny z pomiarem operatora z warunków bez obciążenia, ale pod obciążeniem mierzyłem 62,6 s real. Dopisać "zależnie od obciążenia hosta" albo podać zakres.
