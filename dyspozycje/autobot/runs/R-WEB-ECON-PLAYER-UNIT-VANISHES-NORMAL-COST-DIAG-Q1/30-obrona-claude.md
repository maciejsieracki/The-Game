STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; BEZ zmian kodu gry)
TEMAT: R-WEB-ECON-PLAYER-UNIT-VANISHES-NORMAL-COST-DIAG-Q1
GOAL: ustalić, dlaczego Wojownik gracza znika w pomiarze „normalny” i czy to błąd gry. Obrona r1 koryguje werdykt do stanu dowiedzionego.
BAZA: c6fd05575ecfc55d19d9d24053fe52bc699dc88a (kandydat obrony 8ea932cbc, detached).

## Skutek dla gracza (korekta)

Gracz z jednym miastem (Memfis) ma na starcie Zwiadowcę i Wojownika stojących w centrum miasta. W 3 z 4 zbadanych światów (ziarna 123, 42, 4242) barbarzyńcy atakują miasto w turach 21–26, wygrywają i obie jednostki startowe giną w tej samej wywołanej turze po bitwie. Miasto zostaje przy graczu tylko do tury 35–36: w ziarnach 123 i 42 Memfis przechodzi na rebeliantów (właściciel -99) w T36 i T37, czyli gracz traci miasto bez jednostek. Czy gracz dostaje komunikat o stracie jednostek: NIE ZMIERZONO (patrz pkt 4 zarzutów).

## Odpowiedź na zarzuty Evaluatora

1. PRZYJMUJĘ (poprawiono). Dowód Evaluatora potwierdzony: pomiary/narzedzia/post-battle-map-PATCH-r4.ts.txt różni się od gra/src/game/post-battle-map.ts dokładnie jedną linią (diff: 115a116, wstawienie logu __pbLoss w removeUnitById). Stosy z wyniki-R4-B-normalny-seed{123,42,4242}.json.gz (perTurn[].pbLoss, pełne ramki):
   - usunięcia jednostek gracza (owner 0) mają stos: removeUnitById <- Mct <- xct <- gce (ziarno 123 T25, 42 T26, 4242 T21; Zwiadowca i Wojownik);
   - usunięcia barbarzyńców (owner -1) w tych samych turach mają stos: removeUnitById <- uct <- xct <- gce.
   Wniosek poprawiony: obie jednostki gracza i barbarzyńcy są usuwane w jednym wywołaniu ścieżki po bitwie (xct), przez DWIE różne funkcje pomocnicze (Mct dla gracza, uct dla barbarzyńców). Konkretnej funkcji źródłowej dla Mct NIE POTWIERDZONO: nazwy w buildzie są zminifikowane, a stos ma tylko 3 ramki. Wcześniejsze zdanie „to wipeDefenderOnCityCenter” jest więc WNIOSKIEM, nie dowodem. Pozostałe ścieżki usunięć (l.194, 209, 666, 690) nie są wykluczone danymi; wykluczenie NIE ZMIERZONO.

2. PRZYJMUJĘ (dopisano). Dowód: dump.cities w pomiary/surowe-r4 (perTurn[].dump.cities):
   - ziarno 123: Memfis ownerId 0 do T35, -99 od T36;
   - ziarno 42: ownerId 0 do T36, -99 od T37;
   - ziarno 4242: ownerId 0 do T40 (bez zmiany).
   -99 to REBEL_FACTION_OWNER_ID (gra/src/game/society-breakdown.ts:232), czyli rebelianci, a nie barbarzyńcy (-1). Zmiana następuje po tym, jak Memfis został bez garnizonu (T25/T26). Przyczyna przejścia na rebeliantów NIE USTALONO w tej rundzie (system buntu nie był prześledzony). Ten punkt należy do tematu #411 DIAG-LASTCITY2 (te same ziarna, tury 36–37). Operator nie powiązał tego wcześniej; korekta w raporcie.

3. PRZYJMUJĘ (zdegradowano). Brak serii kontrolnej: wszystkie serie mają tylko Zwiadowcę i Wojownika na heksie miasta (startUnits). Nie zmierzono, czy gracz z silniejszym garnizonem lub jednostką poza miastem przegrywa podobnie. Dlatego NIE PISZĘ już „ARTEFAKT HARNESSU” ani „zwykła walka daje takie same skutki” jako faktu. Hipoteza harnessowa: NIE ZMIERZONA.

