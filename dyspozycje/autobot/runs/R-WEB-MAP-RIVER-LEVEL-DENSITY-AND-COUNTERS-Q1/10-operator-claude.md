STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-DENSITY-AND-COUNTERS-Q1
GOAL: poziomy gęstości rzek Dużo > Normalnie > Mało (wyraźnie, na każdej mierzonej mapie) bez zmiany decyzji właściciela (Q1=A, Q2=A, Q3=B, N/M z R3f) + liczniki per klasa + test relaxedTry.
ZMIANY/COMMIT: baza b8e312917fc6b22124ba370b34c3f37d22e50e26; kod edc020161 (gra/src/map/gen-helpers.ts); testy 5dfad6f00 (gra/tools/river-interior-coverage-test.cjs, nowy gra/tools/river-level-density-test.cjs); raport + pomiary w tym katalogu (commit z raportem = czubek pracy). Poza allowlistą nic nie ruszono.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (R1b: tylko sprawdza logi z r1/pomiary/, długich bramek nie powtarza); decyzja orkiestratora o odświeżeniu REF_HASHES (patrz UWAGI-DLA-ORKIESTRATORA).
DEPLOY/PUSH: NIE WYKONANO

## 1. Diagnoza (zmierzona, nie z pamięci)
Wada z dispatchu (Kontynenty 84x60: Dużo 821 ≈ Normalnie 824 pól rzek) odtworzona na bazie: 824/821, 836/827, 814/796 (Normalnie/Dużo, ziarna 42/7/777).
Przyczyna: NASYCENIE fazy pokrycia wnętrza (generateRiverTree → Q56=A, krótkie cieki aż do celu średniej odległości lądu od rzeki). Cel = (0,5 … 1,35 wg luzu) × RIVER_INTERIOR_GOAL_TIER_SCALE; skala była low 1,35 / medium 1,1 / high 1,0 — dla małych lądów to 0,675 / 0,55 / 0,50 pola, czyli Dużo i Normalnie dobijały do niemal tego samego pokrycia. Dowód: ta sama mapa z wyłączoną fazą pokrycia (RIV_ALGO=off): Dużo/Normalnie = 1,22 / 1,22 / 1,21 (587/480, 647/531, 557/462), z fazą 821/824 — faza „zjadała” różnicę drzewa (hipoteza „przycinanie/nasycenie znosi różnicę”). Tabela N/M JEST wykorzystana (nie to było przyczyną); limit liczby rzek/kolejność prób — nie.
Na Standardowym 168x120 (pomiar przed zmianą, ziarna 42/7/777): Wyspy Dużo/Normalnie 1,015/1,062/1,002 (praktycznie równo), Kontynenty ziarno 7 Normalnie/Mało 1,008, Pangea ziarno 7 Mało > Normalnie (2041 vs 1979 pól; „Mało” miało 0,6 głównej/140 pól, 5 średnich, 6 małych — więcej głównych „Normalnie” wypychało własne gałęzie z nasyconej masy). Ziemia już monotoniczna (Dużo/Normalnie 1,37–1,48).

## 2. Zmiana (gen-helpers.ts, edc020161)
1) RIVER_INTERIOR_GOAL_TIER_SCALE high 1 → 0,7 (low 1,35, medium 1,1 bez zmian). Dla Ziemi osobna tabela RIVER_INTERIOR_GOAL_TIER_SCALE_ZIEMIA = stare wartości (próg F Ziemia/Dużo ×1,55 i Q2=A „Ziemia gęstsza” NIE ruszone; zmierzone: bez wyjątku Ziemia/Dużo 42 = 1093 pola = 1,64× dawne > próg 1,55; z wyjątkiem 1014 = 1,52×). riverInteriorCoverGoal ma opcjonalny 4. argument worldTyp.
2) Nowa riverTreeTierBudget(tier, worldTyp): „Mało” poza Ziemią = 0,4 głównej/140 pól, max 4 średnie, max 4 małe na rodzica (= dokładnie minimalne kompletne drzewo 1:4:16; dawne 0,6/5/6); Ziemia/Mało, Normalnie i Dużo bez zmian (Normalnie 1/6/8, Dużo 3/10/12).
3) Liczniki (pkt 3): getRiverBranchOutcomeStats (średnia/mała) + istniejące getRiverMainOutcomeStats (duża); tylko diagnostyka.
4) Refaktor bez zmiany generacji: riverTraceMainAttempt (wspólna próba głównej) + testRiverMainAttempt do testu relaxedTry.
Wartości N/M (R3f), RIVER_MAX_ATTEMPTS=5, zasady ujść, czas generowania — nietknięte. Normalnie: generacja bit-identyczna z bazą (wszystkie 8 hashy rzNormalnie w map-gen-hash-identity OK; Kontynenty 84x60 Normalnie 824/836/814 jak przedtem).
Założenie (luka): „Mało” poza Ziemią zostało celowo uszczuplone (to jedyna dźwignia gwarantująca Normalnie > Mało na Pangei/Kontynentach bez ruszania Normalnie); skutek w grze: „Mało” = mniej rzek niż dotąd (zob. tabela). Jeśli właściciel woli utrzymać dawną ilość „Mało”, trzeba zmienić Normalnie (to zmiana domyślnej mapy) — oznaczam jako DECYZJA-DO-ROZWAŻENIA, nie zmieniałem.

