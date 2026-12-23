STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223 (węzeł -b: pozycje D6 nr 4-7, 10-15)
GOAL: sprawdzony stan pozycji 4-7 i 10-15 działu D6 w silniku Rust (baza 5aa0efdb9) względem webu (pin 07d2fbd72), z dowodem plik:linia po obu stronach
ZMIANY/COMMIT: tylko ten plik; bez commita, bez zmian kodu
TESTY: nie uruchamiano (tylko odczyt, cargo wyłączone dispatchem). Wnioski pochodzą z lektury kodu i grepa wywołań
BLOKADY: brak. Do rozstrzygnięcia: poz. 10/11 (sekcja 3) i decyzje z sekcji 5
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

Skróty: `D/` = `rust-port/engine/src/domain/`, `FE/` = `src-tauri/frontend-v2/src/`, `web` = `gra/src/` na pinie.
„Sesja” = ścieżka produkcyjna: komenda mostu → `PlayableGame` (`new`, `found_first_city`, `advance_turn`, zapis/odczyt).

**KOREKTA Obrony r1** (zarzuty Evaluatora 1, 4, 5, 6, 9, 2 w zakresie 10b): dopisano przodkostwo scaleń (§8); koszt budynków AI i limit miast opisano jako bez skutku w grze (§2, §6); ekonomia miast = EKON-A, podtemat 17 (§6); dowód formatu zapisu dla poz. 10/11 (§3); repin `units.json` zamiast „rozstrzygnięte” jako kandydat DECISION_REQUIRED (§5 pkt 3). Ścieżki i linie sprawdzone w kodzie przy korekcie.

## 1. Stan pozycji

| Nr | Temat | Stan | W skrócie |
|---|---|---|---|
| 4 | USTAW-ADV-A | OTWARTE | `victoryMode`, `off` i alias `rivals` nie działają; pace nie trafia do `PlayerState` |
| 5 | USTAW-ADV-B | CZĘŚCIOWO | ruch i koszt jednostek działają; koszt budynków AI i `battleAlwaysManual` nie |
| 6 | USTAW-SZYBKOSC-TRUDNOSC-B | CZĘŚCIOWO | start i AI gotowe; reszta czeka na ekonomię miast i badania człowieka w sesji |
| 7 | USTAW-JAKOSC-B | CZĘŚCIOWO | wartości przeżywają zapis w ciele sesji; brak kluczy top-level; nit komentarza otwarty |
| 10 | SAVE-MIGRACJA-ID-A | CZEKA | brak nowego formatu id; sprzeczne z profilem (sekcja 3) |
| 11 | SAVE-MIGRACJA-ID-B | CZEKA | jak wyżej |
| 12 | DATA-ID-B | OTWARTE | tabela id istnieje, żaden kod silnika jej nie używa |
| 13 | TILE-YIELD-DTO | CZĘŚCIOWO | DTO, most, panel, Moc pola i nazwa miasta gotowe; plony pomijają rzeki i złoża |
| 14 | ASYNC-QUERY-DEFAULT | CZĘŚCIOWO | z lektury kod jest poprawny; brak testu całego łańcucha |
| 15 | I18N-TEKSTY-SILNIK | OTWARTE | infrastruktura Fluent jest, błędy silnika idą jako gotowy tekst |

## 2. Luki z dowodami

### Poz. 4 — USTAW-ADV-A
| Element | Rust | Web | Wniosek |
|---|---|---|---|
| `victoryMode` | `D/playable.rs:2734` stałe `Some(MocIDominacja)`; pole `:85` nieczytane | `main.ts:43479` | wybór gracza jest ignorowany przy każdej turze. Logika trybów gotowa (`D/victory.rs:55,63,278-307`), `VictoryMode` ma serde snake_case; osobnego parsera nie znalazłem |
| `cityStateDifficultyOverride = 'off'` | `D/start_found.rs:62-69` nieznane → `None`; `D/playable.rs:1564` bierze `city_states_count` wprost | `main.ts:44436-44442` (`off` → 0) | kreator oferuje „Wyłączone” (`FE/ui/newGameFlow.ts:1886`), a miasta-państwa i tak powstają |
| alias `rivals` | tylko walidacja, `D/playable.rs:259`; front pomija pole (`FE/main.ts` `createParams`) | `main.ts:44440` | brak skutku z obecnego frontu, bo zawsze wysyła `cityStatesCount`; port aliasu to drobiazg |
| 4 pace → `PlayerState` | `D/playable.rs:1794` ustawia tylko tempo, a funkcję wołają wyłącznie testy | `main.ts:44499-44502` | dziś bez skutku w grze: brak `PlayerState` człowieka w sesji |
| lista `unsupported_features` | `D/playable.rs:214-221`, 6 wpisów | nie dotyczy | nieaktualne `worldType`, `typSwiata`; `speed` i `advanced` częściowo działają, a lista tego nie mówi |

