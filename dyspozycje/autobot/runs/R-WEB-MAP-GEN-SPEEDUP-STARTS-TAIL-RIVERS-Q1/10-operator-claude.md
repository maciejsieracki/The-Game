# R-WEB-MAP-GEN-SPEEDUP-STARTS-TAIL-RIVERS-Q1 — raport Operatora, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-GEN-SPEEDUP-STARTS-TAIL-RIVERS-Q1
GOAL: przyspieszyć generowanie mapy bez zmiany wyniku (cel: CPU pangea Standardowy 42 Dużo ≤ 75 s).
BAZA: b274ec019 (src identyczny z 0d3b4cdf0; b274 dodaje tylko test i raport obrony).
KANDYDAT (commit z kodem): 622798057 — gra/src/map/gen-helpers.ts (+47/−14).

## Co zmieniono (wszystko deterministyczne, bez zmiany reguł i kolejności iteracji)
- parseHexKey: bez split(',') i alokacji tablicy (ta sama wartość Number(parts[0]), Number(parts[1])).
- oceanConnectedWaterKeys: użycie parseHexKey zamiast split w pętli BFS.
- growRiverFromCoastInland: lokalny indeks przestrzenny RiverHexSpatialIndex dla pętli wzrostu, gdy sepIndex nie jest podany (ten sam wynik progu minPathSep; ten sam test hash).
- coveredCoastalKeysFromMainRivers: współrzędne kluczy przybrzeżnych parsowane raz (kolejność Set zachowana).
- generateRiverTree: płaskie tablice foreignQ/foreignR zamiast listy par (break przy progu bez zmian).
- clearRiverMarks: for..in zamiast Object.values (ta sama kolejność kluczy własnych).
Nie zmieniono: generator.ts, riverGenSwitch.ts, clusters.ts, gra/data, parametrów, newGameMapDefaults.ts.
Źródło zmian: zapas operatora r1 (refs/keep/SPEEDUP-r1-opwip-tracked cb7b5c673 / patch zapas-operatora-r1/gen-helpers-operator-r1.patch), zastosowany `git apply --3way` bez korekt treści.

## TESTY
### 1. Tożsamość skrótów (gra/tools/map-gen-hash-identity-test.cjs, 15 konfiguracji)
- Baza b274ec019 (przed zmianą): HASH-IDENTITY: PASS, 15/15 zgodne z REF_HASHES w pliku (referencja zebrana na 0d3b4cdf0; baza odtworzona niezależnie).
- Kandydat 622798057: HASH-IDENTITY: PASS, 15/15 OK, EXIT=0.
- Konfiguracje (15): pangea/kontynenty/ziemia × Mały/Standardowy × rzeki Normalnie/Dużo przy ziarnie 42 (12) + pangea Standardowy Dużo ziarno 7, kontynenty Standardowy Dużo ziarno 7, pangea Standardowy Dużo pustynia Dużo ziarno 42 (3). Wymóg ≥12 spełniony.
- Mutacja: w kopii pliku w worktree zmieniono `hexDistanceAxial(...) <= 1` na `<= 0` w coveredCoastalKeysFromMainRivers → pangea Mały rzeki Normalnie ziarno 42: FAIL, hash 5214f62e… ≠ ref bf8b9015… (HASH-IDENTITY: FAIL (1)). Plik przywrócony z kopii, cmp OK.