4. PRZYJMUJĘ (poprawiono). Przeczytano ścieżkę podsumowania w gra/src/main.ts (base c6fd05575, okolice linii 39921–39968):
   - komunikaty ARMIA_UNICESTWIONA_KOMUNIKAT / ARMIA_WROGA_UNICESTWIONA_KOMUNIKAT (showHintMessage) są wywoływane TYLKO gdy postBattleRes.defenderAnnihilatedByRetreatLimit lub attackerAnnihilatedByRetreatLimit; ścieżka wipeDefenderOnCityCenter takiej flagi nie ustawia, więc KODOWO ta ścieżka nie wyzwala tego komunikatu;
   - straty gracza są liczone w liczniku strat (recordUnitLosses, lossCounters.lostUnits, main.ts ~39960), ale to nie jest komunikat dla gracza;
   - czy panel podsumowania bitwy pokazuje poległe jednostki: NIE ZMIERZONO (panel nie był odtwarzany na żywo).
   Warianty A/B/C w tej rundzie nie zakładają „braku komunikatu” jako faktu; piszą: „kodowo brak dedykowanego komunikatu o przyczynie”.

5. PRZYJMUJĘ (bez poprawki). Potwierdzam: 00-dispatch-DODATEK-claude.md nie istnieje na gałęzi origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 (zakres wzięty z 00-dispatch.md).

6. PRZYJMUJĘ (zmierzono). Różnice main vs baza dla gra/src (git diff --stat c6fd05575 origin/main -- gra/src: 8 plików, 130+/22−): wikiBundle.json, difficulty-cost.ts, population-growth-v85.ts, turn-economy.ts, main.ts, map/gen-helpers.ts, ui/cityPanel.ts, ui/newGameFlow.ts. git diff --stat -- gra/src/game/post-battle-map.ts: pusty (identyczny). Dodatkowo: git diff c6fd05575 origin/main -- gra/src/main.ts, filtr słów battle/applyPostBattleMap/noteUnitLoss/removeUnit/wipe: 0 zmienionych linii. PEŁNY diff main.ts NIE PRZEGLĄDANY; wniosek o main ograniczony do tego filtru.

## Ustalenia (poprawione)

1. Dziennik jednostek r3 (pomiary/surowe-r3, 4 ziarna „normalny”): zniknięcie obu jednostek w turach 21–26 (ziarno 123 po T25, 42 po T26, 4242 po T21). Brak sygnału głodu, brak blokady końca tury.
2. unitFlow r4: w turze zniknięcia zniknietePrzyczyny jest pusty, zniknieteBezPrzyczyny = 2 we wszystkich trzech seriach. Żadna instrumentowana ścieżka z przyczyną (rozwiązanie, eliminacja, głód armii, głód oblężenia) nie usunęła tych jednostek.
3. Usunięcia po bitwie (pbLoss, potwierdzone stosami, pkt 1 obrony): ziarno 123 T25, 42 T26, 4242 T21 — Zwiadowca i Wojownik gracza w tym samym wywołaniu po bitwie, co usunięcia barbarzyńców.
4. Kod: gra/src/game/post-battle-map.ts, gałąź winner === 'atakujacy' z cityOnBattleHex (linie 656–659 base) woła wipeDefenderOnCityCenter. Przypisanie tej funkcji do stosu Mct: NIE POTWIERDZONO (zminifikowane nazwy).
5. Brak przyczyny w unitFlow to luka instrumentacji: noteUnitLoss (main.ts) nie jest wywoływany w ścieżce walki po bitwie (wywołania 7776, 8072, 40855, 44726, 44957 dotyczą rozwiązania, eliminacji i głodu).

## Werdykt (korygowany)

