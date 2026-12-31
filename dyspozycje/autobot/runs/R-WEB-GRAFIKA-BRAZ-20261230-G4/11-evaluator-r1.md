# R-WEB-GRAFIKA-BRAZ-20261230-G4 — raport Evaluatora, runda 1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G4
GOAL: modele Rydwanu egipskiego, sumeryjskiego, mykeńskiego i Shang na co najmniej 5–6/10 w stylu klockowym; naprawione stanie rydwanu mykeńskiego tyłem do wroga; sprawdzone pozostałe rydwany i jednostki konne.

Oceniany commit: `bd028f5593221202a8cd54ff8399e1ec6fc8f40b` (baza `008d769a50522d76171ea96783454eb6f8b326da`).

## Werdykt w skrócie

Cztery modele, poprawka rydwanów, pomiary i bramki potwierdzam. Nie przechodzi kontrola „wszystkich pozostałych jednostek konnych”: raport Operatora uznaje Konnicę, obie konnice asyryjskie i Jeźdźca z oszczepami za poprawne, a w prawdziwym `BattleScene` stoją one pod kątem około 58° do wroga.

## Ustalenia do naprawy

1. **Cztery jednostki konne nie stoją przodem do wroga w bitwie.** Dotyczy: Konnica, Konnica lancowa asyryjska, Konnica łucznicza asyryjska, Jeździec z oszczepami.
   - Przyczyna: wewnętrzny pivot „3/4” o 1,02 rad w `gra/src/render/braz-konnica-opus5.ts:539`, `zelazo-konnica-asyryjska-opus5.ts:928` i `:1013`, `zelazo-jezdziec-oszczepami-opus5.ts:1123`. `battleScene.ts` ustawia kurs tylko na korzeniu, więc pivot dodaje się do kursu. `wypalYawKorzenia` (`units.ts:1114`) przenosi wyłącznie obrót korzenia i tego pivota nie dotyka.
   - Dowód: zrzuty z góry z `BattleScene` (faza rozstawiania), `rotY = ±1,57`. Atakujący mają głowy w prawo i w górę zamiast w prawo, obrońcy w lewo i w dół. Rydwany i Jeździec chiński stoją prosto. Pliki: `/tmp/claude-0/s/652261097068/scratchpad/evalg4/out/bt-atk.png`, `bt-def.png`, `top.png`. Widać to też na zrzucie Operatora `zrzuty/bitwa-po-atk.png` (Konnica na dole kadru).
   - Oczekiwana poprawka: w widoku bitwy zerować pivot 3/4 tych czterech jednostek (minimalny kod orientacji w `units.ts` lub `battleScene.ts`, wywołania `buildUnitModel` w liniach 4666, 4836, 5573 i 18549). Mapa i miniatury mają zostać bez zmian, bo tam 3/4 jest zamierzone. Potrzebny zrzut z bitwy po obu stronach. Jeśli Obrona uzna skos w bitwie za świadomy wygląd, to jest to decyzja właściciela i musi być w raporcie nazwana wprost.
2. **Raport Operatora zawiera fałszywe stwierdzenie** (`10-operator-r1.md:32`): „Sprawdzone jako poprawne już przed zmianą: … Konnica, Konnica lancowa i łucznicza asyryjska, Jeździec z oszczepami”.
   - Arkusz `zrzuty/konne-orientacja-bitwa.png` to nie jest widok bitwy (harness z `rotation.y = 0`), a rzut z boku pokazuje te konie skosem do kamery.
   - Oczekiwana poprawka: sprostować wynik i podać dla tych jednostek zrzut z góry lub z `BattleScene`.
3. **Nowy test nie łapie tej klasy błędu** (`gra/tools/braz-rydwany-orientacja-test.cjs:9` i `:60`).
   - Nagłówek mówi „(B) rydwany i jezdzcy”, a test sprawdza tylko 5 rydwanów. Żaden jeździec nie jest sprawdzany, a obrót wewnętrznego pivota pozostaje niewykryty (11/0 przy błędzie z punktu 1).
   - Oczekiwana poprawka: objąć wszystkie 13 jednostek `Typ = Mount` i sprawdzać faktyczny kierunek zaprzęgu lub konia na ścieżce bitwy. Test ma być czerwony na obecnym stanie tych czterech jednostek i zielony po poprawce.

