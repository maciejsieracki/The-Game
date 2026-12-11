# Inwentaryzacja: miejsca traktujące jezioro jak morze (R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1)

Baza: 2191b65e6. Kandydat: 6ee8746cc. Poprawki obrony: commit w tej rundzie (patrz 30-obrona-claude.md).
Definicja: `isOpenSeaHex(map,q,r)` (gra/src/map/freshwater.ts) = heks Morze/PlytkieMorze, który NIE jest jeziorem.

| # | Plik:linia (po obronie) | Co robi | Stan |
|---|---|---|---|
| 1 | src/game/barbarians.ts ~1177, ~1183 | obozy Ludów Morza: płytka woda / wysepka | ZMIENIONE (isOpenSeaHex) |
| 2 | src/game/barbarians.ts ~1295 | punkt startu rajdu morskiego (spawnSeaPeoplesRaiders) | ZMIENIONE |
| 3 | src/game/barbarians.ts ~1560 | wolna woda przy obozie (freeAdjacentWaterHex) | ZMIENIONE |
| 4 | src/game/barbarians.ts ~2653 | isCoastalCity (gate portu i punkt rajdu) | ZMIENIONE |
| 5 | src/game/barbarians.ts ~2664 | nearestWaterHexOnMap (cel rajdu) | ZMIENIONE |
| 6 | src/main.ts ~6408 cityHasCoastOrRiverAccess | bramka portu/Galery: isCoastalCity \|\| hasRiverWaterAccess | ZMIENIONE (jezioro nie daje portu) |
| 7 | src/map/improvement-build.ts ~1276 (qualifier) | łodzie rybackie: terrainOk | ZMIENIONE (obrona R1 #1) |
| 8 | src/map/improvement-build.ts ~1344 galleryTerrainEligible | podpowiedź/galeria łodzi | ZMIENIONE (parametr openSea, obrona R1 #1) |
| 9 | src/ui/hexContextTooltip.ts ~406 | lista ulepszeń w podpowiedzi heksu | ZMIENIONE (przekazuje openSea, obrona R1 #1) |
| 10 | src/main.ts ~19208 demoKeysForHex | tryb pokazowy ulepszeń (?demo=ulepszenia) | ZMIENIONE (obrona R1 #1) |
| 11 | src/game/production.ts ~593, ~1268, ~1409 | Naval gate: ctx.cityHasCoastOrRiver | NIEZMIENIONE: zasila się z pkt 6 |
| 12 | src/main.ts ~5071, ~5091, ~5254 | zakup/rekrutacja Naval z bramką cityHasCoastOrRiverAccess | NIEZMIENIONE: zasila się z pkt 6 |
| 13 | src/units/setup.ts ~275 | klasyfikacja nazw jednostek (galera) | NIEZMIENIONE: brak wpływu na wodę |
| 14 | src/game/turn-economy.ts cityHasWaterAccess | młyn/„tylko rzeka" (nie port) | NIEZMIENIONE: decyzja Q131 dotyczy portu, nie młyna; jezioro = woda słodka zgodnie z freshwater-access |
| 15 | ruch statków / zaokrętowanie (units/setup.ts isWaterTerrain, embarkation.ts) | ruch po wodzie | NIEZMIENIONE, UZASADNIENIE: jezioro jest z definicji zamknięte lądem (brak połączenia z oceanem), więc statek z morza nie dotrze na jezioro, a statku na jeziorze nie da się zbudować (bramka portu, pkt 6). Nie wykonano osobnego testu ruchu (NIE ZMIERZONO). |
| 16 | AI osadnictwo nadmorskie (ai.ts) | wybór miejsc | NIE SPRAWDZONO w tej rundzie w pełni; ai.ts używa tych samych gate'ów (isCoastalCity / qualifier), więc zmiana dociera pośrednio (NIE ZMIERZONO) |
| 17 | handel morski (trade-routes.ts) | trasy morskie | NIE SPRAWDZONO (NIE ZMIERZONO); trasy wymagają portu, a port nie powstaje na jeziorze |

Otwarte (do zgłoszenia orkiestratorowi): pkt 16–17 nie zostały zmierzone; zakres „AI i handel" wymaga osobnego tematu lub jawnej akceptacji niezmierzenia.

## Runda 2 (baza ad3dc40fd) — uzupełnienie punktów 15–17 i nowe miejsca

| # | Plik:linia | Co robi | Stan (r2) |
|---|---|---|---|
| 15 | src/game/embarkation.ts `moveCostFnFor` (+ parametr `lake`), `openSeaEmbarkMoveCost` (nowy) | zaokrętowanie i ruch zaokrętowanych: heks jeziora = Infinity | ZMIENIONE; wpięte w main.ts `moveCostFnForUnit` (`getLakeHexSet(map)`) |
| 15a | src/game/embarkation.ts `applyEmbarkStateAfterMove` | jednostka na jeziorze nie jest „zaokrętowana” | ZMIENIONE |
| 15b | src/game/embarkation.ts `nearestFreeWaterHex` | powrót rajdów: tylko morze otwarte | ZMIENIONE |
| 15c | src/units/setup.ts `isWaterTerrain`/`embarkMoveCost` | predykaty terenu bez mapy | NIEZMIENIONE (wołane tylko z kosztów, które dostają jezioro z góry; lub przez `openSeaEmbarkMoveCost`) |
| 15d | ruch statków (galera) | galera nie może się zaokrętować (`canUnitEmbark`); startuje tylko z portu (bramka 6) | NIEZMIENIONE: jezioro jest z definicji niepołączone wodą z oceanem, więc szlak statku nie wejdzie na jezioro; NIE ZMIERZONO osobnym testem ruchu |
| 17 | src/game/trade-routes.ts `seaPassableFor`, `coastalWaterNeighbors`, `getSeaComponents`, `multiSourceBfs` | szlak morski handlu | ZMIENIONE: jezioro nie jest wodą żeglowną; test (N) |
| 18 | src/game/barbarians.ts `firstStep` ×3 (cele rajdów, obozy, woda) | ruch Ludów Morza | ZMIENIONE: `openSeaEmbarkMoveCost(map)` |
| 19 | src/game/warAllInCapital.ts `distanceField`, `navMoveCost` | szlak wojny AI przez morze | ZMIENIONE: jezioro nie jest szlakiem morskim |
| 20 | src/game/auto-improvements.ts ~802, ~950 | liczenie nowych heksów terytorium (fort) | NIE DOTYCZY: to nie gate żeglugi, tylko liczenie terytorium; wybór łodzi idzie przez qualifier (pkt 7) |
| 21 | src/game/ai*.ts | AI: osadnictwo nadmorskie i jednostki morskie | BRAK osobnej logiki „nadmorskiej” w ai.ts (grep: brak isCoastal/naval); ruch AI morski idzie przez moveCostFnForUnit (pkt 15) i warAllInCapital (pkt 19). NIE ZMIERZONO w grze (bez testu AI) |