Klasyfikacja: NIE ROZSTRZYGNIĘTE OSTATECZNIE; zgodność z kodem wnioskowana, nie dowiedziona. Dowiedzione: obie jednostki gracza usunięte w jednym wywołaniu ścieżki po bitwie razem z barbarzyńcami, bez przyczyny w instrumentowanych ścieżkach. Wnioskowane: reguła walki o centrum miasta (wygrana atakującego). Nie dowiedzione: specyfika harnessu (brak serii kontrolnej). Osobna, nieustalona sprawa: utrata Memfis na rebeliantów w T36/T37 (#411).
Pytanie projektowe (czy strata całej armii z centrum miasta po przegranej obronie bez wyraźnego komunikatu ma zostać) jest decyzją właściciela. Pytania nie zadaję w tym temacie.

## Warianty do ewentualnego pytania (szkic, NIE zadany)

- A (zostaje): obrońcy w centrum miasta giną przy wygranej atakującego; bez zmian kodu. Za: spójne z regułą walki. Za: brak zmian testów. Przeciw: gracz traci całą armię bez wyjaśnienia. Przeciw: po stracie armii miasto zostaje bez garnizonu i może przejść na rebeliantów (#411). Konsekwencja implementacyjna: brak. Konsekwencja testowa: brak.
- B (przyczyna widoczna): jak A, plus komunikat w podsumowaniu bitwy o zniszczeniu jednostek w mieście i zapis przyczyny. Za: gracz wie, co się stało. Przeciw: zmiana UI. Konsekwencja implementacyjna: post-battle-map i panel bitwy. Konsekwencja testowa: testy komunikatów bitwy.
- C (inne zachowanie): obrońcy w centrum miasta nie giną automatycznie przy wygranej atakującego (np. miasto w stanie oblężenia). Za: miasto z garnizonem nie traci wszystkiego od razu. Przeciw: zmiana mechaniki walki o miasto. Konsekwencja implementacyjna: post-battle-map i siege-*. Konsekwencja testowa: testy battle-*, siege-*.

## Testy i bramki

TESTY: NIE URUCHAMIANO testów jednostkowych (brak zmian kodu gry). Dane: r3 i r4 jak w rundzie 1; r4 errors [] w trzech seriach (pole errors w wyniki-R4-*.json.gz). Nowe w obronie: analiza stosów pbLoss (python3 -I) i odczyt dump.cities dla T35–T40 (surowe wyjścia z tej rundy).
Ustawienia (zasada testowania): racja 6, praca na ulepszenia 100%, barbarzyńcy trudny (maksimum), tempo wzrostu x1,5, koszt jednostek „normalny” (przypadek z dispatchu). Poziom trudności gry: „normal” z dispatchu; maksymalny poziom trudności NIE ZMIERZONO, bo dispatch definiuje przypadek jako Normalna.

BLOKADY:
- Brak serii kontrolnej (zarzut 3): NIE ZMIERZONO.
- Przyczyna utraty Memfis na rebeliantów (-99) w T36/T37: NIE USTALONO (przekazane do #411).
- Komunikat i panel bitwy na żywo: NIE ZMIERZONO.
- Pełny diff main.ts: NIE PRZEGLĄDANO.
- Funkcja źródłowa Mct/uct: NIE POTWIERDZONO (zminifikowane nazwy, stos 3 ramki).

## Zmiany (commit)

Tylko w allowliście runs/R-WEB-ECON-PLAYER-UNIT-VANISHES-NORMAL-COST-DIAG-Q1/:
- 30-obrona-claude.md (ten raport)
Kod gry (gra/) NIE zmieniony.

## UWAGI-DLA-ORKIESTRATORA

- Dispatch zakazuje spawn_task; znaleziska poza zakresem wpisano tutaj.
- Kandydat do tematu: Memfis bez garnizonu przechodzi na rebeliantów w T36/T37 (ziarna 123, 42) — #411 DIAG-LASTCITY2 powinien zaczynać od tego, nie od pytania o garnizon.
- noteUnitLoss nie obejmuje walki (jak w rundzie 1); przy każdym pomiarze strat jednostek trzeba to uwzględnić.

NASTĘPNY KROK: orkiestrator decyduje, czy ten temat trafia do pytania ABC (warianty A/B/C), czy najpierw do #411 (rebelia po utracie garnizonu).
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 2/5 (obrona r1)
