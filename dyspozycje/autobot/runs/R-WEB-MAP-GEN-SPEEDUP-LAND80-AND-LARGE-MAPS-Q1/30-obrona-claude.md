# R-WEB-MAP-GEN-SPEEDUP-LAND80-AND-LARGE-MAPS-Q1 — obrona Operatora (runda 1, odpowiedź na raport Evaluatora)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (wydajność generatora; wynik mapy bez zmian — potwierdzone skrótami przy maksimum ustawień)
TEMAT: R-WEB-MAP-GEN-SPEEDUP-LAND80-AND-LARGE-MAPS-Q1
GOAL: ta sama mapa dla tego samego ziarna, krótszy czas generowania przy 80% lądu i dużych mapach.
KANDYDAT (kod, bez zmian w tej obronie): 8f52782089e046d58aca5fd1a542fd22f2d849f5
BAZA: origin/main 032cc1cc5084c91d902ad5e943fb74f57e6dbb18
Raport Evaluatora: 4d8e56892eba5a1f6b00c7a0c348704ef2b7419f

Zmiany w kodzie w tej obronie: BRAK (nie było zarzutu wymagającego zmiany kodu, patrz zarzut 3). Zmiany w tej rundzie: pomiary, logi, narzędzia pomiarowe w `pomiary/`, ten raport.

## Zasada testowania: co uznano za maksimum

- Suwaki gęstości (zasoby, rzeki, pustynia, las, rzeźba): wszystkie na „Dużo” (najwyższy poziom z `DENSITY_MENU_LABELS` = `['Mało','Normalnie','Dużo']`).
- Udział lądu: 80% (wartość z dispatchu). Maksimum kodowe to 0,85 (clamp w `newGameMapDefaults.ts:469`) — NIE ZMIERZONO.
- Typ: pangea, rozmiar Standardowy (oraz jeden pomiar Duży, patrz zarzut 2).
- Poprzednie pomiary w rundzie 1 były z rzekami „Normalnie”; obecne pomiary są na maksimum (rzeki „Dużo”). Stare pliki `base80-*.json` / `cand80-*.json` zostają jako historia.

## Odpowiedzi na zarzuty

### Zarzut 1 — pomiar czasu niezgodny z dispatchem: PRZYJMUJĘ (poprawione w tej rundzie)

Wykonano pełny plan: 3 ziarna (42, 7, 123) × 2 powtórzenia × {baza, kandydat}, naprzemiennie w parach, sekwencyjnie, to samo okno maszyny, czas z `Date.now()` wokół `generujSwiat`, load average (1 min) zapisany przed i po w każdym JSON-ie. Skrypt: `pomiary/narzedzia/time-gen.cjs`, kolejność: `pomiary/narzedzia/run-all.sh`.

| ziarno | powt. | baza [s] | kandydat [s] | zmiana |
|---|---|---|---|---|
| 42 | 1 | 209,3 | 134,1 | −36% |
| 42 | 2 | 198,0 | 81,7 | −59% |
| 7 | 1 | 261,8 | 140,1 | −46% |
| 7 | 2 | 246,8 | 153,3 | −38% |
| 123 | 1 | 227,8 | 126,3 | −45% |
| 123 | 2 | 341,0 | 212,2 | −38% |

- Mediana całości (6 par, 80% lądu, maksimum): baza **237,3 s**, kandydat **137,1 s** → **−42%**.
- Każda z 6 par pokazuje przynajmniej −36%; próg ≥15% jest spełniony z zapasem.
- Obciążenie (load 1 min) w trakcie pomiarów: 6,2–19,6 (zapisane w JSON `loadStart`/`loadEnd`). Pomiary są w tym samym oknie tylko parami, nie co do sekundy; rozrzut między powtórzeniami jest duży (np. kandydat s42: 134 vs 82 s), dlatego mediana i pary, a nie pojedyncza próbka.
- Pliki: `pomiary/max-base-s{42,7,123}-r{1,2}.json`, `pomiary/max-cand-s{42,7,123}-r{1,2}.json`.

### Zarzut 2 — brak profilu po zmianach, Dużego/Super Ogromnego, przeglądarki, 70%: PRZYJMUJĘ częściowo

