# 10-operator-claude — R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1 (Operator, runda 1/5)

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: Q56 = A (ECHO 2026-12-04): po spełnieniu limitu odstępu ujść dokładać krótkie rzeki do morza na dużych lądach (57+), celując w pola najdalsze od rzek, aż pokrycie wnętrz osiągnie cel (≤4% lądu dalej niż 5 pól od rzeki, średnia ≤1,6); limit odstępu ujść 7 bez zmian.
BAZA: 21dcf8f42d880b0a5837dc5293ecc0325a79abf0 (kandydat RIVQ55C r1, detached). Kod: commit tematu (SHA w polu sha wyniku).

## ZMIANY / COMMIT
- `gra/src/map/gen-helpers.ts`:
  - nowe stałe: `RIVER_INTERIOR_GOAL_MAX_OVER5_SHARE = 0.04`, `RIVER_INTERIOR_GOAL_MAX_AVG_DIST = 1.6`, bezpieczniki `RIVER_INTERIOR_EXTRA_ROUNDS = 24`, `RIVER_INTERIOR_TRIES_PER_ROUND = 12`;
  - nowe funkcje: `riverDistanceField` (BFS po siatce heksów od wszystkich pól rzek), `interiorCoverageForMass` (odsetek >5, średnia, najdalsze pole; deterministyczna kolejność kluczy);
  - refaktor: dołożenie jednej krótkiej rzeki wydzielone do domknięcia `commitShortStream` (ta sama logika co wcześniej; faza limitu ujść działa bez zmian);
  - NOWE: po pętli limitu ujść, tylko dla mas 57+ (`isLargeMass`), pętla pokrycia: w każdej rundzie najdalsze od rzek pole lądu jest celem, ujścia są sortowane wg odległości do celu, a ciek jest prowadzony ku celowi (`landCentroid`). Próby ujść są pamiętane (`coverTried`), więc nieudane ujście nie jest powtarzane. Dokładanie nie zwiększa odstępów ujść (pokrycie wybrzeża tylko rośnie).
- `gra/tools/river-interior-coverage-measure.cjs` (nowy): pomiar metryk pokrycia (odległość pola lądu od najbliższego pola rzeki, średnia, >5, >8, najdalsze pole), liczba rzek według rodzaju, łamania limitu ujść, czas mediany.
- `gra/tools/river-interior-coverage-test.cjs` (nowy): asercje A (0 łamań limitu), B1/B2 (cel pokrycia), C (determinizm). Uruchamia pomiar jako proces potomny.
- `dyspozycje/autobot/runs/R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1/10-operator-claude.md` (ten raport).
- Poza allowlistą: nic. Nie zmieniono `maxMouthGapForLandSize` (zostaje wzór RIVQ55C), nie zmieniono `riverGenSwitch.ts`, WERSJE.md, gra/data.

## POMIARY
Parametry: rivers=high, forest/desert/relief=medium, Standard, udział lądu 0,3, po jednym biegu na ziarno. Baza = ten sam kod z wyłączoną fazą pokrycia (`isLargeMass && false`), wynik z matrycy `base.jsonl`; nowa = `new.jsonl` (scratchpad `q56a/`). Liczby z surowego wyjścia narzędzia.

| mapa | ziarno | baza: ścieżki (krótkie) | nowa: ścieżki (krótkie) | baza: >5 / śr. / najdalsze | nowa: >5 / śr. / najdalsze | łamania ujść baza/nowa |
|---|---|---|---|---|---|---|
| Kontynenty 84×60 | 42 | 102 (29) | 119 (46) | 1,26% / 1,68 / 11 | 0,33% / 1,43 / 11 | 0 / 0 |
| Kontynenty 84×60 | 7 | 120 (29) | 138 (47) | 1,52% / 1,53 / 6 | 0,00% / 1,16 / 5 | 0 / 0 |
| Kontynenty 84×60 | 777 | 64 (33) | 89 (58) | 7,77% / 2,57 / 8 | 3,65% / 1,99 / 8 | 0 / 0 |
| Wyspy 84×60 | 42 | 57 (57) | 93 (93) | 4,37% / 2,65 / 9 | 0,66% / 1,72 / 9 | 0 / 0 |
| Wyspy 84×60 | 7 | 67 (67) | 96 (96) | 2,86% / 2,47 / 8 | 0,73% / 1,79 / 8 | 0 / 0 |
| Wyspy 84×60 | 777 | 69 (69) | 92 (92) | 1,13% / 2,25 / 9 | 0,93% / 1,77 / 9 | 0 / 0 |
| Ziemia 168×120 | 42 | 128 (44) | 129 (45) | 3,96% / 1,92 / 9 | 3,96% / 1,90 / 9 | 0 / 0 |
| Ziemia 168×120 | 7 | 102 (43) | 103 (44) | 12,67% / 2,59 / 9 | 12,67% / 2,57 / 9 | 0 / 0 |
| Ziemia 168×120 | 777 | 122 (44) | 125 (47) | 15,24% / 2,73 / 13 | 14,29% / 2,64 / 13 | 0 / 0 |

