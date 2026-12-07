# R-WEB-MAP-INLAND-LAKES-KEEP-ON-HIGH-WORLD-DETAIL-DESIGN-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (projekt + pomiar; bez zmian kodu gry)
TEMAT: R-WEB-MAP-INLAND-LAKES-KEEP-ON-HIGH-WORLD-DETAIL-DESIGN-Q1
GOAL: raport projektowy dla właściciela: co zmieni zostawienie małych jezior w głębi lądu na wysokiej szczegółowości świata (Q102=B). Bez implementacji.
BAZA: origin/main 032cc1cc5084c91d902ad5e943fb74f57e6dbb18 (worktree detached, bez zmian w `gra/`).

## Uwaga o dispatchu

- Plik `00-dispatch-DODATEK-claude.md` NIE istnieje na gałęzi `origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0` (git: `does not exist`). Pracowałem na `00-dispatch.md` (GOAL, BAZA, ALLOWLISTA, ZAKAZY) i na zadaniu z treści workflow.
- Dispatch pisze, że `removeInlandWaterPools` „kasuje WSZYSTKIE wody zamknięte w lądzie, bez progu”. Samo wywołanie nie ma progu, ale w pipeline są WCZEŚNIEJSZE progowe usunięcia (patrz §1). To zmienia treść projektu progu.

## 1. Inwentarz: gdzie i dlaczego znikają wody śródlądowe

Funkcja `removeInlandWaterPools` (`gra/src/map/gen-helpers.ts:4343`) zamienia każdy heks wodny nie połączony z oceanem (`findInlandWaterHexes`) w Łąkę. Wywołania (stan bazy 032cc1cc5):

| miejsce | rola |
|---|---|
| `generator.ts:299` | po wczesnym kształcie lądu (poprzedzone `removeSmallInlandWaterPools(…, 8)` w l. 296) |
| `gen-helpers.ts:4427`, `4430` | w `purgeInlandWaterForMultiLandTyp` (wołany w generator.ts l. 340, 351, 357, 373, 396, 426) |
| `gen-helpers.ts:4531` | alias „Morze + Wybrzeże” |
| `gen-helpers.ts:5009`, `5016` | pętla `thickenCoastAndSmoothInlets` |
| `gen-helpers.ts:5073` | koniec `thickenCoastAndSmoothInlets` (wywołanie w generator.ts l. 432) |

Progowe usunięcia, które działają PRZED niesklasyfikowanym usuwaniem:
- `removeSmallInlandWaterPools(…, 8)` — `generator.ts:296`;
- `removeSmallInlandWaterPools(…, 14)` — `generator.ts:395` (usuwa składowe o rozmiarze ≤ 14 heksów, `gen-helpers.ts:4482`).

Co zależy od wód śródlądowych (z kodu, bez pomiaru wpływu każdego z osobna):
- `freshwater.ts`: jezioro = woda nie połączona z oceanem (topologia). Dostęp do wody to rzeka albo jezioro przy sąsiedztwie (`hasFreshwaterAccess`, l. 143). Gdy generator zostawi wodę śródlądową, staje się ona jeziorem i daje dostęp do wody.
- Rzeki: ujścia i zakończenia zależą od reguł `gen-helpers` (`maxMouthGapForLandSize` itd.). NIE ZMIERZONO, czy jezioro zmienia ujście w finalnej mapie (pomiar w §4 nie znalazł jezior w finalnej mapie, patrz niżej).
- Testy powiązane (istniejące w `gra/tools`): `freshwater-access-test.cjs`, `freshwater-lake-measure.cjs`, `inland-water-diag.cjs`, `river-mouth-gap-enforce-test.cjs`, `river-sea-buffer-test.cjs`, `pangea-river-interior-test.cjs`, `map-coast-buffer-test.cjs`.

## 2. Pomiar (6 ziaren × Standardowy × Kontynenty + 1 ziarno Pangea, ustawienia MAKSYMALNE)

