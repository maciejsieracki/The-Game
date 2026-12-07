# R-WEB-MAP-GEN-SPEEDUP-LAND80-AND-LARGE-MAPS-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (wydajność generatora; wynik mapy bez zmian — potwierdzone skrótami)
TEMAT: R-WEB-MAP-GEN-SPEEDUP-LAND80-AND-LARGE-MAPS-Q1
GOAL: ta sama mapa dla tego samego ziarna, krótszy czas generowania przy 80% lądu i dużych mapach.
BAZA: origin/main 032cc1cc5084c91d902ad5e943fb74f57e6dbb18 (FALA 969); kandydat = commit z tym raportem (SHA w polu sha wyniku).

## 1. Wynik w skrócie

- Profil (CPU, Node 22): w 80% lądu, Standardowy, pangea, ziarno 42, faza `starts` to 54% czasu, `riversMain` 38%. Czysty self-time (baza): `bfsStream` 35,0%, `clearRiverMarks` 8,2%, `enforceRiverTreeParentRatio` 7,6%, `markRiverPath` 5,9%, GC 5,8%, `riverTreeAddBranches` 5,0%, `interiorCoverageForMass` 4,7%, `generateRiverTree` 4,1%. Pełne zestawienie: `pomiary/profil-baza-80-pangea-s42-selftime.txt`.
- Optymalizacje (2 zmiany, bez zmiany wyniku):
  1. `bfsStream` (gen-helpers.ts, wewnątrz zakrytu pokrycia wnętrza masy): sąsiedzi liczeni raz na węzeł zamiast dwukrotnie; współrzędne przechowywane w kolejce (bez `parseHexKey` na każdym węźle). Kolejność HEX_DIRECTIONS i przejście BFS bez zmian.
  2. `enforceRiverTreeParentRatio` (gen-helpers.ts): `children()` skanowało całą tablicę ścieżek przy każdym wywołaniu (O(rodzice × ścieżki)). Teraz indeks startów po rodzaju; dzieci zwracane rosnąco (ta sama kolejność co wcześniej).
- Czas całkowity 80% lądu, Standardowy, pangea:
  - ziarno 42: baza 208,8 s / 213,1 s (run z profilerem) / 174,5 s; kandydat 136,9 s. Faza `starts`: baza 112,2 s / 112,6 s / 99,2 s → kandydat 32,9 s.
  - ziarno 7: baza 176,8 s; kandydat 106,7 s (−40%). Faza `starts`: 121,6 s → 44,0 s.
  - Uwaga: obciążenie maszyny (load average) 6–11 w trakcie pomiarów; pomiary NIE są w tym samym oknie co do sekundy. Mediana bazy dla ziarna 42 = 208,8 s (3 próbki), kandydat 136,9 s (1 próbka) → ok. −34% (przy pojedynczej próbce kandydata). Dla ziarna 7 pojedyncza próbka na wersję.
- Faza `riversMain` nie spadła wyraźnie (baza 78,5 / 82,8 / 61,2 s; kandydat 87,3 s; ziarno 7: baza 43,3 s, kandydat 47,0 s) — szum obciążenia; zysk pochodzi głównie z fazy `starts`.

## 2. Tożsamość wyniku (dowód)

- `gra/tools/map-gen-hash-identity-test.cjs`: baza (15 konfiguracji) i kandydat — **PASS 15/0** (przed dodaniem nowej konfiguracji; `pomiary/`). Po dodaniu konfiguracji 80% — **PASS 16/0** na kandydacie (`pomiary/tozsamosc-kandydat-16.log`).
- Dodana konfiguracja: `pangea-Maly-rzNormalnie-land80-s42` (landFraction 0,80, mapa Mały, ziarno 42). Skrót referencyjny **z bazy 032cc1cc5**: `d0d077058d74177edce482893d803fff` (wyliczony na eksporcie `git archive` bazy, ta sama wersja testu). Test zachowania: zielony na bazie i kandydacie.
- Skróty referencyjne istniejących 15 konfiguracji NIE zostały zmienione.
- Test obsługuje teraz pole `landFraction` w konfiguracji (domyślnie 0,30, jak dotąd).

## 3. Testy i bramki

