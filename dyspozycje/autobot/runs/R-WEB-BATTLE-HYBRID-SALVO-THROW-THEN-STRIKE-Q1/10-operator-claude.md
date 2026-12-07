# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (logika bitwy: salwa hybryd, zasięg 1)
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: hybrydy „jak Hastati" dochodzą do wroga, jedną salwą rzucają wszystkie oszczepy (siła = Atak dystansowy), w tej samej akcji biją wręcz; po wyczerpaniu oszczepów walczą jak zwykła piechota; brak strzału z dystansu > 1.
BAZA: 17743c20e (origin/main kandydata B2, detach). CZUBEK: 18519ecfa (kod) + commit raportu (sha w odpowiedzi).

## ZMIANY-COMMIT

| Commit | Pliki | Co |
|---|---|---|
| 1052e6551 | gra/data/units.json, gra/tools/unit-power-test.cjs | Dane hybryd (B1b JAVPOW, Q92): Hastati dyst 4→6 (fieldPower 57,5→58,5), Medżaj dyst 3→4 + Rola Dystans, Gaesatae dyst 0→4 / zasięg 2 / pociski 4, Drużynnik dyst 7→4 / pociski 2, Thorakites dyst 6→4 / pociski 2, Evocati pociski 2, Gwardzista z champi bez dystansu (Q80=A). Zmiana tylko pól liczbowych i Roli Medżaja; Opis/Uwagi/Historia zostają z bazy (B6). Test unit-power: oczekiwania Hastati 58,5 i sumy 3 jednostek przepisane na nowe dane (nie osłabione). |
| 18519ecfa | gra/src/battle/battleScene.ts, gra/tools/battle-engagement-lock-entry.ts, gra/tools/battle-hybrid-salvo-test.cjs (nowy) | Mechanika salwy (szczegóły niżej) + poprawka harnessu + nowy test. |

Źródło danych: `git show 1b739050f:gra/data/units.json` (BATDATA) i `144adf683:gra/data/units.json` (JAVPOW). Oba kandydaty mają identyczne pola liczbowe hybryd; różnią się tylko tekstami (nie wdrażane w tym temacie). Wdrożono skryptem, który kopiuje wyłącznie: `Atak dystansowy`, `Zasięg ataku (hex)`, `Ilość pocisków`, `missileAttack`, `fieldPower` (i `Rola (linia)` dla Medżaja) — 25 pól.