### 2. Czas CPU (process.cpuUsage, sekwencyjnie, 2 powtórzenia, baza i kandydat naprzemiennie, load 1,0–1,5 w całym przebiegu)
| konfiguracja | baza b274 rep1 / rep2 (s) | mediana | kandydat rep1 / rep2 (s) | mediana | stosunek |
|---|---|---|---|---|---|
| pangea Standardowy 42 Dużo | 58,9 / 56,9 | 57,9 | 27,9 / 26,8 | 27,4 | 2,1× |
| pangea Standardowy 42 Normalnie | 53,3 / 52,7 | 53,0 | 34,1 / 34,4 | 34,3 | 1,5× |
| kontynenty Standardowy 42 Dużo | 78,3 / 75,3 | 76,8 | 41,9 / 43,2 | 42,6 | 1,8× |
Kryterium ≤ 75 s dla pangea Standardowy 42 Dużo: SPEŁNIONE (mediana 27,4 s vs 57,9 s bazy na tym samym hoście).
Uwaga o liczbach: dispatch podawał 121 s dla kandydata 0d3b4cdf0 (pomiar TIMEATTR). Tu baza mierzona na tym hoście przy load ~1 wynosi 58 s, czyli inny host/obciążenie — NIE ROZSTRZYGNIĘTE, który pomiar jest miarodajny dla produkcji. Stosunek wewnątrz tego samego przebiegu jest wiarygodniejszy niż wartości bezwzględne.
Load w czasie pierwszego przebiegu bazy hash-testu wynosił ~21 (inne sesje); pomiary czasu z tego okresu NIE są użyte.

### 3. Pozostałe bramki (kandydat 622798057, chyba że zaznaczono)
- tsc --noEmit: exit 0, 0 błędów.
- logic-test: exit 0, LOGIC OK 213/213.
- tech-tree-test: exit 0, 20 pass / 0 fail.
- research-test: exit 0, 33 / 0.
- unit-replace-test: exit 0, 21/21.
- combat-test: exit 0, 6/6.
- map-gen-dry-patch-perf-test: exit 0, WYNIK OK (determinizm ziemia@123 hash 66098369 = 66098369).
- seed-world-sort-test: exit 0, mismatches 0.
- world-density-test: exit 1, 30 pass / 1 fail — IDENTYCZNIE na bazie (30 pass / 1 fail; przedistniejąca czerwona asercja).
- river-tree-compact-fixture-test: exit 1 (crash Node.js) — IDENTYCZNIE na bazie.
- river-grid-coverage-test: timeout 900 s — IDENTYCZNIE na bazie (timeout).
- river-map-scale-test: timeout 900 s — IDENTYCZNIE na bazie (timeout).
- river-path-adjacency-test: timeout 900 s — na bazie też timeout (riversMain 110 s vs 31 s na kandydacie, wynik testu niewidoczny w limicie).
- river-coast-streams-q47b-test: 12/0. river-confluence-edge-test: 2/0. river-density-test: 2/0.
- river-interior-coverage-test: 98/0. river-loop-test: 7/0. river-mouth-gap-enforce-test: 4/0. river-mouth-gap-scaled-test: 11/0.
- river-sea-buffer-test: 9/0. river-tree-proportion-test: 88/0. river-turn-window-test: 10/0. river-yield-both-sides-test: 7/0.
Dla testów zielonych na kandydacie NIE uruchomiono wersji bazowej (identyczność wyniku mapy dowodzi identycznego zachowania); czerwone i timeouty porównano z bazą.
NIE ZMIERZONO: river-grid-coverage, river-map-scale, river-path-adjacency nie zakończyły się w 900 s na żadnej wersji — ich asercje nie zostały sprawdzone.

Przypadek sprzątania: testy river-tree-compact-fixture tworzą pliki .river-tree-compact-fixture-*.cjs/ts w gra/tools; usunięte przed commitem (nie w commicie).

## BLOKADY
- Brak. Ograniczenie: testy river-grid-coverage / river-map-scale / river-path-adjacency nie kończą się w limicie 900 s (dotyczy też bazy) — ich wynik NIE ZMIERZONO.
- Liczby czasu bezwzględnego różnią się od TIMEATTR (121 s vs 58 s bazy); stosunek 1,5–2,1× zmierzony w jednym przebiegu.

## RUNDY
2/5 (runda 1 zakończona BLOCK bez commita, kod z zapasu operatora r1).

## NASTĘPNY KROK
Evaluator (SONNET) i Final Control: weryfikacja commita 622798057 (diff gen-helpers.ts, test tożsamości 15/15 z bazą b274ec019, mutacja, czasy). Opcjonalne kolejne optymalizacje (profil riversMain / riversFill) dopiero po FC — cel ≤ 75 s już osiągnięty.

## DEPLOY/PUSH: NIE WYKONANO
