# R-WEB-MAPGEN-WORKER-VS-MAIN-WORLD-DIFF-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAPGEN-WORKER-VS-MAIN-WORLD-DIFF-Q1
GOAL: ustalić, dlaczego to samo ziarno daje różny świat w Workerze i w wątku głównym; którą ścieżką gra generuje świat dla gracza; czy po poprawce determinizmu (kandydat 227ffc9e1) ten sam numer ziarna daje ten sam świat niezależnie od ścieżki (Q59).

## Wynik w jednym zdaniu

Różnica z r4 (tabela #18) była mechanizmem w generatorze: komparatory `sort` wołające `rand()` w środku (gen-helpers.ts ×2, clusters.ts ×2). Na kandydacie 227ffc9e1, który ma już poprawkę 845d60b86 (`sortByKeyWithRandomTiebreak`), Worker i wątek główny dają identyczną mapę i identyczny świat dla wszystkich zmierzonych ziaren (123, 42, 777; gęstość domyślna i maksymalna). Kopia z cofniętymi czterema miejscami wraca do różnic w 3 z 4 par. Q59: TAK (z zastrzeżeniem o zakresie pomiaru, patrz niżej).

## Pomiary

Narzędzie: `gra/tools/seed-world-probe.cjs` z gałęzi dispatchów (bez zmian), Chromium headless, tryby: worker (domyślnie) i `FORCE_MAIN=1` (blokada `window.Worker` → fallback wątku głównego). Bundle: `vite build` z kandydata 227ffc9e1 z tymczasową instrumentacją hashowania mapy (`[WVM-HASH]`, tylko w kopii roboczej, usunięta przed raportem; drzewo wraca do czystego 227ffc9e1). Hash mapy = FNV-1a po posortowanych heksach (terrain/nakładka/rzeka), po `riverPaths` i po `startPositions`.

Kandydat 227ffc9e1 (poprawka obecna):

| ziarno | gęstość | tryb | md5 świata | start gracza | hexes / rivers / starts | nRivers |
|---|---|---|---|---|---|---|
| 123 | domyślna | worker ×2 | 0bcd203d | (90,55) | 6fc0b5d1 / eb47d84e / 84a1a72f | 220 |
| 123 | domyślna | main ×2 | 0bcd203d | (90,55) | 6fc0b5d1 / eb47d84e / 84a1a72f | 220 |
| 42 | domyślna | worker ×2 | 49bf74cd | (57,54) | 94da2ec9 / f9a76d08 / bfb0d246 | 217 |
| 42 | domyślna | main ×2 | 49bf74cd | (57,54) | 94da2ec9 / f9a76d08 / bfb0d246 | 217 |
| 777 | domyślna | worker ×1 | b855333d | (132,58) | 73c10f1b / 8ce0bb81 / 1c34883d | 233 |
| 777 | domyślna | main ×1 | b855333d | (132,58) | 73c10f1b / 8ce0bb81 / 1c34883d | 233 |
| 123 | MAX (DENSITY=max) | worker ×1 | a29533e7 | (59,70) | 5deb9ca1 / 54394f22 / 8b6a1313 | 258 |
| 123 | MAX | main ×1 | a29533e7 | (59,70) | 5deb9ca1 / 54394f22 / 8b6a1313 | 258 |
| 42 | MAX | worker ×1 | 62c78972 | (93,64) | 789b0a5d / 78d7b7bf / b6685b22 | 264 |
| 42 | MAX | main ×1 | 62c78972 | (93,64) | 789b0a5d / 78d7b7bf / b6685b22 | 264 |

Dodatkowo: hash mapy wewnątrz Workera = hash mapy po odbiorze w wątku głównym (structured clone nie zmienia danych) — we wszystkich przebiegach.

Kopia przed poprawką (cztery miejsca `sort` przywrócone do formy z `rand()` w komparatorze; diff: `dowod-kopia-przed-poprawka-sort.diff`):

| ziarno | gęstość | worker: md5 / start / hexes / nRivers | main: md5 / start / hexes / nRivers | wynik |
|---|---|---|---|---|
| 123 | domyślna | e9dc8f71 / (90,56) / 56d25391 / 200 | 62ef6119 / (90,56) / db486a85 / 211 | RÓŻNE (mapa, rzeki, starty, liczba miast 42 vs 43) |
| 42 | domyślna | 7ca5be69 / (57,54) / ea047eb6 / 227 | b25344ad / (130,62) / c33dec05 / 220 | RÓŻNE (mapa, rzeki, start) |
| 123 | MAX | bef128e3 / (57,72) / 72b82181 / 231 | bef128e3 / (57,72) / 72b82181 / 231 | ZGODNE |
| 42 | MAX | 77bfd17e / (94,65) / ad922b7c / 236 | d7968295 / (94,65) / 8a25833c / 255 | RÓŻNE (mapa, rzeki, starty; start gracza zgodny) |

Zgodność z r4: kopia przed poprawką daje dla workera te same starty co r4 (s123 (90,56), s42 (57,54)); dla wątku głównego start (130,62) przy r4 (131,62). md5 nie są identyczne z r4 (r4 była na starszej bazie) — NIE ZMIERZONO dokładnie, tylko wzorzec.

## Warstwy (krok 2)

Pierwsza różniąca się warstwa w kopii przed poprawką to mapa: hash heksów i ścieżek rzek różni się już po generacji, zanim ruszy cokolwiek z logiki startów. Starty różnią się w 3 z 4 par, a liczba miast w jednej parze (123 domyślne: 42 vs 43) bez zmiany startu. Rozbicie mapy na terren vs rzeki vs nakładki NIE ZMIERZONO (hash łączy wszystkie trzy).

## Mechanizm (krok 3)

Wykluczone (z pomiaru lub kodu):
- flagi riverGen: przekazywane jawnie w żądaniu do Workera (`riverGenEnabled`, `riverGenPhase` w mapGenAsync.ts / genWorker.ts); wartości są takie same w obu ścieżkach.
- `Math.random` w generatorze: `grep` po `gra/src/map` nie daje wywołań poza komentarzami.
- `Date.now`/`performance.now` w generacji: tylko w fallbacku seeda (seed=0) i w profilu/postępie; nie wpływa na wynik przy podanym ziarnie.
- przy clone: wynik Workera jest bit-w-bit ten sam po odbiorze (hash identyczny).

Przyczyna (dowód przez kopię, nie tylko przez czytanie): cztery komparatory sortowania wołają `rand()` wewnątrz funkcji porównującej:
- gen-helpers.ts ~10085 `mouths.sort((a,b)=> a.d-b.d || ctx.rand()*2-1)` (tryPlaceMainRiverFromCoast),
- gen-helpers.ts ~11460 `mouths.sort(... gridCtx.rand() ...)` (bootstrapMainRiversFromCoast),
- clusters.ts `pickCenterInMassSpread` (`rand()` w komparatorze),
- clusters.ts `pickCapitalHexInRegion` (`jitter = rand()*0.01` w komparatorze).

Liczba wywołań komparatora i kolejność zależą od przebiegu algorytmu sortowania, więc strumień `rand()` rozjeżdża się, gdy to samo sortowanie idzie inną ścieżką w innym silniku/izolacie (Worker vs wątek główny). Wcześniejszy pomiar SEED1ND (r3) pokazał 16 vs 17 wywołań komparatora na tej samej tablicy i tym samym strumieniu, zależnie od tieru JIT — tego pomiaru nie powtarzałem. Dowód tutaj: przywrócenie czterech miejsc odtwarza różnicę (3 z 4 par), usunięcie tej formy w 845d60b86 (`sortByKeyWithRandomTiebreak`: klucze losowe pobierane z góry, komparator spójny) usuwa różnicę (7 z 7 par zgodnych).

Zastrzeżenie: przy MAX dla ziarna 123 kopia przed poprawką NIE dała różnicy (1 para). Mechanizm zależy od danych, nie wszystkie ziarna go ujawniają. NIE ZMIERZONO: czy jest drugi, niezależny mechanizm, który nie wychodzi przy żadnym z pięciu zmierzonych ziaren.

## Ścieżka dla gracza (krok 4)

- Nowa gra: `main.ts` ~51476 (`doStartGame`) wywołuje `generujSwiatAsync` z `genOpts` (gęstość, trudność, liczba cywilizacji). `generujSwiatAsync` (mapGenAsync.ts) próbuje najpierw Worker (`genWorker.ts?worker&inline`); fallback na wątek główny tylko gdy konstruktor Workera rzuci wyjątek albo worker zwróci błąd (`onerror`/typ `error`). W zwykłej przeglądarce ścieżką dla gracza jest więc Worker.
- Ponowne wygenerowanie przy `trySeed` (main.ts ~51851) też idzie przez `generujSwiatAsync`, czyli Worker.
- Wczytanie zapisu (main.ts ~51353, `loadMapForSave`): najpierw `mapSnapshot` z zapisu; generator tylko przy uszkodzonym snapshocie (`load-map-source.ts`). Zapisy v3 zawsze mają snapshot (ustalone w OLDSAVES #282, tutaj nie powtarzane).
- Fallback na wątek główny jest używany tylko w pomiarze FORCE_MAIN, w zwykłej grze nie pojawia się, chyba że Worker nie działa.

## Q59 (krok 5)

TAK, z dowodem: na kandydacie 227ffc9e1 ten sam numer ziarna daje tę samą mapę (hexy, rzeki, starty) i ten sam świat gracza (miasta, jednostki, md5) niezależnie od ścieżki Worker/wątek główny. Zmierzone ziarna: 123, 42 (po dwa przebiegi na tryb), 777 (jeden przebieg na tryb); gęstość domyślna i maksymalna dla 123 i 42.

Zakres: jedna maszyna, headless Chromium z swiftshader. Dotyczy tylko zmierzonych ziaren. Poprawka obejmuje wyłącznie sortowanie z `rand()` w komparatorze; inne przyszłe źródła niedeterminizmu nie są tu wykluczone.

Skutek dla gracza: ten sam numer ziarna w menu daje ten sam świat po wejściu w grę, bez względu na to, czy generacja poszła przez Worker czy przez fallback.

## Zmiany w kodzie

Brak zmian w `gra/src` zacommitowanych w tym temacie. Poprawka już jest w 227ffc9e1 (845d60b86), nie była potrzebna nowa. Tymczasowa instrumentacja i kopia przed poprawką zostały wycofane (`git checkout` plików, usunięty `wvm-hash.ts`). Zachowany jest tylko dowód: `dowod-kopia-przed-poprawka-sort.diff`.

## Testy

- Pomiar: 22 przebiegi probe — 14 na kandydacie 227ffc9e1 (7 par worker/main) i 8 na kopii przed poprawką (4 pary, w tym 2 przy MAX). Wyniki z plików JSON (scratchpad sesji) w tabelach powyżej.
- `gra/tools/seed-world-probe.cjs` bez zmian (użyty z gałęzi dispatchów).
- Testy jednostkowe nie były uruchamiane (zmian w kodzie brak).

## Otwarte / NIE ZMIERZONO

- Podział różnicy mapy na terren / rzeki / nakładki — NIE ZMIERZONO.
- Dokładna przyczyna „tieru JIT” (liczba wywołań komparatora) — tylko cytowany pomiar z SEED1ND, nie powtórzony.
- Kopia przed poprawką dla ziarna 123 przy MAX — brak różnicy w jednym przebiegu; NIE ZMIERZONO, czy to wyjątek danych, czy szum.
- Przeglądarki inne niż Chromium — NIE ZMIERZONO.

## BLOKADY

Brak blokad. Zmiany kodu nie były potrzebne, więc nie ma wymaganej poprawki z testem czerwony→zielony.

## RUNDY

1/5. Brak powtórek.

## NASTĘPNY KROK

Orkiestrator: Q59 — odpowiedź TAK z zastrzeżeniem (zakres pomiaru) do rozpatrzenia w turnieju/przez właściciela. Nie ma kolejnej bramki dla tego tematu. Dla pełnego obrazu można rozważyć osobny pomiar na drugim silniku/przeglądarce (poza zakresem tego tematu).

DEPLOY/PUSH: NIE WYKONANO