- **Profil po zmianach — zmierzono** (kandydat, 80%, Standardowy, pangea, ziarno 42, maksimum, `node --cpu-prof`): `pomiary/profil-kandydat-80-pangea-s42-selftime.txt`. Top self-time: `bfsStream` 33,9%; `clearRiverMarks` 8,9%; `interiorCoverageForMass` 8,7%; `generateRiverTree` 4,2%; `riverTreeAddBranches` 4,0%; GC 4,0%; `markRiverPath` 3,7%; `enforceRiverTreeParentRatio` 2,3%.
- **Uczciwa korekta wniosku z rundy 1:** w profilu przed zmianami (`profil-baza-80-pangea-s42-selftime.txt`) `bfsStream` miał 74,9 s, po zmianach 77,2 s (przy innym obciążeniu, profil próbkuje cały czas wykonania, nie tylko ten fragment). **Profil NIE potwierdza zysku z optymalizacji `bfsStream`.** Zysk w fazie `starts` (pole `mapGenTimings.starts` w JSON-ach: mediana rzędu 2× mniej po zmianach) pochodzi co najmniej częściowo z indeksu `children()` w `enforceRiverTreeParentRatio` (self-time 16,2 s → 5,2 s w profilach). Który z dwóch zmian daje jaki procent zysku — **NIE ROZSTRZYGNIĘTO** (wymagałoby pomiaru z wyłączaniem każdej zmiany osobno, nie wykonano). Zysk całości jest zmierzony; atrybucja nie.
- **Duży rozmiar — zmierzono 1 parę, jedno powtórzenie** (80%, pangea, ziarno 42, maksimum): baza **915,5 s**, kandydat **292,0 s** (−68%), skrót mapy identyczny (`ba995de0a33da24130c358a49f643c0c`). Pliki: `pomiary/duzy-base-s42-r1.json`, `pomiary/duzy-cand-s42-r1.json`. Brak powtórzeń i brak ziaren dodatkowych — to jest pojedyncza próbka.
- **Super Ogromny — NIE ZMIERZONO.** Według raportu FC ~50 min w Node na bazie; pomiar nie mieścił się w czasie rundy.
- **Przeglądarka (Chromium) — NIE ZMIERZONO.** Brak pomiaru w przeglądarce w tej rundzie.
- **70% lądu — NIE ZMIERZONO.** Pomiar tylko 80% (oraz 85% — NIE ZMIERZONO).
- **Złożoność 2–4 najdroższych faz (n² w liczbie heksów) — NIE OSZACOWANO** w tej rundzie; podano tylko udziały czasu z profilu.

### Zarzut 3 — test tożsamości nie wykrywa zmiany kolejności `children()`: PRZYJMUJĘ (fakt potwierdzony dowodem)

- Wykonano mutację: w `children()` sortowanie malejąco (`out.sort((a, b) => b - a)`) na kopii kodu kandydata, pełny zestaw 16 konfiguracji: **HASH-IDENTITY: PASS 16/16** (`pomiary/mutacja-children-desc-16.log`). Zarzut jest więc poprawny: test tożsamości nie wykrywa tej klasy zmiany.
- Równoważność kodu NIE opiera się na tym teście, tylko na dowodzie strukturalnym, który przedstawiam do sprawdzenia przez FC:
  1. Pętla bazowa iteruje `i` rosnąco i zwraca dokładnie te `i`, dla których: `kinds[i] === kind`, `paths[i]` niepuste, a klucz startu `hexKey(start)` należy do `parent` (zbiór kluczy rodzica).
  2. Nowa wersja indeksuje każdą ścieżkę `i` (z niepustym `paths[i]` i niepustym `kinds[i]`) dokładnie raz — w kubełku `startsByKind[kind][hexKey(start)]`. Zbiór `parent` ma każdy klucz raz, więc każde `i` trafia do wyniku co najwyżej raz.
  3. Zbiór zwróconych indeksów jest więc równy zbiorowi z pętli bazowej, a `out.sort((a,b)=>a-b)` daje tę samą sekwencję co rosnące `i` z pętli bazowej.
  4. Warunek `kind == null` w nowej wersji odpowiada `kinds[i] !== kind` w bazowej dla każdego niepustego `kind` (wywołania z `kind` z typu `RiverPathKind`, nie `null`).
  Wniosek: wynik `children()` jest identyczny jak w bazie dla KAŻDEGO wejścia, nie tylko dla 16 konfiguracji. Ta równoważność jest dowodem statycznym.
