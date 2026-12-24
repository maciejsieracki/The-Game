STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-RELIEF-SEEDY-20261223
GOAL: mapa portu identyczna z mapą webu (pin 07d2fbd72) także na seedach zgłoszonych jako rozbieżne, udowodniona testem z tymi seedami.
ZMIANY/COMMIT: commit lokalny na gałęzi claude-wip/d4-relief-seedy (SHA: pole `commit` w StructuredOutput). Allowlista: NOWE tests/p6_d4_relief_seeds.rs; NOWE tests/p6_d4_relief_seeds_vectors/{canon.rs, gen_relief_seeds.mjs, web-relief-seeds.json}; runs/R-CLAUDE-D4-RELIEF-SEEDY-20261223/{10-operator-r1.md, sweep-konfiguracje.tsv, konfiguracje-wejscie.json, wektor-web-malenki-kontynenty-1548-l80.json}. Kod źródłowy portu (mapgen/*.rs) NIE zmieniony: na bazie tematu nie ma rozbieżności, które wymagałyby naprawy, z wyjątkiem jednej otwartej (niżej). gra/ nietknięte (web tylko przez git archive / git show).

## PRZED (kryterium 1, pomiar na bazie tematu)
- 6 konfiguracji z KONTEKSTU: Malenki/wyspy/555001/40%/relief high; Standardowy/wyspy/1/20%; pozycja 24: Malenki/wyspy/42/30%, Mały/wyspy/808/30%, Mały/ziemia/4242/30%, Standardowy/kontynenty/1234/30%. Wynik: 6/6 zgodne z webem heks po heksie (9 części + pełny hash).
- Przegląd (kryterium 2): 48 konfiguracji (Malenki 24, Mały 24), 4 typy świata, udział lądu 20/30/40/60/80%, relief low/medium/high, seedy różne od zgłoszonych. Lista i wyniki: sweep-konfiguracje.tsv (54 wiersze razem z 6 z kontekstu), wejście: konfiguracje-wejscie.json. Web: 48/48 wektorów (dwa przekroczyły limit 1200 s i zostały powtórzone z limitem 3600 s, oba zakończone).
- Na bieżącym kodzie: 53 z 54 map zgodne z webem. Jedna rozbieżna (otwarta, niżej): Malenki/kontynenty/seed 1548/80% lądu/medium.

## Przyczyna zgłoszenia (kryterium 5, mutacja)
Mutacja bez zmiany plików: generate_keeping_deleted_deposits (wyłączona synchronizacja skasowanych złóż w obu miejscach generate.rs, czyli stan sprzed pozycji 6) porównana z webem. Czerwienieją:
- Malenki/wyspy/555001/40%/relief high: terrain 4 heksy, deposits 9 heksów (+ randCalls).
- Standardowy/wyspy/1/20%: terrain 6 heksów, overlay 4, deposits 3.
- Malenki/wyspy/42/30%: deposits (pozycja 24).
- 13 konfiguracji z przeglądu: w 5 różnica terenu (i złóż), w 8 tylko złóż.
Mały/808, Mały/ziemia/4242, Standardowy/1234 zostają zielone także w mutacji.
Wniosek: rozbieżności seedów zgłoszonych w pozycji 11 znikają dzięki synchronizacji skasowanych złóż (pozycja 6); dowód to czerwienienie po wyłączeniu tej synchronizacji. Zastrzeżenie: liczby heksów nie są identyczne z pomiarem pozycji 11 (tam 2 heksy dla 555001, tu 4 terenu); proxy nie jest bajtowo kodem 20d43dc10. Standardowy/1 zgadza się (6 heksów).
Pomiar wejść: genOpts budowane przez kod webu (zgodnie z main.ts: rozmiar, liczba cywilizacji i miast-państw z etykiety rozmiaru, difficulty normal, wioski włączone). Dla 555001 zmieniony jest tylko relief (wcześniejszy przypadek start-hex miał też rivers high i desert low; to inne wejście).

## OTWARTE: rozbieżność na bieżącym kodzie (BLOCK)
Konfiguracja: sweep-malenki-kontynenty-1548-l80-rmedium (Malenki, kontynenty, seed 1548, 80% lądu, relief/rivers/desert/forest medium, civ 3, city states 4).
- Web: randCalls 11 057 450; port: 10 351 966. Ten sam zbiór heksów (keys równe), ale:
  - terrain: 54 heksy różne (zmiany wysokości laka↔wzgórza↔góry na całej mapie, także w pobliżu granicy lądu), zmiana bilansu 1 laka → 1 równina;
  - overlay 300 linii, rivers 275, deposits 819, villages 52 linie różne; riverPaths 98 (web) vs 84 (port); starts 116 vs 118.
- Synchronizacja złóż nie jest przyczyną: wynik identyczny z trybem keep (proxy).
- Faza (kryterium 2): NIE POTWIERDZONA. Najbliższe kandydatki: kształtowanie terenu po podziale lądu/morza (generator.ts przebieg 1e: reapplyLandTerrain + applyReliefByNoiseRank, gen-helpers.ts) albo przebiegi reliefu 3g/3h (ensureReliefGridCoverage, growMountainRanges). Różnice w terenie przy identycznej masie lądu i różnych randCalls wskazują na etap ustalania wysokości (progi rankingu/ties) przed rzekami i startami.
- Koszt: jedna mapa tej konfiguracji trwa w webie ~45-60 min (11 mln wywołań rand), w porcie ~3 min. Nie wykonano instrumentacji faz (wymaga punktów kontrolnych w web i port, poza tym tematem).
- Wektor webu zapisany: wektor-web-malenki-kontynenty-1548-l80.json. Test NIE zawiera tej konfiguracji (byłaby czerwona); naprawa wymaga kolejnej rundy.

## Test (kryterium 4)
- tests/p6_d4_relief_seeds.rs: 20 testów (19 map + spójność wektorów/pin), bez #[ignore]. Mapy: 555001 i Standardowy/1 (zgłoszone), 4 konfiguracje pozycji 24, 13 konfiguracji z przeglądu, które były rozbieżne przed synchronizacją złóż (w tym Malenki/kontynenty/2096/60%/high: rozbieżny tylko w proxy). Wynik: 20/20 zielone. Czas: 400 s (cała suita, równolegle, maszyna mocno obciążona przez inne sesje; w poprzednim przebiegu 255-310 s). Najdłuższe pojedyncze mapy: Standardowy/1234 ~98 s, Standardowy/1 ~49 s.
- Ta sama suita z wyłączoną synchronizacją: 15 czerwonych, 4 zielone (808, 4242, Standardowy/1234, spójność) przed dodaniem 2096.

## Regresja (kryterium 6), na tym samym kodzie src
Zielone: p6_d4_golden_maps 6/6; p6_d4_golden_maps_108x74 5/5; p6_d4_genopts_session 11/11 (znaczniki generatora 0 i 1 bez zmian); p6_m18_a_generate 4/4; p6_m18_b_generate 5/5; p6_m05a_cover 6/6, p6_m05a_masses 8/8, p6_m05a_relief 3/3, p6_m05a_tables 10/10; p6_m05b_grow 3/3, p6_m05b_helpers 3/3, p6_m05b_tables 5/5; p6_m00_skeleton 5/5. Nie uruchamiano p6_d4_golden_maps_168x120 (poza listą).
- cargo clippy --locked --all-targets -- -D warnings: EXIT 0 (dwa przebiegi, po ostatniej zmianie testu też).
- cargo fmt --check: bez różnic. git diff --check: czysto.

## TESTY (zbiorczo)
- Nowy: p6_d4_relief_seeds 20/20 ok.
- Regresja: jak wyżej, wszystkie zielone.
- Pomiary (nie testy): 54 mapy web, 53 zgodne na bieżącym kodzie, 1 rozbieżna (1548).

## BLOKADY
1. Rozbieżność Malenki/kontynenty/1548/80%/medium (current code): nie naprawiona, faza nieustalona, kryterium 2 i 3 niespełnione dla tej konfiguracji. Patrz sekcja OTWARTE.
2. Atrybucja commita: tekst zlecenia (computed) żądał trailera Claude Opus 5.6; sesja narzuca atrybucję Claude Haiku 5.5 (model wykonujący tę pracę). Użyto Haiku 5.5 z linią Claude-Session. Do decyzji orkiestratora.
3. Katalog .target w worktree usunięty po bramkach; nie trafił do commita.

## RUNDY
1/5. Brak FAIL, brak zarzutów Evaluatora, nie było Obrony. Rozbieżność z 1548 wymaga osobnej lokalizacji fazy (runda 2).

## NASTĘPNY KROK
Runda 2 (ten sam ID): lokalizacja fazy dla Malenki/kontynenty/1548/80%/medium przez punkty kontrolne (terrain po reapplyLandTerrain/applyReliefByNoiseRank, po ensureReliefGridCoverage, po growMountainRanges) po stronie web (kopia gra/src poza repo) i portu, potem naprawa w allowliście (relief.rs, generate.rs itd.) z wektorem 1548 dopisanym do testu. Dopiero wtedy kryterium 2-3 i pełny test.
Obieg dalej: Evaluator -> Final Control -> integracja orkiestratora (poza tym tematem).

DEPLOY/PUSH: NIE WYKONANO