Uwagi do tabeli:
- Wyspy: liczby krótkich rzek rosną, bo na lądach 57+ (w wyspach są takie maski) działa nowa faza. Małe lądy (<57) nie są zmieniane.
- Baza Ziemi 42 (3,96%/1,92) i nowa różnią się tylko o 1 krótką rzekę; faza pokrycia prawie nie działa na Ziemi.
- Czas (mediana, ms) — NIE ZMIERZONO uczciwie: maszyna miała load average ~8 na 4 rdzeniach, czasy baz z wcześniejszej serii (Ziemia 33,7 s / 52,2 s / 26,9 s; Kontynenty 6,4–7,9 s) nie są porównywalne z serią nową (Ziemia 45,7 s / 74,4 s / 31,9 s; Kontynenty 9,6–13,4 s).
  - Uczciwe porównanie przeplatane (ta sama chwila, Kontynenty 84×60, faza wyłączona vs włączona): ziarno 42: 10 395 ms vs 10 288 ms; ziarno 777: 8 194 ms vs 8 438 ms → różnica w szumie (−1% do +3%).
  - Ziemia: NIE ZMIERZONO przeplatanie (brak czasu); zakładam, że przy słabym efekcie pokrycia koszt też jest mały, ale to hipoteza.
- Maksimum poziomu (ZASADA TESTOWANIA 2026-11-26): pomiary na rivers=high (najwyższy suwak rzek) i Standard; udział lądu 0,3 (przyjęty jak w Q55C, NIE zweryfikowano, czy to maksimum dla „Ziemi”). Ziemia używa stałego szablonu, więc parametr ten może być ignorowany — NIE ZMIERZONO.

## TESTY
- `node tools/river-interior-coverage-test.cjs`: **WYNIK: 13 pass / 6 fail**.
  - Zielone: A (0 łamań limitu ujść na 6 mapach), B1 i B2 dla Kontynentów 42 i 7, B1 dla Kontynentów 777, C (determinizm: 119/119 ścieżek, 1,427/1,427 średnia).
  - Czerwone (cel niespełniony): B2 Kontynenty 777 (średnia 1,99 > 1,6); Ziemia 42 (B2: 1,90); Ziemia 7 (B1: 12,67%, B2: 2,57); Ziemia 777 (B1: 14,29%, B2: 2,64).
  - Test czerwony→zielony NIE OSIĄGNIĘTY (kryterium (c) z dispatchu niespełnione).
- Istniejące testy rzek (zielone, na tym samym kodzie):
  - `river-mouth-gap-scaled-test.cjs`: **10 pass / 0 fail**.
  - `river-mouth-gap-enforce-test.cjs`: **4 pass / 0 fail**.
  - `river-coast-streams-q47b-test.cjs`: **12 pass / 0 fail**.
  - `river-sea-buffer-test.cjs`: **9 pass / 0 fail**.
  - `river-tree-proportion-test.cjs`: **88 pass / 0 fail** (dispatch podawał 68/0; liczba z surowego wyjścia to 88 — aktualizacja wpisu w dispatchu po stronie orkiestratora).
- `npx tsc --noEmit -p tsconfig.json`: **exit 0, 0 linii błędów**.
- Bramki gry (logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0): **NIE ZMIERZONO** — zmiana dotyczy wyłącznie generatora rzek; nie uruchomiłem tych skryptów w tej rundzie (brak czasu, brak pewności co do poleceń w package.json).
- Determinizm: C zielony (ziarno 42, Kontynenty).

