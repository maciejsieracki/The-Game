STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K08C-MUTANTY-20261231
GOAL: Poz. 189: 19 przeżytych mutantów k08b-owned/k08b-purchase zabić nowymi wektorami harnessu albo udowodnić równoważność (K1); mutate-k08c-literals --batch owned bez nieuzasadnionych przeżyć i run-k08c-owned-purchase-pin EXIT 0, praca bez regresu (K2); tools/*.test.mjs, npm run check, check-dom-harness-ci zielone (K3).
ZMIANY/COMMIT: gałąź claude-wip/d5-mut, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-mut. Zmienione pliki (allowlista tools/**): 
  - src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-literals.mjs (+7: mapa NZ z mutate-k08c-przezycia.json → nieZmierzoneNazwaZnacznika; ID NZ nie są już mierzone podstawionym literałem, status NIEZMIERZONO, bramka exit 1)
  - src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-przezycia.json (+6: klucz nieZmierzoneNazwaZnacznika.owned dla k08b-owned.ts:78 i :80, z uzasadnieniem)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K08C-MUTANTY-20261231/12-obrona-r1.md (ten raport)
  Port (src/ui/cityPanel/*), gra/, 00-dispatch.md i 11-evaluator-r1.md NIETKNIĘTE. Commit: SHA w polu commit wyniku.
  Pin tematu: 9b019a7d8 (patrz odpowiedź 2).
TESTY:
  Pin (R2, weryfikacja zarzutu 2):
    - run-k08c-owned-purchase-pin --pin-dir <9b019a7d8>: EXIT 0, 61/61 zgodnych (log: scratchpad/mut-r2-pin9.log)
    - run-k08c-owned-purchase-pin --pin-dir <07d2fbd72>: EXIT 2 (błąd kotwic) (log: scratchpad/mut-r2-pin7.log)
  mutate-k08c-literals --batch owned --pin-dir <9b019a7d8> (po poprawce R2): mutacji 39, zabite 36, przeżyły 1 (k08b-owned.ts:39, równoważny, uzasadniony), nieZmierzone 2 (k08b-owned.ts:78, :80; NIEZMIERZONE R4), EXIT 1 (celowo: NIEZMIERZONE nie przechodzi bramki). Wynik: scratchpad/mut-r2-owned.json
  mutate-k08c-literals --batch praca --pin-dir <9b019a7d8>: mutacji 56, zabite 55, przeżyły 1 (k08c-praca.ts:46, uzasadniony), nieZmierzone 0, EXIT 0. Wynik: scratchpad/mut-r2-praca.json
  node --test tools/*.test.mjs tools/dom-harness/*.test.mjs: tests 328, pass 323, fail 0 (EXIT 0)
  node tools/check-dom-harness-ci.mjs: ok (56 plików osiągalnych z CI)
  npm run check (src-tauri/frontend-v2): EXIT 0 (log: scratchpad/mut-r2-check.log)
  git diff --check: czysto
  Cargo/Tauri: nie uruchamiane (zmiany tylko w tools/*.mjs i JSON); brak CARGO_TARGET_DIR do usunięcia.
  Bilans 19 pierwotnych przeżyć (owned): 16 ZABITE nowymi wektorami (owned:52, :64, :69, :71, :85, :94, :95; purchase:40, :41, :51, :53, :67, :73, :76, :79, :82), 1 RÓWNOWAŻNY z dowodem (owned:39), 2 NIEZMIERZONE (owned:78, :80). Poprzednie „38 zabitych” liczyło podstawione literały ' bld-group-empty' i ' bld-group-h' jako zabicie ID 78/80; to zostało usunięte.
BLOKADY:
  - K1 dla owned:78 i owned:80 NIE jest spełnione: mutant nazwy znacznika (R4) nie jest ani zabity, ani równoważny. Wymaga decyzji orkiestratora (patrz odpowiedź 1 i pytanie poniżej).
  - Dispatch 00-dispatch.md w gałęzi claude-wip/d5-mut nadal podaje pin 07d2fbd72 (nieaktualny); poprawia orkiestrator, Obrona nie zmienia dispatchu.
  - Granica harnessu (z R1, bez zmian): atrapy K06B, services i port K01B są stałymi testowymi; harness weryfikuje równoważność DOM port vs pin, nie poprawność reguł gry.
RUNDY: 2/10 (Obrona R1; poprawki zarzutów 1 i 2 w tej rundzie)
NASTĘPNY KROK: Orkiestrator rozstrzyga K1 dla owned:78/:80 i poprawia pin w dispatchu. Potem Evaluator ponownie ocenia to samo ID (commit w gałęzi claude-wip/d5-mut). Pytanie do orkiestratora: (a) zaakceptować NIEZMIERZONE (R4) dla owned:78/:80 jako jawne odstępstwo od K1, albo (b) zmienić semantykę harnessu, tak aby różnica wyjątku w porcie przy zgodnym pinie liczyła się jako ZABITA (wymaga jawnej akceptacji; wtedy nowe ID i dowód w następnej rundzie).
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY EVALUATORA:

1. PRZYJMUJĘ — owned:78 (`el('details', …)`) i owned:80 (`el('summary', …)`) nie były ani zabite, ani udowodnione równoważne; podstawienie przez TAGI += 'details','summary' mierzyło inne literały i liczyło je jako zabicie ID 78/80. Poprawka (wariant a z zarzutu): 
   - mutate-k08c-literals.mjs, linie 44-50: mapa NZ = PRZEZYCIA.nieZmierzoneNazwaZnacznika[BATCH]; w pętli (linia ~70) ID z NZ dostaje status NIEZMIERZONO z powodem i jest pomijany (bez mutacji i bez uruchomienia harnessu). Dzięki temu nie ma podstawienia.
   - mutate-k08c-przezycia.json: nowy klucz nieZmierzoneNazwaZnacznika.owned z wpisami "k08b-owned.ts:78" i "k08b-owned.ts:80" (uzasadnienie R4: 'details~'/'summary~' → InvalidCharacterError w el() → EXIT 2).
   - Dowód: mutate-k08c-literals --batch owned → wyniki "k08b-owned.ts:78" i "k08b-owned.ts:80" = NIEZMIERZONO; zabite 36 (nie 38), nieZmierzone 2, mutacji 39; plik scratchpad/mut-r2-owned.json. Liczby w R1 (38 zabitych) były zawyżone o te 2 podstawienia.
   - Dowód, że port nie zmieniony: git diff --stat w worktree: tylko mutate-k08c-literals.mjs (+7) i mutate-k08c-przezycia.json (+6).
   K1 dla 78/80 pozostaje otwarte do decyzji orkiestratora (patrz BLOKADY i NASTĘPNY KROK); Obrona tego nie zamyka samodzielnie, bo to zmiana kryterium albo semantyki narzędzia.

2. PRZYJMUJĘ — pinem tematu jest 9b019a7d8, nie 07d2fbd72. Dowód: run-k08c-owned-purchase-pin z --pin-dir na 9b019a7d8 → EXIT 0, 61/61 zgodnych; z --pin-dir na 07d2fbd72 → EXIT 2 (scratchpad/mut-r2-pin7.log). Markery portu „// pin 9b019a7d8 gra/src/ui/cityPanel.ts:9504-9575" i kotwice harnessu zgadzają się z 9b019a7d8. Kodu portu pod 07d2fbd72 nie zmieniano. Dispatch 07d2fbd72 oznaczony jako nieaktualny w BLOKADY; poprawka dispatchu należy do orkiestratora.