### Poz. 5 — USTAW-ADV-B
| Element | Rust | Web | Wniosek |
|---|---|---|---|
| koszt jednostek | działa: zamiana `D/playable.rs:2167-2173`, zakup AI `D/ai_turn_purchase.rs:219` | `main.ts:7915,42785` | brak luki w istniejących ścieżkach |
| ruch | działa: spawn `D/playable/first_city.rs:260`, rekrutacja AI `D/ai_turn_purchase.rs:494-497,560-563`, oblężenie AI `D/ai_auto_siege.rs:511`; odnowienie kopiuje `movement_max` (`D/playable.rs`, koniec `advance_turn`) | `main.ts:11203,39824` | rozpoznanie z 2026-12-21 jest tu nieaktualne |
| koszt budynków AI | `D/ai_turn_exec.rs:406-408`: `AvailabilityContext::default()`, czyli bez pace, bez markerów cywilizacji i z trudnością Normal | `main.ts:42772-42781` | realna różnica kodu, bez skutku w grze do 17e: kolejki budynków się nie posuwają (`advance_production` bez wołającego w `src`, 10c §2). Kreator domyślnie wysyła `normalny` (`FE/ui/newGameFlow.ts:313`), co w webie daje x2 (`building-cost-tempo.ts`, `KOSZT_BUDYNKOW_PACE`), a w Rust x1 |
| `battleAlwaysManual` | `D/battle_mode.rs:24-65` bez wywołania z sesji; znacznika wersji nikt nie zapisuje (`D/save_load.rs:474`) | `main.ts:33385-33392`, użycia `:33636,34400,37044` | brak; w webie steruje oknem przed bitwą. Czy front portu ma takie okno w żywej sesji: NIE_SPRAWDZONO |

### Poz. 6 — USTAW-SZYBKOSC-TRUDNOSC-B
| Element | Rust | Web | Stan |
|---|---|---|---|
| jednostki startowe, trudność PM | `D/playable/first_city.rs:109-122` i `grant_player_start_units` | `main.ts:11229,44386-44399` | działa |
| relacje startowe z wiarygodnością | `D/playable.rs:1686-1696`, `D/start_diplomacy.rs:80` | `main.ts:12033` | działa |
| wojna, religia, zakup i badania AI | `D/turn_war_inputs.rs:418,733`, `D/ai_turn_purchase.rs:147`, `D/ai_turn_research.rs:527-530` | `main.ts:2753` | działa; tempo też wchodzi do badań AI |
| badania człowieka | brak komendy badań w moście (`bridge.rs:49-183`) | `main.ts:27426` | brak odbiorcy |
| ekonomia miast | `D/turn_economy_wire.rs`, `turn_economy_tick.rs`: brak wywołań z sesji | `main.ts:38360` | brak odbiorcy |
| `_menuCitySupport` | brak w sesji (grep `city_support` w `D/`: 0) | `main.ts:44412,22992,41091` | brak |

### Poz. 7 — USTAW-JAKOSC-B
- Nit jest nadal obecny, dziś w `D/playable.rs:148-151`: opis jakości skleja się z opisem `unsupported_features`.
- Web zapisuje trzy klucze top-level (`main.ts:37473-37475`; typ `game/save.ts:450-454`). `SaveSnapshot` ich nie ma (`D/save_load.rs:140-198`); wartości są w `playable.state.params`.
- Szczegół parytetu: web wpisuje do `mapQuality` wartość `renderQuality` (`main.ts:37473`), nie `mapQuality`.
- Pożytek z kluczy jest mały, bo profil zabrania importu zapisów WEB (sekcja 5, decyzja 2).

### Poz. 12 — DATA-ID-B
- `entity-ids.json` ma tylko parser (`engine/src/data/entity_ids.rs:27`); nagłówek pliku mówi wprost, że silnik jeszcze id nie używa. Grep nie pokazuje odbiorcy w `domain/`.
- Tożsamością pozostają nazwy PL: `D/playable.rs:581` (`type_id`), `:1058` (`researched_techs_by_owner`), `D/start_found.rs:11,14`, `D/ai_turn_exec.rs:162-168`, `view-model/src/units.rs:17-18`.
- Web nie ma slugów: `types/unit.ts:52-57`, `typNazwa` = pole „Jednostka”. To świadome odejście od webu (ECHO F2).
- Ryzyko: `BTreeSet<String>` zmieni kolejność iteracji po zamianie nazw na id.

