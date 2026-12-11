STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-INTEG-BATTLE-WAVE-B7D-Q1
GOAL: niezalezna ocena kandydata 768836927 (merge 170c54adb + raport operatora) wzgledem bazy 5de46826e.
ZMIANY-COMMIT: tylko ten raport. Kandydat: 768836927 (rodzic 170c54adb). Wszystkie skladniki (5de46826e, efa1e235f, 8c4f80fcb, 8490ea96e) sa przodkami kandydata (git merge-base --is-ancestor). Diff 5de46826e..768836927 = 30 plikow gra/ + docs + runs + gra-robocza (z main/FALA 991); w gra/src: tylko diplomacy-coalition.ts, main.ts (-1 import, leader z leaderNameForOwnerId), eventViewport.ts (Array.from), wikiBundle.json, data/diplomacy-coalition-params.json - wszystko pochodzi z origin/main 8490ea96e; w gra/tools: 7 plikow testow (DEFSURVASSERT, TESTMELEE, diplomacy-coalition, wiki guard). Brak zmian logiki gry poza skladnikami. Pliki 5de46826e..170c54adb vs suma skladnikow: nie porownywano mechanicznie 1:1 (porownanie listy nazw przez diff z 5de nie ma sensu, bo main ma wlasne zmiany) - NIE ZMIERZONO w tej formie.
TESTY (wlasne uruchomienie, gra/, npm ci --ignore-scripts):
- tsc --noEmit: 0 bledow
- logic 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat OK; unit-power 6/0; units-battle-rules-data 76/0; unit-descriptions-hybrid 98/0; wiki-rules-text-guard 30+8 PASS/0 FAIL
- battle-ambush-c-shape-deploy 50 OK/0; siege-archers-advance-when-infantry-frozen PASS; autobatch-engaged-target-priority 16 ziaren wrongTarget 0; engagement-lock 12 scen.; cavalry-melee-exception OK; manual-melee-manual-mode exit 0; manual-q90-player-no-doctrine passed; zelazo-gate 24/24; defeat-survivor-retreat-two-hex 44/0; diplomacy-coalition-test 35 PASS/0 FAIL (poza lista dispatchu)
- Chromium: battle-defeat-survivor-retreat-browser-test BROWSER PASS (exit 0; DIAG ocalali 4/10); battle-manual-melee-browser-test exit 0, errors [], hitPctMissValues [40,42]
- mutacje wlasne: MUTATE=miss i MUTATE=noorder na battle-manual-melee-manual-mode-test -> exit 1 oba (test wykrywa)
- wikiBundle.json: ponowna regeneracja tools/bundle-wiki-for-game.cjs daje plik bajt-w-bajt identyczny z kandydatem (cmp)
- vite build --outDir poza repo: exit 0, index.html 17 900 328 B; katalog usuniety
BLOKADY: brak. Niezgodnosci nazw z dispatchu (battle-ambush-c-shape-test, zelazo-super-test, q90-test nie istnieja) - slusznie zastapione istniejacymi odpowiednikami.
RUNDY: 1/5 (Evaluator)
NASTEPNY KROK: Obrona/Final Control; decyzja orkiestratora o pokryciu pozostalych battle-*-browser z B7C.
DEPLOY-PUSH: NIE WYKONANO

ZARZUTY (nieblokujace, uwagi):
1. Pokrycie: operator uruchomil tylko 2 testy przegladarkowe battle-* (lista B7C nieodnaleziona); ja takze tylko te 2 - pozostale battle-*-browser NIE ZMIERZONO.
2. DEFSURVASSERT oslabia asercje ziarna 1 (usuniete wymaganie ocalali>0, dodane zeroSurvOk: spojnosc loserOnMap==exported, 0 martwych na mapie, odleglosc 2). Zmiana jawna i uzasadniona komentarzem (ziarno 1 daje 0 ocalalych na bazie), ale to formalnie oslabienie; wlasnej mutacji tego testu nie wykonalem (NIE ZMIERZONO).
3. Uruchomienie battle-manual-melee-browser-test nadpisuje sledzone pliki w runs/R-BITWA-MANUAL-MELEE-ATTACK-STUCK-Q1/evidence-chromium (przywrocilem git checkout) - artefakt testu, nie kandydata.
4. ids-leak-audit, entity-card-contract (.webp) nie uruchamiane (przedistniejace, poza zakresem).
