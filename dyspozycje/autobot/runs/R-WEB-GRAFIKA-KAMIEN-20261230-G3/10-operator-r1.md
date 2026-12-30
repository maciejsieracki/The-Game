# R-WEB-GRAFIKA-KAMIEN-20261230-G3 — raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G3
GOAL: Łucznik egipski, Łucznik sumeryjski i Rydwan (woły) w grze webowej mają grafikę o jakości wzorcowego wojownika (potem ROBOCZA i port Rust 1:1).

## ZMIANY/COMMIT

Commit `65a39b69f253f363bfe286c1ac254eb79e6f3c0a` (gałąź lokalna `wip-gk-G3`, rodzic `0eca8e685`, worktree `/tmp/claude-0/s/652261097068/gk-G3`).

| Plik | Zmiana |
|---|---|
| `gra/src/render/kamien-ksztalty-g3.ts` | nowy: wspólne bryły, szkielet modelu, ręce, nogi, twarz, tułów |
| `gra/src/render/kamien-lucznicy-opus5.ts` | przepisane oba łuczniki, eksporty bez zmian |
| `gra/src/render/braz-rydwan-woly-opus5.ts` | przepisany rydwan, eksporty bez zmian |

Builder wywoływany przez grę (potwierdzone: `buildUnitModel` daje to samo co builder bezpośrednio, ten sam bbox i liczby):
- Łucznik egipski: `units.ts:2412` -> `buildEgyptianArcherOpus5`
- Łucznik sumeryjski: `units.ts:2197` -> `buildSumerianArcherOpus5`
- Rydwan (woły): `units.ts:1621` -> `buildRydwanWolyBrazOpus5`

Wszystkie trzy leżą w plikach z allowlisty. Opisy przed kodem: `05-opisy-r1.md`.

Po pierwszej wersji były rundy poprawek wg zrzutów: łuk przecinał twarz, włosy egipskie wyglądały jak kulki, kończyny były guzowate, czapa sumeryjska wyglądała jak cegła, kołczan wchodził we włosy, trójkąty były ponad budżetem, a z oddali znikały źrenice (białko, tęczówka i błysk są teraz jedną częścią).

## TESTY

### Pomiar PRZED / PO (harness poza repo, Chromium headless, SwiftShader, 40 żetonów, 1280x720, bez cieni, mediana 40 klatek)

| Jednostka | Trójkąty | Siatki surowe | Siatki po scaleniu | Draw calls (40 żet.) | Klatka ms | Budowa ms |
|---|---|---|---|---|---|---|
| Łucznik egipski | 1032 -> 28964 | 86 -> 354 | 20 -> 3 | 800 -> 120 | 21,3 -> 161,1 | 2,1 -> 6,4 |
| Łucznik sumeryjski | 1136 -> 24604 | 95 -> 303 | 18 -> 3 | 720 -> 120 | 26,5 -> 152,5 | 1,7 -> 3,7 |
| Rydwan (woły) | 1496 -> 29946 | 108 -> 435 | 18 -> 4 | 720 -> 160 | 30,1 -> 213,6 | 2,2 -> 6,4 |

Dane surowe: `pomiar-przed.json`, `pomiar-po.json`.

**Uwaga o koszcie klatki:** w renderowaniu programowym klatka z 40 takimi samymi żetonami jest 5,8-7,6 raza droższa (liczba trójkątów rośnie ok. 20-28 razy, draw calls spadają). Na prawdziwym GPU: NIE_ZMIERZONO. Budżet z dispatchu (ok. 30 tys. trójkątów na postać) jest zachowany.

LOD drobnych części (`SmallPartLod`, minPx 3, render 900 px, jeden żeton z płytką heksa): przy odległości kamery 4 / 9 / 16 rysowane trójkąty to egipski 28444 / 21800 / 16570, sumeryjski 24004 / 20760 / 16780, rydwan 29202 / 24806 / 20066. Pomiar klatki powyżej jest bez LOD.

### Bramki
- `tsc` strict z `--noUnusedLocals --noUnusedParameters` (tsconfig rozszerzający `gra/tsconfig`, trzy pliki G3): exit 0.
- `memory-static-geometry-pool-test.cjs` (na kopiach `gra` poza repo): 18 OK / 0 FAIL przed i po. Unikalne geometrie po puli: 1705 -> 2037, pamięć 1631 -> 3043 KB (cały zestaw 558 modeli).
- `memory-static-model-pool-pixel-test.cjs`: 6/0 przed i po.
- `memory-static-material-pool-pixel-test.cjs`: 7/0 przed i po.
- `git diff --check`: czysto.
- Pozostałe testy repo i pełny `tsc` całego `gra/`: NIE_ZMIERZONO.

### Dowód wizualny
- `zrzuty/porownanie-przed-po.png`: przód, tył, bok, lewa strona i widok gry dla trzech jednostek, przed i po.
- `zrzuty/przed/`, `zrzuty/po/`: pojedyncze zrzuty, plansze `plansza-gra.png` i `plansza-daleko.png` (trzy kolory graczy), `lod-oddalenie.png`.
- Harness: `harness/` (renderuje prawdziwe buildery ze źródeł, światła odtworzone ze stylu `roblox`). To nie są zrzuty z uruchomionej gry (bez `npm run build/dev`, zgodnie z dopiskiem 1). Natywnej aplikacji Tauri nie uruchamiano.

Ocena własna zrzutów: broń w dłoniach, tył dopracowany, kolor gracza czytelny, przenikań w obejrzanych widokach nie widać. Zgodność z jakością wzorca to ocena wzrokowa, do sprawdzenia przez Evaluatora.

## Uwagi dla Evaluatora i orkiestratora
1. Koszt klatki i czas budowy żetonu wyraźnie rosną (tabela wyżej). Przed ROBOCZĄ warto sprawdzić płynność na GPU przy wielu jednostkach; dotyczy to łącznie G1-G3.
2. Ogolona głowa łucznika sumeryjskiego widziana z góry może wyglądać jak czapka.
3. Zastane, nie zmieniane: `units.ts` nie wywołuje funkcji `dispose...Geometries` z plików G3 (grep: importowane są tylko buildery).
4. Wysokości modeli są nieco mniejsze niż przed (egipski 0,731, sumeryjski 0,62, rydwan 0,746), rydwan jest dłuższy (z: -0,413..0,484).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator G3
DEPLOY/PUSH: NIE WYKONANO
