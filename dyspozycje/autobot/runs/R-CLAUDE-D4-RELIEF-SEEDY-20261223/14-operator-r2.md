STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-RELIEF-SEEDY-20261223
GOAL: mapa portu identyczna z mapą webu (pin 07d2fbd72) także na seedach zgłoszonych jako rozbieżne, udowodniona testem z tymi seedami.

ZMIANY/COMMIT: commit na gałęzi claude-wip/d4-relief-seedy w worktree /tmp/claude-0/s/130721666475/scratchpad/wt-relief-seedy (SHA: pole `commit` w StructuredOutput). Pliki:
- rust-port/engine/src/domain/mapgen/generate.rs (allowlista; kod źródłowy portu, jedyna zmiana w src): `GenRng` używa `WebMulberry32` zamiast `map_generator::Mulberry32`. Import `Mulberry32` z tego pliku usunięty (plik map_generator.rs NIE jest na allowliście i NIE został zmieniony).
- rust-port/engine/tests/p6_d4_relief_seeds.rs (allowlista): nowy wpis `p6_d4_relief_sweep_malenki_kontynenty_1548_l80_medium`; liczba przypadków wektora 19 -> 20 (dopisanie przypadku, nie osłabienie asercji); aktualizacja komentarza nagłówkowego (punkt "Open" z rundy 1 jest zamknięty).
- rust-port/engine/tests/p6_d4_relief_seeds_vectors/web-relief-seeds.json (allowlista): dopisany przypadek z wektora runu (pin 07d2fbd72, 11 057 450 wywołań rand, pełny hash f6cdbe2c4c2a0cb9 — ten sam, co w wektor-web-malenki-kontynenty-1548-l80.json).
- dyspozycje/autobot/runs/R-CLAUDE-D4-RELIEF-SEEDY-20261223/14-operator-r2.md oraz r2-evidence/ (dowody lokalizacji, patrz niżej).
Nie zmieniano gra/, plików playable*.rs, rivers_*/topup.rs ani żadnego innego pliku mapgen. Instrumentacja śledząca (tymczasowa, w worktree) została cofnięta przed commitem; `git diff --check` czysty; `.target/` w worktree usunięty po bramkach.

TESTY:
- Lokalizacja (kryterium 1 rundy 2, krok 1): punkty kontrolne po każdym przebiegu generatora (teren, nakładka, złoża, rzeki, rand) po obu stronach, te same punkty. Pierwsza rozbieżność w fazie rzek -> topUpRiverGridCoverage -> mapy seed 1548 -> finalna faza forced-stage -> krok rand. Szczegóły w sekcji LOKALIZACJA.
- Przyczyna (krok 2 i 3 rundy 2): NIE funkcje Math, NIE kolejność zbiorów/sortowania, NIE memoizacja centroidu (wartości pośrednie w punktach kontrolnych są zgodne, a przyczyna została wyjaśniona). PRZYCZYNA: web `mulberry32` (gen-helpers.ts:57-64 w pinie 07d2fbd72) trzyma stan `s` jako liczbę JS (double) i robi `s += 0x6d2b79f5` bez zawijania do 32 bitów. Po 2^53 dodaniach (dla seeda 1548: wywołanie nr 4917759) zaokrąglenia obcinają bity, strumień przestaje być dokładnym mulberry32. Port używa dokładnej arytmetyki u32 (`Mulberry32` w map_generator.rs) i dlatego rozjeżdża się dokładnie od tego wywołania.
- Dowód (krok 3, wymagany przez dispatch: wejście i oba wyniki): wywołania 4917200..4917758 mają identyczne wartości po obu stronach (0 różnic); wywołanie 4917759: web 0.69325365056283772, port 0.47177386609837413; wywołanie 4917760 znów identyczne (0.52885828679427505) — zgodne z tym, że różnica jest w zaokrąglonym stanie double, a nie w kolejności. Symulacja stanu double w Pythonie (r2-evidence/js-double-state-check.py) daje pierwsze różniące się wywołanie 4917759 i próg (2^53 - 1548)/0x6d2b79f5 = 4917758.99.
- Koszt wiernej implementacji: jedno dodawanie f64 i jedno `rem_euclid` na wywołanie rand, bez alokacji; pomijalny. Mapy z < ~4.9 mln wywołań rand dają bit-identyczny wynik: strumień w tym zakresie jest dokładnie ten sam; potwierdzają to regresje poniżej i 20 map w pliku wektorów.
- p6_d4_relief_seeds (krok 4): 21/21 zielone (20 map + spójność wektorów/pin). Mapa 1548 osobno: 183 468 ms (maszyna współdzielona, 4 rdzenie). Całość suite: 205 s. Nie dodano #[ignore] ani szybkiego testu fazy, bo mapa < 5 min.
- Regresja (kryterium 6): zielone p6_d4_golden_maps; p6_d4_golden_maps_108x74; p6_d4_genopts_session (znaczniki generatora 0 i 1 zachowane, BEZ zmian map: nie trzeba BLOCK z tego powodu); p6_m18_a_generate; p6_m18_b_generate; p6_m05a_cover; p6_m05a_masses; p6_m05a_relief; p6_m05a_tables; p6_m05b_grow; p6_m05b_helpers; p6_m05b_tables; p6_m00_skeleton (13 suite, rc=0).
- cargo clippy --locked --all-targets -- -D warnings: rc=0. cargo fmt --check: rc=0. git diff --check: rc=0.
- Nie wykonano p6_d4_golden_maps_168x120 (poza listą).

