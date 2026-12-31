# R-WEB-GRAFIKA-BRAZ-20261230-G9 — raport Evaluatora, runda 2

STATUS: PASS-WITH-NOTES (Obrona niepotrzebna: brak wad wymagających poprawki w tej rundzie)

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G9

GOAL: modele „Galera” i „Wieża oblężnicza” w jakości co najmniej 5–6/10, klockowe jak F1041. Ocenę liczbową
wystawia właściciel.

Oceniany commit: `e5b069e44536c531652a6a2fd76eebcaa7f83624` (kod rundy 2 w `2936ad12f`), baza tematu `a7150ee5e`,
baza rundy `01de8d8c8`.

## ZMIANY/COMMIT

Niczego nie poprawiałem i nie commitowałem. Dodałem tylko ten plik (niecommitowany).

- Diff `a7150ee5e..e5b069e44` w `gra/`: trzy nowe `braz-g9-*.ts`, usunięty `galera-model.ts` (brak odwołań do
  niego), `units.ts` (routing i komentarze), `jednostki-p57-wlocznie-machiny.ts` (usunięta stara wieża),
  nowy `gra/tools/braz-g9-modele-test.cjs`. Poza tym tylko katalog runu. Zgodne z allowlistą.
- Diff kodu rundy 2: `braz-g9-galera.ts`, `braz-g9-wspolne.ts`, test. `braz-g9-wieza.ts` i `gra/data` bez zmian.
- `git diff --check` czysty.

## Ustalenia Final Control r1 — sprawdzone

1. Platformy w obrysie poszycia: potwierdzone (zapas 0,017 j.a.).
2. Deski pokładu: potwierdzone (zapas 0,013 j.a.).
3. Stopy wojownika: potwierdzone (zapas 0,021 j.a. w `plyniecie`, 0,009 w `atak`). Nowych przecięć nóg z
   wioślarzami nie ma: został tylko styk z progiem platformy 0,008 j.a. i z przednim wioślarzem w `atak`
   0,011 j.a. (w rundzie 1 odpowiednio 0,015 i 0,019).
4. Asercje i odświeżenie: nowy test nie jest tautologią. Na źródle z rundy 1 (z dodanymi nazwami meshy) daje
   6 FAIL (0,053 / 0,097 / 0,055 i 0,090 j.a.), a po mutacji `DECK_INSET = -0.01` daje 4 FAIL. Zrzuty i pomiary
   odtwarzają się.

## TESTY (własny świeży worktree na `e5b069e44`, `npm ci` poza repo, z `gra/`)

| Test | Wynik |
|---|---|
| `tsc --noEmit -p .` | exit 0 |
| `braz-g9-modele-test` | 35 PASS / 0 FAIL |
| `memory-unit-static-merge`, `small-part-lod`, `unit-renderer-overlay-sync` | exit 0 (LOD 24/0, sync 17/0) |
| `material-pool`, `model-pool`, `geometry-pool --gra` | 7/0, 6/0, 18/0 |
| `commander-star-emblem`, `unit-info-card-contract` | 12/0, 23/0 |
| `siege-tower-breach-everywhere`, `battle-siege-machines-walls` | 47 ok / 0 fail, 13 scenariuszy OK |
| `battle-commander-star` (+ reset), `commander-unit-label` | 17/0, 10/0, 5/5 |
| `unit-owner-emblem-ring-civ-color`, `battle-side-colors-3d`, `naval-water-access-gate` | 15/0, OK, 40/0 |
| `map-models-scale-2x` | 150 PASS / 135 FAIL |
| `unit-card-3d-preview-coverage` | exit 1 na bazie i po (brak loadera `.webp` w teście) |

`map-models-scale-2x`: w czystym drzewie test porównuje `gra/src` z `HEAD~1`, który ma identyczny kod, więc
wszystkie 135 FAIL mają postać „a -> a” przy oczekiwanym 2x. Dotyczą złóż, fortu i posterunku, czyli plików
spoza diffu.

Harness Operatora (`sheets,lineup,colors,stats,changed,close,battle`), wykonany od nowa:

- 12 z 12 zrzutów ma 0 pikseli różnych (próg 16) od commitowanych; pliki JSON różnią się tylko czasami w ms;
- galera 4 draw calle i 32 760 trójkątów (było 12 i 740), wieża 4 i 24 702 (było 7 i 656);
- wysokość 0,720 i 0,756·HEX_R;
- 200 żetonów: draw calle 1143→486 (d=9) i 1900→800 (d=20), trójkąty 84 568→3 624 350 i 139 600→5 746 200
  bez LOD;
- kolor gracza 10,6% i 5,0% trójkątów, na zrzutach czterech kolorów widoczny;
- 75 jednostek: 73 bez zmian, zmienione tylko „Galera” i „Wieża oblężnicza”.

Na własnych zbliżeniach dziobu, rufy, śródokręcia i nóg wojownika nie widzę jasnych klocków ani odłamków
pokładu poza burtami ani szpar przy krawędziach pokładu.

## Uwagi (bez wymogu poprawki)

- Szarfy dwóch przednich wioślarzy (`braz-g9-wspolne.ts:143`, pozycja `braz-g9-galera.ts:282`) wychodzą poza
  klepkę: 0,013 j.a. w `plyniecie` i 0,021 j.a. w `atak`. W `plyniecie` przykrywa je listwa (0 pikseli w
  widokach z boku, elewacja -5° i 5°). W `atak` widać cienki czerwony pasek (ok. 25–50 pikseli na kadrze
  1100×900). Gra pozy `atak` nie wywołuje, a asercja obrysu nie obejmuje tułowi.
- Łokcie skrajnych wioślarzy wystają do 0,077 j.a. poza poszycie w pasie relingu (górne 0,055 j.a. burty).
  Wygląda to jak łokcie oparte o nadburcie, z bliska z lekkim przenikaniem listwy. Poniżej tego pasa ramiona
  nie wychodzą. Stan z rundy 1.
- `opisy-jednostek.md:16` podaje ok. 0,96·HEX_R długości i ok. 0,55 z wiosłami; zmierzone 1,14 i 0,70.
- `braz-g9-wieza.ts:280`: komentarz mówi o strzelcu w prawym okienku, pętla tworzy dwóch.
- Trójkąty wzrosły ok. 44× (galera) i 38× (wieża). Czy to „rażący wzrost”, rozstrzyga właściciel.
- NIE_ZMIERZONO: prawdziwe GPU, urządzenie właściciela, natywna aplikacja Tauri.
  `memory-static-ascii-bundle-test` nieuruchomiony (wymaga buildu; zakaz).

Dowody (zrzuty zbliżeń): `/tmp/claude-0/s/652261097068/scr-braz-G9/eval-r2-res/`.

BLOKADY: brak.

RUNDY: 2/10.

NASTĘPNY KROK: Final Control, potem ocena właściciela. Port do Rust dopiero po akceptacji weba.

DEPLOY/PUSH: NIE WYKONANO
