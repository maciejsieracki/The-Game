STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1
GOAL: w trybie recznym rozkaz ataku gracza zadaje cios (nie jest polykany), bez zmiany reguł AUTO/komputera i bez zmiany _isUnitDoctrineAuto.
ZMIANY/COMMIT:
- 941f01eea test: gra/tools/battle-manual-order-strike-test.cjs (nowy; RED na a18ac343f: 8/8 polknietych, 0 tur z ciosem; ziarna 1,2).
- 7c48e3a4b fix: gra/src/battle/battleScene.ts, funkcja _manualOrderStrike (+7 linii): przy aktywnej regule pelnego ruchu nie ustawia struckRound przed _doAttack; ONE_STRIKE zachowany dla drugiego ciosu w rundzie.
- Przyczyna: dyspozycje/autobot/runs/R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1/przyczyna.md
- Sprzatanie: kopia bazy 1a571aee1 w /home/user/vb-manfix-base (worktree poza repo) do usuniecia po raporcie.
TESTY:
- tsc --noEmit: EXIT 0.
- battle-manual-order-strike-test: RED (a18ac343f), GREEN po poprawce (2/2 ziarna, 8/8 tur z ciosem, 0 polknietych).
- battle-manual-melee-manual-mode-test, battle-engagement-lock-test, battle-cavalry-melee-exception-test, battle-autobatch-engaged-target-priority-test, battle-siege-archers-advance-when-infantry-frozen-test, battle-defeat-survivor-retreat-browser-test, battle-full-move-strike-test (wymagal poprawki markera ONE_STRIKE; pierwsza wersja poprawki zerwala marker mutacji), battle-neverrout-hold-test, battle-line-advance-uniform-test, battle-line-advance-uniform-browser-test, battle-manual-melee-browser-test, battle-manual-q90-player-no-doctrine-test, battle-manual-orders-full-move-test, battle-manual-orders-routing-test, logic-test, tech-tree-test, research-test, unit-replace-test, combat-test, units-battle-rules-data-test: wszystkie EXIT 0.
- NIE ZMIERZONO: pomiar przed/po w pelnej bitwie (lustro Hastati i Hastati+Łucznik, ziarna 1–6, maksymalny poziom: predkosc indeks 9, trudnosc x1,05) — harness bm3/bm4 z MEASMAN r3 nie byl pobrany w tej rundzie; tabela baza 4/12 vs kandydat 0/12 nie zostala odtworzona.
- NIE ZMIERZONO: regresja wzgledem 1a571aee1 w pelnej bitwie (w probe 1 na 1 baza ma ten sam blad).
- Harness: testy uruchomione z HOTSEAT_CHROME_PATH=/usr/bin/google-chrome, Chromium ostrzezenie proxy (android.clients.google.com) bez wplywu na wyniki.
BLOKADY: brak technicznych. Zalozenie: naprawa klasy „ONE_STRIKE polyka cios z rozkazu” dotyczy wszystkich jednostek z regula pelnego ruchu, takze AI (ta sama funkcja); ta sciezka jest wspolna z AI w trybie recznym tylko dla jednostek gracza (_manualOrderStrike wywolywane tylko z _performPlayerOrder).
RUNDY: 1/5 (Operator HAIKU 5.5). Dwie proby poprawki w rundzie 1: pierwsza zlamala marker mutacji (wykryte przez battle-full-move-strike-test), druga zachowuje marker.
NASTĘPNY KROK: Evaluator (SONNET) — sprawdzic test RED/GREEN, mutacje (usuniecie ORDER_ONE_STRIKE) oraz pomiar przed/po w pelnej bitwie (NIE ZMIERZONO w tej rundzie).
DEPLOY/PUSH: NIE WYKONANO

---

# OPERATOR r3 (Claude Code, HAIKU 5.5) — baza 5b208ef3f (kod gry = 719fb52eb)

STATUS: DECISION_REQUIRED (poprawka gry dziala na pomiarze pelnych bitew; jedno kryterium z dispatchu wymaga decyzji wlasciciela)
DOMAIN: GAME (zmiana tylko w tescie; kod gry bez zmian w tej rundzie)
TEMAT: R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1
GOAL: w trybie recznym rozkaz ataku gracza zadaje cios (nie jest polykany), jak na bazie 1a571aee1.
ZMIANY/COMMIT: gra/tools/battle-manual-order-strike-test.cjs (asercja na ciosy z rozkazu, wynik poza repo); przyczyna.md; 30-obrona-claude.md; evidence/tabela-3-wersje-r3.json.

## 1. Pomiar jednym harnessem (zadanie glowne r3)
Harness bm3 z gałęzi dispatchów, te same ustawienia: tryb reczny, rozkaz attack, predkosc indeks 9, trudnosc AI x1,05 (poziom maksymalny), lustro Hastati 6 v 6 i mieszana Hastati 6 + Lucznik 4, ziarna 1-6 (12 bitew na wersje), limit 30 tur, shim=0 (produkcja). Kopie poza repo: /home/user/vb-manr5-{a,b,c}/gra (git archive, node_modules dowiazane). Surowe JSON: /home/user/vb-manr5-out/{a,b,c}.json; skrot: evidence/tabela-3-wersje-r3.json.

| wersja | gracz wygrywa | obronca wygrywa | limit 30 tur | ciosy gracza (srednio/bitwe) | zabici obroncy (sr.) | zabici gracza (sr.) | bledy konsoli |
|---|---|---|---|---|---|---|---|
| A 1a571aee1 (baza) | 4/12 | 0 | 8 | 136,7 | 0,7 | 2,6 | 0 |
| B a18ac343f (przed poprawka) | 0/12 | 11 | 1 | 38,9 | 6,9 | 0,0 | 0 |
| C 719fb52eb (kandydat) | 5/12 | 2 | 5 | 140,5 | 2,9 | 4,2 | 0 |

