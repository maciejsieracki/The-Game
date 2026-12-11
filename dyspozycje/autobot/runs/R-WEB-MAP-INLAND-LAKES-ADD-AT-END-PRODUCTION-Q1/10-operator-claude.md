# R-WEB-MAP-INLAND-LAKES-ADD-AT-END-PRODUCTION-Q1 — raport Operatora (runda 1/5)

STATUS: DECISION_REQUIRED
DOMAIN: GAME (kod generatora map w gra/src/map + test; bez deployu i bez push)
TEMAT: R-WEB-MAP-INLAND-LAKES-ADD-AT-END-PRODUCTION-Q1
GOAL: jeziora dodawane na końcu generowania jako kod produkcyjny: tsc bez błędów, zero process.env, deterministyczne dla ziarna, bez regresji testów generatora, wiarygodny pomiar wpływu w grze.
ZMIANY/COMMIT: baza 1a571aee1 (origin/main, FALA 991) → krok 1 `7d59814d0` (moduł + hook) → krok 2 `b49fb9fc1` (test). Allowlista zachowana: gra/src/map/lakes-end.ts (nowy), gra/src/map/generator.ts (hook + import hexKey), gra/tools/map-lakes-end-test.cjs (nowy), runs/R-WEB-MAP-INLAND-LAKES-ADD-AT-END-PRODUCTION-Q1/** (raport + pomiary/). Zero zmian poza allowlistą (`git status` czysty przed każdym commitem).
Kandydat (czubek pracy): SHA w polu `sha` odpowiedzi orkiestratora (commit z tym raportem).

## Krok 1 — kod produkcyjny (7d59814d0)
- `gra/src/map/lakes-end.ts`: przepisany prototyp v2 (2a029a8c0 / pomiary/prototyp-lakes-end-v2.patch). Zmiany względem prototypu:
  - zero `process.env` (LAKE_ON / LAKE_MIN / LAKE_MAX zastąpione stałymi eksportowanymi: MAX 6 jezior, 400 heksów lądu na jezioro, rozmiar 3–5, bufor morza 2, bufor rzeki 2, odstęp środków 3);
  - poprawne typowanie (`noUncheckedIndexedAccess`), usunięte `as any`;
  - **odchylenie:** heks kandydat musi mieć `nakladka === Brak` (prototyp nie sprawdzał — kasował las i złoża pod jeziorem). Konsekwencja: jeziora nie kasują zasobów; liczba heksów jeziora może być nieco inna niż w prototypie (zmierzone niżej).
  - komentarz „zamknięte jezioro-morze” z prototypu (niezaimplementowany warunek) usunięty.
- `gra/src/map/generator.ts`: 1 hook po `relocateForestHorses` i `reportMapGenPhase(...starts)`, przed `mapGenTimings` (jak w prototypie); import `hexKey` z gen-helpers. Przebiegi rzek nie są zmieniane (hook jest po nich).
- Decyzja bez pytania: brak ustawienia gęstości jezior w kreatorze — stała z komentarzem (zgodnie z dispatchem: nie dodawać ustawień bez pytania).

## Krok 2 — test (b49fb9fc1)
`gra/tools/map-lakes-end-test.cjs`: **14 PASS / 0 FAIL**
- jednostkowe (syntetyczna mapa 40×40): jezioro powstaje; heksy jeziora nie sąsiadują z innym morzem; poza buforem 2 od rzeki; nie na starcie; las zostaje; determinizm 3× (ziarno 777);
- integracja (generujSwiat standardowy, kontynenty, ziarno 42, gęstość wysoka): jezioro w głębi lądu (25 heksów poza oceanem); brak rzeki na heksach jeziora i brak styku z morzem; ubytek lądu 0,41% (limit 1%); determinizm 3× (hash 522c2a78);
- statyczne: brak `process.env` w lakes-end.ts i generator.ts.
- Na bazie 1a571aee1 test jest czerwony (brak modułu lakes-end → błąd ładowania).

## Pomiar (krok 3) — baza 1a571aee1 vs kandydat b49fb9fc1
Warunki: gęstości high/high/high/high (maksimum dostępnych poziomów: `worldDensity` rivers/forest/desert/relief = 'high'; worldDetail i inne ustawienia nie zmieniane, bo poziomu maksymalnego nie zdefiniowano jednoznacznie w tym skrypcie). Jeden przebieg na ziarno (bez powtórek czasu). Surowe dane: `pomiary/base.jsonl`, `pomiary/cand.jsonl`, skrypt `pomiary/measure.cjs`. Czas mierzony pod obciążeniem (dwa procesy równolegle + testy) — **czas NIE ZMIERZONO jako wniosek**.

| typ | rozmiar | ziarno | ląd baza | ląd kand. | Δ lądu | jeziora (komponenty) baza/kand. | woda wewnętrzna heksy baza/kand. | rzeki (ścieżki) baza/kand. | rzeki (heksy) baza/kand. | czas ms baza/kand. |
|---|---|---|---|---|---|---|---|---|---|---|
| kontynenty | standardowy | 42 | 6047 | 6022 | −0,41% | 0 / 6 | 0 / 25 | 704 / 704 | 2844 / 2844 | 53344 / 52033 |
| kontynenty | standardowy | 7 | 6048 | 6024 | −0,40% | 0 / 6 | 0 / 24 | 738 / 738 | 2927 / 2927 | 47322 / 50102 |
| kontynenty | standardowy | 123 | 6047 | 6027 | −0,33% | 0 / 5 | 0 / 20 | 631 / 631 | 2630 / 2630 | 48003 / 46079 |
| kontynenty | standardowy | 777 | 6048 | 6025 | −0,38% | 0 / 6 | 0 / 23 | 706 / 706 | 3130 / 3130 | 51880 / 51228 |
| kontynenty | standardowy | 1 | 6048 | 6023 | −0,41% | 0 / 5 | 0 / 25 | 747 / 747 | 2621 / 2621 | 37136 / 37551 |
| kontynenty | standardowy | 2024 | 6045 | 6035 | −0,17% | 0 / 3 | 0 / 10 | 730 / 730 | 2885 / 2885 | 43100 / 43699 |
| pangea | standardowy | 42 | 11927 | 11901 | −0,22% | 0 / 6 | 0 / 26 | 369 / 369 | 2474 / 2474 | 57702 / 59219 |
| pangea | standardowy | 123 | 11996 | 11976 | −0,17% | 0 / 6 | 0 / 20 | 500 / 500 | 3134 / 3134 | 51470 / 52168 |
| pangea | standardowy | 777 | 11912 | 11888 | −0,20% | 0 / 6 | 0 / 24 | 378 / 378 | 2667 / 2667 | 56727 / 57347 |
| kontynenty | malenki | 42 | 1186 | 1179 | −0,59% | 0 / 2 | 0 / 7 | 208 / 208 | 706 / 706 | 2314 / 2213 |
| kontynenty | malenki | 123 | 1184 | 1175 | −0,76% | 0 / 2 | 0 / 9 | 218 / 218 | 719 / 719 | 1740 / 1980 |
| kontynenty | malenki | 777 | 1185 | 1177 | −0,68% | 0 / 2 | 0 / 8 | 231 / 231 | 770 / 770 | 2563 / 2625 |

Wnioski z tabeli (tylko to, co zmierzono):
- Baza nie ma żadnej wody wewnętrznej (0 we wszystkich 12 przebiegach); kandydat dodaje 3–6 jezior (2 na małej mapie) i 7–26 heksów wody wewnętrznej.
- Ubytek lądu 0,17–0,76%; największy na małej mapie.
- Liczba ścieżek i heksów rzek **identyczna** w 12/12 przypadkach. Tożsamość pozycyjna rzek NIE ZMIERZONO (porównano liczności, nie współrzędne).
- Hash heksów zmienia się we wszystkich przypadkach (oczekiwane: nowy teren jeziora).
- Czas: różnice ±10% w obu kierunkach przy obciążeniu — brak wiarygodnego wniosku o kosztach czasu.
- Determinizm: 3× identyczny hash w teście integracyjnym (ziarno 42). Pozostałe ziarna określono jednym przebiegiem.
- Prototyp (v2) na tym samym ziarnie 42 dawał 6 jezior / 26 heksów / ląd 6021; kandydat: 6 / 25 / 6022 — różnica wynika z wykluczenia lasu i złóż (odchylenie opisane wyżej).

## Bramki (krok 5)
| bramka | wynik |
|---|---|
| `tsc --noEmit` (gra/) | 0 błędów (exit 0) |
| `map-lakes-end-test.cjs` (nowy) | 14 PASS / 0 FAIL |
| `river-sea-buffer-test.cjs` | 9 pass / 0 fail (jak prototyp; baza też 9/0) |
| `freshwater-access-test.cjs` | 37 PASS / 0 FAIL (jak prototyp) |
| `logic-test.cjs` | LOGIC OK 213/213 |
| `combat-test.cjs` | 6/6 pass |
| `research-test.cjs` | 33/33 |
| `map-gen-hash-identity-test.cjs` | **FAIL (17)** — oczekiwane: wzorcowe hashe map zmieniają się, bo teren jezior jest nowy. NIE odświeżano wzorców i NIE osłabiano testu (zakaz). Wymaga decyzji — patrz niżej. |
| `map-gen-regression-test.cjs` (~45 min) | NIE ZMIERZONO (czas tego rozstrzygnięcia nie został przeznaczony w tej rundzie) |
| `world-density-test`, `map-gen-dry-patch-perf-test`, `tech-tree-test`, `unit-replace-test` | NIE ZMIERZONO w tej rundzie |
| `vite build --outDir POZA repo` | NIE ZMIERZONO (nie wymagany do statusu; brak potrzeby deployu) |

Uwaga o zależnościach: `npm ci --ignore-scripts` wykonano w worktree (gra/node_modules), bo katalog nie był zainstalowany. Kopie robocze poza repo (`/home/user/vb-lakes4-base`, `/home/user/vb-lakes4-cand`, `/home/user/vb-lakes4-measure`) — do usunięcia po odbiorze raportu.

## Krok 4 — dostęp do wody w grze (odczyt kodu + zmierzone tylko to, co wyżej)
Stan zastany w kodzie (freshwater.ts nagłówek, decyzja właściciela 2026-11-02):
1. **Jezioro = woda niepołączona z krawędzią mapy.** `getLakeHexSet` rozpoznaje jezioro topologicznie, więc jeziora z tego generatora są już „jeziorami” dla gry. Nie trzeba zmieniać freshwater.ts.
2. **Dostęp do słodkiej wody:** `hasFreshwaterAccess` = rzeka ALBO jezioro na heksie/sąsiedzie. Miasto obok jeziora dostaje dostęp (używane w `turn-economy.ts:504`). Morze nadal NIE daje dostępu. Konsekwencja zmierzona testem freshwater-access 37/0.
3. **Rezerwacja pod żywność:** `isFreshwaterReservedHex` (heks na wodzie lub przy wodzie słodkiej) — heksy przy jeziorze trafią do tej rezerwacji. Zgodne z założeniem „jezioro jak rzeka” (oznaczone w kodzie jako ZAŁOŻENIE do akceptacji). Efekt w grze NIE ZMIERZONO.
4. **Ruch lądowy:** `TerenBazowy.Morze` ma koszt `Infinity` (units/setup.ts:409/412) — jednostki lądowe nie wejdą na jezioro, tak jak na morze. Zgodne z intencją (NIE ZMIERZONO na żywo).
5. **Jednostki zaokrętowane:** `isWaterTerrain` (units/setup.ts ~682) = Morze albo PlytkieMorze, koszt wejścia 1. Oznacza to, że jednostka zaokrętowana **może pływać po jeziorze tak samo jak po morzu**, jeśli dojdzie do zaokrętowania. Czy statki mogą powstać nad jeziorem (porty, galery, łodzie rybackie) — NIE ZWERYFIKOWANO (nie prześledzono reguł budowy portów i łodzi w improvement-build.ts / ai.ts w tej rundzie).
6. **Łowiska/łodzie rybackie:** w improvement-build.ts warunki na PlytkieMorze i na Równinę — czy jezioro (Morze) kwalifikuje się do łodzi rybackich, NIE ZMIERZONO.
7. **Wybrzeże:** `okolica.ts:129` i `visibility.ts:216` traktują Morze jak wodę nieprzechodnią — jezioro dziedziczy to zachowanie. Efekt na widoczność NIE ZMIERZONO.

## Konflikt wymagający decyzji właściciela (DECISION_REQUIRED)
1. **Statki i zaokrętowanie na jeziorze:** A) jezioro jako odcięta woda — statki i zaokrętowanie tylko na morzu (wymaga osobnego warunku w kodzie wody); B) jezioro jako morze, jak jest dziś w kodzie (Morze) — statki mogą wpływać na jezioro, co trzeba sprawdzić w regułach portów. Każdy wariant zmienia inne testy (AI, statki, port).
2. **Wzorce hashów map (map-gen-hash-identity):** A) odświeżyć wzorce po wdrożeniu jezior (zmiana świadoma, potwierdzona przez właściciela); B) nie wdrażać jezior do czasu, aż wzorce zostaną zaakceptowane osobną decyzją. Zakaz osłabiania testu — nie wybieram sam.

## Co dalej (propozycja orkiestratora, nie wykonana)
- Rozstrzygnąć konflikt 1 i 2; po decyzji: weryfikacja reguł portów/łodzi (pkt 5–6) i ewentualnie pełny map-gen-regression (~45 min) na kandydacie.
- Bez deployu i bez push z tej rundy (zgodnie z dispatchem).

## UWAGI-DLA-ORKIESTRATORA
- Prototyp v2 w `pomiary/prototyp-lakes-end-v2.patch` na gałęzi autobot-wip/LAKES3-r1 ma tsc-błędy (process.env) — kod produkcyjny z kroku 1 je nie ma.
- Brak ustawienia gęstości jezior w kreatorze (stała MAX 6 / 400 heksów na jezioro) — jeśli właściciel chce to regulować, to nowa decyzja.

BLOKADY: decyzje z sekcji „Konflikt wymagający decyzji właściciela”; map-gen-regression i pozostałe bramki wymienione jako NIE ZMIERZONO.
RUNDY: 1/5 (Operator HAIKU).
NASTĘPNY KROK: decyzja właściciela/orkiestratora w konflikcie 1 i 2, potem runda 2.
DEPLOY/PUSH: NIE WYKONANO
