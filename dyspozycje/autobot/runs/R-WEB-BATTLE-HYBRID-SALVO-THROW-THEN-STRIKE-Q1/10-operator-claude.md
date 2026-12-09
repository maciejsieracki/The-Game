# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — Operator, RUNDA 4/5 (Sonnet)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: zamknac zarzuty FC r3: (1) skip != AUTO, (2) T5 wastedInf, (3) fixtura dead-unit-e2e, (4) pelny zestaw battle-* baza vs kandydat, (5) pomiar AUTO przed/po.
ZMIANY/COMMIT: baza 8f35ccfc6; 2 commity testowe + ten raport. ZERO zmian w gra/src i gra/data (silnik poprawny, patrz pkt 1).
  - 26605e026 gra/tools/battle-skip-equals-auto-resolve-test.cjs (harness: zegar performance.now)
  - 045301f2c gra/tools/battle-pursuit-move-behavior-test.cjs (TRACE + komentarz przyczyn T5), gra/tools/battle-dead-unit-e2e-entry.ts (komentarz zaleznosci od B4 #382)
TESTY: surowe wyniki nizej. Pomiary AUTO: szybkosc idx 9, trudnosc 1,05 (maksimum jak w battle-engagement-lock-measure).
BLOKADY: brak techniczny. Notatki w UWAGI.
RUNDY: 4/5; ostatni werdykt FC (r3): FAIL.
NASTEPNY KROK: Evaluator -> Obrona -> Final Control r4.
DEPLOY/PUSH: NIE WYKONANO

## 1. skip != AUTO: PRZYCZYNA ZMIERZONA = ARTEFAKT HARNESSU, NIE SILNIK (zarzut 1 FC)
Pomiary (ziarno 1, zestaw testu):
- kandydat 8f35ccfc6, harness bez zmian: AUTO r27 ocalali 23/28; SKIP r29 ocalali 17/28 (rozbieznosc od 10. linii logu: kolejnosc zdarzen pierwszej fali).
- hipoteza r3 (kolejnosc kolejki FF) sprawdzona: zdjecie kolejki rAF PRZED _drainTimers w _runFastForward (zgodnie z klatka AUTO) dalo wynik bit-w-bit identyczny (r27/r29), wiec NIE jest przyczyna; zmiane cofnieto.
- salwa wylaczona (`false &&` przy wejsciu do _doHybridSalvo): nadal AUTO != SKIP (AUTO wygrywa obronca r28, SKIP atakujacy r28), wiec przyczyna NIE w salwie.
- PRZYCZYNA: initDet w tescie ustawia `performance.now = () => { __fakeNow += 0.01; return __fakeNow }`, a klatke AUTO wola `cb(window.__fakeNow)`. Kazde wywolanie performance.now() w kodzie gry (inne w AUTO niz w FF) przesuwa znacznik klatki: delta zegara wirtualnego AUTO = 16 + 0,01*N zamiast 16 (FF liczy dokladnie 16). Zmiana kolejnosci remisow zdarzen = inne losowania RNG.
- DOWOD: ten sam test z performance.now = () => __fakeNow (zamrozony): AUTO == SKIP DOKLADNIE (r29, ocalali 17/28, trafienia 194, chybienia 309, poscig 237/22).
- NAPRAWA (test; rownosc wynik/straty/HP/tura nadal wymagana): przesuniecie 0,01 ms/wywolanie zostaje w performance.now (budzet 40 ms petli FF musi sie konczyc), ale idzie do osobnego `window.__pnBump`; cb dostaje czysty `__fakeNow`. Komentarz z dowodem w tescie.
- WYNIK: `battle-skip-equals-auto-resolve-test` ziarna 1,2,3,7 (domyslne): "42 ok, 0 fail; CZESC B: DONE" (B4/B5/B6 zielone na 4 ziarnach). Przedistniejacy rozjazd dla armii pieszej (Triari na bazie czerwone 3,7) mial te sama przyczyne.
- Silnik: zero zmian; SKIP i AUTO uzywaja jednej sciezki.

## 2. T5 pursuit-move-behavior wastedInf (zarzut 2 FC): PRZYCZYNY OPISANE, limit 3% zostaje
Ziarna 1-3, BPM_DEBUG=1 (dodany TRACE per aktywacja): wastedInf 2 z infActs 100 (2%):
- seed 1 r12 atk13 = Archer bez pociskow (0 krokow, 0 atakow, regula 1A "wyczerpane pociski: cofnij sie i TRZYMAJ"): ta sama klasa co na bazie (ziarno 4 wg komentarza testu).
- seed 3 r15 atk5 = Hastati: stepsPlan=4, ale plan po arbitrazu 1 krok (moves: reason=plan_end idx=1 plan=1; engaged=0, attacks=0): sciezka uciana kolizja z zaakceptowanym planem sojusznika tej samej fali (arbitraz "piechota wrecz pierwsza"); przeplanowanie PATH_RESERVE dotyczy tylko konnicy i pieszych goniacych rozbitego. To NIE jest salwa/cios hybrydy.
- Limit <=3% zostaje (r3: baza 1/177 = 0,6%, kandydat 3/254 = 1,2%; teraz 2/100). "== 0" NIE przywrocone: dla zwyklej piechoty z kolizja sciezek zero nie jest gwarantowane takze na bazie; mutacje C/D nadal wykrywane. Pelny wynik: `15/15 pass, mutacje wykryte 6/6`, rc=0.
- Czy PATH_RESERVE ma objac zwykla piechote = zmiana zasad szyku W19, decyzja orkiestratora/osobny temat.

## 3. dead-unit-e2e (decyzja orkiestratora): komentarz "ZALEZNOSC OD B4 (#382)" dopisany w fixturze; Hastati->Procarz w oblezeniu zostaje (wyjatek inzynierski).

## 4. Pelny zestaw battle-*-test (84 pliki), kandydat (nohup, P=3, potem powtorki P=2)
Pierwszy przebieg kandydata P=3: 69 rc=0, 15 rc!=0 (wiele = timeouty/OOM przy 3 rownoleglych przegladarkach). Powtorki pojedynczo:
| test | kand P=3 | kand powtorka | BAZA 17743c20e |
| battle-hybrid-salvo-mutation-test | rc=1 (M4 timeout 60 s pod obciazeniem) | rc=0, 5/5 | brak pliku (nowy) |
| battle-ranged-approach-regression-test | rc=1 (activation timeout) | rc=0 | rc=0 |
| battle-side-colors-3d-live-test | rc=2 | rc=0 | rc=0 |
| battle-natural-near-range-r6-test | rc=2 (nawigacja) | rc=0 | rc=1 (t=1 s) |
| battle-pursuit-move-behavior-test | rc=124 | rc=0 15/15, mutacje 6/6 | rc=0 |
| battle-pace-equal-line-live-test | rc=124 | rc=0 | rc=0 |
| battle-skip-equals-auto-resolve-test | rc=124 (obciazenie) | rc=0 po naprawie pkt 1 (42/0) | rc=0 (baza maskowala) |
| battle-collision-arbitration-test | rc=1 | rc=1: 29 ok / 1 FAIL (seed 1) | rc=124 w tym przebiegu (r3: 30/0) |
| battle-large-return-live-test | rc=2 | nie powtorzono | rc=1 |
| battle-manual-full-roster-pointer-live-test | rc=2 | nie powtorzono | rc=1 |
| battle-manual-orders-live-open-tile-deterministic-test | rc=2 | nie powtorzono | rc=1 |
| battle-manual-control-multicycle-live-test | rc=1 | nie powtorzono | rc=1 |
| battle-manual-queued-order-lifecycle-live-test | rc=1 | nie powtorzono | rc=1 |
| battle-manual-melee-live-test | rc=124 | nie powtorzono | rc=124 |
| battle-natural-chariot-r5-test | rc=2 | nie powtorzono | rc=2 |
| battle-pursuit-ally-claim-test | rc=124 | nie powtorzono | rc=124 |
Przedistniejace czerwone (czerwone TEZ NA BAZIE): large-return, full-roster, open-tile, multicycle, queued-order, manual-melee (timeout), natural-chariot, ally-claim (timeout). Pozostale 68 plikow rc=0 u kandydata (m.in. engagement-lock OK 12 scen., engagement-lock-mutation 13/13, hybrid-salvo OK, full-move-strike 9/9 + mutacje 4/4, routed-pursued 48/0).
collision-arbitration seed 1: 29/1 reprodukowalne (skrot zdarzen identyczny x3): ping-pong z arbitrazem 2/4 vs 1/4 bez arbitrazu; w seed 1 kolizje lucznik->piechota = 0 (arbitraz piechota-vs-lucznik nie dziala), 7 przypadkow "ten sam typ" bez naruszen. Seedy 2,3 zielone. Przyczyna NIEROZSTRZYGNIETA (zmiana skladu: Hastati jest teraz pieszy); powtorzen na bazie w tym przebiegu NIE ZMIERZONO (baza: timeout pod obciazeniem).
NIE ZMIERZONO: pelny zestaw 84 plikow BAZY w jednym czystym przebiegu (limit pamieci/CPU); baza uruchomiona dla 16 testow.

## 5. Pomiar AUTO przed/po (idx 9, trudnosc 1,05; ziarna 1-4; BELM_BASE_SRC = battleScene.ts z 17743c20e, te same dane units.json)
| zestaw | rundy baza -> kand (srednia) | zwyciezca | ocalali zwyciezcy baza -> kand | zwarcia | rzuty+strzaly |
| rzym_grecja | 28,25 -> 30,0 (27,32,27,27 -> 34,22,33,31) | obronca 4/4 -> 4/4 | 68,70,73,67 -> 40,77,59,64 | 0,59 -> 0,60 | 536,5 -> 591 |
| hastati+lucznicy | 15,5 -> 13,5 | atakujacy 4/4 -> 4/4 | 13,16,16,16 -> 18,17,17,18 | 0,60 -> 0,60 | 89,8 -> 91,8 |
| hybrydy | 14,75 -> 11,5 | atakujacy 4/4 -> 4/4 | 6,7,7,8 -> 9,9,7,9 | 0,75 -> 0,71 | 23,5 -> 26,3 |
| bitwa_duza_pole | 22,75 -> 23,5 (14,27,31,19 -> 31,18,21,24) | ziarno 1: obronca -> atakujacy; ziarna 2-4 obronca 3/3 | ziarno 1: def 21 -> atk 18 | 0,57 -> 0,54 | 155,5 -> 194 |
Wniosek: zwyciezca zgodny w 15 z 16 par; jedyna zmiana = bitwa_duza_pole ziarno 1 (obronca r14 -> atakujacy r31). Baza ma w tym zestawie rozrzut 14-31 rund miedzy ziarnami; 4 ziarna to za malo na wniosek statystyczny (wiecej ziaren NIE ZMIERZONO). rzym_grecja: srednio +1,75 rundy (+6%); w malych zestawach (hybrydy, hastati+lucznicy) bitwy krotsze i wiecej ocalalych zwyciezcow. Ocena: LEGALNE (zgodne z Q83=A), nie regresja kodu; ocena balansu = decyzja wlasciciela.

## Bramki (kandydat 045301f2c)
tsc --noEmit rc=0 | logic 213/213 | tech-tree 20/0 | research ALL GREEN | unit-replace 21/21 | combat OK | unit-power 6/0 | engagement-lock OK + mutation 13/13 | hybrid-salvo OK + mutation 5/5 | full-move-strike 9/9 | routed-pursued 48/0 | skip-equals-auto 42/0 (ziarna 1,2,3,7) | pursuit-move 15/15 (mutacje 6/6).

## UWAGI-DLA-ORKIESTRATORA
1. skip != AUTO to artefakt zegara testu, nie silnik; poprawka to korekta fixtury (rownosc wynik/straty/HP/tura nadal wymagana). Inne testy z podobnym stubem performance.now (+0,01) NIE przeszukane.
2. T5 przyczyna (b): ucinanie planow zwyklej piechoty przez arbitraz; rozszerzenie PATH_RESERVE = zmiana zasad szyku W19, poza zakresem, osobny temat.
3. collision-arbitration seed 1 (29/1) niewyjasnione.
4. Maksimum: pomiary AUTO szybkosc idx 9 i trudnosc 1,05; test skip==auto na predkosci harnessu idx 0 (parytet nie zalezy od predkosci).
5. Testy live brudza dyspozycje/autobot/runs/* i gra/shots; przywrocono `git checkout -- dyspozycje`, nie commitowano.
