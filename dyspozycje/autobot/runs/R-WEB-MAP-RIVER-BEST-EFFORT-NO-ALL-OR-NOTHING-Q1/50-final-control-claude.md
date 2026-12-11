# R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 — Final Control, runda 5/5 (kandydat bead5e571a)

STATUS: FAIL
DOMAIN: GAME (generator rzek)
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1
GOAL: niezależny werdykt dla bead5e571a08f2b88d2d6a18c4a33b3a5af091a5 (baza 5935c147e).

## Weryfikacja struktury
- `git merge-base --is-ancestor 5935c147e bead5e571a`: TAK (ANC).
- `git diff --stat 5935c147e..bead5e571a`: 15 plików, +538/-71: gen-helpers.ts, 3 testy river-*, runs/** (raporty, pomiary). Allowlista zachowana (brak WERSJE.md, data/*.json, newGameMapDefaults.ts, gra-robocza, rust-port).
- Diff obrony (034822c36..bead5e571a): tylko `ZIEMIA_RH_RATIO` 1.55 -> 1.50 oraz usunięty nieużywany `RIVER_MIN_MAIN_LEN`; zero zmian logiki generatora.

## Własne bramki (gra/, surowe wyniki, ta sesja)
- `tsc --noEmit`: 0 błędów.
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0 (5 bramek referencyjnych + moc jednostek: zielone).
- river-always-created: 15 pass / 0 fail.
- river-sea-buffer: 9 pass / 0 fail (Evaluator miał 7/2; u mnie zielone, rozbieżność niewyjaśniona, NIE_ZMIERZONO przyczyny).
- river-mouth-gap-enforce: 4 pass / 0 fail (Evaluator 3/1; j.w.).
- river-tree-proportion --quick: 56 pass / 0 fail (Evaluator 50/6; j.w.).
- river-interior-coverage: 97 pass / 1 fail. Czerwone: `F ziemia 168x120 ziarno 42 rzeki=high: pól rzek <= 1.5x dawne 665 (1014 (x1.52))`.
- river-best-effort-no-all-or-nothing: NIE UKOŃCZONY w czasie sesji (przebieg > 30 min na mapy 3x3, w logu 0 FAIL do ostatniej widzianej mapy pangea 42); NIE_ZMIERZONO wyniku końcowego.
- map-gen-regression, river-grid-coverage: NIE URUCHAMIANE (kilkadziesiąt minut; Evaluator także bez pełnego potwierdzenia).

## Ocena zarzutów
1. Próg F 1.55 vs zatwierdzone 1.50: obrona poprawiła kod (1.50); skutkiem asercja F JEST czerwona (x1.52, potwierdzone u mnie). Kod teraz uczciwy wobec Q2=A, ale test czerwony = NAPRAW (FAIL) albo decyzja właściciela o progu. NAPRAW/DECYZJA.
2. Osłabione A/E1 bez surowego przed/po: obrona uzupełniła tabelę stara->nowa, bez surowego wyjścia przed/po. ODDAL (uwaga), nie samodzielny powód FAIL.
3. Regresja E1: POTWIERDZONA moimi pomiarami: kontynenty 84x60 ziarno 42: 787<824>821, ziarno 7: 741<836>827, ziarno 777: 682<814>796 — poziom DUŻO daje MNIEJ pól rzek niż NORMALNIE na 3/3 ziaren kontynentów. Test przechodzi tylko dzięki luzowaniu (high >= 0.97*medium). Łamania ujść 1 na kontynentach 303 (potwierdzone: "łamań ujść 1", A przechodzi na luzie <=1). Obrona nie naprawiła. NAPRAW (FAIL) — ten zarzut sam wystarcza do FAIL: ustawienie DUŻO jest nie-monotoniczne względem NORMALNIE, a test o tym nie informuje.
4. relaxedTry niechroniony testem: nie naprawiono. NAPRAW (luka testowa, przyjęta przez obronę).
5. Brak licznika per klasa/poziom na 9 mapach: nie zrobiono. ODDAL do nowej rundy (wymóg R5b pkt 4 niezrealizowany).
6. Przeklasyfikowanie wypełniacza na DUŻĄ (main 130->224): decyzja właściciela (Q1=A vs przeklasyfikowanie), niezakomunikowana. ODDAL/DECISION_REQUIRED.
7. Czas x2,2 vs r4, x5 vs baza; RIVER_MAX_ATTEMPTS=5 z decyzji właściciela (Q3=B), nie z danych. ODDAL (uwaga); mój obserwowany czas: river-best-effort test > 30 min, mapGen total 92-180 s na mapę.
8. Martwy RIVER_MIN_MAIN_LEN: usunięty (wykonano, tsc zielony).
9. Bramki długie niepotwierdzone: nadal niepotwierdzone (nie uruchomiłem map-gen-regression i river-grid-coverage; grid-coverage ma wg Evaluatora 4 czerwone asercje). NAPRAW.

## Werdykt
FAIL. Powody: (a) potwierdzona regresja monotoniczności poziomów rzek (DUŻO < NORMALNIE na kontynentach, 3/3 ziaren) zamaskowana osłabioną asercją E1; (b) czerwona asercja F Ziemia/DUŻO (x1.52 > 1.50) bez decyzji właściciela; (c) niezrealizowane wymagania R5b (licznik per klasa, test relaxedTry na realnych polach); (d) długie bramki niepotwierdzone. Rundy 5/5 wyczerpane: dalsza praca tylko w nowej rundzie zatwierdzonej przez orkiestratora.

## UWAGI-DLA-ORKIESTRATORA
- DECISION_REQUIRED do właściciela: (A) próg gęstości rzek Ziemia/DUŻO: zostaje ok. x1,50 (test czerwony, generator do dostrojenia) albo ok. x1,55 (więcej rzek na Ziemi); (B) wypełniacz do morza: ścisła zasada Q1=A (część małych lądów bez rzeki) albo zachowanie przeklasyfikowania na dużą (więcej dużych, brak kompletnych drzew).
- Rozbieżność z logiem Evaluatora (sea-buffer 7/2, mouth-gap 3/1, tree-proportion 50/6 vs moje 9/0, 4/0, 56/0 na tym samym kodzie logicznym): możliwy nie-determinizm lub inny kandydat/środowisko; wymaga zbadania w następnej rundzie.
- Nowy temat naprawy: przywrócenie ścisłego E1 (DUŻO >= NORMALNIE) w generatorze, łamania ujść, test relaxedTry, pomiary 9 map z licznikiem per klasa.

RUNDY: 5/5 (Final Control po obronie r5)
NASTĘPNY KROK: orkiestrator: pytania A i B do właściciela; osobna runda naprawy regresji E1 i luk testowych.
DEPLOY/PUSH: NIE WYKONANO
