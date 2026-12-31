# 27-evaluator-r5 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: zmiana każdego pliku czytanego przez kroki frontend-v2.yml uruchamia ten workflow, a test to pilnuje (ocena rundy 5, commit 52e23a46f, gałąź claude-wip/d5-frontend-sciezki).
ZMIANY/COMMIT: Evaluator niczego nie zmienił ani nie commitował. Oceniany commit 52e23a46f (raport operatora r5) na 7399448b1 (kod r5). Zakres tematu względem 8f365db53 (wip scalony w dddb61c1b, zgodnie z dopiskiem r4): .github/workflows/frontend-v2.yml, src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs, check-frontend-ci-paths.probe.mjs, check-frontend-ci-paths.test.mjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, raporty runs/. Wszystko w allowliście poza jednym komentarzem w workflow (ustalenie 3). Literalny diff względem bazy 290eb9f (949 plików) jest zdominowany przez scalony wip i nie jest zakresem tematu.
TESTY (świeży worktree eval-…-r5 na 52e23a46f, npm ci w src-tauri/frontend-v2):
- Krok „Testy” z probe (find src tools, node --test, 78 plików): tests 714, pass 713, fail 0, skipped 1, rc 0 (2 min 04 s).
- Strażnik na logu tego kroku: repo files read outside frontend-v2: 84; not covered by paths: 0; ok.
- Kroki npm run check, harness:i18n, typecheck:harness, harness:i18n:mutate, typecheck z probe: rc 0 wszystkie. Strażnik na logu: 207 odczytów poza frontend-v2, 0 niepokrytych.
- strace -f (openat/statx/access, tylko udane wywołania) tych pięciu kroków: 109 istniejących plików repo poza frontend-v2, wszystkie pokryte przez paths (w tym src-tauri/src/gpu3d/*.rs z cpSync w mutate-i18n-panels.mjs:315). Odczyty nie z node objęte pomiarem dla tych kroków: zero niepokrytych.
- Mutacje na realnym workflow (kopia, przywrócona, cmp OK): (a) usunięcie src-tauri/src/gpu3d/** z obu sekcji → rc 1, 17 niepokrytych testdata z nazwą testu i gotową linią; (b) usunięcie .github/workflows/** tylko z push → rc 1, „paths of push and pull_request differ” plus 12 niepokrytych; (c) pusty log → rc 1 („no reads outside frontend-v2 recorded”); (d) brak logu → rc 1.
- Mutacja F2 (test src/zz-eval-mutation.test.mjs, usunięty po pomiarze): ścieżka budowana ze zmiennych, odczyt docs/decyzje/R-PROC-AUTOBOT.md spoza paths → rc 1 z komunikatem „read outside paths: docs/decyzje/R-PROC-AUTOBOT.md (read by src/zz-eval-mutation.test.mjs); add to paths … "docs/decyzje/R-PROC-AUTOBOT.md"”. Ścieżka budowana ze zmiennej wewnątrz frontend-v2 → bez wpisu, zielono.
- Import ESM (.mjs i .json z gra/) spoza frontend-v2 trafia do logu na Node 22.24 (zmierzone); sprawdzone przez zz-esm-helper.mjs (usunięty).
- Testy strażnika: node --test tools/check-frontend-ci-paths.test.mjs → 11/11. node --test tools/bramki-przed-push.test.mjs → 46/46.
- actionlint .github/workflows/frontend-v2.yml rc 0; node tools/cargo-locked-check.mjs rc 0 (naruszeń 0); git diff --check 8f365db53 52e23a46f rc 0; tools/i18n/check-new-code-en.mjs --base 8f365db53 --head 52e23a46f: 0 trafień na 391 dodanych liniach.
- Niezależny licznik uruchomień na ostatnich 100 commitach first-parent (diff c^ c, globy ze strażnika): tip 2e7a11f60: przed 21, po 34 (+13: 9 tylko .github/workflows/**, 2 tylko gpu3d, 2 mieszane). Tip c6906a4c3: przed 23, po 36. Zgodne z 26-operator-r5/22-operator-r4.
- Stabilność test/main.mapState.test.mjs (flake z r4): 6 przebiegów z probe i 6 bez probe, każdy 0 fail. Nie odtworzono.
- Nie wykonano: harness:mapa-duza i harness:newgame (Chromium, brak w tym pomiarze), F6 (przebieg CI po pushu).
- Sprzątanie: worktree eval-…-r5 usunięty na końcu oceny.

ODPOWIEDŹ NA KRYTERIA (dispatch 00-dispatch.md, dopisek r4):
- F1 PASS. paths push i pull_request identyczne (15 wpisów); wszystkie odczyty z pomiaru pokryte; katalogi: gpu3d/**, .github/workflows/**, locales/**, rust-port/engine/data/**, gra/** (uzasadnione w komentarzu; w pomiarze tylko gra/data/ui-params.json). Liczba uruchomień: patrz TESTY.
- F2 PASS (wariant runtime z dopisku r4). Strażnik czerwieni się przy odczycie spoza paths w czasie działania; komunikat zawiera plik, skrypt główny i linię do paths.
- F3 PASS. Mutacje (a), (b), (c), (d) oraz odczyt nowego pliku spoza paths w teście: czerwień. Push=PR: czerwień.
- F4 PASS. Strażnik działa w istniejącym kroku „Testy frontend-v2” (find src tools) i jako ostatni krok job-a; nie pobiera dodatkowych rzeczy. Pliki strażnika leżą w src-tauri/frontend-v2/** (w paths), workflow w .github/workflows/**.
- F5 PASS. Mapa bramek: gate frontend-ci-sciezki-testy (szybki, bez npm ci) wybierany dla każdego globu z paths i dla samego workflow (test 46/46). Rozbieżność „--dynamic” opisana w mapie.
- F6 NIE WYKONANO (brak pushu, zgodnie z dispatchem). Nie jest powodem DECISION_REQUIRED.
- Pkt 1 dopisku: skaner statyczny, plik wyjątków i testy usunięte. Sonda + strażnik + test: 319 linii (119 + 42 + 158) wobec celu „rząd 250”. Cel, nie kryterium binarne; zostawiam orkiestratorowi (zgodnie z 26-operator-r5 N4).
- Pkt 2 dopisku: częściowo. Sonda obejmuje wszystkie kroki node jednym logiem, porównanie w ostatnim kroku z if: always(). Odczyty nie z node: strace wykonano dla kroków testy (r4) oraz dla pięciu kroków bez Chromium (ta ocena, zero niepokrytych). Kroki Chromium nie były strace'owane (ustalenie 2).
- Pkt 3 dopisku: PASS. Komunikat: plik, skrypt, gotowa linia do paths (zweryfikowane w mutacjach).
- Pkt 4 dopisku: PASS. paths z pomiaru; katalogi; liczby 21→34 i 23→36 potwierdzone niezależnie.
- Pkt 5 dopisku: PASS (F3 oraz odporność: ścieżka ze zmiennej wewnątrz frontend-v2 nie wymaga wpisu).
- Pkt 6 dopisku: PASS. Mapa i jej test zgodne z paths; env w krokach dozwolony przez dopisek.
- Pkt 7 dopisku: PASS według 22-operator-r4 (3+3 naprzemiennie, CPU +2,0%, w szumie). Nie mierzyłem ponownie.

USTALENIA (plik:linia, oczekiwana poprawka):
1. dyspozycje/autobot/runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/26-operator-r5.md:59 — zdanie „Pełny strace nie był powtarzany w r5 (zmierzone 3 z 9 kroków w r4)” jest sprzeczne z 22-operator-r4.md:45 i :100 („jeden krok (testy)”; „kroki harness nie”). Poprawka: zamienić na „w r4 strace objął jeden krok (testy)”. Ta sama korekta w BLOKADACH r4 nie jest potrzebna.
2. .github/workflows/frontend-v2.yml:4-5 (nagłówek paths) i src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe.mjs:4 — nagłówek obiecuje „every repository file … that a step … reads (measured by the read probe)”, a probe nie widzi: procesów potomnych (esbuild w harness:i18n/harness:* czyta rust-port/engine/data JSON przez bundling, Chromium), async fs, copyFileSync, realpathSync, opendirSync, readlinkSync (probe.mjs:24 łata tylko existsSync, statSync, lstatSync, accessSync, readFileSync, openSync, readdirSync). cpSync jest widziany pośrednio (zmierzone: katalog docs/ w logu), więc nie trzeba go dopisywać. Kroki Chromium (harness:mapa-duza, harness:newgame) nie są zmierzone. Poprawka: w nagłówku workflow dopisać jawne ograniczenie (kroki przeglądarkowe i procesy nie-node niezmierzone; pokrycie dla nich ze statycznego przeglądu i strace pięciu kroków), a w probe.mjs:4 dopisać copyFileSync/realpathSync/opendirSync/readlinkSync do listy niełatanych. Kod nie wymaga zmiany, o ile nie ma tych wywołań w kroku (obecnie nie ma poza node_modules).
3. .github/workflows/frontend-v2.yml:93 (w bazie 8f365db53) — usunięto komentarz „# Bramki statyczne: import-guard, kopie pinow, manifesty repin i wyjatki r4 (wymagaja pinow z kroku wyzej).” przed krokiem „Bramki statyczne (npm run check)” (linia 127 w 52e23a46f). To zmiana poza allowlistą tematu (paths i krok nowego testu). Poprawka: przywrócić komentarz przed linią 127. Zmiana komentarza PIX (linie ok. 186–187) jest dopuszczalna jako korekta opisu.
4. Cel rozmiaru (dopisek r4, pkt 1): 319 linii wobec celu 250. Nie jest kryterium binarnym; bez poprawki w tej rundzie, do decyzji orkiestratora lub Final Control (zgodnie z 26-operator-r5 N4).
5. (ryzyko poza zakresem, nie wada tego diffu) src/main.mapState.test.mjs:554 — flake z r4 (2 z 6 przebiegów z probe pod obciążeniem). W r5 0 z 8; mój pomiar 0 z 6 z probe i 0 z 6 bez probe. Niepotwierdzona korelacja z probe. Decyzja Final Control: osobny temat albo akceptacja z notą.
6. (proces, poza repo) Pliki /tc.out i /tmp/x utworzone przez pomyłkę operatora w r5 (BLOKADA 6) nadal istnieją (19:16). Do usunięcia przez właściciela. Nie są w repo.
7. (nit) Krok końcowy .github/workflows/frontend-v2.yml (Check the reads…) przy braku logu zgłasza „the probe steps did not run”. Gdy przyczyną jest wcześniejszy błąd (np. npm ci), komunikat jest mylący. Opcjonalnie doprecyzować treść. Wynik (czerwony) poprawny.
8. (informacja, bez działania) Proces strażnika w kroku końcowym sam wpisuje odczyty do logu, który sprawdza (np. dyspozycje/… przy ręcznym uruchomieniu z probe). Wynik nie jest zafałszowany, bo treść logu jest czytana przed sprawdzeniem.

BLOKADY:
- F6 (przebieg CI po pushu): NIE WYKONANO (brak pushu, zgodnie z dispatchem).
- Atrybucja trailerów: commity mają Co-Authored-By: Claude Haiku 5.5 zgodnie z atrybucją systemową, a nie Claude <noreply@anthropic.com> z dispatchu. Decyzja Final Control (już zgłoszona przez operatora).
- Harness Chromium (harness:mapa-duza, harness:newgame) niezmierzony w tej ocenie.

RUNDY: 5/5. Ocena r5 bez FAIL. Według dispatchu po rundzie 5 bez PASS wynik to LIMIT-5-EXCEEDED. Status PASS-WITH-NOTES, bo wszystkie kryteria binarne F1–F5 są spełnione i zmierzone niezależnie; ustalenia 1–3 to korekty dokumentu i jednego komentarza, z defenseNeeded=true, do wykonania przez Obronę lub przed FC, zależnie od decyzji orkiestratora co do limitu rund.

NASTĘPNY KROK: Obrona (korekty 1–3, ewentualnie 7) na tej samej gałęzi, bez zmiany logiki strażnika; potem Final Control. Decyzje dla Final Control: ustalenie 4 (rozmiar), ustalenie 5 (flake), BLOKADA atrybucji.

DEPLOY/PUSH: NIE WYKONANO
