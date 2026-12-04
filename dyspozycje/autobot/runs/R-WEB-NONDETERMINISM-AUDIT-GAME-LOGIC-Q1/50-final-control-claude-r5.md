# Final Control r5 -- R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1
GOAL: niezalezny werdykt dla kandydata 62455802a359f05d4e670ad080eb36ffb5764942 (baza 777ffdeedf231b90c6abf1ca64e8052420aec682): poprawka klasy A w preBattle.ts (wyjatek w showPreBattle nie gubi elementu B kolejki zegarem 8 s) oraz audyt niedeterminizmu.

ZMIANY/COMMIT:
- `git merge-base --is-ancestor 777ffdeed 62455802a` -> TAK (kandydat potomkiem bazy).
- Diff bazy do kandydata: 38 plikow, +545/-106. Kod gry: tylko gra/src/ui/preBattle.ts (+13/-2: zmienna lastFlushFailureAt, Math.max w oldestPendingAutoPreBattleAgeMs, reset w clearDeferredAutoPreBattleQueue, try/catch z rethrow w flushDeferredAutoPreBattle). Narzedzia: gra/tools/endturn-battle-deadlock-exec-test.cjs (K, K2), nondet-clock-probe.cjs, nondet-clock-forced.cjs. Reszta: artefakty dyspozycji (10-operator, 30-obrona, r5-dane). Poza allowlista nic nie zmieniono; gra/data, WERSJE.md nietkniete.

TESTY (wlasne uruchomienie na kandydacie, surowe wyjscie):
- tsc --noEmit: 0 bledow (exit 0)
- logic-test: 213/213; tech-tree: 20/0; research: 33/0; unit-replace: 21/21; combat: 6/6; unit-power: 6 pass 0 fail
- ai-test: 297 passed, 0 failed
- save-block-pre-capital: PASS=26 FAIL=0; save-block-ai-attack-window: REAL_FAIL=0 MUTANT_FAIL=0
- endturn-battle-deadlock-exec-test: kandydat 47 pass / 7 fail; BAZA 777ffdeed 46 pass / 7 fail. Te same 7 FAIL na obu (B2, D2 x2, D3 x2, G5, F-M4) = PRZEDISTNIEJACE, nie wprowadzone przez kandydata (przyczyna NIE ZDIAGNOZOWANA; mozliwy artefakt srodowiska). Kandydat dodaje tylko zielone [K] i [K2] (+1 pass; K zmienione z "B kasowany" na "B przezywa"). Poziomy: test nie ma suwakow trudnosci; maksimum nie dotyczy.
- Dane r5-dane (CLOCKPROBE/CLOCKFORCED) nie powtarzane; czytane z plikow: wymuszony THROW base clockA=1, THROW fixed clockA=0 i pending=true, CONTROL clockA=0.

OCENA ZARZUTOW (bez etykiet rol):
1. Brak sekcji RUNDA 5 w 10-operator-claude.md: NIETRAFNY na kandydacie 62455802a -- sekcja "RUNDA 5/5" jest w pliku (linia 55, z tabela pomiaru (a), wynikiem wymuszonym i BLOKADAMI; werdykt zegara: NIE uruchomil sie 0/14, n=2 wazne). Zarzut dotyczyl poprzedniego kandydata 2e6eebcea; obrona go zalatala. Zamkniety.
2. Pomiar (a) slabo uzasadniony (2/14 wazne, reset tury do 1 nie zdiagnozowany): TRAFNY co do faktow, ale uczciwie ujawniony w raporcie jako niespelnione kryterium i BLOKADA; nie podwaza poprawki, bo jej poprawnosc wspiera pomiar wymuszony i test K, a nie probka zwyklej gry. ODDAL jako uwaga (osobny temat), nie FAIL.
3. Brak wniosku o scenariuszu wymuszonym: NIETRAFNY na kandydacie -- sekcja "Wynik wymuszony (scenariusz K)" jest w raporcie, dane zgodne z plikami forced-*.out. Zamkniety.

UWAGI:
- Poprawka chroni element B, nie A (A jest usuwany przez shift przed try i tracony po wyjatku; zgloszony przez flushDeferredPreBattleSafely jak dotad) -- zgodne z deklaracja operatora.
- Sciezka bez wyjatku bez zmian (CONTROL).
- Wazna dwoistosc: dla ziaren 1337/4242 ten sam seed daje rozne przebiegi (porazka/reset/20 tur) -- sygnal niedeterminizmu lub wariancji harnessu, poza zakresem.

BLOKADY: brak blokujacych. Otwarte (nie blokuja): (1) kryterium >=6 waznych przebiegow zegara w zwyklej grze niespelnione (2/14); (2) reset odczytu tury do 1 niezdiagnozowany; (3) 7 przedistniejacych FAIL w endturn-battle-deadlock-exec-test na bazie i kandydacie; (4) #18 Worker vs watek glowny poza zakresem.
RUNDY: 5/5 (limit wyczerpany); werdykt koncowy PASS-WITH-NOTES.
NASTEPNY KROK: integracja orkiestratora (kod: tylko preBattle.ts, +13/-2; wymaga zgody na FALE); osobne tematy: sonda zegara bez resetu i >=6 waznych przebiegow, diagnoza resetu tury, 7 przedistniejacych czerwonych asercji exec-testu, WORKERDIFF.

UWAGI-DLA-ORKIESTRATORA: 7 czerwonych asercji exec-testu istnieje na main 777ffdeed -- kandydat na temat diagnostyczny (artefakt srodowiska vs blad gry D2/D3 wyjatek z showPreBattle).
DEPLOY/PUSH: NIE WYKONANO
