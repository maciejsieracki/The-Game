STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; bez zmian kodu gry)
TEMAT: R-WEB-ECON-PLAYER-UNIT-VANISHES-NORMAL-COST-DIAG-Q1
GOAL: ustalić, dlaczego Wojownik gracza znika w pomiarze „normalny” i czy to błąd gry.
BAZA: c6fd05575ecfc55d19d9d24053fe52bc699dc88a (detached, kod FALA 969; main obecnie 567814d09 = FALA 971; różnic dla tej ścieżki NIE SPRAWDZONO poza tym, że ścieżka walki po bitwie nie była w zakresie FALI 970/971).

## Skutek dla gracza (streszczenie)

Gracz z jednym miastem (Memfis) ma na starcie Zwiadowcę i Wojownika. Jednostki stoją w centrum miasta (pole 51,48), bo w pomiarze nikt nimi nie rusza. W 3 z 4 zbadanych światów (ziarna 123, 42, 4242) barbarzyńcy atakują miasto w turach 21–26, wygrywają walkę i obie jednostki startowe giną w tej samej turze. Miasto zostaje przy graczu. Zwiadowca ginie razem z Wojownikiem, więc nie jest to pojedyncza strata jednostki z powodu kosztu. W ziarnie 7 jednostki zostają do tury 40. Czy gracz dostaje w grze komunikat o takiej stracie: NIE ZMIERZONO.

## Ustalenia

1. Dziennik jednostek z r3 (pomiary/surowe-r3, 4 ziarna „normalny”): zniknięcie obu jednostek w turach 22–27 (ziarno 123 po T25, 42 po T26, 4242 po T21). Brak sygnałów głodu (flaga glodWojska = False we wszystkich turach; zapasy państwa rosną, np. ziarno 123: 20 → 84 w T19–T30), brak blokady końca tury, brak zmiany właściciela miasta.

2. Ścieżki z przyczyną w unitFlow (r4): w turze zniknięcia `zniknietePrzyczyny` jest pusty, a `zniknieteBezPrzyczyny` = 2. Dotyczy to wszystkich trzech serii. Znaczy to, że żadna z instrumentowanych ścieżek (rozwiązanie, eliminacja właściciela, głód armii, głód oblężenia, deficyt złota) nie usunęła tych jednostek. Pierwsza hipoteza „automatyczne rozwiązanie / głód / deficyt” jest odrzucona na podstawie danych.

3. Pomiar r4 (kopia gry poza repo, pomiary/surowe-r4): w tej samej turze, w której giną jednostki startowe, dziennik usunięć po bitwie (patch w post-battle-map, removeUnitById) zapisuje usunięcie obu jednostek startowych (id diffbonus_1_0_*) w jednym wywołaniu ścieżki po bitwie:
   - ziarno 123: T25 (Zwiadowca i Wojownik), w tej samej turze usunięto też jednostki barbarzyńców (owner -1);
   - ziarno 42: T26 (obie), ziarno 4242: T21 (obie), też z barbarzyńcami w tej turze.
   Wniosek: zniknięcie to przegrana walka z barbarzyńcami, a nie cichy błąd z listy usunięć.

4. Przyczyna w kodzie: gra/src/game/post-battle-map.ts, okolice linii 656–659. Gdy wygrywa atakujący (winner === 'atakujacy') i bitwa jest na heksie miasta (cityOnBattleHex), wywoływane jest wipeDefenderOnCityCenter, które usuwa wszystkich obrońców na centrum miasta. Miasto nie zmienia właściciela, bo nikt nie wchodzi do niego w tej turze. Zgodność z gałęzią winner === 'atakujacy' jest wnioskowana z kodu i z sekwencji usunięć. Bezpośrednie potwierdzenie gałęzi NIE ZMIERZONO (nazwy w buildzie są zminifikowane, a harness nie zapisuje zwycięzcy bitwy).

5. Brak przyczyny w logu to luka instrumentacji, a nie zjawisko w grze: w ścieżce po bitwie nie ma wywołania noteUnitLoss (zapis przyczyny jest tylko w rozwiązaniu, eliminacji, głodzie i deficycie; main.ts, funkcja noteUnitLoss, wywołania 7776, 8072, 40855, 44726, 44957, 45281).

## Werdykt (dowód z pomiaru)

Klasyfikacja: ZAMIERZONE WG KODU (reguła walki o centrum miasta, post-battle-map) z ARTEFAKTEM HARNESSU w jednym punkcie: harness nie wydaje rozkazów, więc obie jednostki startowe stoją w centrum jedynego miasta przez 20+ tur i są jedynym garnizonem. Nie stwierdzam błędu, bo nie ma niezgodności między kodem a tym, co się dzieje. Pytanie projektowe pozostaje: czy taka strata (cała armia z centrum miasta po przegranej obronie, bez komunikatu o przyczynie) jest pożądana. To decyzja właściciela, nie inżynieryjna. Nie zadaję pytania w tym temacie (wg ZASAD ABC, pkt 1: decyzja dotyczy gry; zostaje do rozstrzygnięcia po ewentualnym zgłoszeniu).

