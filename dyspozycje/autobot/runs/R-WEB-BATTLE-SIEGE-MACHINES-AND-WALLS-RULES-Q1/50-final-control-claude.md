STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1
GOAL: M1 (machiny: katapulta tylko mury, taran tylko brama, wieza bez strat; poza zwarciem; katapulta ginie od ciosu wrecz, taran/wieza nie), M2 (lucznik na murze zblokowany dopiero gdy wrog wejdzie na mur/wieze; jednostka ladowa pod murem stoi do otwarcia bramy/wiezy), P1 (obronca w bitwie o mury ma nieograniczona amunicje; atakujacy i bitwy bez murow bez zmian).
ZMIERZONO: kandydat 9e61f2c9f, baza 335d399e6 (kod gry) i d72900e5b (rodzic kandydata; roznica 9e61f2c9f vs d72900e5b = tylko tools + raporty).

ZMIANY/COMMIT:
- git merge-base --is-ancestor d72900e5b 9e61f2c9f: TAK.
- git diff --stat d72900e5b 9e61f2c9f: 5 plikow (+73/-90): 10-operator-claude.md, 30-obrona-claude.md, gra/tools/battle-engagement-lock-entry.ts (+12, sonda sc=siege-atk-ammo-wall), gra/tools/battle-siege-machines-walls-mutation-test.cjs (+9/-... mutant P1-atakujacy), gra/tools/battle-siege-machines-walls-test.cjs (+4). gra/src NIE zmieniane w r3 (battleScene.ts identyczny z d72900e5b). Wszystko w allowlicie.
- Raport FC: ten plik (jedyny commit FC).

TESTY (surowe wyjscia wlasnych przebiegow FC):
- tsc --noEmit: rc=0 (brak bledow).
- battle-siege-machines-walls-test: "OK (13 scenariuszy)", rc=0 (w tym sc=siege-atk-ammo-wall -> ammoAfterTwoShots 1).
- battle-siege-machines-walls-mutation-test: "OK (9/9 wykrytych)", rc=0 (w tym P1-atakujacy-nieskonczone-pociski).
- Bramki z dispatchu na dc1be7ca8 zmierzyl Evaluator (logic 213/213, tech-tree 20/0, research 33/0, unit-replace 21/21, combat 6/6, unit-power 6/0); kod gry kandydata = d72900e5b, wiec bez zmiany. Wlasnie przez K8 ponizej: battle-engagement-lock(+mutation), battle-hybrid-salvo(+mutation), battle-cavalry-melee-exception(+mutation), battle-skip-equals-auto-resolve — rc=0 na kandydacie.

K8 (zarzut 2) — WYKONANE przez FC: 202 pliki *.cjs o nazwach battle-*/siege/wall/gate/mur/katap/taran, sekwencyjnie po 2 workery, kandydat i baza 335d399e6 (git archive), timeout 300 s/plik:
- 147 plikow rc=0 na obu; 8 roznic, wszystkie na korzysc kandydata (baza czerwona/timeout, kandydat zielony): battle-damage-colors-live (124->0), battle-engagement-lock-mutation (1->0), battle-full-move-strike (1->0), battle-large-mixed-doctrine-matrix (1->0), battle-natural-near-range-r6 (1->0), battle-side-colors-3d-live (2->0), battle-siege-machines-walls-test (1->0, nowy test), battle-sideways-neverrout-measure (124->1; skrypt pomiarowy, nie test; czerwony tez na kandydacie, nieocenione). Zero plikow czerwonych TYLKO na kandydacie = ZERO REGRESJI w tym zestawie.
- 47 plikow czerwonych na obu z TYM SAMYM rc (przedistniejace/srodowiskowe: brak serwera/Chromium-dev, rc 1/2) — w tym bitwa-obroncy-mur-kolumny-test (rc 1 na bazie, znany przedistniejacy GUARD_LINE) oraz battle-siege-machines-walls-mutation-test (rc 1 na bazie, bo test/sondy nie istnieja na bazie).
- Wsrod nich 14 timeoutow 124 przy 300 s przy obciazeniu (4 przebiegi rownolegle). Dla najistotniejszych dla bitwy powtorzylem z timeout 1500 s, kandydat vs baza: battle-after-strike 0 vs 0; battle-pursuit-ally-claim 0 vs 0; battle-collision-arbitration 0 vs 0; battle-skip-siege-parity-live 0 vs 0; battle-pursuit-move-behavior kandydat 0, baza 1. Reszta (10 plikow) timeoutow 124 (manual-*live, measure-*, scene-probe, rout-pursuit-measure itd.) to skrypty live/pomiarowe — NIE ZMIERZONO na dluzszym limicie (brak dowodu regresji, brak dowodu zgodnosci).

