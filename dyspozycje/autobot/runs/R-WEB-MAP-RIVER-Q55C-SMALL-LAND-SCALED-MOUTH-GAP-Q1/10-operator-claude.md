# 10-operator-claude — R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1 (runda 1/5)

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1
GOAL: Q55=C z modyfikacją (ECHO 2026-12-04): (a) dozwolony odstęp ujść rzek na lądzie zależy proporcjonalnie od wielkości lądu (mniejszy ląd = mniejszy odstęp; duży ląd = 7); (b) od progu wielkości lądu wraca pełny układ rzek (główne/średnie/dopływy), poniżej krótkie rzeki do morza.
BAZA: 839d7e7de53871fbf512b7137c4f1ec563bbce47 (origin/main, kandydat Q47=B r5). Interpretacja „odległości” = maksymalny odstęp między ujściami na lądzie (zgodnie z dispatchem); pokrycie wnętrz nietknięte (Q56 nieodpowiedziane).

## ZMIANY / COMMIT
Commit: zob. sekcję DEPLOY/PUSH (SHA czubka podaje orkiestrator z `git log -1`).
- `gra/src/map/gen-helpers.ts`:
  - nowa funkcja `maxMouthGapForLandSize(landSize, w, h)` oraz stała `MOUTH_GAP_REF_LAND_SIZE = 57`;
  - wzór: `round(7 · √(min(1, size/57)))`, minimum 2, nad tym górna granica wymiaru mapy (`mainRiverCoastMouthMaxGapForDims`: 5 dla „mala”, 7 inaczej). Dla lądów 57+ wynik = 7.
  - uzasadnienie wzoru: długość wybrzeża zwartego lądu rośnie jak √(pola), więc odstęp proporcjonalny do √(pola) utrzymuje stałą gęstość ujść na jednostkę wybrzeża. Liniowe 7·size/57 dawałoby 2 dla lądów 8–14 hex, czyli za gęste ujścia.
  - wszystkie 6 miejsc, gdzie stało stałe 7 (generator: `refillMainRiverCoastMouthGapsOnMap`, `generatePhase1MainRivers` ×2, `enforceRiverTreeParentRatio`, `generateRiverTree`), używają teraz limitu z wielkości konkretnego lądu.
  - próg drzewa: `RIVER_TREE_MIN_MASS` zastąpiony wywołaniem `riverTreeMinMass()` (wartość domyślna 57 = bez zmiany zachowania).
- `gra/src/map/riverGenSwitch.ts`: `riverTreeMinMass()` + `setRiverTreeMinMassOverride()` (override tylko do pomiaru), `RIVER_TREE_FULL_MIN_MASS_DEFAULT = 57`.
- `gra/tools/river-mouth-gap-scaled-test.cjs` (nowy): asercje A (funkcja limitu) i B (każdy ląd 8–56 hex ma odstęp ≤ własny limit, 4 mapy).
- `gra/tools/river-q55c-measure.cjs` (nowy): pomiar; tryby `LEG`, `PRE`, `C40`, `B`, `T<n>`.
- `dyspozycje/autobot/runs/R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1/10-matrix-raw.jsonl`: surowe wyniki pomiaru (42 wiersze).

## TESTY (liczby z surowego wyjścia)
- `tsc --noEmit`: 0 błędów (po wszystkich zmianach).
- `river-mouth-gap-scaled-test.cjs` (nowy): **9 pass / 0 fail**. B1: łamań limitu na lądach 8–56 hex = **0 z 81** (4 mapy: wyspy 42/7/777, kontynenty 42). INFO: lądy 57+ z odstępem > 7 = 0.
- Mutacja czerwona (stały limit 7 dla małych lądów w generatorze): **NIE ZMIERZONO**. Test nie ma trybu mutacji; zmiana progu w samym teście nie sprawdzałaby generatora, więc taki tryb nie został dodany. Red-first dla testu B nie został wykonany.
- `river-coast-streams-q47b-test.cjs`: **12 pass / 0 fail** (bez zmian w wyniku względem r5).
- `river-tree-proportion-test.cjs --quick`: **68 pass / 0 fail**.
- `river-mouth-gap-enforce-test.cjs`: **4 pass / 0 fail** (r5 też 4/0; asercja grupy B zielona, bo limit w tym teście to `mainRiverCoastMouthMaxGapForDims` = 7 dla lądów wszystkich rozmiarów — zob. uwagę niżej).
- `river-sea-buffer-test.cjs`: **9 pass / 0 fail** na tym drzewie. Stan tego testu na samej bazie 839d7e7de **NIE ZMIERZONO** (notatki z kolejki mówią o 6/3 na innej bazie).
- Bramki gry (logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0): **NIE ZMIERZONO** w tej rundzie (zmiana dotyka wyłącznie generatora map; pełne bramki zaleca FC).

