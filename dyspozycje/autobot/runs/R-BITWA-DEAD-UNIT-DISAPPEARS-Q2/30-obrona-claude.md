# Obrona Operatora (Claude, Haiku, runda 2/5) — R-BITWA-DEAD-UNIT-DISAPPEARS-Q2

STATUS: PASS-WITH-NOTES (zarzut 3 zdiagnozowany i naprawiony w harnessie; tryby auto/skip/manualskip/midskip/skip:siege/auto:siege zmierzone na poziomie maksymalnej trudności AI; ręczna bitwa bez skip zmierzona tylko częściowo; 0 naruszeń we wszystkich zmierzonych trybach z zabójstwami; NIE_ODTWORZONO w zmierzonym zakresie)
DOMAIN: GAME
TEMAT: R-BITWA-DEAD-UNIT-DISAPPEARS-Q2
GOAL: zabita jednostka znika z grafu sceny i ze stanu gry po bitwie; odtworzyć ducha albo uczciwie zgłosić NIE_ODTWORZONO.
BAZA: kandydat d7006c85b (origin/main d6752ee5c). Zmiany tylko w `gra/tools/battle-dead-unit-*` i `runs/R-BITWA-DEAD-UNIT-DISAPPEARS-Q2/**`. ZERO zmian w `gra/src`, `gra/data`.

## ODPOWIEDŹ NA ZARZUTY

1. **Kryterium binarne / brak trybów (PRZYJMUJĘ, częściowo naprawione).** Dodane i zmierzone w tej rundzie (JSON w evidence):
   - `auto:siege` z `E2E_SLOW=1` i `E2E_NORENDER=1` (pominięty tylko rysunek GL; invariant czyta graf sceny, nie piksele): **8 zabójstw, 0 naruszeń, 9911 klatek, remis (PAT, runda 150), done=true** (`evidence/e2e-ghost-audit-r2-siege.json`). Poprzednio 0 zabójstw przez 500 s z rysowaniem.
   - `manualnoskip` (ręczna bitwa BEZ `skip()` i bez przełączania AI): sterownik wydaje polecenia przez publiczne ścieżki kliknięcia `_doAttack` (sąsiad) i `_doMove` (jeden krok, `_stepToward`) dla obu stron. **29 zabójstw, 0 naruszeń, 23268 klatek.** Bitwa NIE dobiegła końca (`finished=false`, `roundNo=0`, timeout 400 s): sterownik nie uruchamia pętli rund, w której działa `_checkEnd` (werdykt). Werdykt ręcznej bitwy = NIE_ZMIERZONO (`evidence/e2e-ghost-audit-r2-manualnoskip.json`, exit 1 zgodnie z harnessem).
   - Nadal NIE_ZMIERZONO: `_skipInstantFallback` w przeglądarce, etykiety DOM/roster po śmierci w pełnej grze, duch szyku/stosu. Powód: harnessy bitwy nie uruchamiają pełnej gry (brak ścieżki przez `main.ts`); to osobny temat, nie wynik tej rundy.

2. **Maksymalny poziom ustawień (PRZYJMUJĘ, częściowo).** Zastosowano MAKSYMALNY poziom AI-trudności: „Trudny” = `trudnosc_poziom3_bonus_walka` = 0,05 z `gra/data/ai-params.json` (mnożnik ×1,05 obu stron przez `attackerDifficultyCombatMult` / `defenderDifficultyCombatMult`, pola istniejące w `BattleScene` opts) — w `battle-dead-unit-e2e-entry.ts` (stała `MAX_DIFF_COMBAT_MULT`) i w `battle-dead-unit-browser-entry.ts`. Maksimum uznaję za Trudny, bo to jedyny poziom dający większy mnożnik walki (Prosty ×0,95, Normalny ×1,00).
   - NIE zastosowano (NIE_ZMIERZONO): koszty jednostek ×4, rzeki=9, civTypesCount=14, kultura/dyplomacja/barbarzyńcy. Powód: te ustawienia nie wchodzą do opcji `BattleScene` (nie są przekazywane do sceny bitwy); ich wpływ na ducha po śmierci nie jest ścieżką tej bitwy. Nie twierdzę, że zmierzyłem je na maksimum.

3. **Czerwona bramka dowodowa (PRZYJMUJĘ, DIAGNOZA + NAPRAWA HARNESSU, bez zmiany gry).** Przyczyna: `_singleBlow` losuje trafienie przez `this._combatRng()` (`gra/src/battle/battleScene.ts`, ok. l. 9545–9546), a pole `_combatRng` jest ustawione przy konstrukcji na `Math.random` (l. 2345) — więc harness przez `Math.random = () => 0` NIE wymuszał trafienia. Gałąź chybienia `return 0` (l. 9549) dawała dokładnie objaw z zarzutu (damage 0, hp 1). To precondition harnessu, nie regresja `_singleBlow`. Naprawa: w `battle-dead-unit-disappearance-browser-test.cjs` przypięte `s._combatRng = () => 0` na czas scenariusza, przywracane w `finally`. Wynik po naprawie: **exit 0**, wartości `damage 5 / hp 0 / dead true / removed true / bodyDetached true / hpBarDetached true / tileReleased true` dla melee, missile, volley i siege; mutacja wykryta (`mutation-no-detach: detected true`). Dowód: `evidence/browser-audit.json` (nadpisany wynikiem zielonym). Ostrzeżenie: pozostałe tryby bramki nie były ponownie przeglądane w kodzie gry.