### Poz. 13 — TILE-YIELD-DTO
| Element | Dowód | Stan |
|---|---|---|
| nazwa miasta | `view-model/src/owners.rs:166-175` | ZROBIONE |
| Moc pola | `bridge.rs:107` i `:1007-1095`, front `FE/controller/fieldPower.ts:104` | ZROBIONE |
| plony kafla | `bridge.rs:117,1104-1114`, front `FE/controller/hexTileYield.ts:140` | kanał gotowy |
| rzeka i złoże w plonach | `D/tile_yield_view.rs:131-140` nie ustawia `river_present` ani `zloze` | LUKA |

Od MAPGEN-D2-A stan sesji ma te dane (`PlayableMap.features`) i renderer je czyta (`D/render_frame.rs:394-440`). Web liczy rzekę i złoże (`ui/hexContextTooltip.ts:262-271,286`). Skutek: przy rzece mapa rysuje rzekę, a panel pomija jej plon.
Drugie ograniczenie: `PlayableTerrain` ma 4 tereny (`D/playable.rs:279`), więc plony gór, pustyni itd. są przybliżone (D4 poz. 7).

### Poz. 14 — ASYNC-QUERY-DEFAULT
- Web ustawia domyślny udział lądu od razu (`ui/newGameFlow.ts:474-478`).
- Port zeruje flagę (`FE/ui/newGameFlow.ts:522-525`), woła `render()` (`:1791-1796`), a po odpowiedzi silnika `syncAdvLandFromWorldType()` (`:2535`).
- Silnik: `D/playable_map_gen.rs:113-138`; wartość równa domyślnej dla typu → `None` → ten sam domyślny udział.
- Z lektury wynik jest zgodny z `main.ts:44959`. Dla Ziemi domyślne 0,21 zamiast 0,20 nie zmienia progów w `generator.ts:186-187`, a kroki udziału lądu ją pomijają (`:326,381,446`).
- Istniejące testy silnika: `tests/playable_mapgen_d1b.rs:171,229`. Brakuje testu „zmiana typu w kreatorze → parametry → mapa”; harness trzyma 2 wpisy `ASYNC_QUERY_DEFAULT` jako niepotwierdzone (`tools/dom-harness/expected-newgame-diffs.json:21,44,53`).
- Bieg natywny: NIE_SPRAWDZONO.

### Poz. 15 — I18N-TEKSTY-SILNIK
- `BridgeError` ma `code` + `message` bez klucza i argumentów (`bridge.rs:821-835`); typowany jest tylko błąd bitwy oblężniczej (`siegeBattle`).
- Teksty mieszają języki: angielskie i polskie w `Display` dla `PlayableError` (`D/playable.rs:1386-1443`), powody w `D/playable/first_city.rs:49-52`, marsz w `D/playable_movement.rs:394-405`, statusy w `D/playable.rs:1700-1710,1851,2260,2397`.
- Front pokazuje je bez tłumaczenia: `FE/controller/localizedError.ts:7` („Errors of the engine or the bridge have no key”), `FE/main.ts:69`.
- Web ma teksty PL na stałe (np. `main.ts:16480`), więc PL musi zostać dosłownie.
- `BridgeError::{engine_rejected,invalid_request,internal}` występuje w 78 liniach `bridge.rs`. Liczba tekstów faktycznie widocznych dla gracza: NIE_SPRAWDZONO.

## 3. Pozycje 10/11 a profil Rust/Tauri

