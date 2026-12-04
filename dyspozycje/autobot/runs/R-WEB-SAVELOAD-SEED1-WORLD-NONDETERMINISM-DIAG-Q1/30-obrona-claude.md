STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-SAVELOAD-SEED1-WORLD-NONDETERMINISM-DIAG-Q1
GOAL: ustalić źródło różnic świata po założeniu stolicy (rzymianie, ziarno 1, T3, ustawienia maksymalne) — obrona Operatora rundy 2 po Evaluatorze ba212ca8d (zarzuty 1–8). Kryterium binarne (źródło POTWIERDZONE pomiarem + mutacją) NIE jest spełnione w tej rundzie.
ZMIANY/COMMIT: brak zmian w gra/src i gra/data. gra/tools/seed-world-probe.cjs: przy starcie rundy 2 w drzewie roboczym leżały NIEZACOMMITOWANE zmiany (tryb NO_RESEED, tryb summary z diffWorlds, nagłówek) — teraz zacommitowane w tej rundzie (uwaga: rejestr zarzutu 6 i 8 odnosi się do tej wersji), dane surowe w runs/…/evidence-r2/ (gzip), ten raport. Baza gry: d394d8c8f (runner jest jedyną różnicą względem c0451aa; build pomiarowy z gra/src tego samego kodu gry).
TESTY: (pomiary Chromium headless, swiftshader, ustawienia maksymalne z runnera: Trudny, koszty Wysoki, kultura/dyplomacja trudne, rivers=Dużo, civTypesCount=14, mapQuality/renderQuality=Wysoka; poziom maksymalny uznany za wg runnera, bo hak civTest pozwala na te wartości; zbudowano z `vite build` do scratchpad, nie do repo)
  - BAZA warm (jedna przeglądarka, nowy kontekst na przebieg), n=12: świat A md5 2b1ba1c8 x10; świat B md5 2cf4e4f9 x2 (warm-7, warm-9). Błędów 0.
  - BAZA cold (nowa przeglądarka na przebieg), n=4: A x3; B x1 (cold-1). Błędów 0.
  - MUTACJA C3_CHUNK_TIME_BUDGET_MS = 100000 (praktycznie brak yieldów czasowych w scene.ts:1361/2699/2852/2998), warm, n=12: A x10; B x2 (warm-2, warm-12). Błędów 0.
  - MUTACJA C3_CHUNK_TIME_BUDGET_MS = 0 (yield na każdym heksie), warm, n=1 wykonany: A x1. KOSZT: ~9,5 min na przebieg (100000: ~2 min) — pozostałe 11 przebiegów NIE ZMIERZONO w tej rundzie.
  - Różnica A vs B (summary, diffWorlds): menuCivId i playerStartHex identyczne; te same identyfikatory i pozycje miast (q,r) i te same ownerId; różni się civTypeId (przypisanie typu cywilizacji do właściciela AI), np. owner 1: babilonia (A) vs egipt (B); owner 4: germanie vs harappa; owner 7: grecy vs babilonia. Liczba rozbieżnych rekordów: miasta 39, jednostki 27 (zliczone przez runner; nie zdekomponowano pól jednostek).
  - Wniosek z mutacji: wyłączenie czasowych yieldów (budżet 100000) NIE usuwa rozjazdu (2/12 jak w bazie). Hipoteza r1 „przeplot yieldów scene.ts” NIE jest potwierdzona jako przyczyna; nie jest też obalona w pełni (budżet 0 zbadany tylko raz).
  - Bramki gry tsc/logic/tech-tree/research: NIE URUCHOMIONO — brak zmian w gra/src.
BLOKADY: (1) źródło rozjazdu niepotwierdzone (brak rejestru kolejności zdarzeń i PLIK:LINIA); (2) mutacja budżetu 0 — 1 z 12 przebiegów (czas); (3) nie zmierzono trybu NO_RESEED; (4) dump stanu nie zawiera skarbu/żywności/RNG.
RUNDY: 2/5 (runda 1: BLOCK 30-obrona c0451aa). Kolejna runda = Operator z tym samym ID: rejestr kolejności + mutacja budżetu 0 (≥12) + dekompozycja pól jednostek.

== ODPOWIEDŹ NA ZARZUTY ==

Zarzut 1 (brak surowych JSON i tabeli A/B dla bazy): PRZYJMUJĘ — naprawione.
- Surowe przebiegi (gzip, jeden plik na przebieg) w evidence-r2/base-warm/, evidence-r2/base-cold/, evidence-r2/m100k-warm/, evidence-r2/m0-warm/; podsumowania summary-*.json.gz (klasa A, klasa B, diffWorlds); logi *.log.
- Tabela A/B: patrz TESTY powyżej (liczby z surowego wyjścia summary).
- Uwaga: tabela r1 (19 przebiegów) NIE została odtworzona; r2 mierzy inną próbkę.

Zarzut 2 (brak mutacji budżetu 0 i 100000, ≥12 przebiegów każda): PRZYJMUJĘ — częściowo wykonane.
- 100000: 12/12 zrobione (A 10, B 2) — wykonane.
- 0: 1/12 zrobione — NIE ZMIERZONO w 11 pozostałych (9,5 min na przebieg; poza budżetem tej rundy).

