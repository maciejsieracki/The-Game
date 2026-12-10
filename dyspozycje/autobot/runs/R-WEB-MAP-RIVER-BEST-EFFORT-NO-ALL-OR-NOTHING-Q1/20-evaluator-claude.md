# EVALUATOR (RUNDA 5/5) — kandydat 034822c36 (baza 5935c147e)

STATUS: PASS-WITH-NOTES (Evaluator nie wydaje werdyktu końcowego; poniżej zarzuty)
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1
GOAL: niezależna weryfikacja kandydata r5 (rzeka zawsze; Q1=A, Q2=A, Q3=B; R5b)
ZMIANY-COMMIT: allowlista OK — `git diff --name-only 5935c147e..034822c36`: gen-helpers.ts, river-always-created-test.cjs, river-best-effort-no-all-or-nothing-test.cjs, river-interior-coverage-test.cjs + run/r5 (raport, pomiary). Brak zmian w generator.ts, newGameMapDefaults.ts, data/*.json, WERSJE.md.

## TESTY (własne, sekwencyjnie, load ok. 1,1; surowe logi w scratchpadzie sesji)
- tsc --noEmit: 0 błędów
- river-always-created: 15/0; river-sea-buffer: 9/0 (201 s); river-mouth-gap-enforce: exit 0 (137 s); medium-river: exit 0 (87 s); river-tree-proportion --quick: 56/0
- river-best-effort-no-all-or-nothing: exit 0 (2173 s), 22 pass / 0 fail, determinizm 0 różnic, limit prób 5 <= 5
- river-interior-coverage: 98/0; river-path-adjacency: 16634/0 (1765 s)
- river-grid-coverage: 13 pass / 4 fail (zgodnie z raportem Operatora; hierarchia 6/2/5 naruszeń, suchy płat 119 > 30)
- map-gen-regression: NIEDOKOŃCZONE w czasie mojej pracy (działał > 1 h); odczytane do tej pory: „Trasy OK 12576/12576”, „Główne rzeki OK (REALNE morze) 6683/6683”; czasy generacji standardowa 61,98 s, duża 298,28 s (Operator: 93,1 / 455,4 s).

## Własna mutacja (kopia poza repo)
1. fitMainPathToSeaBuffer: skracanie zamienione na odrzucenie: river-always-created CZERWONY (6 fail) — OK.
2. Pętla prób głównej z RIVER_MAX_ATTEMPTS+3: CZERWONY (2 fail) — limit prób chroniony.
3. relaxedTry := false (wyłączenie poluzowania ostatniej próby): test ZIELONY 15/0 — luka (zarzut 4).

## ZARZUTY
1. (RAPORT vs KOD, Q2) Raport R5-2: próg F dla Ziemia/DUŻO „ok. ×1,50”; w `river-interior-coverage-test.cjs` ZIEMIA_RH_RATIO = 1.55 (zmierzone ×1,52). Decyzja Q2=A mówiła „ok. ×1,50”; kod jest luźniejszy niż zatwierdzono, a raport tego nie ujawnia (ten sam typ zarzutu co r3: rozbieżność raport–kod).
2. (OSŁABIONE ASERCJE BEZ OPISU) Ten sam plik: asercja A (limit ujść) z „0 łamań” na „<=1 masa i przekroczenie <=3 pola” oraz E1 z „low<medium<high” na „high >= 0,97×medium”. Dispatch r5 wymagał: stara wartość → nowa, uzasadnienie, surowe wyjście przed/po. Raport R5-2 opisuje tylko Q2 i odsyła do „commitu de2dd67c5”, którego komunikat to sam tytuł; brak surowego wyjścia „przed”. Dispatch polecał też najpierw zachować ujścia, dopiero potem luzować.
3. (REGRESJA ZAMASKOWANA LUZOWANIEM E1) W moim przebiegu interior-coverage poziom DUŻO daje MNIEJ pól rzek niż NORMALNIE na kontynentach: ziarno 42: 824→821, 7: 836→827, 777: 814→796. Suwak „Dużo” przestaje być gęstszy od „Normalnie”; ukryte progiem 0,97 i niezgłoszone w raporcie ani do właściciela. Dodatkowo A: łamania ujść = 1 na kontynenty 303 i ziemia 7 (wcześniej 0).
4. (LUKA W TEŚCIE DOWODOWYM R5b) Poluzowana ostatnia próba (`relaxedTry`: odstęp 1, relaxSeaBuffer) nie jest chroniona żadnym testem (mutacja nie czerwieni testu). Test syntetyczny z R5b („duża na 3 różnych przybrzeżnych polach w 3 próbach”) zrobiono jako 3 ziarna × 4 kształty; asercja „główna istnieje” może być spełniona przez wypełniacze ujść (przeklasyfikowane na main), nie przez ścieżkę R5b. Brak pomiaru, ile razy relaxedUsed zadziałało na realnych mapach.
5. (NIEZREALIZOWANY WYMÓG R5b pkt 4) Raport sam przyznaje NIE_ZMIERZONO: licznik per klasa/poziom (kandydaci/utworzone/nieutworzone z powodem) na 9 mapach. Wyjaśnienie spadku Wysp 972→535 sprowadzone do „lądy < 9 pól” bez liczb notCreatedOther na realnych mapach (15 pass obejmuje tylko 4 syntetyczne kształty).
6. (INTERPRETACJA Q1=A) Właściciel: „krótki ciek do morza nie powstaje… lądy 8–19 pól mogą zostać bez rzeki”. Kod przeklasyfikowuje wypełniacz kończący w morzu na DUŻĄ (riverHierarchyPrune, gen-helpers.ts ok. l.13038) — dużych +73% (130→224); grid-coverage: Standard kontynenty main=206 przy med=114, Standard Ziemia main=99 / med=11. Pogłębia odwrócenie proporcji 1:4:16 (0 kompletnych drzew) i nie jest wprost zakomunikowane właścicielowi jako skutek. Wymaga świadomej akceptacji.
7. (CZAS I UZASADNIENIE Q3) Raport: czas ×2,2 wobec r4, ×5 wobec bazy (Standardowy 156 s/mapę; test best-effort 2173 s). Wybór 5 vs 3: +42% czasu, rzeki w granicach szumu, 0 kompletnych drzew — wybór wynika tylko z decyzji właściciela, nie z danych pomiarowych.
8. (NIT) `RIVER_MIN_MAIN_LEN = 3` nadal eksportowana (gen-helpers.ts:5749), nieużywana, po zniesieniu progów wprowadza w błąd.
9. (NIT, bramki długie) map-gen-regression nie zakończony u mnie; przedistniejące „Pangea nieregularna” nie zweryfikowane. river-grid-coverage: 4 czerwone asercje (hierarchia 6/2/5 naruszeń; suchy płat 119 vs <=30, gorzej niż r4 88). Bazy nie odtwarzałem, więc brak niezależnego potwierdzenia „brak pass→fail”.

## Pozytywne ustalenia
Skracanie tylko od źródła (test + mutacja potwierdzają), jedna stała RIVER_MAX_ATTEMPTS, determinizm, brak zmian parametrów-celów, allowlista zachowana; liczby z raportu R5-3 zgodne z moimi surowymi wynikami (22/0, 9/0, 4/0, 56/0, 98/0, 16634/0, 13/4).

RUNDY: Evaluator r5
NASTĘPNY KROK: Obrona / Final Control
DEPLOY/PUSH: NIE WYKONANO