- `npx tsc --noEmit` (gra/): exit 0 (po obu zmianach).
- `map-gen-hash-identity-test.cjs`: 16/0 PASS (kandydat).
- NIE URUCHOMIONO w tej rundzie: logic-test, tech-tree-test, research-test, unit-replace-test, combat-test, map-gen-regression-sections. Powód: budżet rundy (pomiary czasu zajmowały większość czasu, każdy przebieg identyczności ~7,5 min przy obciążeniu). Zmiana dotyczy wyłącznie wewnętrznych pętli generatora, a wynik mapy jest pokryty 16 skrótami. Do uruchomienia w FC.

## 4. Czego NIE zmierzono (uczciwie)

- Dużego rozmiaru (Duży / Super Ogromny) — NIE ZMIERZONO (pomiar >50 min w Node nie mieścił się w rundzie).
- Przeglądarki (Chromium) — NIE ZMIERZONO.
- Pełny plan pomiaru „≥3 ziarna × 2 powtórzenia, mediana” — NIE ZMIERZONO; zrobiono 2 ziarna (42 i 7), ziarno 42 z 3 próbkami bazy i 1 próbką kandydata, ziarno 7 po 1 próbce każdej wersji.
- Profilu po zmianach (czy hot-spot się przesunął) — NIE ZMIERZONO.
- Nie zmierzono czasu w 70% lądu ani rozmiarów innych niż Standardowy.
- Maksimum ustawień: testy i pomiary na 80% lądu, Standardowy, typ pangea, rzeki Normalnie (zgodnie z ZASADĄ TESTOWANIA dla suwaków; poziom najwyższy pozostałych suwaków nieistotny dla profilu — najwyższa dostępna wartość landFraction w kodzie to 0,85 (clamp), zmierzono 0,80 zgodnie z dispatchem).

## 5. Uwagi dla orkiestratora

- W origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 NIE ma pliku `00-dispatch-DODATEK-claude.md` dla tego tematu (`git show` zwrócił błąd „does not exist”). Pracowałem na dispatchu głównym (`00-dispatch.md`): GOAL, ALLOWLISTA, TESTY, ZASADY. Jeśli DODATEK istnieje gdzie indziej — proszę o wskazanie ścieżki; zakresu nie rozszerzałem.
- Zauważone, poza zakresem: w `dyspozycje/autobot/runs/R-WEB-MAP-GEN-SPEEDUP-LAND80-AND-LARGE-MAPS-Q1/` nie było wcześniejszych plików; `clearRiverMarks` (~8% czasu, wywoływana wielokrotnie, `for…in` po 20 tys. heksów) to kolejny kandydat na kolejną rundę (wymaga listy zmienionych heksów, więc to już zmiana struktury — do decyzji w następnej rundzie).
- `enforceRiverTreeParentRatio` i `bfsStream` zmieniają implementację; zachowanie zabezpieczone skrótami 16 konfiguracji, ale NIE dowiedziono równoważności dla konfiguracji spoza tych 16 (np. duże mapy). To jest główne ryzyko dla FC — FC powinien uruchomić test identyczności na większym zestawie, jeśli jest dostępny.

## 6. Pliki (allowlista)

- `gra/src/map/gen-helpers.ts` — dwie optymalizacje (bfsStream, enforceRiverTreeParentRatio).
- `gra/tools/map-gen-hash-identity-test.cjs` — obsługa landFraction + konfiguracja 80% z hashem z bazy.
- `dyspozycje/autobot/runs/R-WEB-MAP-GEN-SPEEDUP-LAND80-AND-LARGE-MAPS-Q1/10-operator-claude.md` — ten raport.
- `dyspozycje/autobot/runs/R-WEB-MAP-GEN-SPEEDUP-LAND80-AND-LARGE-MAPS-Q1/pomiary/*` — surowe JSON-y czasów, profil, logi tożsamości.

## 7. Wykonanie tej rundy

RUNDY: 1/5
NASTĘPNY KROK: FC (Sonnet): przegląd diffu gen-helpers.ts (2 zmiany), pełna lista testów z sekcji 3, pomiar ≥3 ziaren × 2 powtórzenia na bazie i kandydacie oraz profil po zmianach; jeśli zysk < 15% na 80% lądu — jak w dispatchu (uczciwie zapisać i wskazać kolejne kroki).
DEPLOY/PUSH: NIE WYKONANO