Ustawienia: `worldDensity: { relief: 'high', rivers: 'high', forest: 'high', desert: 'high' }`. Maksimum wg zasady testowania (2026-11-26). Kolejność sekwencyjna, jeden proces naraz, 4 rdzenie. Obciążenie (load average 1 min) w trakcie: 7,9–11,9 — czasy są ORIENTACYJNE, rozrzut między ziarnami ±30%.

Dwa warianty kodu (kopie poza repo, scratchpad; patche w `pomiary/patch.cjs`):
- `rec` — kod bazowy + hak rejestrujący każdą składową wody usuwaną przez `removeInlandWaterPools` (rozmiar, czy dotyka rzeki, etap wywołania). Zachowanie generatora bez zmian.
- `nodel` — `removeInlandWaterPools` zwraca 0 (wyłączone usuwanie jezior śródlądowych).
- `nodel2` (diagnostyka, 2 ziarna: 3 i 1) — jak `nodel` + `fillEnclosedWaterByLandNeighbors` zwraca 0.

Wyniki surowe: `pomiary/wyniki-kontynenty-pangea.jsonl`; tabele: `pomiary/analiza.md`, `pomiary/diff.md`; skrypty: `pomiary/run.sh`, `pomiary/run-dump.sh`, `pomiary/analiza.cjs`, `pomiary/diff.cjs`, `pomiary/entry-rec.ts`, log `pomiary/przebieg.log`.

### 2a. Czas generowania (orientacyjnie)

| mapa | rec (dziś) ms | nodel (bez usuwania) ms |
|---|---|---|
| Kontynenty ziarno 1 | 57 400 | 61 263 |
| Kontynenty ziarno 2 | 44 902 | 43 970 |
| Kontynenty ziarno 3 | 55 259 | 53 910 |
| Kontynenty ziarno 4 | 37 422 | 34 927 |
| Kontynenty ziarno 5 | 35 466 | 44 170 |
| Kontynenty ziarno 6 | 35 305 | 51 063 |
| Średnia 6 ziaren | 44 292 | 48 217 |
| Pangea ziarno 1 | 115 898 | 120 029 |

Wniosek: różnica czasu nie przekracza rozrzutu pomiaru (np. ziarno 6: 35 s vs 51 s przy tym samym kodzie usuwania). NIE ZMIERZONO na czystym obciążeniu i przy ≥6 powtórkach.

### 2b. Składowe wody usuwane dziś (`rec`), 7 map

| mapa | składowych | heksów razem | rozmiary składowych | dotyka rzeki (w chwili wywołania) |
|---|---|---|---|---|
| ziarno 1 | 1 | 14 | 14 | nie |
| ziarno 2 | 0 | 0 | — | — |
| ziarno 3 | 3 | 110 | 101, 6, 3 | nie |
| ziarno 4 | 1 | 50 | 50 | nie |
| ziarno 5 | 1 | 14 | 14 | nie |
| ziarno 6 | 1 | 13 | 13 | nie |
| Pangea 1 | 0 | 0 | — | — |

Razem: 7 składowych, 201 heksów wody w 7 mapach (średnio 28,7 heksu na mapę, czyli ok. 0,5% z ~6 048 heksów lądu). Brak składowych 1–2 heksy („jezior-dziur”) w pomiarze — hipoteza z dispatchu nie potwierdzona w tym punkcie.

### 2c. Co dzieje się w finalnej mapie (porównanie `rec` vs `nodel`, pełne dane 6 ziaren)

