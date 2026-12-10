STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1
GOAL: M1 (katapulta atakuje tylko mury; taran tylko brama; wieza bez strat, wchodzi na mur; machiny poza zwarciem; katapulta zaatakowana wrecz ginie od 1. ciosu, taran i wieza nie gina od 1. ciosu), M2 (lucznik na murze zblokowany dopiero gdy wrog wejdzie na mur/wieze; jednostka ladowa pod murem nie atakuje wrecz w sciane i stoi do otwarcia bramy/wiezy), P1 (obronca w bitwie o mury ma nieograniczona amunicje; bez murow maleje). Baza 335d399e63d29f0263a965f40810503ad1411fe1 (kandydat do obrony: 90929978a).

ZMIANY/COMMIT: kod i testy w commicie "R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1 obrona r2: M1/M2/P1 + test + mutacje" (sciezki: gra/src/battle/battleScene.ts, gra/tools/battle-engagement-lock-entry.ts, gra/tools/battle-siege-machines-walls-test.cjs (nowy), gra/tools/battle-siege-machines-walls-mutation-test.cjs (nowy)); raport w osobnym commicie. Zmiany w battleScene.ts (markery w kodzie):
- M1 SIEGE_NO_UNIT_STRIKE: _doAttack - machina atakujacego (katapulta/taran/wieza, side atk) nie atakuje jednostek; mury i brame obsluguja _attackWallTile i _attackGate.
- M1 SIEGE_MACHINE_EXEMPT_LINK: _engageMelee nie wiaze machiny ani nie wiaze sie z machina (jak ROMAN/CAV).
- M1 SIEGE_NO_COUNTER: _defenderCounters - machina atakujacego nie kontratakuje jednostek.
- M1 CATA_MELEE_ONE_BLOW: _singleBlow - katapulta zaatakowana wrecz (nie ranged) ginie od 1. ciosu.
- M1 RAM_TOWER_SURVIVE_FIRST_BLOW: _singleBlow - taran i wieza oblezna nie gina od 1. ciosu wrecz (pole siegeFirstBlowTaken na RuntimeBattleUnit).
- M2 WALL_ARCHER_EXEMPT_LINK: _wallArcherLinkBlocked (nowa metoda) - lucznik def na murze (onWallWalkway, rangedBase) nie wiaze sie z jednostka spoza muru, dopoki wrog nie wszedl na mur i nie ma wiezy/wylomu.
- M2 LAND_NO_WALL_MELEE: _doAttack (else-galaz melee) i _defenderCounters - jednostka ladowa pod murem nie atakuje ani nie kontratakuje obronce na murze (warunek meleeBlockedByWall).
- M2 GATE_TOWER_UNLOCK: _meleeBlockedByWall - otwarta brama albo wieza przy murze zdejmuje blokade (wylom juz zdejmowal); nowa metoda _wallLockOpen laczy oba warunki dla lucznikow. Pola czytane z ochrona (gateOpen === true, towerAtWallRows?.size) - patrz blokady nizej.
- P1 P1_WALL_DEFENDER_UNLIMITED_AMMO: _doRangedAttack - obronca (side def) w bitwie z murami (siegeWallCol >= 0) nie zuzywa pociskow; bez murow bez zmian.
- Sonda battle-engagement-lock-entry.ts: fixtury FxCatapult/FxRam/FxTower/FxWall oraz 12 scenariuszy sc=siege-* (dozwolone przez dispatch: *-entry.ts testu).

ODPOWIEDZI NA ZARZUTY EVALUATORA:
1. M1 niezrealizowane, battleScene.ts nietkniety -> PRZYJMUJE. Zmiany jak wyzej; dowod: test K2 na kandydacie (OK 12 scen.), baza czerwona (13 asercji FAIL, patrz TESTY).
2. M2 niezrealizowane -> PRZYJMUJE. WALL_ARCHER_EXEMPT_LINK + LAND_NO_WALL_MELEE + GATE_TOWER_UNLOCK. Dowod na bazie: lucznik na murze bez amunicji zwiazany z jednostka pod murem (wEng=1, aEng=1), jednostka pod murem probowala ciosu przed otwarciem bramy (proby 3); na kandydacie 0 i 0, a po otwarciu bramy proby 5.
3. P1 niezrealizowane -> PRZYJMUJE. Dowod: baza zapas 3 -> 1 po 2 strzalach w bitwie z murami; kandydat 3 -> 3; kontrola bez murow 3 -> 1 na obu.
4. Brak testu gra/tools/battle-siege-machines-walls-test.cjs (K2) i pliku mutacyjnego (K6) -> PRZYJMUJE. Dodane obie: battle-siege-machines-walls-test.cjs i battle-siege-machines-walls-mutation-test.cjs.
5. Brak K7-K9 -> PRZYJMUJE czesciowo: K7 (bramki) wykonane, K8 (tabela) wykonana dla testow battle-*/siege z zestawu (ponizej), K9 (pomiar AUTO na maksimum) NIE WYKONANO - NIE ZMIERZONO (patrz BLOKADY).
6. "smierc od pierwszego ciosu" i "wieza nie zadaje strat" jako NIE SPRAWDZONE -> PRZYJMUJE. Sprawdzone w K2 na bazie: katapulta zaatakowana wrecz przezyla cios (hp 990, dead=false); taran przy hp=1 zginal od ciosu (dead=true); wieza przy hp=1 zginela (dead=true); wieza na bazie zadala 1 obrazenie jednostce. Na kandydacie: katapulta dead=true, taran i wieza dead=false, obrazenia jednostki 0.