BLOKADY:
1. Krok 5 rundy 2 NIE WYKONANY: przegląd 6 kolejnych konfiguracji kontynenty 60-80% z limitem 30 min na mapę webu -> 0 z 6 zmierzonych, oznaczone NIE_ZMIERZONO. Powód: pojedyncza mapa webu nie kończy się w czasie tej rundy (patrz CZASY); sześć map to kilka godzin przebiegów na współdzielonej maszynie.
2. Czasy web dla tych samych map (wejście do pozycji 15): NIE KOMPLETNE. Przebiegi webu śledzone były zatrzymywane po punkcie kontrolnym, więc nie zmierzono pełnego czasu mapy 1548 w webie. Zmierzone cząstkowo: start -> rivers-gen ok. 1 min; rivers-gen -> koniec fazy suchych płatów pierwszej masy (n=1928) ok. 23-25 min. Port: cała mapa 183 s (test).
3. Atrybucja commita: tekst zlecenia żądał trailera `Claude Opus 5.6`, a atrybucja systemowa tej sesji to `Claude Haiku 5.5` (zgodnie z regułą systemową użyto Haiku 5.5, tak jak w rundzie 1). Do decyzji orkiestratora.
4. Przypadkowo utworzony i usunięty katalog `scratchpad/.target` (błędny CARGO_TARGET_DIR jednej kompilacji diagnostycznej; był mój, nie należał do innych tematów).

LOKALIZACJA (kryterium 1 rundy 2, pełne dane w r2-evidence/):
- Punkty kontrolne przebiegów generatora (teren/nakładka/rzeki/rand, po obu stronach): identyczne do punktu 'rivers-gen' (rand=302811), w tym rv-strip, rv-prune1..4.
- topUpRiverGridCoverage, pętla mas (sortowanie malejąco po rozmiarze, stabilne po obu stronach): pierwsza masa n=1928 startuje z identycznym stanem; po niej T/O równe, R (rzeki) różne.
- W tej masie: po setMassRiverTargets i po generateMediumTributaries stan identyczny; po enforceMaxDryLowlandPatches różnica 166 heksów (krawędź masy na wschodzie: np. 61,13 / 60,14 / 61,14).
- Wywołania fillDryLowlandPatches (Q-4 wszystkie 10 przebiegów) identyczne; pierwsza różnica na starcie pierwszego wywołania rundy (min 26) przy wywołaniu nr 11, poprzedzonym forced-stage.
- Forced-stage (enforceMaxDryLowlandPatches -> tryForceCellRiverConnection / tryForceRiverThroughDryPatch / trySubdivideDryPatch): wywołanie 10, patch 0: F1 zgodne, F2 różne. Kandydaci (lista i tie) identyczne; trasy traceRiver min=16 i min=9 z (51,21) identyczne co do zużycia rand; min=3 z (51,21) dostaje ten sam start (stepCap=38, growth=31, centroid=38.162577810325885,25.011717319663127), ale wartości rand różnią się od wywołania 4917759.
- Wartości rand (r2-evidence/R-values-*): identyczne dla 4917200..4917758, różne w 4917759 i w 90 dalszych indeksach w oknie do 4917849 (ta sama liczba wywołań, różne wartości w tych miejscach).

HIPOTEZY ODRZUCONE: memoizacja centroidu (wyłączona: wynik mapy bit-identyczny z dowodem w logu); Math.hypot i pozostałe funkcje (wartości pośrednie identyczne w punktach kontrolnych); kolejność Set/sort (listy kandydatów i kolejność identyczne w logach); A* (przeczytany kod, zgodny z kolejnością Set; nie badany dalej).

WERSJA AUDYTU PRZYCZYNY ZGŁOSZENIA (kryterium 5): nie zmieniano. Seedy zgłoszone w pozycji 11 (555001 - 98 247 wywołań rand, Standardowy/1 - 231 097) leżą poniżej progu 4 917 759, więc nie dotyczy ich ten mechanizm; ich rozbieżność z rundy 1 pozostaje wyjaśniona synchronizacją skasowanych złóż.

KONSEKWENCJE DLA CAŁEJ D4: każda mapa z więcej niż ~4.92 mln wywołań rand (duże mapy, zwłaszcza kontynenty 60-80%) mogła być rozbieżna z webem niezależnie od reszty generatora. W pliku wektorów (20 przypadków) poza 1548 maksimum to 4 570 242 (Malenki/kontynenty/2096), więc tylko 1548 jest powyżej progu. Inne rozmiary powyżej progu nie były mierzone (krok 5 niewykonany).

NASTĘPNY KROK: runda 3 (ten sam ID) tylko na punkt 5 rundy 2: przegląd 6 konfiguracji kontynenty 60-80% z limitem 30 min na mapę webu (mapy ponad limit NIE_ZMIERZONO) i zapis czasów web/port. Kod i testy są gotowe. Potem Evaluator i Final Control (poza tym tematem).

DEPLOY/PUSH: NIE WYKONANO
