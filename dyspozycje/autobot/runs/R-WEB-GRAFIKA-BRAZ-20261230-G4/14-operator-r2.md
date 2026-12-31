# R-WEB-GRAFIKA-BRAZ-20261230-G4 — raport Operatora, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G4
GOAL: modele Rydwanu egipskiego, sumeryjskiego, mykeńskiego i Shang na co najmniej 5–6/10 w stylu klockowym; jednostki konne w bitwie przodem do wroga, także po scaleniu z main.

## Ustalenie 1 z Final Control — wykonane

- Scaliłem `origin/main` (`e420cfe82`) z `claude-wip/braz-G4` (`12132d69a`). Jedyny konflikt był w `gra/src/render/braz-konnica-opus5.ts`. Wziąłem wersję z main, więc model Konnicy z tematu G2 jest zachowany.
- Model G2 scala bryłę w `G3Model.finish` i nie ma po tym węzła `pivot34`. Żeton niesie teraz kąt w `userData['yaw34']` (`KN_YAW`, 3 linie w pliku modelu).
- `units.ts`, `ustawNaWprost`: w widoku bitwy cofa ten kąt na bezpośrednich dzieciach gotowego żetonu. Wspólna funkcja `obrocDzieci` obsługuje też `wypalYawKorzenia`. Scalone geometrie są nietknięte, więc mapa i bitwa dalej je współdzielą.
- Konie asyryjskie i Jeździec z oszczepami zostają przy węźle `pivot34`.
- Test orientacji, asercja (D): kurs mierzony z bryły (mapa 58°, bitwa 0°, próg 5°). Mapę buduje po żetonie bitewnym.

## ZMIANY/COMMIT

Commit scalenia z poprawką i dowodami: `d63785a0befc84d8641fa48c2d95d91a1e209e9a` (rodzice `12132d69a`, `e420cfe82`). Ten raport jest w kolejnym commicie.

Poza scaleniem zmieniłem: `braz-konnica-opus5.ts`, `units.ts`, `braz-rydwany-orientacja-test.cjs`, dwa testy pikselowe pul (niżej), `harness/run.mjs` (tryb `konnica`). Dodałem też do repo raport `13-final-control-r1.md`.

## Zmiana w testach poza zakresem ustalenia — do sprawdzenia

`memory-static-material-pool-pixel-test.cjs` (M3) i `memory-static-model-pool-pixel-test.cjs` (X2) były po scaleniu czerwone, choć na `origin/main` są zielone. Padała tylko kontrola czułości: „zmiana kolejności rysowania musi zmienić choć jeden piksel”.

| Stan | Pikseli różnych w kontroli |
|---|---|
| `origin/main` | 50 |
| `12132d69a` | 1 |
| scalone drzewo | 0 |
| scalone drzewo z poprawką testu | 725 |

- Widok mapy scalonego drzewa różni się od `origin/main` tylko czterema rydwanami G4. Wniosek: kontrola opierała się na przypadkowych współpłaszczyznowych ścianach w starych modelach.
- Poprawka: oba testy stawiają własne współpłaszczyznowe płytki („wartownik”) za pierwszym rzędem modeli. Warunek `> 0` i asercje główne (M1, X1: 0 różnych pikseli) zostały bez zmian. W M1 płytki też przechodzą przez pulę.
- Po poprawce: 7 OK / 0 FAIL i 6 OK / 0 FAIL.

## TESTY

| Test | Wynik |
|---|---|
| `tsc --noEmit -p .` w `gra/` | EXIT 0 |
| `braz-rydwany-orientacja-test` | 95 pass / 0 fail |
| ten sam z wyłączonym cofaniem `yaw34` (mutacja) | 88 / 7, `Konnica` 58°, jak w pomiarze Final Control |
| `braz-rydwan-reach-test` | 14 / 0 |
| `memory-unit-static-merge-test` | 9 / 0 |
| widok mapy i miniatur wobec `origin/main` (pozycje, kolory, trójkąty, 75 jednostek) | 71 identycznych; różnią się tylko 4 rydwany G4 (`pomiary/mapa-vs-main-r2.txt`) |
| `git diff --cached --check` | czysto |

Zestaw szerszy: pliki `gra/tools/*test*.cjs` odwołujące się do `units.ts`, `buildUnitModel` lub `braz-konnica` (42). Uruchomione 41, zielonych 27.

- 14 czerwonych ma te same kody lub te same linie FAIL na czystym `origin/main`: ambush-deploy-identity (SKIP), army-stack-limit, memory-static-geometry-pool (bez `--gra`), unit-card-3d-preview-coverage, unit-info-card-entitycard-migration oraz 9 testów `zelazo-*`.
- `zelazo-germanie` i `zelazo-slowianie-zulusi` w przebiegu równoległym wypisały też błąd budowania esbuild. Uruchomione pojedynczo mają po jednym FAIL z danych `units.json`, tym samym co na `origin/main`.
- `hotseat-etap6e-render-noop`: NIE_ZMIERZONO (w poprzednich rundach limit czasu).

## Zrzuty z bitwy (obie strony)

- Po: `zrzuty/bitwa-konnica-g2-po-{atk,def}.png` i `-z-gory.png`. Atakujący idą na wschód, obrońcy na zachód, wszystkie konie prosto.
- Przed (czysty `origin/main`): `zrzuty/bitwa-konnica-g2-przed-{atk,def}-z-gory.png`. Konnica stoi skosem.
- Pozycje żetonów: `pomiary/bitwa-konnica-g2-pozycje.json`.

## BLOKADY

Brak.

## Uwagi

- NIE_ZMIERZONO: klatki z trwającej walki, czas klatki na GPU, natywna aplikacja.
- `npm run build`/`dev` nie uruchamiałem. Po testach usunąłem `gra/node_modules` i katalog ze zrzutami utworzony przez test.
- Ocena wyglądu należy do właściciela.

RUNDY: 2/10
NASTĘPNY KROK: Evaluator, potem Final Control; po nich ocena wyglądu przez właściciela.
DEPLOY/PUSH: NIE WYKONANO