INTERPRETACJE (do oceny FC):
- Katapulta strony OBRONY (kontrbateria: celuje w katapulty atakujacego) jest poza regula M1 - regula dotyczy atakujacego ("atakuje wylacznie mury"); obronca nie ma murow do ataku. Zachowane bez zmian.
- P1 "obronca z murami" odczytane jako: jednostki strony obrony w bitwie z murami (siegeWallCol >= 0), nie tylko te stojace na koronie.
- M1 "obrona machin = obrona przed atakiem z dystansu (wartosc ze wzoru)": NIE ZMIENIONO. Wzor obrony nie zostal przepisany; to jest otwarte (nie zrobione w tej rundzie).
- Efekt uboczny zgodny z regula M1: machina atakujaca w bitwie polowej bez murow tez nie bije jednostek (nie ma celu murowego). Oczekiwane wg dispatchu.

TESTY:
- K2 (czerwony na bazie -> zielony na kandydacie): gra/tools/battle-siege-machines-walls-test.cjs.
  Baza (335d399e6 battleScene, przez BEL_BASE_SRC): 13 FAIL: katapulta zadala 2 obrazenia i byla zwiazana (m=1,d=1); taran zadal 2 i byl zwiazany; wieza zadala 1 i byla zwiazana; katapulta zaatakowana wrecz przezyla (hp 990); taran i wieza gina od 1. ciosu; lucznik na murze zwiazany (w=1,a=1); jednostka pod murem probowala ciosu w obronce na murze przed bramą (3); po otwarciu bramy 4 (kontrola - bez zmian); obronca zuzyl pociski (3->1).
  Kandydat: OK battle-siege-machines-walls-test (12 scenariuszy). Wynik sond: cata/ram/tower dmgToUnit 0, mEng/dEng 0; first-blow: cata dead=true, ram hp=1 dead=false, tower hp=1 dead=false, kontrola zwykla jednostka hp 992 nie ginie; lucznik nie zwiazany (w=0,a=0), climbed wall control zwiazany (w=1,a=1); land-wall: proby przed bramą 0, po bramie 5, stoi (standsUnderWall=true); P1: def-ammo-walls 3, nowalls 1.
- K6 mutacje (battle-siege-machines-walls-mutation-test.cjs): 8/8 WYKRYTE: M1-machina-bije-jednostke, M1-machina-wiazana, M1-katapulta-przezywa-cios, M1-taran-ginie-od-ciosu, M1-machina-kontratakuje, M2-lucznik-wiazany-bez-wroga-na-murze, M2-brama-nie-odblokowuje, P1-obronca-zuzywa-pociski.
- K7 bramki (kandydat 90929978a + zmiany; po ostatniej zmianie kodu):
  * tsc --noEmit: EXIT 0.
  * logic-test: LOGIC OK (213/213).
  * tech-tree-test: 20 pass, 0 fail.
  * research-test: ALL GREEN.
  * unit-replace-test: 21/21.
  * combat-test: All sanity checks passed.
  * unit-power-test: 6 pass, 0 fail.
  * battle-engagement-lock-test: OK (12 scenariuszy, 3 bitwy AUTO), violations 0.
  * battle-engagement-lock-mutation-test: 13 mutacji wykrytych.
  * battle-hybrid-salvo-test: OK (3 bitwy AUTO); battle-hybrid-salvo-mutation-test: 5/5.
  * battle-cavalry-melee-exception-test: OK (cavStrikes=42, cavHops=8); battle-cavalry-melee-exception-mutation-test: 5/5.
  * battle-skip-equals-auto-resolve-test: 42 ok, 0 fail, CZESC B DONE.