### Mechanika (battleScene.ts)
- `isHybridSalvo(bu)`: po nazwie z listy H1 (Hastati, Evocati, Wojownik germański, Thorakites, Gaesatae, Drużynnik), normalizacja `normName`. Wybór „po nazwie", nie „po danych": kryterium danych (Rola Wręcz + Atak dystansowy > 0 + pociski > 0) dawałoby ten sam zbiór, ale lista jest jawna i zgodna z decyzją właściciela.
- `canShoot(ru)` = `rangedBase && ammoLeft > 0 && !isHybridSalvo`: hybryda nigdy nie strzela z dystansu (KITE/SHOOT pominięte), idzie do zasięgu wręcz 1.
- `_doAttack`, gałąź wręcz: hybryda z amunicją i bez żywych wiążących (`_liveEngagers` puste) → `_doHybridSalvo`: jeden `_doRangedAttack` ze `spend = cała amunicja` (ammoLeft → 0), po trafieniu zwarcie (`_engageMelee`) i `_doMeleeAttack` w tej samej akcji. Związana hybryda nie rzuca (Z1) i bije wręcz.
- Salwa przechodzi przez istniejący `ONE_STRIKE`/`_continueAfterStrike` (ta sama akcja, jeden „strike round"); po salwie cios wręcz jest częścią tej samej aktywacji.
- `_unitCanRangedAttack`: hybryda nie dostaje kursora strzału z dystansu (ręczne sterowanie idzie tą samą ścieżką `_doAttack`).
- Ręczny rozkaz ataku gracza: wchodzi w `_doAttack` tak samo jak AUTO; reguły Q90/Q99 z B2 bez zmian (nie zmieniano `_fullMoveRuleActive`).
- AI i gracz: ta sama ścieżka, bez gałęzi stron.

### Harness
- `battle-engagement-lock-entry.ts`: wrapper `_doRangedAttack` gubił 4. argument (`spend`), więc salwa liczyła się jako 1 pocisk i hybryda rzucała wielokrotnie. Poprawka: wrapper przekazuje `spend`. Bez zmiany asercji. Gate `battle-engagement-lock-test` zielony po poprawce (12 scenariuszy, 3 bitwy AUTO, violations 0).

## TESTY
- `node tools/battle-hybrid-salvo-test.cjs` (nowy, Chromium/AUTO, 3 bitwy): **OK**. Rzuty w bitwie: 7 z 7 hybryd (seed 5), 13 z 13 (seed 6); violations 0; w bitwie z Procarzem (seed 7) pominięto warunek „rzuty ≤ hybrydy" (w składzie są strzelcy dystansowi). Wcześniejsza wersja (salwa po zwarciu, błędny wrapper) dawała 18–20 rzutów i violations 6–12; po zmianie kolejności (salwa przed zwarciem) i poprawce harnessu wynik jak wyżej.
- Bez porównania „czerwony na bazie": nie wykonano (NIE ZMIERZONO — brak przebiegu testu na 17743c20e z nowymi asercjami; test pokazuje rzuty = hybrydy, co na bazie nie zachodzi, ale nie dowiedziono tego liczbowo).
- Bramki node: `tsc --noEmit` 0; `unit-power-test` 6/0 (po przepisaniu oczekiwań); `logic-test` 213/213; `tech-tree-test` 20/0; `research-test` 33/0; `unit-replace-test` 21/21; `combat-test` 6/6; `battle-roster-test` 7/0; `battle-summary-test` OK; `diplomacy-test` 149/0; `auto-battle-power-test` 14/0.
- `battle-engagement-lock-test` (Chromium): OK po poprawce harnessu.
- NIE ZMIERZONO: pełny zestaw `battle-*-test` baza vs kandydat (171 plików w `gra/tools`, z czego większość dotyka Hastati/Drużynnika/Medżaja); `battle-engagement-lock-mutation-test`; testy ręcznych trybów bitwy.
- NIE ZMIERZONO: pomiar przed/po AUTO (długość bitew, ocalali, zwarcia) przy maksymalnych ustawieniach. Harness ustawia szybkość idx 9 i trudność bitwy 1,0 (nie 1,05 z dispatchu); maksimum trudności uznałem za 1,05 wg dispatchu, ale harness go nie ustawia — do poprawy przed pomiarem.

## BLOKADY
- Dodatek orkiestratora `00-dispatch-DODATEK-claude.md` NIE istnieje w `origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0` ani w `main`. Zadanie wzięto z `00-dispatch.md` (ten plik jest w origin) i z planu `R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1/30-obrona-claude.md`. Luki rozstrzygnięto założeniem (wyżej).
- Poza allowlistą (zgłaszam): `gra/tools/unit-power-test.cjs` (zmiana oczekiwań po danych) i `gra/tools/battle-engagement-lock-entry.ts` (poprawka harnessu). Obie zmiany są konieczne do zielonych bramek.
- Zasięg wręcz hybryd: w danych Hastati/Wojownik germański zostają `Zasięg ataku (hex)` = 2 (dane kandydatów tego nie zmieniają). Zasięg 1 wymusza `canShoot = false` w kodzie, nie dane. Kryterium z dispatchu („zasięg wręcz 1") nie jest spełnione w danych — do decyzji orkiestratora (poprawka danych wymagałaby zmiany `Zasięg` i jest poza tym, co kandydaci wnoszą).
- Gaesatae ma teraz `Zasięg ataku (hex)` = 2 w danych (z kandydata); w kodzie zachowuje się jak hybryda.
- Test `battle-hybrid-salvo-test` nie sprawdza długości bitew ani ocalałych; to test niezmienników, nie pomiar balansu.

## RUNDY
1/5. Ostatni werdykt: brak (runda pierwsza). Decyzja wymagana: nie.

## NASTĘPNY KROK
Evaluator: przejrzeć mechanikę (kolejność salwa→zwarcie, `spend`, `canShoot` dla hybryd) i decyzję o `Zasięg ataku` hybryd w danych. Potem bramki pełne (battle-* baza vs kandydat) i pomiar AUTO przy maksimum (trudność 1,05, szybkość 9) — NIE ZMIERZONO w tej rundzie.

## DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: nie tworzono żadnych sesji ani zadań; znaleziska poza zakresem: brak.
