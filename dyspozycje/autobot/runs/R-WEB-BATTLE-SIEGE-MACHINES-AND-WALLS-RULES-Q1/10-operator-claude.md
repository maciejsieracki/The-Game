STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1
GOAL: M1 (katapulta tylko mury, taran tylko brama, wieza bez strat, machiny poza zwarciem), M2 (lucznicy na murze zblokowani tylko gdy wrog wchodzi na mur/wieze), P1 (pociski nie odnawiaja sie; obronca z murami ma nieograniczona amunicje). Baza 335d399e63d29f0263a965f40810503ad1411fe1.
ZMIANY/COMMIT: brak zmian kodu gry. Ten raport (K1: stan obecny z numerami linii) jest jedynym plikiem tej rundy.
TESTY: NIE WYKONANO (K2-K9). Nie uruchomiono tsc, testow battle-*, mutacji ani pomiaru AUTO. NIE ZMIERZONO.
BLOKADY: zakres tematu (3 reguly + nowy test + mutacje + bramki + pomiar AUTO na maksimum) przekracza jedna runde Operatora; w tej rundzie wykonano wylacznie K1 (badanie kodu).

## K1 - stan obecny w bazie 335d399e6 (badanie kodu, bez zmian)

### M1 - machiny oblezenia
- isSiegeUnit (battleScene.ts ok. l. 1623) i isSiegeTower (l. 1632) poprawnie rozpoznaja taran, katapulte i wieze.
- Blok machin atakujacego (ok. l. 6556-6590): katapulta atakuje najblizszy zywy kafel muru z zasiegu (_attackWallTile, ok. l. 7946); taran idzie do bramy (_siegeRamTowerStep, ok. l. 8431). Gdy wszystkie kafle muru sa wyburzone albo katapulta jest poza tym blokiem, przechodzi do ogolnej logiki, gdzie _doAttack moze wybrac jednostke wroga. NIE ZAIMPLEMENTOWANE: katapulta nie jest ograniczona do murow w calym przebiegu.
- Zwarcie: _engageMelee (ok. l. 9415-9422) linkuje KAZDA jednostke poza wyjatkami ROMAN_EXEMPT_LINK (isRomanManipleExempt) i CAV_EXEMPT_LINK (isMeleeCavalryExempt). BRAK wyjatku dla machin (isSiegeUnit): taran, wieza i katapulta sa wiazane i wiaza. NIE ZAIMPLEMENTOWANE. Wyjatek trzeba dodac analogicznie do CAV_EXEMPT_LINK, bez ruszania logiki B2b.
- Smierc od pierwszego ciosu machin: NIE SPRAWDZONE w K1 (wymaga czytania _resolveBlowOutcome ok. l. 9840 i HP machin); do potwierdzenia w K2.
- Wieza oblezna nie zadaje strat: NIE SPRAWDZONE w K1 (ogolna sciezka _doMeleeAttack ok. l. 9917); do potwierdzenia w K2.

### M2 - lucznicy na murze
- Lucznicy na murze: ru.onWallWalkway = true (ok. l. 4870, 8480). Blok onWallWalkway w obsludze aktywacji strzela, gdy canShoot, a w zwarciu bije tylko _targetInRange. Brak sprawdzenia "czy wrog lądowy wszedl na mur" przed zwarciem, wiec lucznik na murze moze wejsc w zwarcie z jednostka pod murem. NIE ZAIMPLEMENTOWANE.
- Jednostka lądowa pod murem: regula "stoi pod murem az do otwarcia bramy lub podstawienia wiezy" NIE jest zaimplementowana (brak warunku w _doAttack / _targetInRange).

### P1 - amunicja
- ammoCount (ok. l. 1470) czyta "Ilosc pociskow"; brak wartosci daje Infinity.
- Zuzycie: _doRangedAttack ok. l. 10012-10015 (ammoLeft = max(0, ammoLeft - spend)). Brak odnawiania w bitwie (zgodne z regula), ale BRAK wyjatku dla obroncy z murami: amunicja obroncy jest skonczona. NIE ZAIMPLEMENTOWANE.

## Nastepny krok
Runda 2 Operatora: K2 (test czerwony na bazie: nowy gra/tools/battle-siege-machines-walls-test.cjs), potem K3 (M1: wyjatek machin w _engageMelee i ograniczenie katapulty do murow), K4 (M2), K5 (P1), K6 (mutacje), K7-K9. Sugestia dla orkiestratora: podzielic na 3 tematy (M1, M2, P1) zamiast jednej rundy.

UWAGI-DLA-ORKIESTRATORA: K1 wskazuje, ze M1/M2/P1 NIE dzialaja na bazie (wszystkie trzy wymagaja zmian). Nie wykryto zadnej czesci, ktora juz dziala, wiec warunek pominiecia nie zachodzi.
DEPLOY/PUSH: NIE WYKONANO