- K8 tabela (baza 335d399e6 vs kandydat) - tylko testy istotne dla murow/machin; PELNY zestaw battle-* (ok. 90 plikow) NIE ZMIERZONO w tej rundzie:
  | test | baza | kandydat | uwaga |
  | battle-siege-machines-walls-test (nowy) | FAIL 13 | OK 12 scen. | K2 |
  | battle-siege-machines-walls-mutation-test (nowy) | - | 8/8 | K6 |
  | city-siege-wall-rules-test | (nie badano na bazie) | 50 OK / 0 FAIL | czerwony po 1. wersji zmiany (R2 okablowanie wallBreached), naprawiony: wallBreached: this.wallEverBreached zachowane, brama/wieza w osobnym warunku |
  | battle-manual-orders-routing-test | (nie badano) | exit 0 | czerwony po 1. wersji (TypeError size: fixture Object.create), naprawiony: odporne odczyty towerAtWallRows/gateOpen |
  | battle-pursuit-ally-claim-test | (nie badano) | PASS | j.w. |
  | bitwa-obroncy-mur-kolumny-test | czerwony (przedistniejacy) | czerwony | "nie znalazlem straznika naprawy #1": GUARD_LINE w tescie to starszy wiersz `if (!this._manualMode && !siegeDefenderNeverDoctrine) {`; baza 335d399e6 ma juz `&& !siegeMachineNeverDoctrine` (grep na bazie: 0 trafien), wiec test jest czerwony takze na bazie - nie zmieniane tu |
  | battle-after-strike-test | (nie badano) | OK | |
  | battle-pursuit-move-behavior-test | (nie badano) | 15/15, mutacje 6/6 | |
  | battle-siege-nearby-units-join, battle-skip-siege-parity, city-wall-towers, mur-paradoks, oblezenie-remis-endsiege, oblezenie-siege-lifted-po-bitwie, palisade-battle-wall-rules, siege-defenders, siege-last-stand-sortie, siege-manual-battle-behavior, siege-nearby-lock-join, siege-tower-breach-everywhere, wall-defenders-bonus-range, siege-engines-built-during-siege, siege-storm-needs-machines | (nie badano) | exit 0 | |
  | battle-collision-arbitration-test | (nie badano) | exit 0, WYNIK 30 ok / 0 FAIL | przebieg ok. 10 min |
  Wczesniejszy przebieg zestawu z bledem (stdin wezlow zjadal liste) uznany za niewazny; nie podaje z niego wynikow.
- K9 (pomiar AUTO na maksimum, ≥4 ziarna, szybkosc idx 9; oblezenie miasta z murem kamiennym i palisada; liczba zniszczonych jednostek przez katapulty; liczba zablokowanych lucznikow): NIE WYKONANO - NIE ZMIERZONO. Scenariusze K2 to sondy pojedynczych zwarc, nie pelne bitwy oblezenia; pelny pomiar wymaga osobnego scenariusza AUTO z murami i nie zostal zrobiony w tej rundzie.

BLOKADY / OTWARTE:
- K9 pomiar AUTO przed/po NIE WYKONANO (j.w.).
- Obrona machin wg wzoru (M1, ostatni punkt): NIE ZROBIONE.
- Zmiana zachowania poza murami: _meleeBlockedByWall odblokowuje sie przy otwartej bramie lub wiezy (wczesniej tylko przy wylomie) - zgodne z M2, ale dotyka tez R2 w scenach z murem; FC powinien to zmierzyc w pelnych bitwach.
- Pola gateOpen/towerAtWallRows/wallEverBreached sa czytane defensywnie (=== true, ?.size) bo fixture'y testow tworza scene przez Object.create.
- Pelny zestaw battle-* baza vs kandydat (K8) nie zostal wykonany w calosci.

NASTEPNY KROK: Final Control (Sonnet) na kandydacie z tym raportem: sprawdzic K9 (brak) i decyzje interpretacyjne (kontrbateria obrony, P1 "obronca z murami", obrona machin wg wzoru), dokonczyc K8 i ewentualnie zlecic pomiar AUTO jako osobny temat.
UWAGI-DLA-ORKIESTRATORA: bitwa-obroncy-mur-kolumny-test jest czerwony przed ta runda (przedistniejacy, stara GUARD_LINE). Nie ruszalem.
DEPLOY/PUSH: NIE WYKONANO
