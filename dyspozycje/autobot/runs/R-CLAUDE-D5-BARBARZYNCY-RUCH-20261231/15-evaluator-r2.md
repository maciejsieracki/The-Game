STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-BARBARZYNCY-RUCH-20261231
GOAL: Poz. 153: 20 tur ruchu i ataków barbarzyńców port vs web na tych samych seedach; test wektorowy (pin 07d2fbd72). Najpierw istniejące testy (rozszerzyć, nie dublować). Obozy nie są w PlayableState (luka D6) - testować funkcje silnika i to, co istnieje.

ZMIANY/COMMIT: ocenia commit e5f19afd49e4211c24b2d46ca776ec3d07529ed8 (gałąź claude-wip/d5-barb), baza 0b7ffe755f. Diff: 7 plików, wszystkie w allowliście (rust-port/engine/tests/** oraz katalog runu): barbarian_moves_gen_web_vectors.mjs (nowy), barbarian_moves_web_vectors.rs (nowy), fixtures/barbarian_moves_web_vectors_07d2fbd72.json (nowy), suites/g04.rs (+2 linie, generowane). Zero zmian w src/ i gra/. Ewaluator nie commitował i nie zmieniał kodu (worktree tymczasowy usunięty, git status czysty).

TESTY (niezależnie, świeży worktree na e5f19afd49, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usunięty po bramkach):
- Regeneracja fixture z kodu web: `TYPESCRIPT_MODULE=/opt/node-tools/node_modules/typescript node rust-port/engine/tests/barbarian_moves_gen_web_vectors.mjs` -> plik BIT-IDENTYCZNY z commitowanym JSON (cmp OK). Wektory są powtarzalne z gra/ @ 07d2fbd72.
- cargo +1.100.1 test --test suite_g04 barbarian_moves: 2 passed. Wynik z --nocapture: "7/80 steps identical", mismatch classes {different-count: 26, same-count-different-command: 47} - zgodnie z raportem Operatora. Pierwsza rozbieżność: seed 1 step 0 turn 6, jednostka 102 web (-1,2) port (0,1); obie pozycje są w odległości 2 od obozu (0,3), czyli remis, potwierdzone.
- cargo +1.100.1 test --test suite_g04 (pełna grupa): 512 passed / 0 failed (zgodnie z raportem).
- cargo +1.100.1 test --test suite_guard: 36 passed / 0 failed.
- Mutacja (K3), wykonana samodzielnie: KNOWN_IDENTICAL_STEPS 7 -> 8 => FAILED, `left: 7, right: 8`, tests/barbarian_moves_web_vectors.rs:234. Plik przywrócony, cmp OK.
- cargo +1.100.1 clippy --test suite_g04 -- -D warnings: czysto.
- python3 tests/suites/generate.py --check: OK (exit 0).
- git diff --check 0b7ffe755f HEAD: OK.
- node tools/i18n/check-new-code-en.mjs --mode error --base 0b7ffe755f: 0 trafień, 495 dodanych linii w zakresie.
- Brak polskich znaków w nowych plikach .rs i .mjs.

WERYFIKACJA ODWOŁAŃ (K2):
- barbarians.ts @ 07d2fbd72: decideBarbarianMoves 1820 (sygnatura zgodna z wywołaniem generatora), skipDefenselessCities 1857, allInTargets 1882, addForeignCityBlocks 1957, retreat 1963, atak sąsiada 1975, pościg 1988, firstStep 820-830 (`?? path[0] ?? null` w 830) - zgodne.
- units/setup.ts computePath 1019 - zgodne. ai-move-range.ts:61 farthestStepWithinBudget - zgodne.
- barbarians.rs: path_step 656, occupied 826-829 (bez miast obcych), decide_barbarian_moves 788, cleared_city_ids 886-900, orphan 866-870 - zgodne z opisem.

WSPÓŁMIERNOŚĆ Z DISPATCHEM:
- K1: wektory z kodu web przez AST/transpilację całego modułu barbarians.ts, 4 seedy x 20 tur = 80 kroków pojedynczej decyzji ruchu/ataku. Zgodne z dopiskiem D5 po r1 (pojedyncza decyzja, powtórzona 20 razy, reszta jako lista różnic).
- K2: lista różnic jest w większości z plik:linia, ale patrz ustalenia 1-3 poniżej.
- K3: mutacja, clippy/fmt, suite_guard, generate --check, git diff --check, check-new-code-en - wykonane i zgodne.

USTALENIA:
1. Raport (commit e5f19afd49, sekcja "WYNIK PORÓWNANIA", punkt 3, "Różna liczba komend (26 kroków)") podaje przyczynę (web pomija jednostkę, gdy firstStep zwraca null) jako NIE potwierdzoną. Dispatch K2 wymaga różnic z plik:linia. Wymagana poprawka w raporcie: albo prześledzić co najmniej jeden z 26 kroków różnej liczby komend (seed, step, jednostka, plik:linia), albo wprost zapisać, że 26 kroków pozostaje bez wyjaśnienia z plik:linia i zostaje jako otwarta pozycja. Wpisać to w BLOKADY lub NASTĘPNY KROK.
2. Ten sam raport, sekcja "Mechanizmy potwierdzone w kodzie", punkt 1 (tie-breaking, Dijkstra vs BFS): potwierdzony jest tylko jeden krok (seed 1 step 0, jednostka 102). Nagłówek "potwierdzone w kodzie" zawyża stopień dowodu dla całej klasy 73 kroków. Poprawka: zmienić nagłówek na "mechanizmy - jeden krok potwierdzony, reszta hipoteza" albo dodać pozostałe kroki.
3. Ten sam raport, punkt 5 (poza zakresem), zawiera odwołania niedokładne: "port barbarians.rs:~ 860-870" (orphan) należy zapisać jako konkretny zakres (wg kodu: 866-870); "port brak kosztów" dla budżetu ruchu nie ma plik:linia (należy wskazać miejsce, gdzie port liczy ruch, np. brak wywołania kosztu w path_step barbarians.rs:656-680, albo napisać, że port nie ma tej funkcji i podać miejsce wywołania przy ruchu). Kryterium K2 wymaga plik:linia dla każdej różnicy.
Żadne z ustaleń 1-3 nie dotyczy kodu testu ani src/; to poprawki treści raportu. Kod i testy są poprawne i zgodne z allowlistą.

BLOKADY:
1. Brak. Testy zielone, mutacja czerwona jak trzeba, allowlista zachowana.
2. Otwarta decyzja właściciela (poza zakresem Ewaluatora): czy pinowana luka (7/80) zostaje jako stan akceptowany, czy port ma być dopasowany w osobnych tematach. Raport Operatora już to wskazuje.

RUNDY: 2/10 (ta ocena: runda 2).

NASTĘPNY KROK: Obrona/Operator: poprawić treść raportu wg ustaleń 1-3 (bez zmian w kodzie testów; ewentualnie zmiana tylko w pliku raportu w katalogu runu). Potem Final Control. Bramki kodu są zielone na e5f19afd49.

DEPLOY/PUSH: NIE WYKONANO
