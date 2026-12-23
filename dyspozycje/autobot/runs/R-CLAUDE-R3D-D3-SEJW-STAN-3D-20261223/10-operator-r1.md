STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-SEJW-STAN-3D-20261223
GOAL: wiadomo i pilnuje tego test, że po zapisie i wczytaniu gry okno 3D dostaje z silnika dokładnie to samo, co przed zapisem, a każdy wyjątek jest nazwany i porównany z webem.

## Wynik

- Mapa (`GetRenderMap`) wraca z zapisu bez żadnej różnicy.
- Ramka (`GetRenderFrame`) fotela głównego wraca bez różnicy w pięciu stanach okna: bez zaznaczenia, jednostka z marszem, jednostka z ruchem i kursorem, zakładanie miasta, budowa drogi.
- Ramka drugiego fotela ludzkiego różni się tylko trasą zaplanowanego marszu. Web robi tak samo.
- Jeden wyjątek NIE jest zachowaniem weba, tylko błędem portu: ułamkowe HP potrafi wrócić z zapisu z błędem ostatniego bitu (kandydat K1). Na ekranie tego nie widać, ale nie jest to „dokładnie to samo”. Dlatego status to PASS-WITH-NOTES.

## ZMIANY/COMMIT

- Nowy plik `rust-port/engine/tests/r3d_sejw_stan_3d.rs` (7 własnych testów; 6 dalszych pochodzi z dołączonego `bridge.rs`).
- Ten raport.
- Źródeł, istniejących testów i `gra/` nie zmieniono.
- SHA commita: w odpowiedzi etapu (raport jest częścią tego commita).

## Tabela pól (kryterium 1)

Lista pól pochodzi z typów `view-model/src/map.rs` (`MapViewDto`) i `view-model/src/root.rs` (`RenderLayersDto`). W teście obie struktury są rozpisane bez `..`, więc nowe pole najwyższego poziomu nie skompiluje się bez dopisania.

Skróty: RF = `engine/src/domain/render_frame.rs`, PL = `engine/src/domain/playable.rs`, MV = `engine/src/domain/map_view.rs`, web = `gra/src/main.ts` @ `07d2fbd72`. „Ciało” = pełna kopia `PlayableState` w kluczu `playable` (zapis PL:2645 i 2670, odczyt PL:2703).

### MapViewDto

| Pole | Z czego powstaje | Czy zapis je niesie | Web: zapis / wczytanie | Wynik |
|---|---|---|---|---|
| width | `state.map.width`, RF:394, MV:287 | ciało | `mapSnapshot` 37483 / `loadMapForSave` 44836 | wraca |
| height | `state.map.height`, RF:394 | ciało | jak wyżej | wraca |
| seed | `state.params.seed`, RF:450 | ciało | `seed` 37236 / 44836 | wraca |
| hexes | `state.map.tiles` i `features.hexes`, RF:394 | ciało | `mapSnapshot` 37483 / 44836 | wraca, także teren zmieniony w grze |
| rivers | `features.river_paths`, RF:452, MV:311 | ciało | jak wyżej | wraca |
| riverRenderPaths | liczone z rivers, MV:314 | pochodna | pochodna | wraca |

### RenderLayersDto