- Liczba heksów wody i lądu: prawie identyczna w obu wariantach (np. woda 14 112 vs 14 113; ląd 6 046–6 048). Ląd jest przypięty do ~30% (`enforceTargetDryLandFraction`, generator.ts:452), więc usunięcie jezior nie zmienia udziału lądu.
- Liczba jezior w finalnej mapie (`getLakeHexSet`) w `nodel`: 0 na wszystkich 6 ziarnach. Czyli samo wyłączenie `removeInlandWaterPools` NIE daje jezior w finalnej mapie.
- Wariant `nodel2` (dodatkowo wyłączone wypełnianie zatok `fillEnclosedWaterByLandNeighbors`): znowu 0 jezior (ziarna 1 i 3). Więc za zanik jezior odpowiadają inne przejścia generatora. NIE ZMIERZONO, które (podejrzane: `enforceTargetDryLandFraction` oraz `removeSmallInlandWaterPools(…, 14)`; nie zweryfikowano).
- Mapa zmienia się ZNACZNIE więcej niż same jeziora: `rec` vs `nodel` różnią się w 4 540 heksach (ziarno 1), 4 708 (3), 2 989 (4), 5 177 (5), 5 779 (6), 0 (ziarno 2 — brak składowych, mapa identyczna). Powód: usunięcie wpływa na późniejsze losowania generatora (RNG), więc cała reszta mapy się przesuwa. Dotyczy to też rzek: liczba ścieżek rzek w `rec` vs `nodel`: 747/672, 702/702, 696/646, 672/643, 715/696, 678/636 (ziarna 1–6), Pangea 365/365.
- Dostęp do wody (`hasFreshwaterAccess`, heksy lądu): `rec` vs `nodel` 3 978/3 966, 4 011/4 011, 4 024/4 026, 3 887/4 076, 3 944/3 803, 3 869/3 976. Różnice ±~190 heksów to szum przesunięcia mapy, nie efekt jezior (w `nodel` jezior 0).

## 3. Projekt progu: 3 reguły (liczby z pomiaru, 7 map)

Składowe z §2b. Każda reguła mówi, które składowe wody ZOSTAJĄ jako jezioro zamiast stać się lądem.

| reguła | składowych zostaje (7 map) | heksów wody zostaje | średnio na mapę |
|---|---|---|---|
| R1: zostaw składowe ≥ 3 heksy | 7 | 201 | 1,0 jezioro, 28,7 heksu |
| R2: zostaw składowe ≥ 6 heksów | 6 | 198 | 0,9 jezioro, 28,3 heksu |
| R3: zostaw ≥ 21 heksów | 2 | 151 | 0,3 jezioro, 21,6 heksu |

Reguła „nie przy rzece” (R4) nie zmienia wyniku w tym pomiarze: żadna składowa nie dotykała rzeki w chwili wywołania. Uwaga: w tym etapie rzeki mogą jeszcze nie być narysowane, więc NIE ZMIERZONO, czy jezioro dotyka rzeki w finalnej mapie.

Rekomendacja projektowa (do decyzji właściciela, nie implementować):
- Rekomendowana reguła: R2 (≥ 6 heksów). Usuwa drobne „kałuże” 1–5 heksów, zostawia tylko jeziora, które wyglądają jak jezioro. Na 7 mapach zostaje 0,9 jeziora na mapę.
- Warunek: najpierw ustalić, który przebieg generatora zamienia zostawione jeziora w ląd (§2c). Bez tego zmiana w `removeInlandWaterPools` może nie dać jezior w ogóle.

## 4. Skutek dla gry (wnioski)

- Liczba i rozmiar jezior przy maksymalnej gęstości: 0–1 składowa na mapę, zwykle do kilkunastu heksów (raz 50 i raz 101–110). Woda w głębi lądu to ok. 0,5% lądu.
- Dostęp do wody: NIE ZMIERZONO jako efekt reguły (w `nodel` brak jezior, więc miarą jest tylko szum). Szacunek kierunkowy: jezioro 6–14 heksów daje dostęp do wody ok. kilkunastu do 30 sąsiednich heksów lądu. Przy 0,9 jeziora na mapę to rząd kilkudziesięciu heksów lądu na mapę.
- Rzeki: NIE ZMIERZONO wpływ na ujścia w finalnej mapie. Obserwacja: liczba ścieżek rzek różni się między wariantami (+19 do +75 w 5 z 6 map), ale to efekt przesunięcia RNG, nie systematyczny kierunek.
- Ryzyko: ponieważ każda zmiana w generatorze przesuwa całą mapę dla danego ziarna, zachowanie „ta sama mapa dla tego samego ziarna” (zapisy z mapSnapshot, wpisy w regresji) przestanie się zgadzać na WSZYSTKICH ziarnach, nie tylko tam, gdzie są jeziora.

