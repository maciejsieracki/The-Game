# Przekazanie czatu rzek — stan na 2026-12-11 (limit zużyty; dalsza praca od przyszłego tygodnia)
Gałąź czatu rzek: claude/rzeki-1796661725. Rejestr decyzji: dyspozycje/REJESTR-RZEKI.md.

## Do wdrożenia na ROBOCZĄ (decyzja właściciela B, 2026-12-11)
Kandydat rzek: 034822c363595fd8a77ec0486f3f1da8a746a5e5 (refs/keep/RIVBEST-r5-op, gałąź origin/RIVBEST5-wip/op). NIE scala się z main bez konfliktu (gen-helpers.ts; main: GEN-SPEEDUP-LAND80, COAST-WIDTH).
Temat nakładający: R-WEB-MAP-RIVER-BEST-EFFORT-REPIN-ONTO-MAIN-Q1 (baza main 8490ea96ee057c926dec24185bb03e93c997296d), run Workflow wf_00eb2eec-94e (skrypt scratchpad/WEB-RIVBEST.js, kopia w _handoff/RZEKI-GALAZ-2026-12-07/ jeśli dodana). Wynik po zakończeniu: refs/keep/RIVREPIN1-{op,eval,cand,fc}, gałęzie RIVREPIN1-wip/*, raporty w dyspozycje/autobot/runs/R-WEB-MAP-RIVER-BEST-EFFORT-REPIN-ONTO-MAIN-Q1/.
Czat główny: po werdykcie FC tematu REPIN → merge do main (kod = SHA kandydata REPIN), build poza repo, finalize.sh, push, MD5, WERSJE.md. Deploy WYŁĄCZNIE na ROBOCZĄ. Właściciel zgodził się na wdrożenie mimo FAIL r5 (znane wady niżej).

## Znane wady kandydata (do naprawy w rundzie 6)
1. Poziom DUŻO ≈ NORMALNIE na kontynentach (824→821, 836→827, 814→796 pól rzek) — DUŻO ma być wyraźnie gęstsze.
2. Próg gęstości Ziemia/DUŻO ×1,55 w teście (zmierzone ×1,52; zatwierdzone ok. ×1,50).
3. Wypełniacze ujść → duże rzeki (130→224), 0 kompletnych drzew 1:4:16 przy 3/5/6 prób; RIVER_MAX_ATTEMPTS=5 niczego nie poprawia, a kosztuje ×1,4 czasu — rozważyć powrót do 3.
4. Czas generowania ×2,2 vs r4 (Standardowy ~156 s, Duży do 326 s) — osobny temat wydajnościowy.
5. Brak licznika per klasa/poziom (kandydaci/utworzone/nieutworzone z powodem) na 9 mapach; relaxedTry bez testu.

## Decyzje właściciela (wiążące)
Q1=A ścisła hierarchia ujść (krótki ciek do morza nie powstaje); Q2=A zostaje tabela ziaren N/M, gęstsza Ziemia zamierzona; Q3=B limit prób podniesiony (5); rzeka ma powstawać ZAWSZE (dowolnej długości), brak rzeki = błąd poza brakiem rodzica; cele nie są progami; ≤3→5 prób jedna stała; N/M ±1 wg poziomu.

## Kolejka na przyszły tydzień
1. Runda 6 (RIVBEST): wady 1–5 powyżej; baza = kandydat wdrożony (po REPIN).
2. R-WEB-MAP-RIVER-TARGET-MATRIX-Q1 (docelowe macierze parametrów; dispatch gotowy, C-018 + ABC).
3. RIVMATRIX r2 (szkielet N/M 72+72 komórek, ziarna 7/123, ew. Superogromny).
4. Odłożone: jeziora jako zakończenia, RIVFAIL, Q74.
Modele: Operator HAIKU (Sonnet tylko po 2 nieudanych rundach Haiku i z uzasadnieniem), Evaluator/FC SONNET, Obrona HAIKU. Testy długie (map-gen-regression 1,5–2,5 h, grid-coverage ~1 h) liczy Operator raz; Evaluator/FC ufają logom (dodatek R1b).

## AKTUALIZACJA 2026-12-11 (polecenie właściciela: „wprowadzić do roboczej przez AutoBot, testy później”)
REPIN zatrzymany przed długimi bramkami (zbędne teraz). GOTOWY DO WDROŻENIA KOD: **8b95fd9eac727c6afd89dcd27631faf545997eeb** (refs/keep/RIVREPIN1-cand, gałąź origin/RIVREPIN1-wip/cand) = main 8490ea96e + kandydat rzek 034822c36; konflikt w gen-helpers.ts rozwiązał Operator (REPIN), commit wykonał orkiestrator czatu rzek (bez zmian treści). Sprawdzono TYLKO: tsc --noEmit = 0 błędów; 6 plików zmienionych (gen-helpers.ts + 5 testów river-*/medium-river); jest potomkiem main 8490ea96e. NIE uruchomiono: bramek rzek, map-gen-regression, river-grid-coverage, world-detail-coast-river-test, map-gen-hash-identity (testy po wdrożeniu wg właściciela). Czat główny: merge 8b95fd9ea do main (FF możliwy, jeśli main nadal 8490ea96e, inaczej merge-tree), build, finalize.sh, ROBOCZA, MD5, WERSJE.md; po wdrożeniu właściciel testuje osobiście, a testy automatyczne (kolejność: tsc, always-created, sea-buffer, mouth-gap, tree-proportion, interior-coverage, medium-river, path-adjacency, world-detail-coast-river, hash-identity; potem długie) idą w tygodniu.

## AKTUALIZACJA 2026-12-16
WDROŻONE: czat główny zintegrował 8b95fd9ea do main (merge FC „FALA 992”, commit 62d7a5c53) i wdrożył na ROBOCZĄ ba2dbb20 („FALA 992: Rzeki: najlepszy osiągalny wynik zamiast »wszystko albo nic« (Q106)”, commit 118dbc683); main zawiera też późniejsze wydania (np. F1005). Kolejny krok: runda 6 naprawcza — temat R-WEB-MAP-RIVER-LEVEL-DENSITY-AND-COUNTERS-Q1 (baza main b8e312917).
