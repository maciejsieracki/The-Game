STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-BLOCK-PRE-CAPITAL-Q43B
GOAL: przed założeniem pierwszego miasta zapis niedostępny z komunikatem „Zapis niedostępny przed założeniem pierwszego miasta”; po stolicy bez zmian; wczytywanie nieblokowane (Q43 = B).
ZMIANY-COMMIT: oceniany kandydat 0384b1de4fe533e9bac7ed72e08574104247d4d3, baza 42992edde48ccf32da3065ebf4924cafa291371e (merge-base --is-ancestor: TAK, 1 commit). Allowlista (git diff --name-only): gra/src/main.ts, gra/tools/save-block-pre-capital-test.cjs, dyspozycje/analizy/ZAPIS-BLOKADA-PRZED-STOLICA-2026-11-28.md, dyspozycje/autobot/runs/R-WEB-SAVE-BLOCK-PRE-CAPITAL-Q43B/10-operator-claude.md -- wszystko w allowliście; brak zmian gra/data, WERSJE.md, testów osłabionych (żaden istniejący test nie zmieniony). Diff main.ts: wyłącznie predykat isSaveBlockedByFirstCity + notify + 5 bramek (menu openSaveGameDialog, gałąź onSave dialogu, persistSaveToSlot, doQuickSave, doRotatingAutosave); brak zmian logiki gry ani formatu zapisu.
TESTY (odtworzone przeze mnie, surowe wyjście):
  - tsc --noEmit: 0 błędów (po npm ci)
  - logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; ai-test 297 passed 0 failed
  - save-load-ai-cs-absorption-state 27/0; save-load-ai-state-fields 29/0
  - save-block-pre-capital-test PASS=26 FAIL=0 (9 mutantów czerwonych); battle-save-disabled 8/0; pre-battle-save OK; autosave-quota-fail 22/0; save-label OK
  - MOJA MUTACJA: w persistSaveToSlot `if (isSave...` -> `if (false && isSave...` => test: PASS=24 FAIL=2 (czerwony). Źródło przywrócone (git checkout), worktree czysty.
  - LIVE (moje, Chromium /usr/bin..., vite build do /tmp/q43b-eval-dist, Trudny, koszty Wysoki, kultura trudny, dyplomacja trudna, barbarzyńcy trudny, rivals=9, civTypesCount=14, seed 4242): przed stolicą (awaitingFirstCity=true) persistSaveToSlot przez hak __truceTestDebug.saveForTest zwraca false (4 przebiegi: 3x false, w jednym przebiegu mój klik myszą założył stolicę, więc zapis przeszedł -- artefakt mojego skryptu); skrót Ctrl+S przed stolicą: brak wpisu "[Save]" w konsoli, awaiting nadal true; po foundFirstCity hak zwraca true. Ctrl+S PO stolicy zapisał ("[Save] autosave tura=1") w 2 z 4 przebiegów -- dostarczanie zdarzenia klawiatury w harnessie jest niestabilne (zgodnie z notatką operatora). Tekstu komunikatu nie udało się wykryć w DOM (document.body.innerText) -- NIE ZMIERZONO. Continuity B==A >=6 tur: NIE URUCHOMIONE (brak czasu; nie dotyczy zmiany formatu).
BLOKADY: brak.
RUNDY: ocena 1 (Evaluator)/5.

ZARZUTY:
1. gra/tools/ai-plus10-live-roundtrip-test.cjs:76-77 i gra/tools/verify-live-growth-toggle-test.cjs:232-233 (oraz potencjalnie defeat-cause-live.cjs:182, resource-ledger-realpath-live-test.cjs:372, save-load-player-owned-city-live.cjs:130 -- tam przed saveRoundTrip stolica założona jest w części plików, nie zweryfikowałem każdego): wołają __settingsLive.saveRoundTrip() (main.ts ~34706, persistSaveToSlot) zaraz po startNewGame, BEZ założenia stolicy, i asertują rt.saved === true. Po zmianie persistSaveToSlot zwraca {ok:false} przed stolicą (potwierdzone live: hak zapisu = false), więc te testy live staną się czerwone -- regresja istniejących testów nie sprawdzona i nie naprawiona przez operatora (poza allowlistą; wymaga decyzji: dodać foundFirstCity w tych testach albo hak saveRoundTrip obejść). Dowód: czytanie kodu + live persistSaveToSlot=false przed stolicą; samych tych testów nie uruchomiłem (wymagają builda gry).
2. Dispatch pkt 3(b): brak testu live w repo (gra/tools/save-block-pre-capital-live*.cjs nie istnieje) i operator zapisał NIE ZMIERZONO (Ctrl+S nie reagował). Mój niezależny live (skrypt tymczasowy w scratchpadzie, nie w repo) potwierdza blokadę przez hak persistSaveToSlot i brak zapisu przy Ctrl+S, ale komunikatu w DOM i ścieżki menu pauzy nie zmierzono; brak trwałego testu live i brak pomiaru continuity B==A po stolicy. Kryterium (d) spełnione tylko formalnie jako „NIE ZMIERZONO z opisem prób".
3. gra/tools/save-block-pre-capital-test.cjs: test wyłącznie tekstowy (indexOf bramki w ciele funkcji, functionBody kończy na pierwszym "\n    }\n" -- kruche przy wcięciach); dowód semantyczny zapewniają tylko mutacje na tekście, nie zachowanie. Uwaga niski priorytet.
4. Założenie hotseat (zapis zablokowany, dopóki KAŻDY fotel ludzki nie założy stolicy) -- zgodne z dispatchem (opis w dokumencie), ale zmienia zachowanie dla fotela 1 po założeniu stolicy, gdy fotel 2 jeszcze nie założył; nie zmierzone live. Uwaga informacyjna.

SUMMARY: kod zgodny z celem i allowlistą, wszystkie bramki zielone i odtworzone, mutacje czerwone; główne niespełnienia: potencjalna regresja istniejących testów live używających saveRoundTrip przed stolicą (zarzut 1) oraz brak trwałego testu live (zarzut 2).
NASTĘPNY KROK: obrona Operatora / Final Control rozstrzyga zarzuty 1-2.
UWAGI-DLA-ORKIESTRATORA: dist gry zbudowany w /tmp/q43b-eval-dist; node_modules zainstalowane w worktree gra/ (poza repo, gitignore).
DEPLOY-PUSH: NIE WYKONANO