- Profil (`docs/decyzje/R-PROC-AUTOBOT-RUST-TAURI.md:69`, commit z 2026-12-05): „Przed komercyjnym wydaniem nie rozważaj kompatybilności ani migracji starych save'ów, nie importuj zapisów WEB. Testuj zapis i odczyt tej samej wersji”.
- ECHO F2 właściciela (2026-12-21, REJESTR-RUST.md na `claude/rust-sivvrn`): „NOWE `id` slug w danych + migracja sejwu (osobny temat…)”.
- Ocena: treść pozycji 10/11 jest sprzeczna z profilem, ale późniejsza decyzja właściciela wymienia migrację wprost. Tego konfliktu nie rozstrzyga węzeł; potrzebna decyzja właściciela.
- Dowód formatu zapisu (zarzut 9, poprawka): Rust zapisuje wersję 2 (`rust-port/engine/src/domain/save_load.rs:86`, `CURRENT_SNAPSHOT_VERSION`; wersja 1 tylko jako granica migracji, `:89`) z nazwami PL w stanie (`rust-port/engine/src/domain/playable.rs:581`, `type_id`). Web zapisuje wersję 3 (`gra/src/game/save.ts:116`, `SAVE_VERSION`) i odrzuca wersję < 3 (`save.ts:119-128`). Żadna ze stron nie ma formatu z ID slug, więc „migracja ID” nie ma tu celu: 10 i 11 zostają CZEKA, zob. decyzja D8 w `13-plan-zbiorczy.md`.
- Kolejność: najpierw 12. Dopóki silnik zapisuje nazwy PL, nie ma formatu docelowego, na który można migrować.
- Rekomendacja: wstrzymać 10 i 11 do wydania. W poz. 12 podnieść wersję zapisu, czytelnie odrzucać starszą i dodać test zapisu i odczytu tej samej wersji. Migracja wróci, gdy po premierze zmieni się format.

## 4. Proponowany podział

Rozmiary to szacunek z lektury: S do ok. 150 linii, M ok. 150-500, L powyżej (z testami).

| Kol. | Temat | Pliki | Rozm. | Zależności |
|---|---|---|---|---|
| 1 | ADV-A1: `victoryMode` do `VictoryTurnInput` | `playable.rs`, `victory.rs`, test | S | brak |
| 2 | ADV-A2: `off` → 0 PM, alias `rivals` | `playable.rs` (`new_with_entropy`), test | S | D4 poz. 10 (te same liczniki w generatorze) |
| 3 | ADV-B1: koszt budynków AI (pace, markery, trudność) | `ai_turn_exec.rs`, test z wektorem web | S | uzgodnić z TURA-AI-D (ten sam plik) |
| 4 | TILE-YIELD-C: rzeka i złoże w plonach | `tile_yield_view.rs`, `tests/tile_yield_view.rs` | S | pokrywa się z D4 poz. 8: jeden właściciel |
| 5 | JAKOSC-B1 + porządek listy `unsupported` | `playable.rs`, `tests/{playable_slice,bridge_contract,ustaw_jakosc_a_save}.rs` | S | po 1 i 2 |
| 6 | ASYNC-TEST: 4 typy świata przez kreator i silnik | test silnika, test frontu | S | wpisy harnessu: D5 |
| 7 | DATA-ID-B1: `UnitTypeId`/`TechId`/`CivId` i odwzorowanie | `data/entity_ids.rs`, nowy moduł domeny | M | brak |
| 8 | DATA-ID-B2: technologie; B3: jednostki; B4: cywilizacje | m.in. `player.rs`, `playable.rs`, `ai_turn_*.rs`, `diplomacy.rs`, tłumaczenie nazw w testach | L (3 części) | po 7; nie równolegle z TURA-AI-D |
| 9 | DATA-ID-B5: id w DTO i rendererze | `view-model`, `renderer/.../routing.rs`, front | M | D3 |
| 10 | I18N-SILNIK-A: klucz + argumenty w `BridgeError` i komendach sesji | `bridge.rs`, `playable.rs`, `first_city.rs`, `playable_movement.rs`, `localizedError.ts`, `locales/*` | M | D5 (locales); błędy bez nazw encji nie czekają na 8 |
| 11 | I18N-SILNIK-B: nazwy encji z danych | dane, front, `locales/*` | L | po 8, D5 |
| 12 | ADV-B2: `battleAlwaysManual` ze znacznikiem wersji | `battle_mode.rs`, `playable.rs`, front | M | po ustaleniu okna przed bitwą |
| 13 | SZYBKOSC/TRUDNOSC-B: reszta | wejścia ekonomii i badań człowieka | nie szacuję | wymaga osobnego tematu: ekonomia miast w sesji |

Tematy 1, 2, 5, 8 i 10 dotykają `playable.rs`, więc powinny iść po kolei.

