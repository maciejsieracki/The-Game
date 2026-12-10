STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS/GAME-TEST
TEMAT: R-WEB-TEST-BATTLE-MANUAL-MELEE-SEED-COMBATRNG-AND-MANUAL-MODE-Q1
GOAL: (1) deterministyczny test walki wręcz przez seedowany combatRng; (2) pokrycie trybu ręcznego (_manualMode=true, rozkaz ataku gracza); (3) dowód czerwone->zielone; (4) K1 hitPct.

ZMIANY/COMMIT: kandydat 8c4f80fcbef220b4e5c85a56caa62f99bb843d7a (baza ce03de1b3). merge-base --is-ancestor ce03de1b3 8c4f80fcb = TAK. git diff --stat: 8 plików, +1056/-2; kod: gra/tools/battle-manual-melee-browser-entry.js, battle-manual-melee-browser-test.cjs, nowy battle-manual-melee-manual-mode-test.cjs; reszta = runs/<ID>/ (raporty, evidence). Zero zmian w gra/src, gra/data, WERSJE.md - allowlista zachowana.

OCENA ZARZUTÓW EVALUATORA:
1. Tryb ręczny (GOAL 2): NAPRAWIONE. Nowy test ustawia _manualMode=true, wydaje playerOrder {attack}, aktywuje przez _activateUnit; asercje: pierwszy cios z rozkazu (nie kontrcios zwarcia), doktryna 'manual' we wszystkich ciosach gracza, >=1 utrata HP obrońcy po rozkazie. Własny przebieg FC: rc=0, playerAttackStarts 8, playerHpLossEvents 3, hitPct {40,42}, 0 błędów przeglądarki. NOTA: po pierwszym ciosie para jest związana, więc "utrata HP po rozkazie" zlicza też ciosy zwarcia tej samej jednostki; przyczynowość jest wiązana z pierwszym ciosem z rozkazu (udokumentowane w teście). Akceptowalne.
2. K1: CZĘŚCIOWO, akceptowane. hitPct Wojownik vs Wojownik = 40 i 42 (potwierdzone własnym przebiegiem), P(0 trafień w 3 ciosach) = 0,216 / 0,195 (obliczenie 0,6^3 i 0,58^3). Czerwień przedpoprawkowa 8/20 nie powtórzona przez FC (NIE ZMIERZONO), ale mechanizm (nieseedowany rzut, szansa ok. 40%) jest spójny z tą liczbą.
3. K5: wykonane przez FC samodzielnie (patrz TESTY) - zarzut domknięty.
4. Mutacja entry-only nieważna: PRZYJĘTE. Dowód oparty na mutacjach po stronie testu, odtworzony przez FC: MUTATE=miss rc=1 (playerHpLossEvents 0, "Expected HP loss..."), MUTATE=noorder rc=1 (playerAttackStarts 0, "no ordered first strike"). Bez mutacji rc=0.
5. Wspólny seed obu doktryn: ZAŁOŻENIE przyjęte i zapisane tutaj: obie doktryny startują z tego samego seedu 20261029 (reset _combatRng na początku run()), więc widzą identyczny strumień rzutów; to zamierzone (porównywalność), nie błąd.

TESTY (surowe wyniki FC):
- tsc --noEmit: jedyny błąd = znany eventViewport.ts(38,24) TS2488.
- battle-manual-melee-browser-test.cjs (AUTO): 6/6 przebiegów rc=0, metryki identyczne (attackInfantryStrikes 3, attackInfantryHpLossEvents 2, chargeInfantryStrikes 3).
- battle-manual-melee-manual-mode-test.cjs: rc=0; mutacje miss/noorder rc=1.
- logic 213/213; tech-tree 20/0; research ALL GREEN; combat sanity passed; unit-replace 21/21.
- battle-manual-orders-routing, battle-manual-choice-contract (12/0), battle-manual-orders-full-move, battle-manual-q90-player-no-doctrine: rc=0. battle-cavalry-front-flank-placement (zależny od entry): PASS 163 checks.
- battle-manual-orders-live-open-tile-deterministic: rc=2; test NIE używa zmienionego entry (grep: entry używają tylko cavalry-front-flank, melee-browser, manual-mode), plik niezmieniony; w tle proxy zablokowało android.clients.google.com (Chromium). Przyczyna NIE ZMIERZONO; poza zakresem zmiany.
- Nie uruchomiono: pozostałe battle-manual-*-live-test (niezależne od zmienionych plików) i pełny zestaw battle-*. Poziom maksymalny nie dotyczy (brak suwaków w tych testach).

BLOKADY: brak
RUNDY: 1/5 (Final Control r1)
NASTĘPNY KROK: integracja orkiestratora (merge 8c4f80fcb do main; zmiany tylko gra/tools, bez wpływu na grę)
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: stary test battle-manual-melee-browser-test.cjs nadal ustawia _manualMode=false (regresja AUTO) mimo nazwy; nowy plik pokrywa tryb ręczny; rozważ zmianę nazwy w osobnym temacie. Test live-open-tile rc=2 wymaga diagnozy tylko jeśli powtarza się poza środowiskiem z ograniczonym proxy.
