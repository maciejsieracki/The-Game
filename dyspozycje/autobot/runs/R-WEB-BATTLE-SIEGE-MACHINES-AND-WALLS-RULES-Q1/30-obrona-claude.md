STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1
GOAL: M1 (katapulta tylko mury, taran tylko brama, wieza bez strat, machiny poza zwarciem), M2 (lucznicy na murze zblokowani tylko gdy wrog wchodzi na mur/wieze, jednostka pod murem stoi), P1 (pociski nie odnawiaja sie; obronca z murami ma nieograniczona amunicje).
ZMIANY/COMMIT: runda 3 zmienia tylko testy (bez zmian logiki gry w battleScene.ts): gra/tools/battle-engagement-lock-entry.ts (nowy scenariusz sc=siege-atk-ammo-wall), gra/tools/battle-siege-machines-walls-test.cjs (zapytanie i asercja x[12]), gra/tools/battle-siege-machines-walls-mutation-test.cjs (mutant P1-atakujacy-nieskonczone-pociski), ten raport. Historia rund 1-2: git show d72900e5b:dyspozycje/autobot/runs/R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1/30-obrona-claude.md. Czubek pracy: pole sha w odpowiedzi.

## Odpowiedzi na zarzuty FC (runda 3, baza d72900e5b)

1. (Mutacja "pociski atakujacego nieskonczone" niewykryta) — PRZYJMUJĘ, POPRAWIONE. Dodany scenariusz sc=siege-atk-ammo-wall: lucznik atakujacy (FxArcher, strona atk) przy murze oblezniczym (siegeWallCol=40) strzela dwa razy z zapasem 3; oczekiwane zuzycie normalne (wynik 1). Dodana asercja oraz mutant P1-atakujacy-nieskonczone-pociski (warunek wallDefenderAmmo bez sprawdzenia strony). Wyniki z surowego wyjscia:
   - node tools/battle-siege-machines-walls-test.cjs: `SONDA sc=siege-atk-ammo-wall {"ammoAfterTwoShots":1}`, `OK battle-siege-machines-walls-test (13 scenariuszy)`, rc=0.
   - node tools/battle-siege-machines-walls-mutation-test.cjs: WYKRYTA dla wszystkich 9 mutantow (M1 x5, M2 x2, P1 x2), `OK battle-siege-machines-walls-mutation-test (9/9 wykrytych)`, rc=0.

2. (K8: pelna tabela plik|baza|kandydat|rc dla ok. 180 testow) — PRZYJMUJĘ, NIE WYKONANO w tej rundzie. Lista kandydatow to 183 pliki gra/tools pasujace do battle-*-test.cjs oraz siege/wall/gate/mur/katap/taran. Sekwencyjny przebieg baza vs kandydat z timeoutem 300 s/plik nie miescil sie w budzecie tej rundy. Dowod z poprzedniej rundy (bitwa-obroncy-mur-kolumny: rc=1 na bazie i kandydacie) nie zastepuje tabeli. NIE ZMIERZONO.

3. (K9: pomiar AUTO na maksimum, mur kamienny i palisada, >=4 ziarna) — PRZYJMUJĘ, NIE WYKONANO. Pomiar wymaga wielu przebiegow AUTO (nohup); nie zrealizowany w tej rundzie. Ryzyko zmiany _meleeBlockedByWall (brama/wieza, R2) pozostaje NIEOCENIONE pomiarem. Zalecenie: osobna runda K8 + K9 przed FC.

4. (Bramki logic/tech-tree/research/unit-replace/combat/unit-power niezmierzone przez operatora) — PRZYJMUJĘ jako luke dowodowa, nie wade kodu. Ta runda ich nie uruchamiala; wynik orkiestratora (zielone) przyjmuje do wiadomosci bez wlasnej weryfikacji.

## Co potwierdzono w tej rundzie
- battle-siege-machines-walls-test: 13/13 scenariuszy zgodnych z GOAL. Katapulta: 0 obrazen jednostce, zwarcie 0; katapulta zabita pierwszym ciosem; taran i wieza przezywaja (hp 1). Lucznik na murze: wEng 0 dopoki wrog nie wejdzie na mur, potem wEng 1. Jednostka pod murem: 0 prob przed otwarciem bramy, 5 po otwarciu. P1: obronca z murami 3 -> 3, bez murow 3 -> 1, atakujacy przy murze 3 -> 1.
- mutation-test: 9/9 wykrytych.

## Wynik
Zarzut 1 zamkniety dowodem. M1/M2/P1 potwierdzone testem na prawdziwej scenie. Zarzuty 2 i 3 (K8 pelna tabela, K9 pomiar AUTO) pozostaja NIE WYKONANE, dlatego STATUS: BLOCK do czasu ich wykonania lub decyzji orkiestratora o rozbiciu tematu.

NASTEPNY KROK: runda K8 (tabela regresji baza d72900e5b vs kandydat) i K9 (pomiar AUTO na maksimum, baza vs kandydat), potem FC.
RUNDY: 3/5 (obrona).
BLOKADY: K8 pelna tabela; K9 pomiar AUTO.
UWAGI-DLA-ORKIESTRATORA: w worktree sa niezwiazane zmiany sprzed startu (pliki P-DYPLO-BILANS-GATE..., R-BITWA-DEAD-UNIT..., gra/tools/battle-skip-siege-parity-live-test.cjs). Nie dodawano ich do commita.
DEPLOY/PUSH: NIE WYKONANO