## WYNIK (dla decyzji właściciela)
Faza pokrycia działa i jest bezpieczna dla limitu ujść, ale NIE dochodzi do celu na Ziemi (wszystkie 3 ziarna) i na Kontynentach ziarno 777:
- Dla Kontynentów 42 i 7 cel spełniony (≤4% >5 pól, średnia ≤1,6).
- Na Ziemi nowa faza dokłada 1–3 krótkie rzeki. Przyczyna NIE ZMIERZONA dokładnie. Hipoteza: krótki ciek do morza ma max 8 pól (RIVER_TREE_SHORT_STREAM_MAX_LEN = 8) i startuje z ujścia, więc nie dosięga głębi dużego kontynentu. Diagnoza na Kontynentach 42 (tymczasowa, usunięta) pokazała, że nieobjęte pola to głównie pola PRZY BRZEGU (dystans do morza 1), oddalone od rzek o 9–11 pól; więc nie tylko głębia, ale też nieudane ujścia (zajęte, za blisko rzek drzewa, nieudany ślad). Dokładna przyczyna dla Ziemi: NIE ZMIERZONO.
- Dla celu na Ziemi potrzebne są decyzje, nie tylko kod: (a) dłuższe krótkie rzeki dla mas 57+ w fazie pokrycia (zmiana RIVER_TREE_SHORT_STREAM_MAX_LEN dla tej fazy; wpływ na wygląd map i czas NIE ZMIERZONO); (b) dopuszczenie krótkich rzek wchodzących na pola drzew głównych (dziś zakazane przez Q47=B/Q53=A); (c) zaakceptowanie częściowego celu (Kontynenty tak, Ziemia nie) i zmiana kryterium.

## BLOKADY
1. Kryterium (c) nie spełnione: 6 z 19 asercji testu czerwone (wszystkie na Ziemi i Kontynentach 777). Test nie został zmieniony, by to ukryć.
2. Wybór wariantu dla Ziemi (a/b/c powyżej) wymaga decyzji właściciela: to zmiana zasad generowania (długość krótkich rzek, zakaz wejścia na drzewa), nie parametr testu. Pytanie ABC do właściciela przygotuje orkiestrator (turniej C-018) — Operator nie pyta właściciela.
3. Czas na Ziemi: NIE ZMIERZONO uczciwie (obciążenie maszyny).
4. Konflikt z RIVQ55C r2 / RIVSLOW / SEED1ND (wszystkie dotykają gen-helpers.ts): integracja po stronie orkiestratora; kandydat jest na bazie 21dcf8f42.

## ZAŁOŻENIA
- Metryka „pokrycie wnętrza”: BFS po siatce heksów (6 sąsiadów) od wszystkich pól rzek (dowolny rodzaj), ląd = wszystko poza morzem i płytkim morzem.
- Cel = ≤4% lądu dalej niż 5 pól od rzeki ORAZ średnia ≤1,6 (progi z dispatchu, do potwierdzenia przez właściciela).
- Faza pokrycia dotyczy tylko mas 57+ (dispatch: „na DUŻYCH lądach"); mniejsze lądy bez zmian.
- Budżet: 24 rundy × 12 prób ujść na masę; nieudane ujścia pamiętane w obrębie masy (`coverTried`).
- Cel w sprawie per masa: warunek liczony osobno dla każdej masy 57+.

## RUNDY
RUNDY: 1/5 — ostatni werdykt: brak (pierwsza runda Operatora). Decyzja wymagana: TAK (zob. WYNIK i BLOKADY 2).

## NASTĘPNY KROK
Orkiestrator: (1) pytanie ABC do właściciela o wariant Ziemi (a/b/c) i o kryterium częściowe — turniej C-018 przed pokazaniem; (2) po decyzji runda 2/5 z wybranym wariantem, pomiar Ziemi przeplatany z bazą (czas), dopisanie testu czerwony→zielony dla Ziemi; (3) integracja z RIVQ55C r2 (gen-helpers.ts).

DEPLOY/PUSH: NIE WYKONANO
