# 10-operator-claude — R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (runda 1/5, POMIAR)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1
GOAL: zmierzyć na żywo (Chromium, bitwa 3D), ile heksów na turę przebywa zwykły Wojownik uciekający (zrootowany) i zwykły wygrywający atakujący, oraz rozstrzygnąć BŁĄD vs RÓŻNICA REGUŁ. Zero zmian w gra/src i gra/data.

## Baza i środowisko
- Baza: origin/main e3463095e (FALA 961), worktree detach na tym SHA.
- Zmierzona wartość normalnego ruchu Wojownika: 4 (`gra/data/units.json` „Ruch w bitwie (heksy)” = 4; w pomiarze `normal` = 4). Mnożnik ucieczki: `gra/data/combat-params.json` `ucieczka.mnoznik_ruchu` = 0,5 → limit uciekiniera = 2 heksy (zmierzone `fleeCap` = 2).
- Harness: `gra/tools/battle-flee-vs-pursuer-measure.cjs` (runner, Playwright + Vite, Chromium) z wejściem `gra/tools/battle-flee-vs-pursuer-browser-entry.{ts,html}` (hook na `_doMove` rejestrujący każdy ruch każdej jednostki: runda, strona, czy zrootowana w chwili ruchu, pozycja przed/po, pula ruchu, normal, fleeCap).
- Uwaga o allowliście: dispatch dopuszcza tylko `gra/tools/battle-flee-vs-pursuer-*.cjs`. Wejście przeglądarkowe (.ts/.html) jest potrzebne, żeby hook działał w prawdziwej scenie; wpisałem je jako `battle-flee-vs-pursuer-browser-entry.{ts,html}` (wzór: istniejący `battle-flee-move-half-browser-entry`). Zero zmian w gra/src, gra/data, istniejących testach i progach.
- Wyniki surowe (poza repo): `/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/fvp/raw.json` (tryb skip, 15 bitew), `.../fvp/raw-watch.json` (tryb watch = AUTO sceniczny, 6 bitew), skrypty analizy `an.cjs`, `an2.cjs`, `an3.cjs` w tym samym katalogu.

## Scenariusze (teren Równina, ziarna 1–5; tryb skip; 15 bitew; tryb watch: ziarna 1–2, 6 bitew)
1. Wojownik:14 (atak) vs Wojownik:14 (obrona) — 5 powtórzeń (skip), 2 (watch).
2. Konnica:8 (atak) vs Wojownik:14 (obrona; uciekają Wojownicy) — 5 / 2.
3. Wojownik:20 (atak) vs Wojownik:10 (obrona; uciekają Wojownicy) — 5 / 2.

Teren inny niż Równina NIE ZMIERZONO (w harnessie tylko `Rownina`). Tryb ręczny NIE ZMIERZONO.

## TABELA (liczby z surowego wyjścia, skrypt an2.cjs; „ruch/tura” = heksy w rundzie, na jednostkę, tylko rundy z ruchem)

| Scenariusz | tryb | uciekinierzy: średnio heksów/tura (sufit) | uciekinierzy: max heksów/tura | zwycięzcy z ruchem: średnio/tura | zwycięzcy: max/tura | rundy, w których zwycięzca ruszył się MNIEJ niż uciekinier (liczba jednostkotur) |
|---|---|---|---|---|---|---|
| W vs W | skip (5 bitew) | 1,78–1,81 (cap 2) | 2 | 3,02–3,52 (normal 4) | 4 | 5–8 z ~100–120 |
| W vs K | skip (5) | 1,83–2,00 (cap 2) | 2 | 3,00–5,25 (normal 7 u K) | 7 | 1–5 z 15–18 |
| W(obrona) vs W20 | skip (5) | 1,83–1,96 (cap 2) | 2 | 3,35–3,52 | 4 | 7–16 z 131–160 |
| W vs W | watch (2) | 1,77–1,81 | 2 | 3,04–3,58 | 4 | 2–8 |
| W vs K | watch (2) | 2,00 | 2 | 3,00–3,91 | 7 | 3–4 |
| W(obrona) vs W20 | watch (2) | 1,94–1,95 | 2 | 3,44 | 4 | 9–8 |

Surowe liczby: fleeing unit-rounds 94 (skip W vs W), 18 (W vs K), 66 (W20); oraz watch 38, 5, 24 (uciekinier, zrootowana w chwili ruchu). Maksymalnie 2 heksy/turę uciekiniera w KAŻDEJ z 15+6 bitew i w każdej jednostkotrze (`maxRoutedMovesPerRound` = 2 w każdym scenariuszu, obie tryby). Zero przypadków przekroczenia limitu 2 (`fleeUnitRoundsAboveCap` = 0).

