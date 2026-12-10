# R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1 — raport Operatora, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/ i w testach)
TEMAT: R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1
GOAL: ustalić przyczynę zastoju oblężenia na B7 (ebfb05805: 10/10 bitew kończy się remisem w limicie 150 rund, baza 886a4736a: 4/10 rozstrzygnięte po 34 rundach) i rozstrzygnąć (a) zamierzone / (b) błąd / (c) pułapka.
ZMIANY/COMMIT: tylko katalog runs/R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1/ (raport + pomiary/). Brak zmian w gra/.

## Wynik w jednym zdaniu

Zastój jest wywołany przez commit 18519ecfa (B3, „salwa hybryd w zwarciu”, Q83=A): od tego commita piechota z oszczepami (Hastati i pozostałe hybrydy) nie strzela z dystansu, a przy nieprzełamanym murze reguła M2 nie pozwala jej walczyć wręcz, więc hybrydy nie mają żadnego dozwolonego ataku na obrońców za murem. Atakujący nie ginie, obrońca nie ginie, a bitwa dopiero po 150 rundach kończy się remisem, który jest zamierzonym werdyktem „szturm odparty”. Czy brak ataku hybryd na mur jest zamierzony, NIE ROZSTRZYGNIĘTO — to decyzja projektowa (patrz „Wniosek”).

## Metoda

- Harness: ten sam wpis `tools/battle-defeat-survivor-retreat-browser-entry.ts` i sterownik `pomiary/drive.cjs` co w R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1 (outDir zmieniony poza repo). Parametry: `?mode=skip&seed=N&siege=1&atkhp=1&defhp=0.04`.
- Kopie `gra/` poza repo: `/home/user/vb-siege-b7/gra` (git archive ebfb05805), `/home/user/vb-siege-b7/base/gra` (886a4736a) i katalogi commitów bisekcji `/home/user/vb-siege-b7/c*/gra`; `npm ci --ignore-scripts` raz, `node_modules` dowiązane symbolicznie. Chromium: `/usr/bin/google-chrome`, headless, jeden naraz.
- Surowe wyniki: `pomiary/json/*.json` (pola `Ids` usunięte), zestawienie: `pomiary/summary.txt`.

## K1 — odtworzenie zastoju na B7

| ziarno | B7 ebfb05805: zwycięzca | rundy | atak na mapie | obrona na mapie | poległych przegranego |
|---|---|---|---|---|---|
| 1 | remis (limit) | 150 | 28 | 27 | 0 |
| 3 | remis (limit) | 150 | 28 | 27 | 0 |
| 5 | remis (limit) | 150 | 28 | 27 | 0 |

Baza 886a4736a: ziarno 1 i 5 — atakujący, 28 poległych obrońców, 0 ocalałych (kolumna rund w bazie NIE ZMIERZONA: wpis bazy nie ma instrumentacji `rounds`; wcześniejszy pomiar w r2 dał 34 rundy). Ziarno 3 w bazie NIE ZMIERZONO w tej rundzie (r2: atakujący/34). Zgodnie z poprzednią rundą — reprodukcja potwierdzona: B7 = 150 rund bez strat przegranego, baza = rozstrzygnięcie.

## K2 — scenariusz (co ma każda strona)

Źródło: `src/battle/testBattle.ts`, PRESETS.oblezenie_duze (linie ok. 225–241) i `tools/battle-defeat-survivor-retreat-browser-entry.ts` (`siege: { defCiv: 'grecy', builtBuildingIds: ['mury'] }`).

- Atakujący (28): 10 Hastati (hybryda, oszczepy), 10 Łucznik, 8 Konnica. **Brak katapulty, tarana i wieży oblężniczej** — w tym wpisie harnessu `ensureSiegeMachines` nie jest wywoływane, a parametry `rams`/`towers` nie są podawane.
- Obrońca (28): 10 Falanga, 10 Łucznik, 8 Konnica; miasto z murem (`mury`), cel obrony w środku mapy.
- Wartości HP: atakujący 100% (atkhp=1), obrońca 4% (defhp=0.04). Mimo to przy 4% HP obrońcy nie giną — przez 150 rund na B7 nie ginie nikt.

NIE ZMIERZONO (K2 w pełnej postaci): stan murów/bramy w rundach, pozycje i rozkazy jednostek co 10 rund oraz licznik ataków łuczników atakujących. Instrumentacja w kopii nie została zbudowana w tej rundzie (patrz „Czego NIE zmierzono”). Dlatego poniżej powód zastoju jest wnioskiem z kodu, nie z pomiaru.

## K3 — bisekcja (ziarno 1, siege=1, skip)

