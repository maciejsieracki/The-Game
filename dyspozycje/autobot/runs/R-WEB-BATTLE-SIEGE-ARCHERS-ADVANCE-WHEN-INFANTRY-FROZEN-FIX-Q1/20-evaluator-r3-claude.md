# R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1 -- Evaluator (Claude), runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1
GOAL: lucznicy atakujacego strzelaja gdy piechota zamrozona przez M2; wygrana tylko po wyeliminowaniu wszystkich obroncow, inaczej remis po 150 rundach; limit 150 i _roundCapVerdict bez zmian.
ZMIANY/COMMIT: oceniany kandydat 37a63d28d (baza e219b9569). Evaluator nie zmienial kodu; commit tylko tego raportu.

## Allowlista
git diff --name-only e219b9569..37a63d28d: 10-operator-claude.md, pomiary-r3/tabela-r3.json, gra/tools/battle-siege-archers-advance-when-infantry-frozen-{entry.ts, test.cjs, preset-entry.ts, preset-entry.html}. battleScene.ts i reszta gra/src NIETKNIETE w r3 (diff d12fdc95e..37a63d28d w gra/src = jedynie poprawka bramki, 7+/2-, _rangedFiringStepStaysBehindMelee ~l.8741-8751; limit 150 / _roundCapVerdict bez zmian). Zadne asercje nie zostaly oslabione (diff testu tylko dodaje; zmiana tekstu naglowka i PELNA->PELNA-FIXTURE).
Wywolujacy (battleScene.ts:7202-7207) chroni galaz meleeLine, wiec `allies.length===0 -> true` osiaga tylko przypadek "cala piechota zamrozona"; brak wycieku zakresu na inne bitwy. _siegeApproachRestricted dziala tylko dla side==='atk' i siegeWallCol>=0.

## Bramki odtworzone przeze mnie (worktree 37a63d28d, npm ci --ignore-scripts)
- tsc --noEmit: 1 blad, znany src/ui/eventViewport.ts(38,24) TS2488.
- logic-test LOGIC OK 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6; units-battle-rules-data-test 76/0.
- vite build --outDir /home/user/vb-ev3-build: exit 0 (katalog poza repo i /tmp; usuniety).
- Regresje na kandydacie: battle-siege-machines-walls-mutation 9/9; battle-cavalry-melee-exception 5 mutacji; battle-engagement-lock-asserts exit 0; battle-autobatch-engaged-target-priority 16 ziaren wrongTarget 0; battle-siege-nearby-units-join PASS=14 FAIL=0. (Wersji bazowej regresji nie powtarzalem -- zmiana to jedna funkcja; baza wg Operatora identyczna.)

## Test tematu (preset r3 = max poziom: siege=1 atkhp=1 defhp=0.04 skip)
KANDYDAT, exit 0, PASS (10 sond/fixture, 8 pelnych bitew): seed1 remis 150 r., zywych obroncow 21; seed2 33 r. atakujacy 0 zywych; seed3 27 r.; seed4 30 r.; seed5 27 r. (atakujacy, 0 zywych); K4 oblezenie_machiny seed1/3/5: atakujacy po 41/42/44 r., 0 zywych. Zgodne z pomiary-r2 i tabela Operatora.
BAZA d12fdc95e (BEL_BASE_SRC), exit 1, CZERWONY: sondy zasiegu (lucznicy kol. 36, 0 strzalow), preset seed2-5 remis 150 r. z 27 zywymi; seed1 remis; K4 atakujacy 62 r.
MUTACJE (moje uruchomienia): MA (+8 luzu w strazniku niezamrozonej linii) -> exit 1, maxExcess 4, 10-11 strzalow (wykryta); M2 (usuniety filtr M2) -> exit 1 (wykryta). M1 nie uruchamialem (M1 nie jest wymagana w r3).

## Zarzuty (wszystkie NIEBLOKUJACE, do wiadomosci FC)
1. Pliki gra/tools/...-preset-entry.ts/.html nie sa wymienione literalnie w allowliscie (dispatch r3 wymienial test.cjs; r2 wspominal "nowy plik -entry"), ale sa w tej samej rodzinie nazw i tylko narzedziowe -- decyzja orkiestratora o akceptacji.
2. Sonda static=1 (ax=28/30, fl=33) przechodzi tak samo na bazie i kandydacie (maxExcess 0, 0 strzalow) -- jest strazem przed poluzowaniem (zabija MA), nie dowodem poprawki; dowod poprawki to sonda zasiegu i preset. Strazem nie odrozni tez mutacji "lucznicy w ogole nie wychodza" (brak asercji dodatniej w tej sondzie).
3. Fixture siege-full: ziarna 1-5 daja identyczny wynik (ziarno nie wplywa), asercje slabe; nie jest juz jedynym dowodem (preset go zastepuje), ale wprowadza w blad etykieta "seed".
4. K4 z machinami: kandydat wygrywa szybciej (41-44 r. vs 62 na bazie) -- zmiana tempa poza zakresem dispatchu; atakujacy nadal wygrywa. Do oceny FC/wlasciciela.
5. Wygrana w ziarnach 2-5 = 25 rozbitych + 3 martwych (nie wszyscy zabici); zgodne z _checkEnd (dead||routed => wyeliminowany, battleScene.ts ~11157-11171) i Q130=A rozumianym jako "wszystkie jednostki padly lub rozbite"; jesli wlasciciel rozumial "zabite", wymaga potwierdzenia.
6. NIE ZMIERZONO: bitwa reczna, inne uklady muru, tryb AUTO w czasie rzeczywistym, regresje na bazie powtorzone przeze mnie.

## BLOKADY: brak
## RUNDY: 3/5 (Evaluator)
## NASTEPNY KROK: Obrona -> Final Control
## DEPLOY/PUSH: NIE WYKONANO