## Co potwierdziłem

- **Zakres diffu:** `units.ts` (routing, `wypalYawKorzenia`, usunięte dwie martwe funkcje), 5 nowych `braz-*.ts`, 2 testy w `gra/tools`, katalog runu. Zgodne z allowlistą dispatchu. `git diff --check` czysto.
- **Błąd rydwanów:** przyczyna (obrót PI na korzeniu nadpisywany przez `dirYaw`) i poprawka są prawidłowe. W `BattleScene` po obu stronach rydwany mykeński, egipski i konny stoją zaprzęgiem ku wrogowi; rzut z góry potwierdza to także dla sumeryjskiego, Shang, celtyckiego, wołowego i kapadokijskiego.
- **Modele:** własne rendery z 8 ujęć dla każdego z czterech. Sylwetki są wyraźnie różne (liczba kół, szprych, zwierząt i załogi), styl zgodny z F1041, nie widziałem brył oderwanych ani rażących przenikań. Ocena jakości należy do właściciela.
- **Kolor gracza:** działa (sprawdzone niebieski i żółty, plus czerwony).
- **Pomiary (własne, SwiftShader):** siatki i draw calle 17/12/15/15 → 4/4/4/4; trójkąty 1376/1304/1384/1384 → 25002/33488/26672/31760. Zgodne z raportem. Testu tłumu (200 żetonów) i czasów budowy nie powtarzałem: NIE_ZMIERZONO.
- **Zmiana w teście celtyckim:** uzasadniona. H18–H21 zielone, kontrola mutacyjna M1 przechodzi, M20 czerwieni H18–H20.

## TESTY

Własne świeże worktree na `bd028f559` oraz kopia bazy `008d769a5` z `git archive`. `tsc --noEmit`: PRZED EXIT 0, PO EXIT 0.

| Test | PO | Baza |
|---|---|---|
| memory-unit-static-merge, small-part-lod (24/0), overlay-sync (17/0), commander-star-emblem (12/0), unit-info-card-contract (23/0), battle-side-colors-3d, general-hex-ring (28/0) | zielone | zielone |
| memory-static-geometry-pool (18/0), material-pool-pixel (7/0), model-pool-pixel (6/0) | zielone | zielone |
| ambush-deploy-scene (26/0), battle-commander-star (17/0), deploy-cavalry-flanks, initial-placement, natural-chariot-r5, unit-deferred-reveal-dim (19/0) | zielone | zielone |
| cavalry-flank-default, cavalry-front-flank, cavalry-melee-exception, ranged-mounted-doctrine, rydwan-bierny-atak (8/0), rydwan-konnica-x2 | zielone | nie porównywałem wszystkich |
| zelazo-celtowie | 81/1 (0e) | 81/1 (0e) |
| zelazo-konnica-asyryjska | 30/1 (0g) | 30/1 (0g) |
| zelazo-jezdziec-oszczepami | 55/2 (0i, 0j) | 55/2 (0i, 0j) |
| unit-info-card-entitycard-migration | EXIT 1 | EXIT 1 |
| chariot-move-6-data | 162/1 (Zwiadowca) | 162/1 (Zwiadowca) |
| braz-rydwany-orientacja (nowy) | 11/0 | — |

`npm run build`/`dev` nie uruchamiałem (istniejące testy same budują do katalogu tymczasowego). Tauri i cargo nie były uruchamiane.

## Uwagi bez wymogu poprawki

- Płaszcz załogi sumeryjskiej z tyłu czyta się jak płaska deska w kropki.
- Sumeryjski (33,5 tys.) i Shang (31,8 tys.) są powyżej 19–29 tys. z F1041; Operator to zgłosił.

## ZMIANY/COMMIT

Brak zmian w kodzie i brak commitów. Dodany tylko ten raport.

BLOKADY: brak.
RUNDY: 1/10
NASTĘPNY KROK: Obrona (punkty 1–3), potem ponowna ocena i Final Control.
DEPLOY/PUSH: NIE WYKONANO
