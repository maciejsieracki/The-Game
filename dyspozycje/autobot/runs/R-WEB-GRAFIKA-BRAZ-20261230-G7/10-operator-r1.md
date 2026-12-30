# Raport Operatora — R-WEB-GRAFIKA-BRAZ-20261230-G7, runda 1

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G7

GOAL: modele Piechoty hetyckiej, Wojownika fenickiego, Piechoty induskiej, Strażnika bram Harappy, Halabardnika Shang
i Hu Ben Wei (Gwardii Tygrysa) mają jakość co najmniej 5–6/10 w stylu klockowym jak jednostki epoki Kamienia z F1041.
Ocena jakości należy do właściciela; poniżej jest samoocena na zrzutach, nie werdykt.

## ZMIANY/COMMIT

Kod i artefakty: commit `926d082444d0e13f22eee05b19fd7df4a1f63381` (baza `a7150ee5e`), gałąź `claude-wip/braz-G7`.
Ten raport jest w osobnym, następnym commicie.

| Plik | Co |
|---|---|
| `gra/src/render/braz-g7-jednostki.ts` | nowy: routing po nazwach PL i EN, żeton, `disposeBrazG7Geometries` |
| `gra/src/render/braz-g7-lewant.ts` | nowy: Piechota hetycka, Wojownik fenicki |
| `gra/src/render/braz-g7-indus.ts` | nowy: Piechota induska, Strażnik bram Harappy |
| `gra/src/render/braz-g7-chiny.ts` | nowy: Halabardnik Shang, Hu Ben Wei |
| `gra/src/render/braz-g7-wspolne.ts` | nowy: włócznia, tarcza, buty, tunika, wzory |
| `gra/src/render/braz-roblox-avatar.ts` | kopia bajt w bajt z commita `9442d7bb0` (G1), blob `f426f216c`; taki sam blob jest już na `origin/main` (`e420cfe82`) |
| `gra/src/render/units.ts` | +7 linii: import i jeden hak na początku `buildNamedUnit` |

Co widać po zmianie (opis przed kodem: `opisy-jednostek.md`):

- Piechota hetycka: gładka twarz, długie włosy z grubym warkoczem, brązowy hełm stożkowy z długim pióropuszem, buty z zadartymi czubkami, tarcza ósemkowa, włócznia, sierpowaty toporek, pas z brązowych płytek.
- Wojownik fenicki: purpura tyryjska, wysoka stożkowa czapka, długa kręcona broda, tarcza z „okiem”, krótki miecz, lina i mieszek.
- Piechota induska: nagi tors, chusta z trójlistkami, przepaska z krążkiem, włosy w węźle, broda bez wąsów, bransolety, włócznia nisko, mała tarcza pleciona.
- Strażnik bram Harappy: wielka tarcza z murem z cegieł, zawój z karneolem, pikowana kamizela, długa tunika, włócznia pionowo, topór miedziany.
- Halabardnik Shang: hełm z maską taotie i kitą, pancerz lamelkowy z lustrem z brązu, szata z meandrem, sztylet-topór ge oburącz.
- Hu Ben Wei: kaptur i płaszcz z tygrysiej skóry, tarcza z pyskiem tygrysa, halabarda ji, sztandar na plecach (znak super-jednostki).

Decyzje Operatora do wiadomości:

1. Wojownik fenicki ma teraz miecz zamiast włóczni. W `gra/data/units.json` ma typ Swordsman i zastępuje Wojownika z mieczem i tarczą.
2. `Harappan Gate Guard` (nazwa EN) przedtem nie trafiała w żaden model nazwany (dostawała ogólny model kategorii). Teraz dostaje ten sam model co nazwa PL.
3. Hu Ben Wei ma własny sztandar w kolorze gracza zamiast wspólnego `addSuperBanner`.
4. Stare buildery tych sześciu jednostek (`jednostki-p8a`, `p8b`, `p4-melee`, `buildHuBenWei` w `units.ts`) są teraz nieosiągalne. Nie usunąłem ich, bo te pliki zmieniają równoległe grupy G4–G6. Porządki po scaleniu grup brązu.
5. Zmieniłem tylko pliki w `gra/src/render` wg allowlisty dispatchu. Treść zadania etapu mówi też „NIE zmieniasz gra/ (web tylko przez git show)”, co stoi w sprzeczności z dispatchem tematu webowego; przyjąłem dispatch. `npm run build/dev` nie uruchamiałem sam (jeden istniejący test z `gra/tools` robi własny build vite poza repo, patrz TESTY).

## TESTY

### Pomiar przed i po (headless Chromium, SwiftShader, `buildUnitModel`)

| Jednostka | Draw calls przed → po | Trójkąty przed | Trójkąty po, blisko / daleko |
|---|---|---|---|
| Piechota hetycka | 11 → 3 | 420 | 25 452 / 8 381 |
| Wojownik fenicki | 10 → 3 | 458 | 28 458 / 10 801 |
| Piechota induska | 12 → 3 | 384 | 23 108 / 7 720 |
| Strażnik bram Harappy | 12 → 3 | 424 | 29 262 / 10 849 |
| Halabardnik Shang | 8 → 3 | 412 | 28 606 / 11 450 |
| Hu Ben Wei | 14 → 3 | 544 | 35 762 / 13 742 |