Czy gracz dostaje komunikat o zniknięciu: NIE ZMIERZONO. Harness nie czyta komunikatów ani podsumowania bitwy w tej ścieżce (w trybie AUTO nie ma blokady „podsumowanie bitwy” w tych seriach).

## Warianty do ewentualnego pytania (szkic, NIE zadany)

- A (zostaje): obrońcy w centrum miasta giną przy wygranej atakującego; bez zmian kodu. Za: spójne z regułą. Za: brak zmian testów. Przeciw: gracz może stracić całą armię bez wyraźnego wyjaśnienia. Przeciw: w grach z jednym miastem może to wyglądać jak błąd. Konsekwencja implementacyjna: brak. Konsekwencja testowa: brak zmian.
- B (przyczyna widoczna): jak A, plus jawny komunikat w podsumowaniu bitwy („wszystkie jednostki w mieście zginęły”) i zapis przyczyny (noteUnitLoss). Za: gracz wie, co się stało. Przeciw: zmiana UI i testów komunikatów. Konsekwencja implementacyjna: post-battle-map + panel bitwy. Konsekwencja testowa: testy podsumowania bitwy.
- C (inne zachowanie): obrońcy w centrum miasta nie giną automatycznie przy wygranej atakującego (np. miasto przechodzi w stan oblężenia). Za: miasto z garnizonem nie traci wszystkiego od razu. Przeciw: zmiana mechaniki walki o miasto, nowe przypadki. Konsekwencja implementacyjna: post-battle-map i siege-*. Konsekwencja testowa: testy battle-*, siege-*, regresje map.

## Testy i bramki

TESTY: NIE URUCHAMIANO testów jednostkowych (brak zmian kodu gry). Pomiary:
- r3 (istniejące surowe dane, analiza tabel unitLog): 4 ziarna normalny (123, 42, 4242, 7); 4 ziarna wysoki urwane przez blokadę (T22, T22, T18, ziarno 7 przeszło 40 tur).
- r4 (nowe, kopia dist-C z dwoma patchami: unitFlow per tura + log usunięć po bitwie): ziarna 123, 42, 4242, normalny, 40 tur. Wyniki: errors [] we wszystkich trzech. Surowe pliki: pomiary/surowe-r4/. Liczby z surowego wyjścia (nie z pamięci): w zniknięciu unitFlow.owners[0] = {zniknietePrzyczyny: {}, zniknieteBezPrzyczyny: 2}, zyweNaKoniec 0.
- Ustawienia maksymalne (zasada testowania): racja 6, praca na ulepszenia 100%, barbarzyńcy „trudny” (maksimum), tempo wzrostu x1,5, koszt jednostek „normalny” (przypadek z dispatchu). Poziom trudności gry: „normal” (przypadek z dispatchu). Maksymalny poziom trudności gry NIE ZMIERZONO w tym przypadku, bo dispatch definiuje przypadek jako Normalna.

BLOKADY:
- Dodatek orkiestratora 00-dispatch-DODATEK-claude.md NIE istnieje na gałęzi claude/sprawdzenie-funkcjonalnosci-ek4ra0 (git ls-tree: tylko 00-dispatch.md). Przyjąłem zakres z 00-dispatch.md i odtworzenie ODTWORZENIE-R3.txt z bazy c6fd05575 (plik istnieje w tym commicie).
- Nie wykonano na żywo (w przeglądarce) sprawdzenia komunikatu gry: NIE ZMIERZONO.
- Nazwa gałęzi wywołania w buildzie jest zminifikowana, więc gałąź winner === 'atakujacy' nie została potwierdzona w runtime.

## Zmiany (commit)

Tylko w allowliście runs/R-WEB-ECON-PLAYER-UNIT-VANISHES-NORMAL-COST-DIAG-Q1/:
- 10-operator-claude.md (ten raport)
- pomiary/surowe-r4/ (3 wyniki gz + 3 logi)
- pomiary/narzedzia/analiza-r4-zniknienie.py, post-battle-map-PATCH-r4.ts.txt, run3-r4.cjs (patche i harness użyte w r4, poza repo gry w kopii)

Kod gry (gra/) NIE zmieniony. Patche dotyczą wyłącznie kopii poza repo.

## UWAGI-DLA-ORKIESTRATORA

- Pomiar w tej rundzie nie wymagał pracy poza zakresem. Zwykła walka z barbarzyńcami w centrum miasta daje takie same skutki jak opisano; nie wdrażam nic.
- Pytanie do właściciela: czy strata całej armii z centrum miasta po przegranej obronie (bez przyczyny w komunikacie) ma zostać (wariant A), dostać przyczynę (B), czy zmienić mechanikę (C). Wniosek do decyzji, nie zadany.
- Ślad w kodzie (przy okazji): noteUnitLoss nie obejmuje walki; przy każdym przyszłym pomiarze strat jednostek trzeba go rozszerzyć, bo inaczej pole zniknieteBezPrzyczyny będzie mylić.

NASTĘPNY KROK: orkiestrator decyduje o ewentualnym temacie decyzji (warianty A/B/C) albo o rozszerzeniu noteUnitLoss o walkę (osobny temat, bez zmian zachowania gry).
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 1/5
