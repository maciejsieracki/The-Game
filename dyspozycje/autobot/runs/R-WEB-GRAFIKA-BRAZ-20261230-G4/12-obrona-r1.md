# R-WEB-GRAFIKA-BRAZ-20261230-G4 — raport Obrony, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G4
GOAL: modele Rydwanu egipskiego, sumeryjskiego, mykeńskiego i Shang na co najmniej 5–6/10 w stylu klockowym; naprawione stanie jednostek tyłem lub skosem do wroga w bitwie; sprawdzone wszystkie rydwany i jednostki konne.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Cztery jednostki stały w bitwie 58–59° od kierunku na wroga. W widoku bitwy pivot 3/4 jest teraz zerowany.
   - Trzy pliki modeli oznaczają pivot nazwą `pivot34`: `braz-konnica-opus5.ts:542`, `zelazo-konnica-asyryjska-opus5.ts:930` i `:1016`, `zelazo-jezdziec-oszczepami-opus5.ts:1125`.
   - `units.ts:1103` — `buildUnitModel` ma czwarty parametr `widok` (domyślnie `'mapa'`); `ustawNaWprost` (`units.ts:1116`) zeruje obrót pivota tylko dla `'bitwa'`.
   - `battleScene.ts` — wszystkie cztery wywołania (4666, 4836, 5573, 18549) przekazują `'bitwa'`.
   - Mapa i miniatury bez zmian: pivot nadal 1,02 rad (test, punkt D).
   - Skos 3/4 był w nagłówkach modeli opisany jako celowy (czytelność z kamery). Zdjąłem go wyłącznie w bitwie, bo dispatch wymaga przodu do wroga. Jeśli właściciel woli skos także w bitwie, wystarczy cofnąć argument `'bitwa'`.
   - Zrzuty z `BattleScene`, obie strony: `zrzuty/bitwa-konne-przed-{atk,def}-z-gory.png` (skos), `bitwa-konne-po-{atk,def}-z-gory.png` (prosto), `bitwa-konne-po-{atk,def}.png` (kamera gry).
   - `zrzuty/bitwa-po-*.png` wygenerowane na nowo (Konnica na dole kadru stoi prosto).

2. PRZYJMUJĘ. Stwierdzenie było fałszywe.
   - `10-operator-r1.md:32-33`: z listy „sprawdzone jako poprawne” usunięte cztery jednostki i dodane sprostowanie.
   - Arkusz `zrzuty/konne-orientacja-bitwa.png` usunięty. Nie był widokiem bitwy (harness z `rotation.y = 0` korzenia). Harness zapisuje go teraz jako `konne-orientacja-harness.png`.
   - Dowód zastępczy: zrzuty z punktu 1 i pozycje w `pomiary/bitwa-konne-pozycje.json`.

3. PRZYJMUJĘ. Test przepisany: `gra/tools/braz-rydwany-orientacja-test.cjs`.
   - Obejmuje wszystkie 13 jednostek `Typ = Mount`.
   - Stawia je prawdziwymi metodami `BattleScene`: `_placeUnits`, `_placeUnitsOneSide` i `_placeSiegeDefenders`, po obu stronach.
   - Kierunek mierzy z bryły (oś symetrii lustrzanej i dalej sięgający koniec), nie z pól `rotation`. Próg 5°.
   - Mur oblężenia (wywołanie 4836) nie dostaje jednostek konnych, więc pilnuje go asercja na źródle: każde `buildUnitModel` w `battleScene.ts` ma `'bitwa'`.
   - Mutacje: pivot mapowy pod kursem bitwy (błąd 45–70°) i bryła odwrócona o 180°.
   - Przed poprawką (`bd028f559` z nowym testem): **66 pass, 29 fail**, w tym cztery jednostki na każdej z pięciu ścieżek (błąd 58–59°).
   - Po poprawce: **95 pass, 0 fail**.

## ZMIANY/COMMIT

Commit kodu, testu i dowodów: `5b86c845e39f2c9c5e3320da1eb7fb0cbbbffe80`. Ten raport i raport Evaluatora są w kolejnym commicie.

Zmiana dotyka trzech plików modeli spoza czwórki rydwanów (po jednej linii kodu na pivot plus komentarz). To kod orientacji w widoku bitwy, który dispatch dopuszcza minimalnie.

## TESTY

- `tsc --noEmit` w `gra/`: EXIT 0.
- `git diff --check`: czysto. `npm run build`/`dev` nie uruchamiałem (istniejące testy same budują do katalogów tymczasowych).
- Zestaw celowany (testy dotykające `units.ts`, modeli konnych i `battleScene`, plus lista z rund Operatora i Evaluatora): 52 pliki.

| Wynik | Testy |
|---|---|
| EXIT 0 (37) | m.in. braz-rydwany-orientacja 95/0, battle-commander-star, battle-initial-placement-runtime, battle-deploy-cavalry-flanks, memory-unit-static-merge, unit-renderer-overlay-sync, small-part-lod |
| EXIT 1, linie PASS/FAIL takie same jak na bazie `bd028f559` (12) | zelazo-konnica-asyryjska 30/1, zelazo-jezdziec-oszczepami 55/2, zelazo-celtowie 81/1, soldurii 41/1, germanie 79/1, katapulta 20/2, slowianie-zulusi 74/1, srodziemnomorze 82/1, chariot-move-6-data 162/1, army-stack-limit, unit-card-3d-preview-coverage, unit-info-card-entitycard-migration |
| EXIT 2 (2) | memory-static-geometry-pool bez `--gra` (z `--gra`: 18 OK / 0 FAIL); ambush-deploy-identity SKIP (brak `AMBUSH_BASE_GRA`) |
| EXIT 124 (1) | hotseat-etap6e-render-noop: limit 900 s, hak `city-founded` nie zadziałał headless. NIE_ZMIERZONO, na bazie nie uruchamiany |

- Pełnej listy 232 testów NIE uruchomiłem do końca: przerwałem przebieg po około 74 plikach, bo trwał za długo. Z jego czerwonych spoza zestawu celowanego:
  - battle-engagement-lock-mutation i battle-doctrine-live-r3 padły przy 4 testach równolegle; uruchomione pojedynczo: EXIT 0 na bazie i po poprawce.
  - army-stack-commander-identity (EXIT 1) i ambush-live (EXIT 2): te same kody na bazie i po poprawce.
  - battle-after-strike i battle-collision-arbitration przekroczyły 400 s przy 4 równolegle: NIE_ZMIERZONO.
- Testy nadpisały pliki dowodowe w katalogach innych runów i utworzyły `gra/shots/`; cofnąłem to, nie weszło do commitów.

## BLOKADY

Brak.

## Uwagi

- NIE_ZMIERZONO: klatki z trwającej walki. Zmiany kursu w bitwie ustawiają tylko `rotation.y` korzenia, więc wyzerowany pivot zostaje.
- NIE_ZMIERZONO: widok mapy w grze na zrzucie (test sprawdza, że pivot zostaje 1,02 rad), natywna aplikacja Tauri, czas klatki na GPU.
- `battle/manualBattle.ts` woła `buildUnitModel` bez nazwy i nie jest nigdzie importowany w `gra/src`; nie zmieniałem.
- Ocena wyglądu należy do właściciela.

RUNDY: 1/10
NASTĘPNY KROK: ponowna ocena Evaluatora, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