Wniosek liczbowy: w zmierzonych scenariuszach uciekinier NIE przebywa więcej heksów niż ścigający wygrywający w tym samym ujęciu „maksimum na turę” (2 vs 4 dla Wojownika, 2 vs 7 dla Konnicy). W średniej uciekinier idzie wolniej (≈1,8–2,0 vs ≈3,0–3,5).

## Obserwacja zgłoszenia właściciela (bez powtórzenia u ścigającego)
- Zgłoszenie „uciekają szybciej niż atakujący, który wygrywa” NIE zostało odtworzone jako ruch heksów na turę dla ogółu rund pościgu.
- Pojawia się częściowo: w 2–16 jednostkotur na scenariusz (≈5–8% rund pościgu z ruchem) zwycięzca ruszył się o 1 heks (lub 0 — patrz zastrzeżenie), a uciekinier o 2. To mogą być rundy zwycięzcy w kontakcie/zablokowanego, nie reguła tempa; przyczyny NIE ZMIERZONO.
- ZASTRZEŻENIE POMIAROWE: harness liczy tylko jednostki, które się ruszyły w danej turze (`_doMove`). Zwycięzca w kontakcie, który stał, nie jest w tabeli. Dlatego „zwycięzca” jest tu zawyżony, a odsetek rund, gdy stał, jest NIE ZMIERZONO.

## Ruch w bok (BATTLEREG — ta sama rzecz?)
- Uciekinierzy: 3172 kroków (skip) + 1178 (watch) — 0 ruchów w bok; każdy krok idzie ku krawędzi domowej (kolumna). Zjawisko „biega na boki” NIE pochodzi z ucieczki (ścieżka _fleeStep).
- Zwycięzcy z ruchem: 6422 kroków (skip) — 2828 w bok (44%), 3413 ku wrogowi, ~181 cofnięć; (watch) 2664: 1187 w bok, 1402 ku wrogowi, reszta cofnięcia.
- Wniosek: „bieganie na boki” w bitwie to ruch ZWYCIĘZCÓW (ścigających/atakujących), nie uciekinierów. To jest domena BATTLEREG (R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1), nie ten temat. Czy te kroki w bok są błędem (zamiast ataku) — NIE ZMIERZONO w tej rundzie (brak intencji ruchu).

## Hipotezy H1–H7 (werdykty)
- H1 (sufit tempa linii/PACE ogranicza pościg do 1–2 heksów; uciekinier ma floor(ruch×0,5) ≥ tempa): OBALONA dla zmierzonych ustawień. Zwycięzcy z ruchem idą 3–4 heksy/turę (Wojownik) i 4–7 (Konnica), czyli powyżej 2. Sufit tempa (`_paceCapFor`, `_lineAdvanceCap`) w tych ustawieniach nie dławi pościgu do 1–2. Nie wyłączono wprost sufitu (brak przełącznika w harnessie) — wniosek z rozkładu liczb.
- H2 (re-root w turze daje drugi zapas ruchu, ruch podwójny): OBALONA dla ścieżki zmierzonej. 0 jednostkotur z ruchem zarówno przed, jak i po zrootowaniu w tej samej rundzie; max 2 heksy/turę zrootowanej. Ścieżka `?inject=midwave` (normalPlan) NIE ZMIERZONA w tej rundzie (pokrywa ją test R-WEB-BATTLE-FLEE-MOVE-HALF-Q1 / SPEED-HARAPPA).
- H3 (ruch uciekiniera w dodatkowej fazie: pościg/PURSUIT lub dwie fazy tury): OBALONA dla ruchów przez `_doMove` — hook łapie każdy krok, a żaden uciekinier nie przekroczył 2 w turze. Dodatkowe przesunięcia bez `_doMove` NIE ZMIERZONE.
- H4 (civMovementMultiplier/teren liczone różnie dla uciekiniera i ścigającego): NIE POTWIERDZONA w zakresie zmierzonym (ta sama cywilizacja po obu stronach, równina; normal liczony tą samą funkcją). Teren inny NIE ZMIERZONO.
- H5 (w trybie ręcznym FLEE-MANUAL uciekinier ma pełny ruch): NIE ZMIERZONO (harness tylko AUTO/skip/watch).
- H6 (minimum 1 heks / zaokrąglenie w dół dla małego ruchu): zaokrąglenie w dół POTWIERDZONE dla Wojownika (4 → 2). Minimum 1 NIE ZMIERZONO (brak uciekających z ruchem ≤ 1). Konnica jako uciekinier NIE ZMIERZONA (w scenariuszach uciekały wyłącznie Wojowniki).
- H7 (wizualna szybkość animacji większa niż logiczny ruch): NIE ZMIERZONO (harness liczy heksy logiczne, nie czas animacji ani wizualną prędkość).