## 5. Kandydaci do decyzji właściciela
1. Poz. 10/11: wstrzymać migrację do wydania (rekomendacja, zgodnie z profilem) czy robić ją teraz (ECHO F2)?
2. Poz. 7: czy klucze top-level zapisu mają sens przy zakazie importu zapisów WEB? Rekomendacja: zamknąć jako NIE DOTYCZY i poprawić tylko komentarz. Adnotacja „ECHO Q46” sugeruje wcześniejszą decyzję, której treści nie znalazłem.
3. Poz. 12 i repin `units.json` (zarzut 2, poprawka). Opis pozycji mówi „tylko w entity-ids.json”, a ECHO G3 (wg raportów: „wektory webowe bez regeneracji”) nie daje się tu zweryfikować: gałąź `claude/rust-sivvrn` nie istnieje lokalnie, więc nie wiadomo, czy G3 obejmuje repin. Skutek jest sprawdzony: `rust-port/engine/tests/p6_1d_civ_bonuses.rs:161` porównuje `dataFnv.units` z `tests/p6_1d_vectors/web-vectors.json` (wartość `5049afb95122976d`, czyli bieżący `units.json` Rust). Pin ma `642eb20f6bd9e320` (FNV-1a 64 policzony w tej rundzie). Repin zmienia hash, więc trzeba albo regenerować wektor, albo osłabić test. Rekomendacja: DECISION_REQUIRED D6 w `13-plan-zbiorczy.md`, nie „rozstrzygnięte”.

## 6. Znaleziska spoza przydziału
| Znalezisko | Rust | Web | Dla kogo |
|---|---|---|---|
| AI zakłada miasta bez limitu na epokę i bez sprawdzenia `cityLimitBase` | `D/ai_turn_exec.rs:548-600` | `game/cities.ts:1315-1328`, `main.ts:42569` | D6 (TURA-AI). Bez skutku w grze przed 17d/17e: AI zakłada miasto tylko ze źródłem o ludności ≥ 3 (`D/ai_turn_exec.rs:263`), miasta startują z 1 (`D/playable.rs:461`), a ludność nie rośnie (10c §2). Pomiar Evaluatora r1: po 40 turach nadal 35 miast (`11-evaluator-r1.md` §3, nie powtórzone w Obronie) |
| `villageRewardsEnabled=false`, trudność i liczniki nie trafiają do generatora: wioski powstają mimo wyłączenia | `D/playable_map_gen.rs:156-165`, odbiorca `mapgen/generate.rs:1005-1030` | `main.ts:44960-44963`, `generator.ts:678-681` | D4 poz. 6 i 10 |
| Ekonomia miast nie działa w turze sesji | `D/playable.rs` `advance_turn`: faza Economy = tylko oblężenia | `main.ts:38360` | D6. Nie ma jej osobnej pozycji w liście D6 (`dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:116-135`, poz. 1-19). Ujednolicenie (zarzut 4): EKON-A to podtemat pozycji 17 (jak 10c §5, 17c-17d); pytanie zakresu D7 w `13-plan-zbiorczy.md`. Blokuje 5, 6, 17 i 18 |
| Trzy ustawienia kreatora nie są wysyłane do silnika; front oznacza je jako nieobsługiwane | `FE/main.ts` `createParams`, `FE/ui/newGameFlow.ts:1810-1818` | `main.ts:10105,10113,10121` | D6 |

## 7. Numery pytań
| Numer | Ustalenie |
|---|---|
| Q64 | ZNALEZIONE: TILE-YIELD-DTO (`runs/R-CLAUDE-DTO-NAZWY-PLONY-ROZPOZNANIE-20261221/raport-10-operator-r1.md:4,48`) |
| G3 | ZNALEZIONE: wektory webowe bez regeneracji, tłumaczenie nazwa PL→id w testach (ECHO G, REJESTR-RUST.md na `claude/rust-sivvrn`; skutek w `runs/R-CLAUDE-DATA-ID-A-20261221/raport-10-operator-r1.md:8`) |
| Q46 | CZĘŚCIOWO: jedna wzmianka „klucze top-level sejwu jak web” (`runs/R-CLAUDE-I18N-ROZPOZNANIE-20261221/raport-10-operator-r1.md:106`); treści pytania i odpowiedzi brak |
| Q76 | CZĘŚCIOWO: wzmianka „Q74/Q76, nazwy w Fluent” (`runs/R-CLAUDE-DATA-ID-ROZPOZNANIE-20261221/raport-10-operator-r1.md:73`) |
| Q9, Q9-B, Q18, Q41 | NIEZNALEZIONE w `runs/`; w tym znaczeniu występują tylko w `workflow/ZADANIA-DZIALOW.md:120-122,130`. Inne „Q9”/„Q18” w repo dotyczą innych tematów |