Uwaga do `river-mouth-gap-enforce-test`: test sprawdza stały limit 7 (`mainRiverCoastMouthMaxGapForDims`), nie per-ląd. Zostawiony bez zmian, żeby nie osłabiać asercji grupy B. Nowy test B pokrywa wymóg per-ląd.

## POMIARY (84×60, udział lądu 30%, rivers=high, Standard; ziarna 42/7/777; po jednym biegu; średnie z 3 ziaren)

Tryby: **LEG** = tryb legacy (`isRiverTreeMode=false`), prawdziwa „obecna gra”; **C40** = stan Q40=C (B wyłączone, próg drzewa 57, limit stały 7); **B** = Q47=B + nowy limit per ląd, próg drzewa 57 (kandydat rozwiązania); **T8/T20/T30/T40** = B + pełne drzewo od progu n hex.

Wyspy (`wyspy`):

| tryb | ścieżki (śr.) | główne/średnie/dopływy | pola rzek (śr.) | lądy >limitu (suma 3 ziaren) | czas mediana (ms, śr.) |
|---|---|---|---|---|---|
| LEG (ziarno 42 tylko) | 103 | 56/38/9 | 939 | 5 (limit per ląd, nowa funkcja; ziarno 42) | NIE ZMIERZONO na 3 ziarnach |
| C40 | 40,0 (33/42/45) | 0/0/0 | 186,7 | 32 (stały 7) | 8446 |
| B (nowy limit) | 64,3 (57/67/69) | 0/0/0 | 296,7 | **0** | 6845 |
| T8 | 65,3 | 0/0/0 | 307,0 | 0 | 7024 |
| T20 | 65,0 | 0/0/0 | 279,7 | 0 | 7950 |
| T30 | 66,0 | 0/0/0 | 304,0 | 0 | 7350 |
| T40 | 66,0 | 0/0/0 | 291,3 | 0 | 8185 |

Kontynenty (`kontynenty`):

| tryb | ścieżki (42/7/777) | główne/średnie/dopływy (śr.) | pola rzek (śr.) | lądy >limitu (suma) | czas (śr. ms) |
|---|---|---|---|---|---|
| C40 | 81 / 99 / 39 | 2,3 / 10,3 / 52,3 | 330,7 | 14 (stały 7) | 7204 |
| B (nowy limit) | 102 / 120 / 64 | 2,3 / 10,3 / 52,3 | 433,7 | **0** | 6843 |
| T8/T20/T30/T40 | 94,3–94,7 śr. | bez zmian | 420–430 | 0 | 7145–8054 |

Porównanie z kandydatem r5 (liczby z FAKTY.md, ta sama mapa, ziarna 42/7/777): wyspy r5 = 53/61/62 ścieżek, nowe B = 57/67/69 (+4, +6, +7); kontynenty r5 = 100/118/62, nowe B = 102/120/64 (+2, +2, +2). Różnica bierze się z top-up ujść na małych lądach (nowy, ciaśniejszy limit). Wszystkie lądy mają odstęp ≤ 7, czyli brak regresji kontynentów względem r5.

Czas generowania: wszystkie tryby w zakresie 5–10 s na mapę; różnice między trybami leżą w szumie maszyny, nie widać systematycznego narzutu. Porównanie z r5 o +15% NIE ZMIERZONO (r5 nie był uruchomiony na tej samej maszynie).

