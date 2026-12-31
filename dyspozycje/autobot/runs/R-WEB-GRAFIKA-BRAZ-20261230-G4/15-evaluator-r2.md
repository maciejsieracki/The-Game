# R-WEB-GRAFIKA-BRAZ-20261230-G4 — raport Evaluatora, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G4
GOAL: modele Rydwanu egipskiego, sumeryjskiego, mykeńskiego i Shang na co najmniej 5–6/10 w stylu klockowym; jednostki konne w bitwie przodem do wroga, także po scaleniu z main.

Oceniany commit: `4c0d7dc9b7c52eb0fa6f918c5c5ee71bf2378516`. Baza porównania: `origin/main` = `e420cfe82` (sprawdzone po `git fetch`, jest przodkiem ocenianego commita).

## Werdykt

Wymaganie Final Control z rundy 1 (scalenie z main i Konnica przodem do wroga) jest spełnione. Potwierdziłem to własnymi pomiarami. Nie znalazłem wady wymagającej kolejnej rundy.

## ZMIANY/COMMIT

Diff `e420cfe82..4c0d7dc9b` w `gra/`:

- `battleScene.ts`: 4 linie, dodany argument `'bitwa'`.
- `units.ts`: routing czterech rydwanów, `wypalYawKorzenia`, `ustawNaWprost`, usunięte dwie zastąpione funkcje.
- 5 nowych plików `braz-rydwan*.ts`.
- `braz-konnica-opus5.ts` (7 linii wobec wersji G2 z main), dwa pliki żelaznych modeli konnych (nazwa `pivot34`).
- 4 testy w `gra/tools`.

Poza `gra/` tylko katalog tego runu. `git diff --check` czysto. Z mojej strony brak zmian w kodzie i brak commitów; dodany tylko ten raport (niezacommitowany).

## Kryteria, pomiar własny

| Kryterium | Pomiar | Wynik |
|---|---|---|
| Mapa i miniatury bez zmian poza czwórką | Własny skrypt: 75 jednostek, wierzchołki w świecie, kolory i trójkąty, HEAD wobec `e420cfe82` | różnią się tylko 4 rydwany, 71 identycznych |
| Widok bitwy zmienia tylko konnych z 3/4 | To samo, `'bitwa'` wobec `'mapa'` na HEAD | różne tylko 4 jednostki; każda to dokładnie obrót o -1,02 rad |
| Jednostki konne przodem do wroga | `braz-rydwany-orientacja-test` | 95 pass / 0 fail |
| Test wykrywa brak cofania `yaw34` | Mutacja w `ustawNaWprost` | 88 / 7, `Konnica` 58° |
| Zrzuty z bitwy, obie strony | Własny przebieg harnessu z prawdziwym `BattleScene` (tryby `battle`, `konnica`); obejrzałem rzut ogólny, obrońców z rydwanami i Konnicę z góry, oraz zrzut Operatora atakujących z góry | obie strony zaprzęgami i końmi do wroga, w tym mykeński |
| Kolor gracza | Dwa kolory właściciela, 4 rydwany i Konnica | kolory w siatce zmieniają się z właścicielem |
| Trójkąty po scaleniu geometrii | Własny skrypt | 25002 / 33488 / 26672 / 31760, zgodne z raportem |
| Opisy i zrzuty przed/po | Pliki w katalogu runu | obecne |

Jakość 5–6/10 w stylu klockowym to ocena właściciela.

## TESTY

- `tsc --noEmit -p .` w `gra/`: EXIT 0.
- 42 pliki testów odwołujące się do `units.ts`, `buildUnitModel` lub `braz-konnica`: każdy czerwony uruchomiłem też na `e420cfe82`.
  - 14 czerwonych ma ten sam kod wyjścia i te same linie FAIL na obu stanach (ambush-deploy-identity, army-stack-limit, memory-static-geometry-pool bez `--gra`, unit-card-3d-preview-coverage, unit-info-card-entitycard-migration, 9 `zelazo-*`).
  - `memory-static-geometry-pool` z `--gra` na HEAD: 18 OK / 0 FAIL.
  - `hotseat-etap6e-render-noop`: NIE_ZMIERZONO (HEAD limit 420 s, hak `city-founded` nie zadziałał; na bazie nie buduje się w kopii bez `.git`).
- Dodatkowe testy rydwanów i jazdy: 9 zielonych, `chariot-move-6-data` czerwony tak samo na bazie.
- `memory-unit-static-merge` 9/0, pule pikselowe 7/0 i 6/0, `braz-rydwan-reach` 14/0.
- Zmiana w testach pikselowych, sprawdzona: stare wersje na bazie są zielone (kontrola X2 = 50 pikseli), na HEAD czerwone tylko w kontroli czułości (0 pikseli). Opis Operatora się zgadza.
- `npm run build`/`dev`, cargo i aplikacji Tauri nie uruchamiałem.

## Uwagi bez wymogu poprawki

1. `memory-static-material-pool-pixel-test.cjs` i `memory-static-model-pool-pixel-test.cjs`: płytki „wartownik” sprawiają, że kontrola czułości nie zależy już od modeli gry. Dowodzi, że odczyt klatki widzi kolejność rysowania, ale sama nie wykryje, że modele się nie narysowały. Częściowo pilnują tego inne asercje (picking, liczba geometrii). Asercje główne bez zmian. Te dwa pliki są na granicy allowlisty („testy modeli w gra/tools”); Operator zgłosił zmianę jawnie.
2. `10-operator-r1.md` i `12-obrona-r1.md` mają zdania sprzed scalenia (np. Konnica z węzłem `pivot34`); aktualny stan opisuje `14-operator-r2.md`.
3. Sumeryjski (33,5 tys.) i Shang (31,8 tys. trójkątów) są powyżej poziomu F1041; koszt na prawdziwym GPU NIE_ZMIERZONO.
4. NIE_ZMIERZONO: klatki z trwającej walki, natywna aplikacja.

BLOKADY: brak.
RUNDY: 2/10
NASTĘPNY KROK: Final Control; po nim ocena wyglądu przez właściciela.
DEPLOY/PUSH: NIE WYKONANO