## 8. Scalenie tematów historycznych

**Zarzut 1 (K2), sprawdzone `git merge-base --is-ancestor <SHA> 5aa0efdb9` i względem HEAD 63c0eff2: wszystkie TAK**
- SESJA-AI: ROZPOZNANIE `65d73863`, A `060f3412`, B `31fe0488`, B2-A `566852b1`, B2-B `4962e513`, C-ROZPOZNANIE `11de8fae`, C-A `c8e15b61`.
- TURA-AI: ROZPOZNANIE `fd760eb4`, A `d9776506`, B `5b2b3a4c`, C `87a43c3c`, D-A `361a5f38`, D-B `7be8cc78`, D-B2 `fc0e1558`, D-B3 `4540a9b8`.
- Kryterium K2 (korekta r2, jedno dla wszystkich tematów, także ROZPOZNANIE): temat historyczny jest scalony, gdy jego commit (merge `Merge R-…` albo zwykły commit na tej samej linii) jest przodkiem bazy `5aa0efdb9` i leży w historii `origin/rust-port-wip/civ3-claude-20261220`. Sprawdzenie: `git merge-base --is-ancestor <SHA> 5aa0efdb9`, także względem HEAD worktree (c4f14098). Sam plik raportu bez takiego commita nie wystarcza. Dla tematów ROZPOZNANIE zakres scalenia to wyłącznie raport rozpoznania, bez kodu.
- ROZPOZNANIE, wszystkie cztery TAK (przodkowie bazy, sprawdzone): DATA-ID-ROZPOZNANIE `c638e4f9` (zwykły commit, rodzic `5c254f43`, 3 pliki raportów, 103 linie); I18N-ROZPOZNANIE `925e0f12` (zwykły commit, rodzic `4f7975c4`, 3 pliki raportów, 258 linii); SESJA-AI-ROZPOZNANIE `65d73863` (merge `Merge R-CLAUDE-SESJA-AI-ROZPOZNANIE-20261220`, rodzice `3f8080c2`, `395c5840`, wnosi `10-rozpoznanie.md`, 104 linie); TURA-AI-ROZPOZNANIE `fd760eb4` (merge `Merge R-CLAUDE-TURA-AI-ROZPOZNANIE-20261220`, rodzice `217ef547`, `d80f3b19`, wnosi `10-rozpoznanie.md`, 84 linie).
- Wcześniejsze scalenia z listy poniżej (TILE-YIELD, FIELD-POWER, I18N, USTAW, DATA-ID-A, SESJA-MAPA-A, HARNESS-NEWGAME) są w tej rundzie też TAK.
- Sześć pinów 23dd158e9, 91dc998a, 4bbef081d, 16c0509f6, 638e90bea i edb8fb56 nie istnieje w płytkim klonie: NIE_SPRAWDZONO.
Sprawdzone `git merge-base --is-ancestor <SHA> 5aa0efdb9`, wszystkie są przodkami:
- USTAW: SZYBKOSC-A `132ca925`, TRUDNOSC-A `48de6308`, JAKOSC-A `1af18868`, ADV-ROZPOZNANIE `a93d8a45`
- HARNESS-NEWGAME: A `4839812b`, B `cb1426b0`
- DATA-ID-A `7ce1b64d`; SESJA-MAPA-A `e46f50e4`
- TILE-YIELD: DTO-A `7ccc8f8a`, A2 `4db37794`, B `47165728`
- FIELD-POWER: A1 `2ad2c2f0`, B `cfc2a4d5`, C `ab8ae763`
- I18N: INFRA-A `db390be4`, INFRA-B `37aa83b8`, JEZYK-A `7508b518`, WYBOR-JEZYKA-A `b5440b9f`, TEKSTY-UI-A `864c5545`, TEKSTY-UI-B z poprawką `ee1dc7b0`, CI-I18N-TEST `d831702e`

## 9. NIE_SPRAWDZONO
- Żaden test ani bieg aplikacji; skutki w grze wynikają z lektury kodu.
- Okno przed bitwą w żywej sesji frontu; kompletność tekstów silnika widocznych dla gracza.
- Czy generator klastrów przyjmuje 0 miast-państw bez zmian (potrzebne w ADV-A2).
- Pełna lista miejsc użycia nazw PL w silniku (rozmiar DATA-ID-B jest szacunkiem).
- Treść list pytań Q poza `runs/`, `docs/`, `dyspozycje/` tej gałęzi i REJESTR-RUST.md.