## WYNIK (b): PRÓG PEŁNEGO UKŁADU — NIE DA SIĘ USTALIĆ PRZEZ SAM PRÓG
Pomiar T8–T40 pokazuje: obniżenie progu `riverTreeMinMass` do 8 nie daje żadnego głównego, średniego ani dopływu na wyspach (0/0/0 we wszystkich rzędach, wszystkie ziarna). Przyczyna: tryb drzewa (`isRiverTreeMode()=true`, Q40=C) wymaga parent-ratio 1:4:16 (`RIVER_TREE_MEDIUMS_PER_MAIN=4`, `RIVER_TREE_SMALLS_PER_MEDIUM=4`), a `enforceRiverTreeParentRatio` odrzuca drzewa, których lądu nie stać na taki bilans. Na wyspie 8–56 hex 16 dopływów × 4 średnie nie mieści się.

Potwierdzenie: tryb legacy (`LEG`, bez ratio) na ziarnie 42 daje 56 głównych / 38 średnich / 9 dopływów (103 ścieżki, 939 pól) — to właśnie „pełny układ jak w obecnej grze”. Odtworzenie zgadza się z FAKTY (100/95/90 i 924 pola) w granicach kilku procent. Q40=C wyciął te rzeki przez tryb drzewa z ratio, nie przez sam próg 57.

Zatem poprawny krok (b) nie jest progiem, tylko zasadą ratio zależną od wielkości lądu (np. słabszy bilans dla lądów 8–56) albo powrotem do ścieżki legacy dla lądów poniżej progu. To zmiana reguły gry, nie parametru. Nie wprowadziłem jej, bo dispatch zakazuje zgadywania progów wpływających na grę bez pytania właściciela. Domyślny próg zostaje 57 (zachowanie bez zmian dla (b)).

## BLOKADY
1. **(b) wymaga decyzji właściciela** (ABC, język gry): na wyspach 8–56 hex przywrócić pełny układ rzek (główne/średnie/dopływy) przez (i) słabszy bilans 1:4:16 dla małych lądów, czy (ii) tryb legacy dla lądów poniżej progu? Liczby: wyspy po Q40=C 40 ścieżek, legacy 103, B 64 (same krótkie).
2. Pomiar mutacji red-first dla nowego testu: NIE ZMIERZONO (test nie ma trybu mutacji; wymaga zmiany generatora do pomiaru).
3. Bramki gry (logic/tech-tree/research/unit-replace/combat/unit-power): NIE ZMIERZONO w tej rundzie.
4. `river-sea-buffer-test` na bazie 839d7e7de: NIE ZMIERZONO (na tym drzewie 9/0).
5. Brak pomiaru czasu względem r5 na tej samej maszynie.

## ZAŁOŻENIA DO POTWIERDZENIA PRZEZ WŁAŚCICIELA
- „Odległość” = maksymalny odstęp między ujściami rzek wzdłuż wybrzeża na lądzie (nie odległość od rzeki do wnętrza).
- Wielkość lądu = liczba hexów lądu (masa ≥ 8).
- Wzór √: odstęp = 7·√(rozmiar/57), min 2; przykłady: ląd 8 → 3, 20 → 4, 40 → 6, 57+ → 7; na mapie „mala” górna granica 5.
- Próg „dużego lądu” = 57 hex (ta sama wartość co w Q47=B).

## NASTĘPNY KROK
Orkiestrator: (1) pytanie ABC do właściciela o (b) (wg zasad pytań: w języku gry, z konsekwencjami wariantów; warianty: i) słabszy bilans drzewa dla małych lądów, ii) tryb legacy dla małych lądów, iii) zostawić tylko krótkie rzeki); (2) po decyzji — runda 2 tego samego tematu z wybranym wariantem (b) i mutacją red-first testu.
Konflikt z RIVQ56A (#297) i SEED1ND/RIVSLOW (gen-helpers.ts): integracja przez orkiestratora; kandydat powstał na 839d7e7de, nie na main po FALI 958.

RUNDY: 1/5 (ostatni werdykt: brak — pierwsza runda Operatora). DECISION_REQUIRED: tak (b).
DEPLOY/PUSH: NIE WYKONANO