## 3. Tabela: pola rzek PRZED → PO (pełna: r1/pomiary/tabela-pola-rzek.md; surowe: licznik-poziomy.json, przed-*.jsonl)
Poziom: Mało / Normalnie / Dużo (PO), w nawiasie PRZED. Wszystkie 21 map ściśle Mało < Normalnie < Dużo.
- Kontynenty 84x60: z42 772/824/882 (787/824/821); z7 698/836/930 (741/836/827); z777 784/814/856 (682/814/796)
- Kontynenty 168x120: z42 1760/2396/2735 (2141/2396/2629); z7 2088/2303/2806 (2285/2303/2692); z777 2042/2433/2751 (2241/2433/2638)
- Ziemia 168x120: z42 575/691/1014; z7 582/675/998; z777 582/793/1086 (bez zmian, Ziemia wyłączona z korekty)
- Wyspy 168x120: z42 2306/2518/2977 (2296/2518/2557); z7 2121/2404/3034 (2197/2404/2552); z777 2090/2502/2943 (2229/2502/2507)
- Pangea 168x120: z42 1623/2203/2581 (1992/2203/2581); z7 1618/1979/2597 (2041/1979/2568); z777 1643/2189/2506 (1987/2189/2484)
Najmniejsze marginesy po zmianie: Normalnie/Mało min 1,038 (Kont 84x60 z777), Dużo/Normalnie min 1,052 (tamże); test wymaga ≥ 1,03.
Poziom maksymalny: dla testu „maksimum” = Dużo (ZASADA TESTOWANIA); monotoniczność wymaga jednak wszystkich trzech poziomów, więc mierzone są wszystkie.

## 4. Liczniki per klasa i poziom (pkt 3)
Pełna tabela 12 map × 3 poziomy × 3 klasy: r1/pomiary/tabela-liczniki.md (168x120: Kontynenty/Ziemia/Wyspy/Pangea × 42/7/777, Mało/Normalnie/Dużo; spełnia „9 map Dużo + Mało/Normalnie na ≥3” z nadmiarem). Definicje (komentarz przy riverMainOutcomeStats / RiverBranchClassStats): kandydaci = próby (średnia/mała: każda próba z punktu odgałęzienia, w tym powtórzenia/rollback prób drzewa — liczby próbkowe, nie liczba rzek) + oczekiwane gałęzie bez rodzica (4 średnie na nieutworzoną główną, 4 małe na średnią); „brak rodzica” = główna nie powstała lub rodzic o < 3 polach; „brak miejsca ≥ 2” = żaden kierunek nie dał gałęzi ≥ 2 pól (w tym pełny junction); „inny” = reszta.
Wynik: „inny” = 0 w KAŻDEJ z 36 map × 3 klasy (D3 w teście, 216 asercji). Tożsamość kandydaci = utworzone + nieutworzone = brak rodzica + brak miejsca + inny spełniona wszędzie. Przykład (Kontynenty z7 Dużo): duża 128/124/4 (brak miejsca 4), średnia 19899/6707/13192, mała 26335/7864/18471.
Założenie: „inny” dla klasy dużej to istniejący notCreatedOther (nie-wszystkie-próby-za-krótkie); kod nie ma innej ścieżki odrzucenia gałęzi niż junction/brak miejsca, więc 0 jest oczekiwane, ale zmierzone.

## 5. relaxedTry (pkt 4)
Test D4 w river-level-density-test.cjs: 3 realne ujścia głównych rzek z wygenerowanej mapy (Kontynenty 84x60 z42 Dużo), wokół każdego pierścień cudzych rzek (odległość 1); próby 0 i 3 (ścisłe) → 0 pól trasy i relaxedTry=false; próba 4 (ostatnia) → relaxedTry=true i trasa 23–44 pola; gdy rzeka już powstała, ostatnia próba NIE jest poluzowana. Mutacja relaxedTry = false (kopia drzewa, nie repo): 10 pass / 6 fail (r1/pomiary/15-mutacja-relaxedTry-false.log) — test czerwony. Test uruchamia ten sam kod co generator (riverTraceMainAttempt).

## 6. E1 w river-interior-coverage-test.cjs (pkt 2)
Stara: high ≥ 0,97 × medium (E1_HIGH_TOL = 0.97) i low < medium. Nowa: ściśle low < medium < high (stała usunięta), etykieta zaktualizowana. Wynik: 98 pass / 0 fail (było 97 + ...). Bez pass→fail.

## 7. TESTY (surowe logi w r1/pomiary/, wszystkie z kodu edc020161+5dfad6f00)
- tsc --noEmit: EXIT=0 (01-tsc.log)
- river-always-created: 15 pass / 0 fail
- river-best-effort-no-all-or-nothing: 22 pass / 0 fail
- river-sea-buffer: 9 pass, 0 fail
- river-mouth-gap-enforce: 4 pass, 0 fail
- river-tree-proportion --quick: 56 pass / 0 fail
- river-interior-coverage: 98 pass / 0 fail (E1 ścisłe)
- medium-river: 29 pass, 0 fail
- river-path-adjacency: 16634 pass, 0 fail
- river-level-density (nowy, pełny): 316 pass / 0 fail (D1/D2 na 21 mapach, D3 216 asercji liczników, D4 16)
- map-gen-regression (raz, na końcu): EXIT=0 (trasy OK 13997/13997, główne rzeki OK 7710/7710)
- river-grid-coverage (raz, na końcu): 13 pass, 4 fail — 4 czerwone (hierarchia 3 etapów: Standard kontynenty 6 naruszeń, Standard Ziemia 2, Ogromny Ziemia 5; max suchy płat nizin Standard kontynenty 119 > 30) dotyczą mapy Normalnie (test używa rivers: medium) i Ziemi — generacja Normalnie/Ziemia jest bit-identyczna z bazą (hash-identity), więc to stan PRE-ISTNIEJĄCY, nie regresja tej zmiany. NIE zmierzono bezpośrednio na bazie (koszt ~30 min); dowód pośredni = tożsamość hashy.
- world-detail-coast-river: EXIT=1, 48 naruszeń „landTouchingSea>0” (zakres 9–69) — na bazie ta sama asercja czerwona (zmierzone: baza Kontynenty 42 Dużo landTouchingSea=50, kandydat 27); oceanRiver=0, badMain=0, badGaps=0 na wszystkich 48 przypadkach. PRE-ISTNIEJĄCE.
- map-gen-hash-identity: EXIT=1, 7 FAIL z 20 — wszystkie ZAMIERZONE (zmiana generatora „Dużo”): pangea-Maly-rzDużo-s42, kontynenty-Maly-rzDużo-s42, kontynenty-Standardowy-rzDużo-s42, pangea-Standardowy-rzDuzo-s7, kontynenty-Standardowy-rzDuzo-s7, kontynenty-Standardowy-rzDużo-s42-wdLow/-wdHigh. Wszystkie hashe rzNormalnie i wszystkie Ziemia — OK (identyczne z bazą).

## BLOKADY
Brak. Uwaga procesowa: map-gen-hash-identity-test.cjs i REF_HASHES poza allowlistą — nie odświeżałem.

## UWAGI-DLA-ORKIESTRATORA
1) REF_HASHES (map-gen-hash-identity-test.cjs) dla 7 konfiguracji Dużo wymaga `--capture` po akceptacji zmiany (zamierzona zmiana mapy „Dużo” na Kontynentach/Pangei; Normalnie i Ziemia bez zmian).
2) DECYZJA-DO-ROZWAŻENIA dla właściciela (język gry): „Mało” (poza Ziemią) ma teraz mniej rzek niż dotąd (Kontynenty/Pangea/Wyspy ok. 2–18%), a „Dużo” więcej (ok. 5–18%); „Normalnie” bez zmian. Gdyby wolał nie zmniejszać „Mało” — jedyna alternatywa to zwiększenie „Normalnie”, czyli zmiana domyślnej mapy.
3) Dwie bramki (grid-coverage 4 czerwone, world-detail-coast-river landTouchingSea) są czerwone niezależnie od tej zmiany — warto osobny temat.
4) Czasy: map-gen-regression i grid-coverage łącznie > 1,5 h; river-level-density-test pełny ~15 min (4 równoległe procesy), tryb --quick dostępny.
