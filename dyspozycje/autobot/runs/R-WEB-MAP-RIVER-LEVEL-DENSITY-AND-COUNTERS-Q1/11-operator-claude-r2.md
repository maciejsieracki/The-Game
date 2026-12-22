STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-DENSITY-AND-COUNTERS-Q1
GOAL: wariant B właściciela: „Mało” bez zmian względem bazy b8e312917, „Normalnie” gęstsze, „Dużo” > „Normalnie” > „Mało” ściśle (margines >= 3%).
ZMIANY/COMMIT: baza rundy 8441e6878; kod 6c653d809 (gra/src/map/gen-helpers.ts); raport + pomiary w r2/pomiary/ (commit z raportem = czubek pracy). Poza allowlistą nic nie ruszono.
RUNDY: 2/5
NASTĘPNY KROK: decyzja właściciela w sprawie czasu generowania „Normalnie” na Pangei (patrz DECISION_REQUIRED), potem Evaluator.
DEPLOY/PUSH: NIE WYKONANO

## 1. Co zrobiono (kod 6c653d809, względem 8441e6878)
- „Mało” PRZYWRÓCONE do bazy: budżet 0,6 głównej/140 pól, 5 średnich, 6 małych na rodzica (dla WSZYSTKICH typów lądu); cel pokrycia low = 1,35 bez zmian. DOWÓD bit-identyczności: md5 riverPaths „Mało” baza vs nowy kod identyczne na 3 mapach (r2/pomiary/30-czas-i-hash-mało.txt: kontynenty 84x60 z42 7c119285…, pangea 168x120 z7 55260a10…, wyspy 168x120 z42 3b173aa7…); liczby pól „Mało” na wszystkich 15 mapach = baza.
- „Normalnie” (poza Ziemią): budżet 1 / 6 / 8 → 1,6 głównej/140 pól, do 7 średnich, 8 małych; cel pokrycia medium 1,1 bez zmian. Ziemia: bez zmian (osobna gałąź).
- „Dużo”: jak w r1 (budżet 3/10/12, TIER_SCALE.high 0,7; Ziemia osobna tabela z high 1 — próg F ×1,55 nietknięty). TIER_SCALE.high=1 NIE wystarcza dla Dużo > Normalnie z marginesem na małych mapach (zmierzone w r1: 824 vs 821), więc 0,7 pozostaje — uzasadnienie pomiarem.
- Nietknięte: RIVER_MAX_ATTEMPTS, próg F, zasady ujść i hierarchii, tabela N/M z R3f, test poziomów (był już generyczny Mało<Normalnie<Dużo ścisło >=3%, E1 ścisłe z r1).
- Poziom „maksymalny” (ZASADA TESTOWANIA): ponieważ B wymaga porównania wszystkich trzech poziomów, mierzone są wszystkie trzy.

## 2. Tabela pola rzek przed → po (15 map; pełna r2/pomiary/tabela-pola-rzek-r2.md, surowe: 20-level-density.log, licznik-poziomy.json)
| typ | rozmiar | ziarno | Mało (baza=po) | Normalnie przed → po (zmiana) | Dużo przed(baza) → po |
|---|---|---|---|---|---|
| kontynenty | 84x60 | 42 | 787 | 824 → 813 (-1.3%) | 821 → 882 (+7.4%) |
| kontynenty | 84x60 | 7 | 741 | 836 → 780 (-6.7%) | 827 → 930 (+12.5%) |
| kontynenty | 84x60 | 777 | 682 | 814 → 792 (-2.7%) | 796 → 856 (+7.5%) |
| kontynenty | 168x120 | 42 | 2141 | 2396 → 2485 (+3.7%) | 2629 → 2735 (+4.0%) |
| kontynenty | 168x120 | 7 | 2285 | 2303 → 2545 (+10.5%) | 2692 → 2806 (+4.2%) |
| kontynenty | 168x120 | 777 | 2241 | 2433 → 2506 (+3.0%) | 2638 → 2751 (+4.3%) |
| ziemia | 168x120 | 42 | 575 | 691 → 691 (+0.0%) | 1014 → 1014 (+0.0%) |
| ziemia | 168x120 | 7 | 582 | 675 → 675 (+0.0%) | 998 → 998 (+0.0%) |
| ziemia | 168x120 | 777 | 582 | 793 → 793 (+0.0%) | 1086 → 1086 (+0.0%) |
| wyspy | 168x120 | 42 | 2296 | 2518 → 2511 (-0.3%) | 2557 → 2977 (+16.4%) |
| wyspy | 168x120 | 7 | 2197 | 2404 → 2449 (+1.9%) | 2552 → 3034 (+18.9%) |
| wyspy | 168x120 | 777 | 2229 | 2502 → 2424 (-3.1%) | 2507 → 2943 (+17.4%) |
| pangea | 168x120 | 42 | 1992 | 2203 → 2123 (-3.6%) | 2581 → 2581 (+0.0%) |
| pangea | 168x120 | 7 | 2041 | 1979 → 2175 (+9.9%) | 2568 → 2597 (+1.1%) |
| pangea | 168x120 | 777 | 1987 | 2189 → 2341 (+6.9%) | 2484 → 2506 (+0.9%) |