| Pole | Z czego powstaje | Czy zapis je niesie | Web: zapis / wczytanie | Wynik |
|---|---|---|---|---|
| contractVersion | stała, RF:1016 | nie dotyczy | nie dotyczy | takie samo |
| viewer | fotel zapytania albo `fog.active_seat`, RF:1017 i 1567 | `activeHumanOwnerId`, PL:2669 / 2727 | 37242 / 46379-46382; `fogOn` nie jest zapisywane (12801, 13579) | fotel wraca. `fogActive` ma po wczytaniu zawsze wartość startową: powstaje z `fog_on` i `reveal_all_land` (PL:1457, RF:952 i 1019), których zapis nie niesie. To przełączniki deweloperskie bez komendy mostu, więc dziś nie da się tego zobaczyć |
| turn | `state.turn`, RF:1021 | ciało | `tura` 37235 / 46234 | wraca |
| hexState | teren, `map.improvements`, `map.features`, pozycje miast, RF:969 | ciało | `placedImprovements` 37440, `lootedVillageHexKeys` 37436, `mapSnapshot` 37483 / 47282, 44836 | wraca |
| fog | widoczność liczona ze stanu i `explored_by_human`, RF:946-957, 1023 | `exploredByHuman`, PL:2668 / 2726 | 37229-37239 / 46393-46411 | wraca dla każdego fotela |
| owners | `players`, `war.diplomacy`, miasta, RF:997 | ciało i `state.war`, PL:2665 / 2704 | `aiOwnerCivMap` 37356, `diploRelations` 37251, `capitalCityIdByOwner` 37362 / 46884, 46526 | wraca |
| cities | `cities`, `stores.buildings_by_city`, `oblegane`, RF:998 | ciało i `citySiege`, PL:2667 / 2715 | `cities` 37238, `cityBuilt` 37249 / 46291, 46454 | wraca |
| units | `units`, `economy.units`, RF:1006 | ciało | `units` 37237 / 46258 | wraca; wyjątki: stos ponad limit (web 47031), ostatni bit HP (K1) |
| stacks | jak units, RF:1008 | ciało | jak units | jak units |
| sieges | `oblegane`, `siege_machines_ready`, jednostki wroga, RF:1010 | `citySiege`, PL:2667 / 2715 | pola miast 37238 / 46291, potem `validateActiveSieges` 47326 | wraca; web dodatkowo sprząta (K2) |
| wonders | `placed_world_wonders`, RF:1011 | `meta.placedWorldWonders`, PL:2667 / 2715 | 37450 / 46459-46461 | wraca |
| territory | miasta, `forts`, mgła fotela, RF:1012 | ciało i `exploredByHuman` | `cities` 37238, `fortNodes` 37446 / 46291, od 47287 | wraca |
| overlays | zaznaczenie i tryb z klienta, stan, `planned_marches`, RF:1013 | plany: `plannedMarches`, PL:2666 / 2714 | 37244 / 46283; zaznaczenie `selectedId = null` 47328 | wraca; fotel 2 bez `pathRoute`, jak w webie |
| battle | stałe `None`, RF:1032 | zapis w trakcie bitwy jest odrzucany (`SiegeBattleInProgress`, PL:2637) | zapis: bez odmowy, `buildSaveGameSnapshot` 37171; Ctrl+S 44013-44017 i `doQuickSave` 37512 nie sprawdzają `isBattleSceneOpen()`; sama bitwa nie trafia do zapisu. Wczytanie: Ctrl+L 44020-44024 też bez blokady, `restoreGameFromSave` 46225 bitwy nie odtwarza | stałe w obrębie ramki; port odmawia zapisu, web nie (K6, DL-SLB-1) |
| reveal | mgła i krąg startu, RF:957 | heks startu i trudność z ciała, PL:2725 | `playerEverOwnedCityByOwner` nie jest zapisywane, 46368-46371; `revealAllLand = false` 46412 | wraca; wyjątek: fotel bez miast |

Zaznaczenie i tryb budowy trzyma klient, nie zapis. Test podaje przed zapisem i po wczytaniu te same parametry, więc porównuje sam silnik.

## Lista wyjątków w teście (kryterium 3)

| Scenariusz | Pole | Powód | Web |
|---|---|---|---|
| fotel główny | brak | | |
| fotel 2 | `overlays.pathRoute` | plany marszu odtwarzane tylko dla fotela głównego | main.ts:46283, planned-march.ts:462 |
| fotel bez miast | `reveal.riverRevealKeys` | zbiór „miał już miasto” odtwarzany z miast | main.ts:46368-46371, 13074-13080 |
| stos ponad limit 500 | `units[].hex`, `stacks` | nadmiar rozstawiany na sąsiednie heksy | main.ts:47031 |
| ułamkowe HP | `units[].hp`, `stacks.vitalsByRepId[][]` | BRAK PORTU (K1), test dopuszcza dokładnie 1 bit | main.ts:37237, save.ts:682 |

Zasady listy:
- różnica spoza listy czerwieni test;
- wyjątek, który w swoim scenariuszu nie wystąpił, też czerwieni test. Naprawa K1 wymusi więc usunięcie wpisu;
- osobna lista `LISCIE_BEZ_POKRYCIA` (30 pozycji z powodem) wymienia pola, które w scenariuszach mają zawsze wartość domyślną, zwykle dlatego, że silnik wystawia stałą. Nowe, niewypełnione pole czerwieni test, dopóki ktoś go nie wypełni albo nie opisze. Od poprawki Obrony r1 czerwieni go też wpis nieaktualny (liść dostał wartość albo zniknął).

## Scenariusz (kryterium 2)

Komendami mostu: nowa gra na mapie z generatora („Mały”, ziarno 11), założenie miasta ze spawnem AI, 4 tury, ruchy, marsz wieloturowy, ramki budujące mgłę, w osobnym teście pełny szturm oblężniczy.

Przez publiczne API stanu, bo nie ma na to komendy: drugi fotel ludzki, wojna, start oblężenia, machiny, cuda, ulepszenia i drogi, posterunek, budynki, plan marszu fotela 2, zmiany terenu, złupiona wioska.

Test najpierw sprawdza, że pola są niepuste, a każdy fotel ma heksy nieodkryte, odkryte i widoczne. Wczytanie idzie do innej sesji (inna mapa i ziarno).

Stabilność (kryterium 4): drugi zapis różni się od pierwszego tylko planem marszu fotela 2, a trzeci zapis jest równy drugiemu co do bajtu.

## TESTY

