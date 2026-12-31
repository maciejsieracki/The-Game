# R-WEB-GRAFIKA-BRAZ-20261230-G9 — raport Obrony, runda 1

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G9

GOAL: modele „Galera” i „Wieża oblężnicza” w jakości co najmniej 5–6/10, klockowe jak F1041. Ocenę liczbową
wystawia właściciel.

Baza rundy: `dd146e4d870dbcaff497adfd158828dff029e134`. Commit poprawek: `186b2f20894e7c46e17c6643751aa44d5b325f99`
(ten raport i raport Evaluatora są w następnym commicie).

## Odpowiedzi na zarzuty

1. **PRZYJMUJĘ.** Sztag rufowy kończy się teraz w `[0, 1.62, -1.47]`, wewnątrz środkowej deski aplustre
   (`braz-g9-galera.ts:214`), i przechodzi nad głową sternika. Przed poprawką koniec `[0, 1.3, -1.5]` nie leżał w
   żadnej bryle, po poprawce leży w jednej. Dodatkowo (niezgłoszone) zawinięty koniec tej deski wchodził sternikowi
   w tył głowy, więc deska jest wyższa (`:149`). Sternik zostaje na miejscu: przesunięcie go do przodu wsuwało mu
   nogę w głowę bębniarza. Sonda geometrii: w głowę sternika nic nie wchodzi w obu pozach.
2. **PRZYJMUJĘ.** Wojownik stoi obok osi: `x: 0.175` (`braz-g9-galera.ts:298`), tarcza i włócznia przesunięte z nim
   (włócznia `x = -0.05`, `:303`, obok liny). Sztag dziobowy zostaje i mija głowę. Żeby stopy nie wystawały za
   burtę, `man()` dostał opcjonalny rozstaw `stance` (`braz-g9-wspolne.ts:88,125`, domyślnie 1, inne postacie bez
   zmian), a wojownik stoi o 0,06 bardziej ku śródokręciu. W pozie `atak` wraca do `z = 1.06` (`:296`), żeby nie
   ocierać się o wioślarza. Asercja „liny nie przecinają głów” jest w `braz-g9-modele-test.cjs:101-144`: przed
   poprawką 2 FAIL (sternik i wojownik w obu pozach), po poprawce PASS (15 głów, 6 lin). Zrzuty odświeżone.
3. **PRZYJMUJĘ.** Środek dolnej tarczy w `wx(0.78) + 0.048` (`braz-g9-wieza.ts:244`). Szczelina od desek zmierzona
   na geometrii: 0,0395 → 0,0008 j.a. po obu stronach.
4. **PRZYJMUJĘ.** Poprawione same komentarze: `units.ts:5734` i `:5747` oraz nagłówek
   `jednostki-p57-wlocznie-machiny.ts` (usunięta linia `buildSiegeTower`, opis i budżet wieży; `:37` odsyła do
   `braz-g9-wieza.ts`). Logika łodzi desantowej bez zmian.

## ZMIANY/COMMIT

`186b2f208`: `braz-g9-galera.ts`, `braz-g9-wieza.ts`, `braz-g9-wspolne.ts`, `units.ts` i
`jednostki-p57-wlocznie-machiny.ts` (dwa ostatnie tylko komentarze), `gra/tools/braz-g9-modele-test.cjs`,
`opisy-jednostek.md`, 10 zrzutów. `git diff --check` czysty. Logika gry i dane bez zmian.

## TESTY (`node_modules` z `npm ci` poza repo, dowiązanie usunięte po testach)

| Test | Wynik |
|---|---|
| `tsc --noEmit -p .` | PASS |
| `braz-g9-modele-test` | 25 PASS / 0 FAIL (4 nowe asercje) |
| `memory-unit-static-merge` / `small-part-lod` / `unit-renderer-overlay-sync` | 9/0, 24/0, 17/0 |
| `memory-static-material-pool-pixel` / `model-pool-pixel` / `geometry-pool --gra` | 7/0, 6/0, 18/0 |
| `commander-star-emblem` / `unit-info-card-contract` | 12/0, 23/0 |
| `siege-tower-breach-everywhere` / `battle-siege-machines-walls` | 47 ok / 0 fail, 13 scenariuszy OK |
| `battle-commander-star` (+ reset) / `commander-unit-label` | 17/0, 10/0, 5/5 |
| `unit-owner-emblem-ring-civ-color` / `battle-side-colors-3d` / `naval-water-access-gate` | 15/0, OK, 40/0 |
| `map-models-scale-2x` | 150 PASS / 135 FAIL (te same liczby co przed rundą) |
| `unit-card-3d-preview-coverage` | exit 1 jak przed rundą (test się nie buduje) |

Harness Operatora (`sheets,lineup,colors,stats,changed,battle,close`): w `pomiary/*.json` różnią się tylko czasy w
ms, więc pliki zostały. Zmienione modele to nadal tylko „Galera” i „Wieża oblężnicza” (73 z 75 bez zmian).

## Uwagi

- W pozie `atak` stopa wojownika wystaje ok. 0,04 j.a. poza zewnętrzne lico relingu (w `plyniecie` ok. 0,01). Gra
  nie wywołuje pozy `atak` (`units.ts` woła builder bez pozy).
- W pozie `atak` głowy dwóch przednich wioślarzy wchodzą w platformę dziobową i nadburcie. Tak było przed rundą;
  nie ruszałem.
- Obserwacje Evaluatora (mocowanie wiosła sterowego, cięciwa łucznika w twarzy, komentarz o strzelcu w
  `braz-g9-wieza.ts`, głębokość galery) nie były zarzutami; bez zmian.
- Nieużywana stała `WM_WICKER` w `jednostki-p57-wlocznie-machiny.ts` została (zarzut 4 dotyczył komentarzy).
- NIE_ZMIERZONO: prawdziwe GPU, urządzenie właściciela, natywna aplikacja Tauri.

BLOKADY: brak.

RUNDY: 1/10.

NASTĘPNY KROK: Final Control, potem ocena właściciela.

DEPLOY/PUSH: NIE WYKONANO