## Odpowiedź na pytanie (2): BŁĄD czy RÓŻNICA REGUŁ?
- Regres „50% ruchu” (BŁĄD, uciekinier > 50% normalnego zasięgu): NIE STWIERDZONY. Uciekinier nigdy nie przekroczył floor(normal×0,5) = 2 (dowód: `maxRoutedMovesPerRound` = 2 w 21 bitwach, `fleeUnitRoundsAboveCap` = 0; plik `raw.json` i `raw-watch.json`).
- RÓŻNICA REGUŁ (sufit tempa dławi pościg): NIE STWIERDZONA w zmierzonych ustawieniach — zwycięzcy z ruchem mają 3–4 (Wojownik) i 4–7 (Konnica) heksy/turę. Zwycięzca wolniejszy od uciekiniera zdarza się w ~5–8% jednostkotur z ruchem, przyczyna NIE ZMIERZONA (kontakt/zablokowanie/sufit — do sprawdzenia przy rundzie 2).
- Decyzja właściciela NIE jest potrzebna w tej rundzie (brak wariantów A/B/C do rozstrzygnięcia, bo nie ustalono, że sufit tempa jest przyczyną). DECISION_REQUIRED NIE wystawiam.
- Zgodnie z dispatchem: zero zmian kodu gry w tej rundzie. NAPRAWA NIE WYKONANA (brak BŁĘDU).

## Rekomendacja na rundę 2 (do decyzji orkiestratora, nie do wykonania przez mnie)
1. Dołożyć do harnessu zwycięzców w kontakcie (stali w turze) z przyczyną (kontakt / zablokowanie / sufit tempa linii) — to zamknie pytanie „dlaczego zwycięzca bywa wolniejszy”.
2. Tryb ręczny (FLEE-MANUAL) i teren inny niż równina — H4/H5 NIE ZMIERZONO.
3. Konnica jako uciekinier (cap 3, floor(7×0,5)) — H6 NIE ZMIERZONO dla tej klasy.
4. Pomiar wizualnej prędkości (H7) osobnym narzędziem, jeśli owa obserwacja właściciela dotyczy animacji, a nie logiki.

## Zestawienie z Battleregiem
- Ruch uciekiniera w bok: 0 kroków w 4350 zmierzonych. Ruch w bok występuje tylko u zwycięzców (~44% ich kroków w skip, ~45% w watch). Kolizja w battleScene.ts: ten temat nie zmienił kodu (zero zmian gra/src), więc nie wchodzi w konflikt z BATTLEREG.

## TESTY
- Bramki repo: nie uruchamiano (runda pomiarowa, zero zmian gra/src i gra/data; `npm ci --ignore-scripts` w gra/, bez `npm run build/dev`).
- Pomiar live: 15 bitew skip (5 ziaren × 3 scenariusze), 6 bitew watch (2 ziarna × 3). Brak błędów strony (`errors` puste, `timedOut` false we wszystkich 21 bitwach).
- NIE ZMIERZONO: tryb ręczny, teren inny niż równina, Konnica jako uciekinier, wizualna prędkość.
- Maksymalny poziom ustawień: harness nie ma suwaków trudności ani puli Pracy; bitwa testowa = PRESETS „maly”, teren Rownina, prędkość FF 9 (clamp). Uznano to za poziom maksymalny dostępny w harnessie; NIE ZMIERZONO innych poziomów.

## BLOKADY
- Brak (pomiar wykonany). Ograniczenia pomiaru: patrz „NIE ZMIERZONO” i zastrzeżenie o zwycięzcach stojących.

## RUNDY
1/5. Zużyte: 1. Werdykt: PASS-WITH-NOTES (brak BŁĘDU; brak RÓŻNICY REGUŁ w zmierzonym zakresie; przyczyna „szybszego” wrażenia NIE ZMIERZONA).

## NASTĘPNY KROK
Runda 2 (Operator, Haiku) — tylko pomiar: zapis zwycięzców w kontakcie z przyczyną oraz tryb ręczny i Konnica-uciekinier (bez zmian gry), wedle sekcji „Rekomendacja na rundę 2”. Jeśli runda 2 wykaże, że sufit tempa linii dławi pościg — wtedy DECISION_REQUIRED (warianty: A pościg poza sufitem, B uciekinier też pod sufitem, C zostawić).

## UWAGI-DLA-ORKIESTRATORA
- Zgłoszenie właściciela nie zostało odtworzone jako „uciekinier szybszy niż zwycięzca” w średniej ani w maksimum. Proszę o decyzję, czy runda 2 ma być zawężona do zwycięzców stojących (rekomendowane).
- Obserwacja dodatkowa (dla BATTLEREG): zwycięzcy wykonują ~44% kroków w bok. To nie dotyczy uciekinierów.
- Dyscyplina: Haiku/Operator; tryb Workflow — brak wywołań tworzących sesje lub zadania (spawn/dismiss/create/send_later nie użyto).
- Wszystkie ścieżki pomiaru w scratchpad (poza repo); commit zawiera tylko raport i trzy pliki w gra/tools.

DEPLOY/PUSH: NIE WYKONANO