| commit | opis | wynik |
|---|---|---|
| 886a4736a | baza (origin/main) | atakujący, 28 poległych |
| 1052e6551 | B1b JAVPOW (dane siły rzutu) | atakujący, 28 poległych, 0 na mapie |
| 17743c20e | B2 BATLOCK (zwarcie) | atakujący, 28 na mapie, 0 obrońców |
| **18519ecfa** | **B3 salwa hybryd w zwarciu** | **remis, 150 rund, 28/28 na mapie** |
| fdfeb1686 | B4 operator r1 (M1/M2/P1) | remis, 150 rund |
| 9e61f2c9f | B4 koniec serii (obrona r3) | remis, 150 rund |
| 50ef833e5 | scalenie łańcucha bitewnego do B7 (merge) | remis, 150 rund |
| ebfb05805 | B7 | remis, 150 rund |

Pierwszy commit ze zastojem: **18519ecfa (B3)**. Zakres ograniczony do jednego ziarna (1) i do wybranych commitów; ziarna 3 i 5 nie bisekowano. Commit B3 zmienia `gra/src/battle/battleScene.ts` (+44/−5 wierszy) i `gra/tools/battle-engagement-lock-entry.ts`, plus nowy test `tools/battle-hybrid-salvo-test.cjs`. Kluczowe zmiany w `battleScene.ts`:

- `canShoot(ru)` zwraca `false` dla hybryd (linia ~1497: `&& !isHybridSalvo(ru.bu)`), czyli hybryda nie strzela z dystansu.
- `_unitCanRangedAttack` zwraca `false` dla hybryd (linia ~12404).
- salwę wykonuje wyłącznie `_doHybridSalvo` i tylko gdy hybryda już jest w zwarciu/na sąsiednim polu (linia ~9427: warunek `isHybridSalvo(attacker.bu) && attacker.ammoLeft > 0 && this._liveEngagers(attacker).length === 0`).

Nie wyizolowano, który z dwóch powyższych warunków jest odpowiedzialny — NIE ZMIERZONO (wymagałoby mutacji w kopii).

## K5 — co gra robi przy zastoju (kod)

- Limit rund bez wylomu: `battleScene.ts` `_roundCapVerdict()` (linie ~10330–10336). Gdy mur/palisada stoi (`siegeWallCol >= 0 && !wallEverBreached`), sufit to `siegeNoBreachMaxRounds` (150, combat-params.json). Werdykt = **REMIS** „SZTURM ODPARTY … atakujący się wycofują, miasto zostaje przy obrońcy”. Komentarz w kodzie wskazuje decyzję właściciela ABC 2026-11-10. Czyli 150 rund jest celowym wyjściem z zastoju, a nie błędem.
- Z tego wynika: test `battle-defeat-survivor-retreat-browser-test.cjs` akceptuje remis (`isDraw`) i dlatego nie łapie zastoju — zgodnie z notatką r2.
- Blokada walki wręcz przy murze, nieprzełamanym (M2): `battleScene.ts` linie ~8370–8378 (`return !(this.wallEverBreached || this.towerAtWallRows.size > 0)`, a dla konnicy `!(this.gateOpen || tileBreached)`). Piechota atakująca pod nieprzełamanym murem nie wchodzi w walkę wręcz. Dystansowi strzelcy są zwolnieni z tej blokady, ale patrz „Czego NIE zmierzono”.
- Skutek dla gracza: gracz atakujący obleganie bez machin i bez wylomu dostaje po 150 rundach remis bez strat. Skutek dla AI: AI atakująca miasto bez machin może utknąć na 150 rund zamiast wycofać się po przegranej. NIE ZMIERZONO w kampanii (tylko harness bitwy).

## K4 — scenariusz z machinami

NIE ZROBIONO w tej rundzie. Harness przyjmuje parametry `rams`/`towers` tylko w trybie playtestu; zbudowanie wariantu wymaga instrumentacji w kopii. Wniosek o zastoju przez brak machin jest więc nieprzetestowany.

## Wniosek (K6) — w języku skutku dla gracza

Co się dzieje: jeśli atakujący przystąpi do murowanego miasta bez machin oblężniczych, po wprowadzeniu zmiany z 18519ecfa jego piechota z oszczepami stoi pod murem, a obrońca nie ginie. Bitwa kończy się remisem po 150 rundach zamiast szybkiego rozstrzygnięcia. Przed tą zmianą taki szturm kończył się zwycięstwem atakującego po ok. 34 rundach.

Klasyfikacja (a)/(b)/(c):