K9 (zarzut 3) — POMIAR AUTO na maksimum, WYKONANY przez FC (kopia harnessu measure-siege-fallback-vs-skip-auto w katalogu pomocniczym poza repo, ?playtest=oblezenie-duze z machinami, fort=stone i fort=palisada, 4 ziarna 1-4, szybkosc idx 9 (_setSpeedIdx(9,clamp)), tryb AUTO, instrumentacja: _doAttack/_doRangedAttack katapult atakujacego na jednostki, strzaly obroncy bez zuzycia pocisku, probkowanie zblokowanych lucznikow obrony na murze):
  Baza 335d399e6: zwyciezca zawsze obronca; ocalali atk 10-11 z 39 / def 17-20; tury 400 (sufit) w 8/8; obrona oddaje 106-119 strzalow (wszystkie zuzywaja pociski, free=0); zablokowani lucznicy srednio 0,05-0,33 na probke, max 1-3; katapulta->jednostka 0.
  Kandydat 9e61f2c9f: zwyciezca zawsze obronca; ocalali atk 9-10 / def 17-23 (straty obrony 5-11 vs 8-11 na bazie); tury 400 (sufit) w 8/8; obrona oddaje 210-328 strzalow, wszystkie bez zuzycia pocisku (free = shots) = P1 dziala; zablokowani lucznicy srednio 0,01-0,17, max 1-2; katapulta->jednostka 0.
  Wnioski: wynik (zwyciezca) bez zmian, dlugosc bitwy bez zmian (oba na suficie 400 tur, wiec ta miara nie rozroznia), obrona traci mniej (tego skutku P1 sie spodziewano), mniej zablokowanych lucznikow (M2). Brak regresji _meleeBlockedByWall (brama/wieza) w tych bitwach: w 8/8 mur zostal przelamany (breached=true) na obu.
  OGRANICZENIA POMIARU (NIE ZMIERZONO): (a) liczba jednostek zabitych przez katapulty = 0 takze na bazie, wiec instrumentacja nie rozroznia baza/kandydat (katapulta atakujacego nie trafia jednostek w tym presecie takze przed zmiana); (b) stone vs palisada daja na bazie prawie identyczne liczby -> niepewne, czy parametr fort realnie rozni scene w tym presecie; (c) obie bitwy dochodza do sufitu 400 tur (przedistniejacy brak rozstrzygniecia ocalalych atakujacych) — nie mierzylem przyczyny; (d) poziom "maksimum" przyjalem: szybkosc idx 9, najwiekszy preset bitwy duzej, fort kamienny i palisada; innych poziomow nie mierzono.

OCENA ZARZUTOW EVALUATORA (bez etykiet rol):
1. Brak wykrycia mutacji "pociski atakujacego nieskonczone" — ZAMKNIETY. Sonda sc=siege-atk-ammo-wall i mutant P1-atakujacy-nieskonczone-pociski (9/9 wykrytych, rc=0); wlasnie ponowione przez FC. Mutacja z zarzutu (wallDefenderAmmo = siegeWallCol >= 0) jest teraz wykrywana.
2. K8 pelna tabela — ZAMKNIETY wlasnym przebiegiem FC (patrz wyzej); zero regresji; 10 timeoutow 124 skryptow live/pomiarowych nie rozstrzygnietych (NOTA).
3. K9 pomiar AUTO — ZAMKNIETY wlasnym przebiegiem FC z ograniczeniami (a)-(d) (NOTA).
4. Luka dowodowa operatora — ODDAL: Evaluator uruchomil bramki, sa zielone; bez wplywu na kod.

DECYZJE INTERPRETACYJNE (ZALOZENIA, do wiadomosci orkiestratora, nie blokuja):
- Katapulta OBRONY (kontrbateria) poza regula M1 — zachowana bez zmian.
- P1 "obronca z murami" = cala strona obrony w bitwie z murami (siegeWallCol >= 0), nie tylko stojacy na koronie.
- "Obrona machin wg wzoru" (ostatni punkt M1) NIE zrobiona w tej rundzie — otwarte.
- Skutek poboczny M2: _meleeBlockedByWall zdejmuje blokade tez przy otwartej bramie/wiezy (zgodne z M2, dotyka R2); w K9 bez regresji.

BLOKADY: brak blokujacych. Nie-blokujace: (1) 10 timeoutow w skryptach live/pomiarowych bez rozstrzygniecia; (2) ograniczenia K9 (a)-(d); (3) obrona machin wg wzoru nie zrobiona; (4) przedistniejace czerwone testy (47 plikow z tym samym rc na bazie i kandydacie, m.in. bitwa-obroncy-mur-kolumny).
UWAGI-DLA-ORKIESTRATORA: katalog scratchpad jest wspolny z innymi sesjami (cudzy run.sh nadpisal moj skrypt miedzy seriami; pierwsza seria K8 zakonczyla sie przed nadpisaniem — 202/202 wierszy, powtorki uruchomilem osobnym skryptem). Rozwazyc osobny temat na pomiar bitwy oblezenia, ktora dochodzi do sufitu 400 tur (przedistniejace). Deploy/integracja: tylko za zgoda; kod gry kandydata = d72900e5b + tools.
RUNDY: FC r3 (obrona r3 zakonczona; lacznie wg dispatchu 3/5).
NASTEPNY KROK: integracja orkiestratora (merge-tree 9e61f2c9f, sprawdzic merge-base --is-ancestor i diff --stat), nastepnie B7 (pomiar przed/po w zestawie z B2b/B3).
DEPLOY/PUSH: NIE WYKONANO
