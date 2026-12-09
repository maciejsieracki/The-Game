STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1
GOAL: Kompletny zestaw macierzy wartości efektywnych parametrów rzek (po jednej macierzy na parametr; wymiary: typ lądu, wielkość mapy, poziom „Rzeki”, masa lądu), z tabelą kompletności względem kodu gra/src. Gra nie jest zmieniana.
ZMIANY-COMMIT: allowlista dyspozycje/autobot/runs/R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1/** (bez zmian w gra/). Baza: 19084dc2bd27850eaa9ff0e5312c98910f141292. SHA: czubek commita w polu `sha` odpowiedzi.
  - PARAMETRY-MACIERZE.md: spis treści, 36 macierzy, tabela stałych, próbka 15 komórek, kontrole własne.
  - parametry-macierze.json: ta sama treść, maszynowo (meta, stale, macierze, probka, rozmiary, checks).
  - KOMPLETNOSC.md: tabela kompletności (A: eksportowane i wywołane; B: nieeksportowane, odczyt z kodu; C: przełączniki; D: pokrycie wymogu; E: polecenia odtwarzające).
  - pomiary/params-entry-v3.ts i pomiary/params-dump-v3.cjs: narzędzie (esbuild bundle realnych funkcji gra/src; bundle poza repo).

TESTY:
  - Generowanie: `ESBUILD_PATH=<esbuild/lib/main.js> node pomiary/params-dump-v3.cjs <repo>/gra <bundle poza repo> <runs-dir>` — exit 0, 33 → 36 macierzy po dopisaniu sekcji R (stałe z 34 pozycji).
  - (a) Determinizm: dwa kolejne uruchomienia → JSON i MD identyczne bajtowo (`cmp`): TAK.
  - (b) Próbka: 15 komórek (ziarno 42) zapisana w sekcji „Próbka weryfikacyjna”. CZĘŚCIOWO: próbka jest odczytem z tych samych wywołań, nie niezależnym przeliczeniem ręcznym. Ręczne wzory (F-TREEWANT, G-TYP-WANT, R-PANGEA-*) są zapisane z kodu i policzone tym samym wzorem; nie ma tu testu niezależnego od kodu. Porównanie z params-effective-v2.md (runs/R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-BY-LEVEL-AND-FIX-CONCLUSIONS-Q1): zgodne tabela B (minLen, maxLen, gridTraceMinLen, feederMinLen, hardMeanderLen, mouthTailLen, minInlandFromSea, reliefSearchMax, expandSourceRadius, feederSourceSepMult) i C1/D.
  - Kontrole własne narzędzia: over5 niezależny od poziomu (TAK); avg zależy od poziomu w masach 930–2000 (TAK); riverTreeMinMass = 57 (TAK); etykieta Super Huge (TAK).
  - (c) Kompletność: KOMPLETNOSC.md — bez niewyjaśnionych pominięć; każda pozycja ma macierz albo uzasadnienie (MARTWA, @deprecated, nieeksportowana z odczytem z kodu, przełącznik, NIE_ZMIERZONO).
  - (d) gra/: `git diff --stat 19084dc2b -- gra/` puste (0 linii). Brak zmian w WERSJE.md, data/*.json, rust-port/, gra-robocza/.
  - §0c (CLAUDE.md): `grep -cE 'STATUS:[[:space:]]*\*{0,2}OTWARTE' dyspozycje/PYTANIA-OTWARTE.md` = 73 trafienia. Operator nie rejestrował żadnych nowych zgłoszeń, więc obowiązek potwierdzenia każdego trafienia nie dotyczy tej rundy (przegląd należy do orkiestratora).

WYNIKI KLUCZOWE (liczby z surowego wyjścia narzędzia):
  - resolveRiverMapParams: minLen Standardowy/Duży/Ogromny/Super Huge = 15 / 25 / 35 (Mało / Normalnie / Dużo); Malenki = 10 / 16 / 18; Mały = 10 / 16 / 23. mainCell = 10 (Mało) / 5 / 5, dla wszystkich rozmiarów.
  - Pola zależne od rozmiaru mapy: areaScale 0,443 (Maleńki) → 3,983 (Super Huge); riverTraceLimitsForMap maxLen 40 (Maleńki–Duży) → 52 (Ogromny) → 104 (Super Huge).
  - Limit odstępu ujść (maxMouthGapForLandSize): masa 8–20 → 2; 56–2000 → 5 (Maleńki) lub 7 (pozostałe rozmiary).
  - Pokrycie wnętrza (over5): 0% dla mas 57–100 na wszystkich rozmiarach; 2% od masy 1100 (wszystkie rozmiary).
  - Typ lądu: funkcje rzek NIE przyjmują typu. Typ działa wyłącznie przez masę lądu. Dla typu/wielkości (sekcje G-*) użyto przybliżenia „cały ląd = jedna masa” (udział × powierzchnia): np. Pangea/Standardowy 12 096 pól, Kontynenty/Standardowy 6 048, Wyspy/Standardowy 10 080, Ziemia/Standardowy 4 234. TO NIE SĄ zmierzone masy (patrz NIE_ZMIERZONO).

BLOKADY / NIE_ZMIERZONO (jawnie):
  1. Rzeczywisty rozkład mas lądu per typ × wielkość (liczba mas, największa masa, mediana) NIE został zmierzony na wygenerowanych mapach (ziarna 42/7/123). Powód: wymaga uruchomienia pełnej generacji map (w tym Ogromny/Superogromny) i sekwencyjnych pomiarów przekraczających budżet tej rundy; istniejące pomiary (runs/R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-…/pomiary/) pokrywają tylko część typów. Rekomendacja: runda 2 (Operator Haiku, pomiar selektywny: Pangea i Ziemia na 4 rozmiarach, Ogromny/Superogromny osobno z zapisem czasu i load).
  2. riverRoundProfile, massRiverCoveragePasses, idleBreakLimit i riverTraceBudgetForSeaDist zależą od realnych mas i odległości od morza: wartości wzorów są podane (sekcja B pliku KOMPLETNOSC.md), liczba rund i budżety w grze NIE są zmierzone.
  3. Funkcje nieeksportowane (pangeaBootstrapRiverTarget, pangeaCoastRiverGrowthCap, pangeaBootstrapMaxConsecutiveFails, pangeaBootstrapMouthMinSep, treeTierFactor, maxMediums/maxSmalls, RIVER_TREE_MEDIUM_NET/SMALL_NET, RIVER_TREE_MAIN_SEP): wartości z kodu (ręcznie), bez wywołania. Eksport wymagałby zmiany gra/ — zakazane w tej rundzie.
  4. riversQuotaForLandMass, riverCoverageCellSize, riverTributaryCellSize: martwy kod (brak wywołań w gra/src). Macierze pokazują wartości funkcji, nie wartości używane przez grę.
  5. maxRiversForMapAndDensity (przypisane do pola maxRivers, newGameMapDefaults.ts:539): czy konsument odczytuje to pole — NIE_ZMIERZONO.

POPRAWKI WZGLĘDEM STAREGO RAPORTU (params-effective-v2.md):
  - treeTierFactor: linia 13101 (v2 podawało 13013, nieaktualne).
  - Dodano: maxMediums/maxSmalls per poziom (gen-helpers.ts:13099–13100: Mało 5/6, Normalnie 6/8, Dużo 10/12), które v2 pomijało.
  - Dodano pola resolveRiverMapParams nieobecne w v2: mainGridStride, reliefSearchMin, minInlandCell, feederPasses, topUpPasses, tributaryCell (zob. B-sekcje w pliku).

UWAGI-DLA-ORKIESTRATORA:
  - Zakres pytania właściciela („macierz dla każdego typu lądu, wielkości i innych parametrów”) jest spełniony strukturalnie (macierze i tabela kompletności), ale wymiar „typ lądu” jest w kodzie pośredni (przez masę). Jeśli właściciel chce realnych wartości per typ, potrzebny jest pomiar z pkt 1 BLOKAD — decyzja, czy robić go w rundzie 2, należy do orkiestratora/właściciela (koszt czasu, nie decyzja gry).
  - Zgodnie z ABC: żadne pytanie do właściciela nie zostało zarejestrowane przez Operatora.
  - Nie zgłoszono znalezisk poza zakresem wymagających nowego tematu. Kandydat na osobny temat (do decyzji orkiestratora, bez tworzenia sesji): zbadać, czy riversQuotaForLandMass / riverCoverageCellSize / riverTributaryCellSize można usunąć jako martwy kod — to zmiana gra/, więc poza tym tematem.

NASTĘPNY KROK: Evaluator (Sonnet) — weryfikacja macierzy (determinizm, próbka, kompletność KOMPLETNOSC.md, zgodność z v2 w sekcji B), następnie Obrona (Haiku) i Final Control (Sonnet). Decyzja o pomiarze mas (BLOKADA 1) do właściciela/orkiestratora.
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO
