# R-WEB-GRAFIKA-BRAZ-20261230-G9 — raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES (Obrona potrzebna: dwie wady geometrii Galery i trzy drobne)

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G9

GOAL: modele „Galera” i „Wieża oblężnicza” w jakości co najmniej 5–6/10, klockowe jak F1041. Ocenę liczbową
wystawia właściciel.

Oceniany commit: `dd146e4d870dbcaff497adfd158828dff029e134` (kod w `9b59970ad`), baza `a7150ee5e`.

## ZMIANY/COMMIT

Nic nie poprawiałem i nie commitowałem; dodałem tylko ten plik.

Zakres diffu `a7150ee5e..dd146e4d8`: 7 plików w `gra/` (`braz-g9-galera.ts`, `braz-g9-wieza.ts`,
`braz-g9-wspolne.ts`, usunięty `galera-model.ts`, `jednostki-p57-wlocznie-machiny.ts`, `units.ts`,
`gra/tools/braz-g9-modele-test.cjs`) i katalog runu. Mieści się w allowliście. `git diff --check` czysty.
Logika gry, dane i pliki epoki kamienia bez zmian (warsztat `kamien-ksztalty-g3.ts` tylko importowany).

## Ustalenia

1. Sztag rufowy (`braz-g9-galera.ts:212`, sternik `:272`) przechodzi przez głowę sternika (ok. 0,21 j.a.
   wewnątrz głowy) i kończy się w powietrzu: od końca `[0, 1.3, -1.5]` do najbliższej innej bryły jest
   0,074 j.a. (0,022·HEX_R). Wiszący koniec widać z boku.
2. Sztag dziobowy (`braz-g9-galera.ts:211`, wojownik `:293`) przechodzi przez głowę wojownika na dziobie
   (ok. 0,26 j.a.) i na zbliżeniu wychodzi mu z ust w stronę dziobnicy. Dotyczy póz `plyniecie` i `atak`.
3. Wieża: dwie dolne tarcze boczne (`braz-g9-wieza.ts:244`) wiszą ok. 0,038 j.a. przed deskami ściany.
4. Komentarze nieprawdziwe po tej zmianie: `units.ts:5734` i `:5747` („jak galera: HULL_Y”, „Dziób (−Z, jak
   galera)”) oraz nagłówek `jednostki-p57-wlocznie-machiny.ts:8` (nadal wymienia `buildSiegeTower`).

Propozycje poprawek są w polu „Oczekiwane poprawki” niżej.

Dowody punktów 1–2: `scratchpad/g9eval/res/crop-34.png`, `crop-rufa.png`, `crop-dziob.png` oraz pomiar
`scratchpad/g9eval/float/clip.ts` (katalog `/tmp/claude-0/s/652261097068/scratchpad/g9eval/`).

## Oczekiwane poprawki

1. Koniec sztagu rufowego oprzeć na drewnie tylnicy lub aplustre (np. ok. `[0, 1.34, -1.62]`) i usunąć
   przecięcie z głową (np. sternik w x ≤ −0,17, dłonie przesunięte razem z nim).
2. Sztag dziobowy nie może przecinać głowy: przesunąć wojownika z osi (|x| ≥ 0,17, razem z tarczą i włócznią,
   sprawdzić, czy nie wystaje za burtę) albo poprowadzić lub usunąć linę (wtedy poprawić opis). Po 1–2 warto
   dodać do `braz-g9-modele-test.cjs` asercję „lina nie przecina głowy” i odświeżyć zrzuty.
3. Środek dolnej tarczy w x ≈ `wx(0.78) + 0.048` zamiast `wx(0.76) + 0.085`.
4. Poprawić same komentarze, bez zmian logiki łodzi desantowej.

## Obserwacje (nie wymagają poprawki w tej rundzie)

- Wiosło sterowe trzyma się tylko na rumplu w dłoni sternika; od tyłu wygląda na odsunięte od kadłuba.
  Mały klocek mocujący przy burcie by to domknął.
- Cięciwa łucznika na wieży wchodzi w twarz (ok. 0,11 j.a.), ale ma promień 0,004 j.a. i prawie jej nie widać.
- `braz-g9-wieza.ts:280`: komentarz mówi o strzelcu w prawym okienku, a pętla tworzy dwóch (po obu stronach).
- Galera ma głębokość 1,14·HEX_R (było 0,91; opis mówi ok. 0,96). W bitwie widzianej z góry zajmuje ok. 1,27
  pola i zachodzi na sąsiednie.
- Trójkąty wzrosły ok. 44× (galera) i 38× (wieża), draw calle spadły. Poziom zbliżony do figurek F1041 i G4.
  Czy to „rażący wzrost”, rozstrzyga właściciel; czasu klatki na prawdziwym GPU nie zmierzono.
- Zwrot galery na +Z jest zgodny z `dirYaw` w `battleScene.ts`. Łódź desantowa w `units.ts` nadal ma dziób
  na −Z (stan zastany, osobny temat).
- Jakość ogólna na zrzutach: obie jednostki są wyraźnie lepsze od bazy i czytelne w stylu klockowym.

## TESTY (własny świeży worktree na `dd146e4d8`, `npm ci` poza repo)

| Test | Wynik |
|---|---|
| `tsc --noEmit -p .` | PASS |
| `braz-g9-modele-test` | 21 PASS / 0 FAIL |
| `memory-unit-static-merge` | 9/0 |
| `small-part-lod` | 24/0 |
| `unit-renderer-overlay-sync` | 17/0 |
| `memory-static-material-pool-pixel` / `model-pool-pixel` / `geometry-pool --gra` | 7/0, 6/0, 18/0 |
| `commander-star-emblem` / `unit-info-card-contract` | 12/0, 23/0 |
| `siege-tower-breach-everywhere` | 47 ok / 0 fail |
| `battle-siege-machines-walls` (+ mutation) | exit 0 |
| `battle-commander-star` (+ reset), `commander-unit-label` | 17/0, 10/0, 5/5 |
| `unit-owner-emblem-ring-civ-color`, `battle-side-colors-3d` | 15/0, exit 0 |
| `naval-water-access-gate` | 40/0 |
| `map-models-scale-2x` | 150 PASS / 135 FAIL (liczby jak u Operatora; bazy nie powtarzałem) |
| `unit-card-3d-preview-coverage` | exit 1: test nie buduje się (brak loadera `.webp`), plik spoza diffu |

Harness Operatora uruchomiony ponownie (`stats`, `changed`, `close`, `colors`, `battle`):

- meshe po scaleniu 12→4 i 7→4, trójkąty 740→32 864 i 656→24 702, wysokość 0,720 i 0,756·HEX_R: zgodne
  z raportem;
- scena 200 żetonów: 1143→486 (d=9) i 1900→800 (d=20) draw calli, trójkąty zgodne;
- 75 jednostek: 73 bez zmian, zmienione tylko „Galera” i „Wieża oblężnicza” (plus fallback kategorii `galera`);
- kolor gracza: test przechodzi, na zrzutach widoczny.

NIE_ZMIERZONO: prawdziwe GPU, urządzenie właściciela, natywna aplikacja Tauri, wynik nowego testu na bazie
(6 FAIL według Operatora). `memory-static-ascii-bundle-test` nieuruchomiony (wymaga buildu; zakaz).

BLOKADY: brak.

RUNDY: 1/10.

NASTĘPNY KROK: Obrona poprawia ustalenia 1–4, potem Final Control i ocena właściciela.

DEPLOY/PUSH: NIE WYKONANO