Wynik: 226 pass / 0 fail w river-level-density-test (D1 ściśle Mało<Normalnie<Dużo na 15 mapach; D2 margines >= 3% na każdym kroku; D3 liczniki; D4 relaxedTry). Najmniejsze marginesy: Normalnie/Mało 1,033 (Kontynenty 84x60 z42), Dużo/Normalnie 1,070 (Pangea z777).
UCZCIWIE: „Normalnie” NIE rośnie wszędzie względem bazy. Rośnie na Kontynentach 168x120 (+3,0…+10,5%), Pangei z7 (+9,9%) i z777 (+6,9%), Wyspach z7 (+1,9%); MALEJE na Kontynentach 84x60 (−1,3…−6,7%), Pangei z42 (−3,6%), Wyspach z42 (−0,3%) i z777 (−3,1%). Powód: zwiększenie liczby głównych wypiera własne gałęzie (to samo zjawisko co w r1); suma pól rzek nie jest monotoniczna względem budżetu. Przy tej konstrukcji „Normalnie” jest zawsze > „Mało”, ale nie zawsze > dawnego „Normalnie”. Zmierzone nieudane warianty (nie do wdrożenia): obniżenie celu pokrycia Normalnie (0,85–0,9) podnosi małe mapy, ale zrównuje Normalnie z Dużo na małych mapach (Dużo/Normalnie 0,98–1,03); nF 1,4–2,0 bez zwiększenia średnich nie ruszało Pangei z7 (1979 → 2028…2097 < 3% nad Mało 2041); wyższe nM/nS bez nF — Pangea z7 nadal 2014.

## 3. Czas generowania „Normalnie” (limit dispatchu: max +15% względem bazy)
Pomiar sekwencyjny, jeden proces (r2/pomiary/30-…, 31-…): Pangea 168x120 z7: baza 47,2 / 49,0 s → nowy 64,7 / 65,8 s (+35%); z42: 56,3 / 59,2 s → 73,5 / 68,8 s (+19…+30%). Kontynenty 84x60 z42 +4%, Wyspy 168x120 z42 +1,5% (jeden przebieg). Przy próbach tańszych konfiguracji (nF 1,0–1,3 z nM 7–9) czas Pangei z7 i tak 60–73 s. „Mało” czas bez zmian.
=> próg +15% PRZEKROCZONY na Pangei. Zgodnie z dispatchem: STOP, DECISION_REQUIRED (nie zmieniałem żadnych innych parametrów, by obejść limit).

## 4. DECISION_REQUIRED (konflikt per wariant, bez rozwiązania)
- Wariant 1: zostawić 6c653d809 (Mało bez zmian, Normalnie > Mało wszędzie, Dużo > Normalnie wszędzie) — kosztem generowania mapy „Normalnie” na Pangei o ok. 20–35% dłużej (Kontynenty/Wyspy/Ziemia ~bez zmiany czasu) i kosztem tego, że na części map „Normalnie” ma o 0,3–6,7% mniej pól rzek niż dotąd.
- Wariant 2: nie podnosić „Normalnie” na Pangei (zostaje jak w bazie) — czas bez zmian, ale na Pangei z7 „Normalnie” (1979) < „Mało” (2041), czyli cel B (ścisła kolejność) tam niespełniony.
- Wariant 3: cel B tylko częściowo: kolejność poziomów ścisła na Kontynentach/Wyspach/Ziemi, Pangea poza zakresem gwarancji.

## 5. TESTY (surowe logi w r2/pomiary/, kod 6c653d809)
- tsc --noEmit: EXIT=0
- river-always-created 15/0; river-best-effort 22/0; river-sea-buffer 9/0; river-mouth-gap-enforce 4/0; river-tree-proportion --quick 56/0; river-interior-coverage 99/0; medium-river 29/0; river-path-adjacency 17326/0 (r1: 16634 — więcej rzek na Normalnie)
- river-level-density (pełny): 226 pass / 0 fail
- map-gen-hash-identity: EXIT=1, 14 FAIL z 20 — ZAMIERZONE (Normalnie: pangea/kontynenty Maly+Standardowy, wd*, land80; Dużo: kontynenty/pangea Maly, kontynenty Standardowy s42/s7, pangea s7, wdLow/wdHigh). OK: wszystkie 4 Ziemia, pangea-Standardowy-rzDużo-s42, pangea-pustynDuzo. REF_HASHES poza allowlistą — nie ruszałem (do odświeżenia --capture po decyzji).
- NIE URUCHOMIONE (NIE_ZMIERZONO): map-gen-regression i river-grid-coverage (łącznie >1,5 h, bezcelowe przed decyzją o czasie/parametrach Pangei), world-detail-coast-river-test (w r1 pre-existing czerwone, landTouchingSea). Do uruchomienia po decyzji, raz, przez Operatora.

## BLOKADY
DECISION_REQUIRED (czas Pangea Normalnie > +15%; „Normalnie” maleje na części małych map i ziaren).

## UWAGI-DLA-ORKIESTRATORA
1) Worktree bazy tymczasowe poza repo (scratchpad); node_modules instalowane w worktree (npm ci).
2) Przy pytaniu do właściciela: język gry — „mapa Pangea na poziomie Normalnie będzie się generować wyraźnie dłużej (ok. +20–35%) w zamian za gęstsze rzeki”.
