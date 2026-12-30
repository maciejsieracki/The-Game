# R-WEB-GRAFIKA-BRAZ-20261230-G1 — raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G1
GOAL: modele Miecznika, Włócznika i Procarza epoki brązu o jakości co najmniej 5–6/10, w klockowym stylu Roblox jak jednostki epoki kamienia z F1041.

## ZMIANY/COMMIT

Commit z kodem i dowodami: `9442d7bb0c0c105f6162b03d8678b283da1f58c9` (gałąź `claude-wip/braz-G1`, baza `3d8a1cb4a`). Ten raport jest w kolejnym commicie.

- `gra/src/render/braz-miecznik-opus5.ts`, `braz-wlocznik-opus5.ts`, `braz-procarz-opus5.ts` — napisane od nowa; nazwy eksportów bez zmian, `units.ts` nietknięty.
- `gra/src/render/braz-roblox-avatar.ts` — nowy wspólny moduł (ciało, głowa, włosy, szarfa, żeton z brązem).
- Katalog runu: `opisy-jednostek.md` (napisany przed kodem, na końcu odchylenia), `zrzuty/`, `pomiary/`, `harness/`.
- Uwaga do polecenia: szablon zadania mówi „NIE zmieniasz gra/”, a dispatch wymaga zmian w `gra/src/render/braz-*.ts`. Przyjąłem allowlistę dispatchu. Poza nią i katalogiem runu nic nie zmieniono.

Co widać w modelach:

- Miecznik: broda, skórzana czapka, skórzany napierśnik na lnianej tunice, krótki miecz kłujący, okrągła tarcza z umbem, pusta pochwa. Kolor gracza: tarcza, szarfa, opaska czapki, lamówki.
- Włócznik: niski hełm z brązu, włócznia z grotem liściastym, tarcza ze skóry wołowej, tunika na szelkach, nóż, bukłak. Kolor gracza: krąg tarczy, szarfa, lamówka, wstążka włóczni, opaska.
- Procarz: nagi tors, przepaska, bose stopy, pionowa pętla procy, torba z pociskami, tykwa, piszczałka, zero metalu. Kolor gracza: opaska, szarfa, klapka torby, sznurki na nadgarstkach.

Historyczne decyzje z poprzednich wersji (rodzaj miecza, brak pancerza Włócznika, brak metalu u Procarza, pionowa proca) utrzymane i zapisane w nagłówkach plików.

## TESTY

Zrzuty robił Chromium bez okna (Playwright, swiftshader) z prawdziwych modułów gry, przez harness. Widoki: 6 z bliska i 2 z kamery gry (52°).

- `zrzuty/{miecznik,wlocznik,procarz}-przed-po.png` — przed i po.
- `zrzuty/kolory-gracza.png` — 4 kolory (czerwony, niebieski, żółty, zielony); kolor zmienia się na wszystkich trzech jednostkach.
- `zrzuty/zestawienie-z-kamieniem.png` i `...-kamera-gry.png` — obok jednostek epoki kamienia w tej samej skali.

Mapowanie (`pomiary/mapping.json`): te trzy modele dostają tylko „Procarz”, „Włócznik” i „Wojownik z mieczem i tarczą” (epoka Brąz).

Na jeden żeton (`pomiary/stats.json`):

| Jednostka | Trójkąty przed | Trójkąty po, blisko | Trójkąty po, daleko (LOD) | Draw calle przed → po | Geometria (wspólna na typ) |
|---|---|---|---|---|---|
| Miecznik | 1204 | 24738 | 9221 | 18 → 3 | ok. 0,87 MB |
| Włócznik | 1228 | 23606 | 7971 | 17 → 3 | ok. 0,83 MB |
| Procarz | 1120 | 22102 | 6984 | 18 → 2 | ok. 0,79 MB |

Scena 200 żetonów tych trzech typów (`pomiary/crowd.json`):

| Odległość kamery | Draw calle przed → po | Trójkąty przed → po |
|---|---|---|
| 9 | 2550 → 416 | 176 506 → 1 263 968 |
| 20 | 3533 → 534 | 236 864 → 1 612 808 |

- Czas klatki w renderze programowym: przed ok. 70–145 ms, po ok. 235–360 ms. Rozrzut między przebiegami jest duży; to nie jest pomiar GPU.
- Pierwsze zbudowanie typu (raz na typ, z zimnym cache): ok. 60–170 ms, przed 1–10 ms.
- `tsc --noEmit -p tsconfig.json` w `gra/`: przed EXIT 0, po EXIT 0.
- `memory-unit-static-merge-test`: przed 9 pass / 0 fail, po 9 pass / 0 fail. Draw calle sceny testowej 8774/3664 → 8274/3574 (limit 4248).
- Po zmianach także: `memory-static-geometry-pool-test` 18/0, `small-part-lod-test` 24/0, `unit-renderer-overlay-sync-test` 17/0, `commander-star-emblem-test` 12/0, `unit-info-card-contract-test` 23/0. Tych pięciu nie mierzyłem przed zmianą.
- `unit-card-3d-preview-coverage-test`: EXIT 1 po zmianie i tak samo na czystej kopii `gra/` z `3d8a1cb4a` (7 błędów budowania, brak loadera `.webp`). Test nie doszedł do modeli.
- `wpiecie-dispatch-check`: nie uruchomiony, brak pliku wejściowego `tools/.wpiecie-dispatch-check-entry.ts`.
- `git diff --check`: czysto.
- Nie uruchamiano `npm run build` ani `npm run dev`. Zależności do testów: `npm ci` w scratchpadzie z `gra/package-lock.json`, tymczasowy link usunięty.

## Uwagi dla Evaluatora i właściciela

1. **Trójkąty rosną ok. 20× na żeton z bliska** (ok. 7× w scenie z daleka). To poziom jednostek kamienia z F1041 (19–29 tys. blisko, 6,5–10 tys. daleko), a draw calli jest ok. 6× mniej. Czy to „rażący wzrost” na słabszym sprzęcie: NIE_ZMIERZONO na GPU.
2. Miecznik i Włócznik mają 3 meshe (jednostki kamienia 2), bo brąz ma osobny, połyskliwy materiał.
3. Sylwetki są szersze niż przed: 0,46 → 0,74 (Miecznik), 0,41 → 0,58 (Włócznik), 0,31 → 0,48 (Procarz), w jednostkach świata. Wojownik kamienia ma 0,71.
4. Słabsze miejsca, które widzę na zbliżeniach: broda Miecznika jest złożona z wyraźnych klocków; hełm Włócznika mocno błyszczy i zasłania część twarzy w kamerze gry.
5. Ocena 5–6/10 należy do właściciela; zrzuty są do tej oceny.
6. Części ciała są skopiowane i zaadaptowane z `kamien-bazowe-opus5.ts` (tam nieeksportowane, pliki kamienia bez zmian). To duplikat do ewentualnego scalenia w osobnym temacie.
7. Wygląd w uruchomionej grze i w natywnej aplikacji: NIE_ZMIERZONO. Port do Rust poza zakresem tej rundy.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator, potem Final Control; na końcu ocena zrzutów przez właściciela (bez deployu i bez merge).
DEPLOY/PUSH: NIE WYKONANO.