Punkt odniesienia z tego samego harnessu: kamienny Wojownik (F1041) ma 2 draw calle i 28 870 / 9 948 trójkątów.

Tłum 198 żetonów (same te sześć typów):

| Odległość kamery | Draw calls | Trójkąty | Mediana klatki (SwiftShader) |
|---|---|---|---|
| 9 | 1506 → 416 | 60 306 → 1 466 790 | 51–65 ms → 314–323 ms |
| 20 | 2211 → 594 | 87 186 → 2 077 119 | 43–52 ms → 295–304 ms |

Uwaga dla FC i właściciela: draw calli jest dużo mniej, ale trójkątów dużo więcej (rząd wielkości jak w F1041, nie jak w starych
modelach), a w programowym rasteryzatorze klatka tłumu jest kilka razy wolniejsza. Na GPU: NIE_ZMIERZONO.

### Kolor gracza

Widoczny i przełączalny na wszystkich sześciu (`zrzuty/kolory-gracza.png`: czerwony, niebieski, żółty, zielony).
Piksele zależne od koloru z kamery gry (52°, d=5), przed → po: hetyta 1063 → 1289, fenicjanin 919 → 1288,
induska 204 → 750, strażnik 486 → 678, Shang 105 → 706, Hu Ben Wei 884 → 1430 (`pomiary/kolor-gracza-piksele.json`).

### Routing

Ze 150 nazw PL i EN z `units.json` sygnatura modelu zmieniła się w 12: sześć jednostek w obu językach
(`pomiary/mapping.json`). Pozostałe bez zmian.

### tsc i testy z `gra/tools` (drzewo po zmianie)

| Test | Wynik |
|---|---|
| `tsc --noEmit` | exit 0 (z `--noUnusedLocals --noUnusedParameters` brak trafień w `braz-g7-*`) |
| memory-unit-static-merge | 9 pass, 0 fail |
| memory-static-geometry-pool (`--gra`) | 18 OK, 0 FAIL |
| memory-static-material-pool-pixel | 7 OK, 0 FAIL |
| memory-static-model-pool-pixel | 6 OK, 0 FAIL |
| small-part-lod | 24 pass, 0 fail |
| unit-info-card-contract | 23 pass, 0 fail |
| entity-card-contract | 75 pass, 0 fail |
| unit-renderer-overlay-sync | 17 passed, 0 failed |
| battle-side-colors-3d | OK |
| battle-initial-placement-runtime | PASS |
| unit-card-3d-preview-coverage | niezmieniony test: FAIL tak samo na bazie i po zmianie (brak loadera `.webp`); z loaderem dopisanym w kopii tymczasowej: 18/0 na bazie i po zmianie |
| army-stack-limit | FAIL tak samo na bazie i po zmianie (asercja F2) |
| wpiecie-dispatch-check | FAIL tak samo na bazie i po zmianie (brak pliku wejściowego) |
| hotseat-etap6e-render-noop | przerwany limitem 400 s: NIE_ZMIERZONO (test całej gry, nie modeli) |

Pozostałych testów z `gra/tools` (m.in. `zelazo-*-real-render`, `ambush-*`) NIE URUCHOMIONO.

### Zgodność z równoległymi gałęziami

`git merge-tree` bez konfliktów z: `claude-wip/braz-G1`–`G6`, `G8`, `T1`, `braz-queue` i `origin/main` `e420cfe82` (F1044).
Drzewo po scaleniu z `cd6b72838` (F1043): `tsc` exit 0, liczby sześciu jednostek identyczne. Na drzewie F1044 `tsc` nie uruchamiałem
(różnica względem F1043 w `gra/src` to tylko `map/newGameMapDefaults.ts`). Scalenia kilku gałęzi grup naraz nie sprawdzałem.

### Jak powtórzyć

```bash
B=<pusty katalog>; git archive a7150ee5e gra/src gra/data | tar -x -C $B
cd gra && npm ci
cd ../dyspozycje/autobot/runs/R-WEB-GRAFIKA-BRAZ-20261230-G7/harness
PRZED=$B/gra/src OUT=<katalog bundla> node build.mjs
OUT=<katalog bundla> node run.mjs <katalog wynikowy> sheets,lineup,colors,stats,map
```

## Samoocena wyglądu (słabe strony)

- Halabardnik Shang: ostrze ge wychodzi poza kadr widoku z przodu i pod częścią kątów czyta się jak kilof; ręce na drzewcu zasłaniają część pancerza.
- Piechota induska: fryzura czyta się jak sztywna czapka.
- Widok z boku (Fenicjanin, Harappa, Indus): broda przy żuchwie wygląda jak czarny pasek.
- Wojownik fenicki: brązowa klinga miecza może wyglądać jak drewniana.
- W samej grze (przeglądarka z pełną mapą, bitwa, karta jednostki w UI) NIE oglądałem; zrzuty pochodzą z harnessu renderującego same modele.

## BLOKADY

Brak.

## RUNDY

1/10

## NASTĘPNY KROK

Evaluator → Obrona → Final Control; potem ocena właściciela na zrzutach. Bez deployu i merge przed oceną. Port do Rust po akceptacji.

## DEPLOY/PUSH: NIE WYKONANO
