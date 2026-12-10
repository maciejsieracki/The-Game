# Obrona r1 (Operator HAIKU) — R-WEB-TEST-BATTLE-MANUAL-MELEE-SEED-COMBATRNG-AND-MANUAL-MODE-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS/GAME-TEST (zmiany wyłącznie w gra/tools; zero zmian w gra/src, gra/data, WERSJE.md)
TEMAT: R-WEB-TEST-BATTLE-MANUAL-MELEE-SEED-COMBATRNG-AND-MANUAL-MODE-Q1
GOAL: (1) test deterministyczny 20/20; (2) przypadek trybu RĘCZNEGO z rozkazem gracza; (3) dowód czerwone→zielone; (4) K1 tabela hitPct i P(0 trafień w 3 ciosach).
BAZA: kandydat a1f9c5655 (ce03de1b3 + seed), checkout --detach. Wynik commita: patrz sekcja ZMIANY-COMMIT.

## Odpowiedź na zarzuty Evaluatora

1. (GOAL 2, brak trybu ręcznego) — PRZYJMUJĘ, naprawione. Dodano nowy test `gra/tools/battle-manual-melee-manual-mode-test.cjs` (_manualMode=true, rozkaz ataku gracza `playerOrder={type:'attack'}` na obrońcę, aktywacja przez `_activateUnit`). Atak gracza idzie przez `_performPlayerOrder` (tryb ręczny: jednostki gracza nie wykonują doktryny, `battleScene.ts` ~6440). Stary `battle-manual-melee-browser-test.cjs` zostaje regresją AUTO (ustawia `_manualMode=false` celowo); jego nazwa nie została zmieniona (poza zakresem).
2. (K1, tabela hitPct) — CZĘŚCIOWO PRZYJMUJĘ. Zmierzono wartości hitPct z logu `_singleBlow` (wpis „chybia” zawiera roll i hitPct) — patrz K1 niżej. Przedpoprawkowe 8/20 czerwone NIE zostało ponownie zmierzone w tej rundzie (NIE ZMIERZONO).
3. (K5, bramki) — PRZYJMUJĘ częściowo. Patrz K5 niżej; pełnego zestawu battle-* NIE ZMIERZONO w tej rundzie.
4. (mutacja entry-only) — PRZYJMUJĘ. Mutacja w entry nie jest dowodem (test nadpisuje `_combatRng` w `run()`). Dowód czerwone→zielone opiera się na mutacjach po stronie testu (K4).
5. (wspólny seed obu doktryn) — PRZYJMUJĘ jako udokumentowane założenie: obie doktryny startują z tego samego `COMBAT_RNG_SEED = 20261029` (reset `_combatRng` w `run()`), więc obie widzą identyczny strumień rzutów.

## K1 — hitPct i P(0 trafień w 3 ciosach)

Źródło: log `_singleBlow` (`chybia ... (roll>=hitPct%)`), przebieg `battle-manual-melee-browser-test.cjs` (Chromium, 2 powtórki).
- Wartości hitPct zaobserwowane dla Wojownik vs Wojownik (wręcz, bez flanki): **40% i 42%** (różnica wynika z doktryny/szarży; oba przypadki w jednym przebiegu).
- P(0 trafień w 3 ciosach) = (1 − 0,40)^3 = **0,216** dla 40%; (1 − 0,42)^3 = **0,195** dla 42%.
- Wniosek: przy niezaseedowanym strumieniu chybienie w tym scenariuszu ma szansę ~20%, co tłumaczy flaky; dowód pośredni (przed poprawką 8/20) NIE ZMIERZONO ponownie.

## K3 — 20 przebiegów po poprawce (battle-manual-melee-browser-test.cjs)

- 20/20 rc=0 (log: `/tmp/claude-0/op-r1/k3/run1..20.log`).
- Metryki identyczne we wszystkich 20 przebiegach: attackInfantryStrikes=3, attackInfantryHpLossEvents=2, chargeInfantryStrikes=3, chargeInfantryHpLossEvents=1, attackArcherShots=4, chargeArcherShots=3.

## K4 — dowód czerwone→zielone (test trybu ręcznego)

`battle-manual-melee-manual-mode-test.cjs`:
- zielone (bez mutacji): rc=0; 1 atak z rozkazu (`viaOrder` pierwszy cios), HP loss obrońcy 3 zdarzenia (łańcuch: rozkaz → zwarcie). Trace: `dyspozycje/.../evidence-manual-mode/trace.json`.
- MUTATE=miss (wymuszone chybienie po stronie testu): rc=1, `playerHpLossEvents 0` → czerwone.
- MUTATE=noorder (brak rozkazu): rc=1, brak pierwszego ciosu z rozkazu → czerwone.
Uwaga: po pierwszym ciosie rozkazu para zostaje związana (zwarcie, Z1/Z2); kolejne ciosy tego gracza są ciosami zwarcia (`lockCounter`). Przyczynowość: HP loss liczy się tylko po pierwszym ciosie z rozkazu. Aktywowany jest tylko atakujący (obrońca bierny), żeby rozkaz nie był przerywany kontratakiem.

## K5 — bramki

- `npx tsc --noEmit` (gra/): tylko znany błąd `src/ui/eventViewport.ts(38,24) TS2488` (baza).
- Uruchomione, rc=0: battle-manual-orders-routing-test, battle-manual-choice-contract-test, battle-manual-orders-full-move-test.
- NIE ZMIERZONO w tej rundzie: logic, tech-tree, research, unit-replace, combat, battle-manual-* poza powyższymi (Evaluator podał wyniki zielone; nie weryfikowane tutaj).

## Pliki

- `gra/tools/battle-manual-melee-manual-mode-test.cjs` (nowy): test trybu ręcznego (MUTATE=miss|noorder do dowodu).
- `gra/tools/battle-manual-melee-browser-test.cjs`: dodano tylko zbieranie hitPct z misów do raportu (`metrics.hitPctMissValues`); logika testu bez zmian.
- `dyspozycje/.../evidence-manual-mode/*.json`: trace przebiegów.

BLOKADY: brak techniczny. Pełny zestaw battle-* nie uruchomiony (K5 częściowo). Przedpoprawkowe 8/20 nie powtórzone.
RUNDY: 1/5 (obrona r1, Operator HAIKU; po Evaluatorze nie wymagana kolejna runda merytoryczna, do decyzji orkiestratora).
NASTĘPNY KROK: Evaluator (SONNET) — zweryfikować K4 (MUTATE=miss, MUTATE=noorder) i K1; ewentualnie pełny K5 przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