- Test tożsamości pozostaje więc narzędziem wykrywania regresji (a nie dowodem równoważności tej zmiany). Nie zmieniano skrótów referencyjnych ani testu.

### Zarzut 4 — raport nie jest odtwarzalny (brak logów tożsamości w commicie): PRZYJMUJĘ (naprawione)

Logi są teraz w `pomiary/`, wygenerowane w tej rundzie:
- `pomiary/tozsamosc-baza-16.log` — baza 032cc1cc5, skrypt testu z kandydata (ta sama wersja testu, z obsługą `landFraction`): **HASH-IDENTITY: PASS**, 16 × OK (w tym `pangea-Maly-rzNormalnie-land80-s42`, skrót referencyjny `d0d077058d74177edce482893d803fff` z bazy).
- `pomiary/tozsamosc-kandydat-16.log` — kandydat 8f52782: **HASH-IDENTITY: PASS**, 16 × OK.
- Poprzedni log „15/0 bazy” i `tozsamosc-kandydat-16.log` z rundy 1 nie były w commicie; zastępują je powyższe pliki.
- Dodatkowo skróty mapy przy maksimum ustawień (rzeki/pustynia/las/zasoby/rzeźba = Dużo, 80% lądu): **baza = kandydat we wszystkich 7 parach** (`max-*` i `duzy-*`, pole `hash` w JSON-ach; s42 `c222f0cf…`, s7 `ff498fb8…`, s123 `3a2c8568…`, Duży s42 `ba995de0…`).
- Narzędzia do odtworzenia: `pomiary/narzedzia/` (time-gen.cjs, run-all.sh, run-extra.sh, selftime.cjs, logi wyjścia `run-all.out.txt`, `run-extra.out.txt`). Skrypty czytają ścieżki bazy z katalogu roboczego; baza była eksportem `git archive 032cc1cc5` do katalogu tymczasowego (nie w repo).

### Zarzut 5 — pięć bramek referencyjnych nieuruchomionych: PRZYJMUJĘ (uruchomione)

Wynik na kandydacie 8f52782 (`pomiary/bramki-kandydat.log`, `pomiary/tsc-kandydat.log`):
- `npx tsc --noEmit` (gra/): exit 0.
- `tools/logic-test.cjs`: LOGIC OK (213/213).
- `tools/tech-tree-test.cjs`: 20 pass, 0 fail.
- `tools/research-test.cjs`: PASSED 33 / FAILED 0 / TOTAL 33.
- `tools/unit-replace-test.cjs`: WSZYSTKIE TESTY ZIELONE (21/21).
- `tools/combat-test.cjs`: COMBAT TEST 6/6 pass.
- `tools/map-gen-regression-sections.cjs` (opcjonalne w dispatchu): NIE URUCHOMIONO w tej obronie — powód: czas pomiarów (pełny zestaw 12 przebiegów + profil + Duży zajęły większość rundy). Do uruchomienia w FC.

## Podsumowanie dla orkiestratora

- Główny wynik (80% lądu, maksimum ustawień, Standardowy, pangea): mediana **−42%** (237,3 s → 137,1 s; 6 par, 3 ziarna × 2 powtórzenia); skróty mapy identyczne we wszystkich parach.
- Duży (1 para): **−68%** (915,5 s → 292,0 s), skrót identyczny.
- Wiarygodność: zmiana `children()` ma dowód strukturalny (zarzut 3); test tożsamości jej nie wykrywa, co zapisano jawnie.
- Nie wiadomo, która z dwóch zmian daje jaki zysk (profil nie potwierdza zysku bfsStream) — ważne dla decyzji o kolejnej rundzie (np. `clearRiverMarks` ~9% i `interiorCoverageForMass` ~9% to kolejne kandydaty).
- NIE ZMIERZONO: Super Ogromny, przeglądarka, 70% i 85% lądu, złożoność faz, map-gen-regression-sections.

RUNDY: 1/5 (runda operatora 1/5; obrona w tej samej rundzie, kod bez zmian)
NASTĘPNY KROK: FC (Sonnet): (a) przegląd dowodu równoważności `children()` z sekcji zarzutu 3; (b) map-gen-regression-sections.cjs; (c) ewentualnie atrybucja zysku (wyłączenie zmiany bfsStream) na 1–2 ziarnach; decyzja o zamknięciu tematu wg wyniku FC.
DEPLOY/PUSH: NIE WYKONANO