| Bramka | PRZED | PO |
|---|---|---|
| bridge_contract | 34/34 | 34/34 |
| p4_364_fog_save | 6/6 | 6/6 |
| p4_save_load_bridge | 36/36 | 36/36 |
| view_overlays_siege_wonder_save | 6/6 | 6/6 |
| r3d_sejw_stan_3d | nie istniał | 13/13 (7 własnych) |

`cargo clippy --test r3d_sejw_stan_3d -- -D warnings`: czysto. rustfmt nowego pliku: czysto. `git diff --check`: czysto (sprawdzone przed commitem i po `git add`).

Mutacje (kryterium 5), cofane z kopii pliku; wszystkie 12 czerwieni nowy test:

| Mutacja | Co czerwieni |
|---|---|
| M1 zapis bez mgły | `fog.state`, `territory` |
| M2 bez planów marszu | `overlays.pathRoute` |
| M3 bez oblężeń i cudów | `sieges`, `wonders`, `cities[].besieged` |
| M4 bez ulepszeń | `hexState[].roadMask` i `coveringImprovement`, `overlays` |
| M5 bez fortów | `territory`, `fog`, `buildHighlight` |
| M6 bez typów i HP jednostek | `units[]`, `stacks`, `fog` |
| M7 bez budynków | `cities[].wallKind`, `defenseTier` |
| M8 bez rzek, wiosek, złóż | `rivers`, `hexState[].villagePresent`, `zloze` |
| M9 bez stanu wojny | `owners[].relationToViewer`, `mapOutlineKind` |
| M10 bez aktywnego fotela | ramka bez podanego fotela |
| M11 bez heksu startu | krąg startu |
| M12 pole DTO zasilone czymś spoza zapisu (`units[].dimmed`) | `units[].dimmed` |

M12 to próba kryterium 3: nowa wartość, która nie wraca z zapisu, czerwieni test bez zmiany listy.

## Kandydaci (kryterium 6; w tym temacie nienaprawiane)

- **K1 (D6, zapis): ułamki tracą ostatni bit przy wczytaniu.** Miejsce: `rust-port/engine/Cargo.toml`, `serde_json` bez cechy `float_roundtrip`. W próbie 199 999 ułamków źle wróciło 29 649 (ok. 15%). Skutek na ekranie: niewidoczny. Skutek w grze: stan po wczytaniu nie jest identyczny, więc obliczenia na ułamkach (HP, skarbiec, zapasy) mogą się minimalnie rozejść z grą bez wczytania. `view-model` i `renderer` włączają tę cechę tylko w zależnościach testowych.
- **K2 (D6): web przy wczytaniu zdejmuje nieważne oblężenia, port nie.** Web: `validateActiveSieges()`, main.ts:47326 i 18019 (brak oblegającego, brak wojny, brak wojsk przy murach). Port: `from_save_snapshot`, PL:2696. Sprawdzone jednorazową próbą, której nie ma w teście: oblężenie bez jednostek przy murach po wczytaniu nadal jest w `sieges`. Skutek: miasto dalej oznaczone jako oblegane, choć web by to zdjął.
- **K3 (D3): `hexState[].improvementKey` jest zawsze `null`.** Miejsce: `snapshot_map_of`, RF:394. Web ustawia tu ostatnią warstwę ulepszenia (main.ts:16281). To luka ramki, nie zapisu; skutku na ekranie nie mierzono.
- **K4 (D6, na przyszłość): epoka właściciela jest zawsze epoką startu** (`owner_era_facts`), więc nie ma czego zgubić. Web zapisuje ją w `gracze` 37240 i `ownerEraByOwner` 37438. Gdy port dostanie awans epok, zapis musi go nieść; test tego nie wykryje sam, dopóki scenariusz nie zmieni epoki.
- **K5 (do wiadomości): bunt.** Web czyści `cityOrderState` przy wczytaniu (46246), więc ikona buntu znika tam do przeliczenia porządku. Gdy port zacznie wystawiać bunt, trzeba zdecydować, czy to odwzorować.
- **K6 (D6): zapis w trakcie bitwy.** Port odmawia zapisu (`SiegeBattleInProgress`, PL:2637, świadomy dług DL-SLB-1 z `R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1`). Web nie odmawia: 37171, 44013-44017, 37512. Skutek: w porcie gracz dostaje w bitwie błąd zapisu; w webie powstaje zapis mapy bez trwającej bitwy. Wniosek o webie pochodzi z odczytu kodu, nie z uruchomienia gry.

## BLOKADY: brak

## Uwagi

- Równoległe tematy dodające pola DTO (D3-8, D3-25) mogą po scaleniu wymagać dopisania pola w tym teście: pola najwyższego poziomu w `pola_mapy` / `pola_ramki`, niewypełnionego pola w `LISCIE_BEZ_POKRYCIA`. To zamierzone.
- `git merge-tree` ze świeżym wip nie był uruchamiany w tej rundzie; dispatch wymaga go przed Final Control.
- Katalog `.target` tematu usunięty po bramce. Natywnej aplikacji nie uruchamiano.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