## 5. Konsekwencje implementacyjne i testowe (dla wariantu B, po decyzji)

- Implementacja: zmiana progu w `removeInlandWaterPools` (6 wywołań) albo przy wywołaniach `removeSmallInlandWaterPools` (`generator.ts:296` próg 8, `generator.ts:395` próg 14) — ponieważ te progi już istnieją i są zamierzone (małe jeziora usuwane celowo), wariant B oznacza ich zmianę dla wysokiej szczegółowości, nie tylko dodanie progu. Wymaga poznania, który przebieg usuwa pozostałe jeziora (§2c).
- Testy: zmienią się wyniki map dla wszystkich ziaren (przesunięcie RNG, §2c) oraz testy powiązane: `freshwater-access-test.cjs`, `freshwater-lake-measure.cjs`, `river-mouth-gap-*`, `river-sea-buffer-test.cjs`, `pangea-river-interior-test.cjs`. Trzeba dodać test progu (składowe ≥ N zostają, < N znikają) i test, że poziom „niska/średnia” nie zmienia zachowania.
- Szczegółowość świata (Q101=B) jest osobnym ustawieniem: ta reguła działa wyłącznie na poziomie „wysoka”.

## 6. Czego nie zmierzono (NIE ZMIERZONO)

- Który przebieg generatora zamienia zostawione jeziora w ląd (§2c: `nodel`/`nodel2` mają 0 jezior; nie sprawdzono enforceTargetDryLandFraction ani removeSmallInlandWaterPools osobno).
- Liczba jezior i ich wpływ na dostęp do wody przy wariancie „zostaw”: brak zmierzonych jezior w finalnej mapie, więc brak danych.
- Czy jezioro dotyka rzek lub ujść w finalnej mapie.
- Poziomy „niska” i „średnia” (nie wymagane przez zasadę testowania).
- Czas przy czystym obciążeniu, ≥6 powtórek na ziarno, Pangea dla pełnego zestawu ziaren.
- Dokładny dostęp do wody w grze (rozmieszczenie miast/osadników względem jezior).

## Pliki

- Raport: `dyspozycje/autobot/runs/R-WEB-MAP-INLAND-LAKES-KEEP-ON-HIGH-WORLD-DETAIL-DESIGN-Q1/10-operator-claude.md`
- Pomiary: `dyspozycje/autobot/runs/R-WEB-MAP-INLAND-LAKES-KEEP-ON-HIGH-WORLD-DETAIL-DESIGN-Q1/pomiary/` (skrypty, surowe wyniki, tabele, log)

TESTY: bez testów gry (brak zmian w `gra/`). Pomiary: 14 generacji `generujSwiat` (7 map × 2 warianty) + 2 diagnostyczne (`nodel2`, ziarna 3 i 1). Liczby zgodne z `pomiary/analiza.md` i `pomiary/diff.md`.
BLOKADY: brak pliku DODATEK na gałęzi (patrz §Uwaga). Nie wykonano pomiaru dla poziomów innych niż maksymalne (zgodnie z zasadą). Nie zmierzono, który przebieg usuwa zostawione jeziora (§6).
RUNDY: 1/5 — wynik: PASS-WITH-NOTES (raport gotowy; zmian w kodzie gry brak).
NASTĘPNY KROK: pytanie do właściciela o wariant B (R2 ≥ 6 heksów, rekomendowane) po wyjaśnieniu w osobnym temacie, który przebieg usuwa jeziora (§2c). Do decyzji: czy warto (cena: zmiana wszystkich map dla każdego ziarna).
DEPLOY/PUSH: NIE WYKONANO