4. **Zrzuty (PRZYJMUJĘ — wycofuję słowo „OBEJRZANE”).** Nie oceniałem wizualnie zrzutów `field-*.png` i `siege-*.png`; w poprzedniej rundzie opisano je jako nieczytelne. Nie traktuję ich jako dowodu braku ducha. Dowodem są JSON-y invariantów.

5. **Liczby bez artefaktów (PRZYJMUJĘ — naprawione).** Każda liczba poniżej pochodzi z surowego wyjścia tej rundy i ma plik JSON w `evidence/`:
   - `e2e-ghost-audit-r2.json` (przebieg domyślny, `E2E_OUT`): auto 39 zabójstw / 16 rund / obrońca; skip 38 / 31 / atakujący; manualskip 34 / 28 / atakujący; midskip 32 / 27 / atakujący; skip:siege 8 / 150 / remis. Naruszenia: 0 we wszystkich (`nViolations: 0`, `orphanMax: 0`, `deadVisible: 0`, `deadAttached: 0`).
   - Poprzednie tabele (42/36/33/36/9) i przebiegi Operatora r1 są niezweryfikowane i nie powtarzam ich.
   - Niedeterminizm: liczby zabójstw zmieniają się między przebiegami (trafienia losowe), stąd pliki JSON są jedynym źródłem.

6. **Brak nowych trybów względem Codexa (PRZYJMUJĘ — częściowo naprawione).** Nowe zmierzone tryby: `auto:siege` (8 zabójstw, 0 naruszeń) i `manualnoskip` (29 zabójstw, 0 naruszeń, bez werdyktu).

## ZMIANY/COMMIT
- `gra/tools/battle-dead-unit-disappearance-browser-test.cjs` — przypięcie `_combatRng` (naprawa precondition).
- `gra/tools/battle-dead-unit-e2e-entry.ts` — `MAX_DIFF_COMBAT_MULT` (Trudny ×1,05), `?norender`, tryb `manualnoskip` (sterownik poleceń, bez `skip()`).
- `gra/tools/battle-dead-unit-e2e-browser-test.cjs` — `E2E_NORENDER` przekazywane do URL.
- `gra/tools/battle-dead-unit-browser-entry.ts` — Trudny ×1,05 w opcjach sceny.
- `runs/.../evidence/browser-audit.json` (zielony), `evidence/*.png` (przebieg z zielonej bramki, bez oceny wizualnej), nowe: `e2e-ghost-audit-r2.json`, `e2e-ghost-audit-r2-siege.json`, `e2e-ghost-audit-r2-manualnoskip.json`.
- `runs/.../30-obrona-claude.md` (ten raport).

## TESTY (liczby z surowego wyjścia tej rundy)
- `npx tsc --noEmit` (gra/): exit 0.
- `battle-dead-unit-disappearance-browser-test.cjs`: exit 0 (po naprawie precondition; przed naprawą exit 1 z 7 blowami damage 0).
- `battle-dead-unit-e2e-browser-test.cjs` (domyślne 5 trybów, Trudny ×1,05): exit 0, 0 naruszeń, 0 błędów strony.
- `E2E_SLOW=1 E2E_NORENDER=1 ... auto:siege`: exit 0, 8 zabójstw, 0 naruszeń, 9911 klatek, remis.
- `manualnoskip` (E2E_NORENDER=1, limit 400 s): exit 1 z powodu timeoutu (brak werdyktu), 29 zabójstw, 0 naruszeń.
- Mutacja (`E2E_MUTATE`) nie powtórzona w tej rundzie; dowód mutacji z r1 (56 naruszeń) pochodzi z poprzedniego przebiegu Evaluatora.

## POZIOM POMIARÓW
Maksymalny poziom AI-trudności (Trudny ×1,05) zastosowany. Pozostałe ustawienia gry NIE_ZMIERZONO (nie wchodzą do sceny bitwy). Sprzątanie: procesy Chromium są współdzielone z innymi sesjami na maszynie; nie zabijałem cudzych.

## BLOKADY
1. Ręczna bitwa BEZ skip: werdykt NIE_ZMIERZONO (sterownik nie uruchamia rund, `_checkEnd` nie wykonuje się). Wymaga harnessu przez pętlę rund lub przez `main.ts`.
2. `_skipInstantFallback` w przeglądarce, etykiety DOM/roster po śmierci w pełnej grze, duch szyku/stosu: NIE_ZMIERZONO.
3. Koszty ×4, rzeki=9, civTypesCount=14: NIE_ZMIERZONO w harnessie bitwy.

## UWAGI-DLA-ORKIESTRATORA
- Zarzut 3 nie jest regresją gry: to harness. Jeśli orkiestrator chce potwierdzić, niech Final Control sprawdzi, że w `gra/src` nie ma zmian od `95f075d24`.
- Brak potwierdzonego ducha w zmierzonych trybach. Warunek wznowienia z Codexa (dokładny zapis/kroki właściciela) pozostaje aktualny dla pełnej gry.
- Kandydat do osobnego tematu: sterownik rund dla ręcznej bitwy (`manualBattle.ts`), żeby zamknąć werdykt.

## NASTĘPNY KROK
Evaluator (Sonnet) r2: weryfikacja JSON-ów w `evidence/`, sprawdzenie naprawy precondition (`_combatRng`) i decyzja, czy zarzuty 1 i 2 są zamknięte w zakresie zmierzonym, a 4–5 zamknięte artefaktami.

RUNDY: 2/5 (ostatni werdykt Evaluatora r1: FAIL; obrona r2 wykonana).
DEPLOY/PUSH: NIE WYKONANO