- Czy zastój jest zamierzony: **częściowo**. Remis po 150 rundach bez wylomu jest zamierzony (K5). Blokada walki wręcz pod nieprzełamanym murem jest zamierzona (M2 w `docs/`/USTALENIA: „jednostka lądowa pod murem … stoi pod murem aż do otwarcia bramy lub podstawienia wieży”).
- Co NIE jest objęte żadną regułą: co robią **hybrydy** przy murze. Ustalenia H2 mówią, że hybryda „rzuca wszystkie oszczepy, jeśli w zasięgu 1, potem cios wręcz”. Przy murze żadna hybryda nie ma pola w zasięgu 1 wobec obrońcy za murem, a B3 usunął jej strzał z dystansu. Efekt: hybryda nie ma dozwolonego ataku. To jest **luka w regułach, nie czysty błąd kodu** — spec nie mówi, czy hybryda ma rzucać przez mur czy stać. Dlatego klasyfikuję to jako (c)-pułapka / luka wymagająca decyzji, a nie (b).
- Zmiana regresji względem bazy (34 rundy → 150 bez strat) jest skutkiem B3 w połączeniu z M2, a nie skutkiem samego testu.

Rekomendacja (bez zmiany kodu w repo):
1. Nie zmieniać testu ani kodu bez decyzji. Asercja „remis dozwolony” w teście maskuje ten przypadek.
2. Pytanie do właściciela (do turnieju C-018, bez żargonu, tylko skutki dla gry): **Co robią oszczepnicy-hybrydy, gdy stoją pod murem, którego nie sforsowali?** Warianty:
   - A: rzucają oszczepy przez mur w obrońców za nim (gracz widzi szturm, obrońcy giną; szybkie rozstrzygnięcie; implementacja: zmiana zasięgu salwy przy murze; testy: test salwy i test muru).
   - B: stoją pod murem jak zwykła piechota (zostawić obecny stan; oblężenie bez machin kończy się remisem po 150 turach; implementacja: brak; testy: zmienić oczekiwania testu zasięgu).
   - C: mogą rzucić tylko wtedy, gdy obrońca stoi na polu przylegającym do muru (kompromis; implementacja: warunek w `_unitCanRangedAttack` i w salwie; testy: nowe przypadki).
3. Szczegóły techniczne (nie do pytania): `canShoot` ~1497, `_unitCanRangedAttack` ~12404, warunek salwy ~9427, blokada wręcz ~8370, sufit tur ~10330.

## Czego NIE zmierzono

- K2 w pełnej postaci: pozycje, rozkazy i powody braku ataku jednostek co 10 rund (NIE ZMIERZONO).
- Dlaczego łucznicy atakujących (10 sztuk, dystansowi) nie zabijają obrońców o 4% HP: NIE ZMIERZONO. To jest najważniejsza luka — w bazie strzelcy najwyraźniej też nie zabijali (wpis bazy: 0 ocalałych), więc możliwe, że łucznicy nie strzelają przez mur niezależnie od B3. Wymaga instrumentacji.
- Rozdzielenie dwóch warunków B3 (`canShoot` vs salwa w zwarciu): NIE ZMIERZONO (mutacja w kopii).
- Ziarno 3 i 5 w bisekcji: NIE ZMIERZONO (tylko ziarno 1).
- K4 (machiny): NIE ZROBIONO.
- Liczba rund w wpisach bazy i commitów 17743c20e/1052e6551/18519ecfa: brak pola `rounds` (instrumentacja dodana dopiero później) — NIE ZMIERZONO; rozstrzygnięcie (zwycięzca/poległe) jest porównywalne.
- Poziom „maksymalny” (dispatch: ZASADA TESTOWANIA): scenariusz oblężenia ma stałe parametry HP (atkhp=1, defhp=0.04); nie sprawdzano innych ustawień trudności. Przyjęto: maksymalny poziom sił atakującego = atkhp=1 (100% HP), obrońcy = 0.04 (wybrane przez poprzednią rundę). NIE ROZSTRZYGNIĘTO, czy to „maksimum”.

## BLOKADY

- Brak blokad technicznych. Chromium działało, `npm ci` przeszło.

## RUNDY

1/5 (runda 1 tego tematu; diagnostyka wykonana na B7 i bisekcji 8 punktów, nie pełna).

## NASTĘPNY KROK

Orkiestrator: (1) zdecydować, czy wykonać rundę 2 z instrumentacją łuczników i pozycji (K2 i pytanie „dlaczego 0 zabitych”), (2) dopiero potem wystawić pytanie o hybrydy do turnieju C-018 (warianty A/B/C powyżej), (3) K4 (machiny) jako osobny pomiar. Nie ruszać testu do czasu decyzji.

DEPLOY/PUSH: NIE WYKONANO