Zarzut 3 (brak rejestru kolejności zdarzeń i wskazania PLIK:LINIA): PRZYJMUJĘ — NIE WYKONANO w tej rundzie. Bez dowodu wskazuję tylko kandydatów (NIEZWERYFIKOWANE):
- przypisanie typów AI do właścicieli w planie klastra: buildClusterStartPlan({seed,…}) w src/main.ts:11829 → src/game/cluster-start.ts:161–233 (aiOwnerCivMap.set w pętli po spawnPlan.slots); seed jest stały, więc sam seed nie wyjaśnia rozjazdu — trzeba sprawdzić wejścia (data.civs, aktywneTypy, map) pod kątem zależności od czasu/stanu asynchronicznego;
- przepisanie właściciela rywala: src/main.ts:12092–12107 (allocFreeRivalOwnerId, aiOwnerCivMap.set(ownerId, rivalCivId)) — kolejność spawnu rywali zależy od stanu cities/units w chwili wywołania.
Wykluczone w tej rundzie (mutacja): sam budżet czasu w scene.ts:1459 nie jest konieczny do rozjazdu (patrz TESTY).

Zarzut 4 (brak rozstrzygnięcia błąd gry vs artefakt, brak naprawy czerwony→zielony): PRZYJMUJĘ — NIE WYKONANO. Nie ma potwierdzonego źródła, więc nie wprowadzono naprawy i nie napisano testu. Rozstrzygnięcie zostaje otwarte (status: niezamknięte, nie „artefakt”).

Zarzut 5 (brak raportu Operatora rundy 2): PRZYJMUJĘ — ten plik (30-obrona-claude.md) zawiera wyniki rundy 2 (sekcja TESTY/BLOKADY/RUNDY). 10-operator-claude.md pozostaje raportem r1 (nie nadpisywano historii).

Zarzut 6 (runner nadpisuje Math.random bez opisu i bez trybu bez reseedu): CZĘŚCIOWO PRZYJMUJĘ / CZĘŚCIOWO ODRZUCAM.
- ODRZUCAM część „brak trybu bez reseedu” z dowodem: gra/tools/seed-world-probe.cjs, linia `if (process.env.NO_RESEED !== '1') await page.addInitScript(SEED_SCRIPT, …)` — tryb NO_RESEED=1 istnieje.
- PRZYJMUJĘ część „brak opisu”: nagłówek runnera opisuje teraz NO_RESEED i domyślny reseed (commit tej rundy).
- NIE ZMIERZONO: rozjazd w trybie NO_RESEED=1 (nie uruchomiono).

Zarzut 7 (zrzut bez skarbu, zapasu żywności, RNG): PRZYJMUJĘ — NIE WYKONANO. Zrzut (src/main.ts:32933, dumpState) zwraca turn, difficulty, awaitingFirstPlayerCity, playerStartHex, menuCivId, cities, units; brak skarbu, żywności i RNG. Rozszerzenie wymaga zmian w hooku (src) — poza zakresem tej rundy; NIE ZMIERZONO.

Zarzut 8 (runner nie klasyfikuje i nie porównuje pole po polu): ODRZUCAM z dowodem — gra/tools/seed-world-probe.cjs: funkcja diffWorlds(a,b) (porównanie miast i jednostek po id, pole po polu, z pierwszą różnicą) oraz tryb summary wywołuje ją dla każdego przebiegu klasy B (`classB: … diff: diffWorlds(refWorld.world, r.world)`). Wynik w evidence-r2/summary-base-warm.json.gz, np.: "cities id city3: A=[\"city3\",1,false,\"babilonia\",73,56] B=[\"city3\",1,false,\"egipt\",73,56]". Nie ma automatycznej klasyfikacji typu pola (civ vs pozycja) — to jest ręczna lektura diffu.

== POZOSTAŁE UWAGI ==
- Tryb summary wymaga ustawionej zmiennej SAVESTATE_DIST (nawet nieistniejącej), inaczej kończy się usage; nie naprawiono (nit).
- Chromium: auto-background przy >120 s w narzędziu — pomiary uruchamiano z jawnym timeout.
- Proces: commit podpisany; brak --no-gpg-sign.

DEPLOY/PUSH: NIE WYKONANO
NASTĘPNY KROK: runda 3 (Operator): (a) mutacja budżetu 0 ≥12 przebiegów w kilku wywołaniach; (b) rejestr kolejności zdarzeń budowy świata (hook w kopii worktree, nie w repo) dla przebiegów A i B tego samego ziarna; (c) wskazanie PLIK:LINIA zależności od kolejności w przydziale civTypeId właścicieli AI (main.ts:11829, cluster-start.ts:161–233, main.ts:12092–12107); (d) dekompozycja pól jednostek w rozjeździe; (e) po wskazaniu źródła: naprawa minimalna z testem czerwony→zielony albo uzasadnione zamknięcie.
