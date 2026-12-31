# R-WEB-GRAFIKA-BRAZ-20261230-G9 — raport Operatora, runda 2

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G9

GOAL: modele „Galera” i „Wieża oblężnicza” w jakości co najmniej 5–6/10, klockowe jak F1041. Ocenę liczbową
wystawia właściciel.

## ZMIANY/COMMIT

Commit poprawek: `2936ad12f0ab4c17581525efd64bfd0cd5029be3` (baza rundy `01de8d8c8`). Ten raport jest w
następnym commicie.

Ustalenia Final Control z rundy 1:

1. **Platformy (naprawione).** Zamiast prostokątów o szerokości ze środka są bryły `quadLoft`, których przekrój
   idzie za linią poszycia (`deckSlab` i `shellAt` w `braz-g9-galera.ts`). Tak samo zrobione są progi platform.
   Krawędź chowa się 0,018 j.a. w grubości klepki. Wyjście poza poszycie: 0,097 j.a. przed, po poprawce 0,017
   j.a. zapasu do wewnątrz.
2. **Deski pokładu (naprawione).** Wszystkie 14 desek ma ten sam przekrój wg kadłuba, na obu końcach i na obu
   wysokościach. Wyjście: 0,053 j.a. przed, po poprawce 0,013 j.a. zapasu.
3. **Stopy wojownika (naprawione).** Wojownik stoi 0,03 j.a. dalej od dziobu (`z = 0.97`, `x = 0.17`), ma stopy
   zsunięte ku osi i krótszy wykrok (nowe opcje `footShift` i `stride` w `man()`; inne postacie mają wartości
   domyślne). W pozie `atak` nadal wysuwa się o 0,06 i ma stopy jeszcze bliżej osi. Wyjście: 0,055 j.a.
   (`plyniecie`) i 0,090 j.a. (`atak`) przed, po poprawce zapas 0,021 i 0,009 j.a. Liny nadal nie przecinają
   głów. Zdanie o stopach w `opisy-jednostek.md` jest poprawione.
4. **Test i odświeżenie (zrobione).** `braz-g9-modele-test.cjs` tnie klepki poszycia płaszczyzną `z = const`
   i sprawdza deski, platformy z progami, nogi wojownika i sternika oraz nogi siedzącej załogi, w obu pozach.
   Liczy z geometrii, nie z formuły linii kadłuba. Zrzuty, `stats.json`, `crowd.json`, `kolor-gracza.json`
   i `testy.txt` są odświeżone.

Poza ustaleniami: sternik dostał węższy rozstaw (`stance: 0.7`), bo jego stopy też liczą się w nowej asercji.

Meshe w kodzie dostały nazwy `g9:*`, po których test je znajduje. Scalanie żetonu nie patrzy na te nazwy:
galera nadal ma 4 meshe.

## TESTY (`node_modules` z `npm ci` poza repo; dowiązanie usunięte po testach)

| Test | Przed (runda 1) | Po (runda 2) |
|---|---|---|
| `tsc --noEmit -p .` | PASS | PASS |
| `braz-g9-modele-test` | 25 PASS / 0 FAIL | 35 PASS / 0 FAIL |
| nowe asercje obrysu na geometrii z rundy 1 (z samymi nazwami meshy) | 6 FAIL | 0 FAIL |
| `memory-unit-static-merge`, `small-part-lod`, `unit-renderer-overlay-sync` | PASS | exit 0 |
| `material-pool`, `model-pool`, `geometry-pool --gra` | 7/0, 6/0, 18/0 | 7/0, 6/0, 18/0 |
| `commander-star-emblem`, `unit-info-card-contract` | 12/0, 23/0 | exit 0 |
| `siege-tower-breach-everywhere`, `battle-siege-machines-walls` | 47 ok, 13 scenariuszy | 47 ok, 13 scenariuszy |
| `battle-commander-star` (+ reset), `commander-unit-label` | 17/0, 10/0, 5/5 | 17/0, 10/0, 5/5 |
| `unit-owner-emblem-ring-civ-color`, `battle-side-colors-3d`, `naval-water-access-gate` | PASS | exit 0 |
| `map-models-scale-2x` | 150 PASS / 135 FAIL | 150 PASS / 135 FAIL (te same liczby) |
| `unit-card-3d-preview-coverage` | exit 1 | exit 1 (brak loadera `.webp` w teście) |

Harness w Chromium (`sheets,lineup,colors,stats,changed,battle,close`):

- Zmienione względem bazy są nadal tylko „Galera” i „Wieża oblężnicza” (73 z 75 bez zmian).
- Geometria wieży jest identyczna jak w rundzie 1.
- Galera: 4 draw calle, 32 760 trójkątów (w rundzie 1: 32 864).
- Na zbliżeniach dziobu i rufy przed/po jasne klocki i odłamki poza burtami zniknęły, szpar przy pokładzie
  nie widzę.

## Uwagi

- W pozie `atak` głowa przedniego wioślarza nadal lekko zachodzi na nogi wojownika: ok. 0,011 j.a. (w rundzie 1
  ok. 0,018). W pozie `plyniecie` nie zachodzi. Gra nie wywołuje pozy `atak`.
- Głowy przednich wioślarzy wchodzące w platformę dziobową w pozie `atak` (opisane przez Obronę r1) zostają:
  wioślarzy nie ruszałem.
- Testów bazy `a7150ee5e` nie uruchamiałem ponownie.
- NIE_ZMIERZONO: prawdziwe GPU, urządzenie właściciela, natywna aplikacja Tauri.

BLOKADY: brak.

RUNDY: 2/10.

NASTĘPNY KROK: Evaluator, Final Control, potem ocena właściciela. Port do Rust dopiero po akceptacji weba.

DEPLOY/PUSH: NIE WYKONANO