Wniosek: kandydat C jest zblizony do bazy A (5/12 vs 4/12, 140 vs 137 ciosow) i odrozniony od B (0/12). Limit 30 tur, te same ziarna. Wersja B reprodukuje wczesniejszy wynik 0/12 (zgodny z dispatchem). Baza A zgadza sie z wzorcem dispatchu (4/12, ~137 ciosow).
Uwaga: dispatch r3 podawal shim=1 dla bazy; uzyto shim=0 (jak w bm4-base-manual.sh, na ktorym opiera sie wzorzec 4/12). Rozbieznosc zapisana, nie zmieniano.

## 2. Zarzuty Evaluatora r2
- Zarzut 1 (brak pracy r3 w kandydacie): PRZYJETY, naprawiony. Ta runda ma commit z pomiarem i testem; zadnych procesow w tle nie zostalo (wszystkie przebiegi zakonczone w pierwszym planie z odpytywaniem).
- Zarzut 2 (brak spojnego pomiaru trzech wersji): PRZYJETY, zrobiony (tabela wyzej).
- Zarzut 3 (asercja liczy ciosy zwarcia): PRZYJETY. Asercja liczy teraz ciosy z rozkazu (events bez lock, pole orderBlowTurns). Ciosy zwarcia sa raportowane osobno (lockStrikeTurns).
- Zarzut 4 (przyczyna nierozstrzygnieta): czesciowo. Mechanizm: w a18ac343f _manualOrderStrike ustawia struckRound przed _doAttack, a _doAttack (ONE_STRIKE, battleScene.ts l.9435) konczy bez ciosu. Porownanie 1a571aee1 vs a18ac343f: _fullMoveRuleActive, _isUnitDoctrineAuto i _manualOrderStrike sa identyczne (sprawdzone diffem). Nie ustalono commita, ktory zmienil stan prowadzacy do rozbieznosci w pelnych bitwach (patrz przyczyna.md). Dowod, ze poprawka leczy rozbieznosc w pelnej bitwie: pomiar wyzej (C 5/12 vs A 4/12), nie tylko sonda 1 na 1.
- Zarzut 5 (test nadpisuje evidence/result.json): PRZYJETY. Wynik zapisywany do katalogu tymczasowego (EVIDENCE_DIR, domyslnie os.tmpdir); plik w repo nie jest zmieniany. git status po przebiegach: tylko gra/tools/battle-manual-order-strike-test.cjs.
- Zarzut 6 (brak regresji): PRZYJETY, wykonane (sekcja 3).

## 3. Testy i bramki (kandydat = 5b208ef3f + zmiana testu)
- battle-manual-order-strike-test.cjs: EXIT 0 (ziarna 1,2: swallowed 0, orderBlowTurns 1-2, lockStrikeTurns 7-8, oneStrike firstRolls 1 secondRolls 0).
- MUTATE=swallow: EXIT 1 (swallowed 9 na obu ziarnach).
- tsc --noEmit: EXIT 0.
- battle-cavalry-melee-exception, battle-autobatch-engaged-target-priority, battle-siege-archers-advance-when-infantry-frozen, battle-defeat-survivor-retreat-browser, battle-engagement-lock, battle-full-move-strike, battle-manual-melee-manual-mode: EXIT 0.
- battle-line-advance-uniform-test, battle-neverrout-hold-test: EXIT 0.
- logic, tech-tree, research, unit-replace, combat, units-battle-rules-data: EXIT 0.
- vite build --outDir poza repo (/home/user/vb-manr5-out/dist-build): EXIT 0.

## 4. Kryterium z dispatchu, ktorego nie spelniono (DECISION_REQUIRED)
Dispatch wymagal >=3 aktywacji z ciosem z rozkazu na ziarno. Zmierzono 1-2 aktywacje z ciosem z rozkazu (w pierwszej aktywacji w zwarciu); kolejne aktywacje to cios zwarcia (LOCK_STEP) na tym samym celu. Test asercji nie podnosi do 3 (zarzut 3 wymaga uczciwej asercji, nie zawyzonej).
Konflikt per wariant:
- Wariant A: rozkaz ataku w zwarciu zawsze zadaje cios z rozkazu w kazdej aktywacji (zmiana kolejnosci LOCK vs ORDER; wiecej ciosow z rozkazu, inny przebieg kontaktu).
- Wariant B: w zwarciu obowiazuje cios zwarcia (obecne zachowanie kandydata); cios z rozkazu tylko przy pierwszym kontakcie. Dispatch wymagal >=3, wiec test pozostaje ponizej wymagania.

## 5. Wniosek i nastepny krok
Poprawka w grze (kandydat 719fb52eb) daje na pomiarze pelnych bitew wynik zblizony do bazy; test zielony i czerwony po mutacji. Nierozstrzygniete: kryterium >=3 aktywacji (wariant A/B, decyzja wlasciciela) oraz commit wprowadzajacy rozbieznosc (przyczyna.md).
NASTEPNY KROK: Evaluator (SONNET) ocenia wynik pomiaru i kryterium 4; decyzja wlasciciela wariant A/B przed integracja.
BLOKADY: decyzja wlasciciela (wariant A/B) — brak technicznych.
RUNDY: 3/5 (Operator HAIKU 5.5).
DEPLOY/PUSH: NIE WYKONANO
