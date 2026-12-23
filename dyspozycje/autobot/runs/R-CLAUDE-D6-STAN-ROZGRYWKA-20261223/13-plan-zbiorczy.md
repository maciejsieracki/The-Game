# 13 — Plan zbiorczy dla działu D6 (po Obronie r1)

TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223 · kod: baza `5aa0efdb9`, HEAD worktree przed korektą r3 `79ce4b10` · pin web: `07d2fbd72`
Źródła: 10a, 10b, 10c (po korekcie Obrony r1), 11 (Evaluator r1), 12 (Obrona r1).
Ten plik jest jedynym źródłem kolejności i listy decyzji. W sprzeczności z 10a–10c wygrywa ten plik.
Plik nie zmienia kodu. Pozycje „ZROBIONE” nie są potwierdzone uruchomieniem; testów nie uruchamiano (temat tylko do odczytu).
Korekta r2 (zarzuty Evaluatora 2, 6, 10 i 11): zastrzeżenie G3 z pełną listą tematów (§3, §5); wiersz 4 §2a rozdzielony, limit miast AI jako 13a (§2b); VIS-1 zdefiniowane w §3 bez DEC; kryterium K2 jedno dla czterech ROZPOZNANIE (10b §8, 12 pkt 1).
Korekta r3 (zarzuty Evaluatora 12–14): (a) każdy wiersz §1 ma plik:linia po obu stronach; (b) VIS-1 cytuje `currentVisible()` i `current_visible` (§3, wiersz 9); (c) zakres G3 to pytanie DEC-10, a tematy 16a, 16b, 17a, 17b i 19g są zablokowane do odpowiedzi właściciela (§2b, §2c, §3, §5).
Korekta r3b (zarzuty 9 i 10 z oceny rundy 2): wiersze 10 i 11 §1 mają plik:linia po obu stronach (§6 podaje odczyt); legenda „D6” w wierszu 10 rozstrzyga kolizję z DEC-6. Korekta r3c (zarzuty 1–3 oceny rundy 3): legenda w wierszu 10 podaje pełną listę odstępstw zamiast czterech odwołań „D6”; VIS-1 cytuje `currentVisible()` w `main.ts:13478`; 10a:67 bez DEC-7. Korekta r5 (zarzuty 16–17): pełna lista producentów w 10a §3 pkt 6, oszacowanie wiersza 9 §2a (M) i zakres `currentVisible()` `main.ts:13007-13040` (§3 VIS-1, §6).
Oznaczenia (zarzut 10): `DEC-n` = decyzja właściciela z §3; „dział Dn” = dział z `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` (D1 renderer, D2 okno, D3 silnik-DTO, D4 mapgen, D5 CI-narzędzia-i18n, D6 rozgrywka). W tym pliku goły zapis „Dn” nie oznacza działu ani decyzji. Reguła odczytu „Dn” w 10a–10c i 12 (korekta r3c, zarzut 1): gołe „Dn” oznacza dział Dn, chyba że miejsce jest na liście odstępstw poniżej; wtedy „Dn” oznacza DEC-n z §3. Lista odstępstw (plik:linia → odczyt): DEC-2: `10a-operator-r1.md:131`, `10c-operator-r1.md:215` (D2 = P1); `10c-operator-r1.md:11` (D2 = DEC-2, D3 w tym miejscu = dział D3 jak w `:177`). DEC-7 (zakres EKON-A): `10a-operator-r1.md:73`, `10b-operator-r1.md:140`, `10c-operator-r1.md:133`, `12-obrona-r1.md:13`, `:33`. DEC-8: `10b-operator-r1.md:104`, `12-obrona-r1.md:18`. DEC-1 do DEC-9 (opis zestawu decyzji): `12-obrona-r1.md:24`, `:34`. DEC-10 (zakres ECHO G3, dawniej zapisywany jako „D6”): `10b-operator-r1.md:133`, `10c-operator-r1.md:11`, `:111`, `:130`, `:207`, `12-obrona-r1.md:11`, `:32`. DEC-6 nie istnieje (usunięta, §3). Usunięte odstępstwo: `10a-operator-r1.md:67` („D7 w 13”) zastąpione przez „VIS-1 (§3, bez DEC)”. Pozostałe „Dn” w 10a–10c i 12 są działami, np. `10b-operator-r1.md:115`, `:117` (D4), `:119`, `:123`, `:124` (D5), `:122` (D3), `10c-operator-r1.md:177` (D3), `:221` (D5), `:223` (D6, D3). `MAPGEN-D2-A` (`10b-operator-r1.md:81`) to nazwa tematu, nie oznaczenie działu.
Ścieżki w tabelach: Rust bez prefiksu są względne do `rust-port/engine/src/domain/`; `data/*.rs` to `src/data/*.rs`, `data/*.json` to `data/*.json` (zarzut 15: pliki JSON leżą w `rust-port/engine/data/`, nie w `src/data/`), `tests/…` to `rust-port/engine/tests/…`, `bridge.rs` to `src/bridge.rs` (wszystkie względem `rust-port/engine/`). Web bez prefiksu jest względny do `gra/src/` na pinie `07d2fbd72`.

## 1. Stan pozycji 2–20

| Nr | Temat | Stan | Luka (skrót) | Dowód Rust | Dowód web (pin) |
|---|---|---|---|---|---|
| 2 | TURA-AI-D-B3 | ZROBIONE (w swoim zakresie) | reszta przeszła do B4 (poz. 3) | `ai_auto_siege.rs:603` (`scan_auto_sieges_after_ai_turn`), wołane z `ai_turn_exec.rs:748`; scalenie `4540a9b8`: przodek bazy TAK | `main.ts:36730` (`executeSilentSiegeStorm`), `main.ts:35986` (`maybeResolveRegularWarOnCityCapture`) |
| 3 | TURA-AI-D-RESZTA | CZĘŚCIOWO | hamulec wojny nie ustawia relacji `War` (C5); złoto i Nauka z miast = 0 (EKON-A); brak `decideAIDiplomacy` | `ai_diplomacy_turn.rs:254`; `ai_turn_research.rs:414` | `main.ts:11650`, `:11705`, `:11713` |
| 4 | USTAW-ADV-A | OTWARTE | `victoryMode` ignorowany; `off` nie działa; pace nie trafia do gracza | `playable.rs:2734` (stała) | `main.ts:43479` |
| 5 | USTAW-ADV-B | CZĘŚCIOWO | ruch i koszt jednostek działają; koszt budynków AI bez tempa (bez skutku do 17e); `battleAlwaysManual` nie wpięte | `ai_turn_exec.rs:406-408` | `main.ts:42772-42781` |
| 6 | USTAW-SZYBKOSC-TRUDNOSC-B | CZĘŚCIOWO | start i AI gotowe; badania człowieka i ekonomia miast brak | `playable.rs:2314` (faza Economy = tylko oblężenie) | `main.ts:38356` |
| 7 | USTAW-JAKOSC-B | CZĘŚCIOWO | brak kluczy top-level zapisu; nit komentarza | `playable.rs:148-151` (nit w opisie jakości); `save_load.rs:140-198` (`SaveSnapshot`, bez kluczy web) | `main.ts:37473-37475` (klucze zapisu), `game/save.ts:450-454` (typy) |
| 8 | OBOZY-BARBARZYNCOW | OTWARTE | czyste funkcje bez wywołań; brak stanu obozów, sejwu i fazy | `playable.rs:2269` (`advance_turn`, brak gałęzi Barbarians); `barbarians.rs:424`, `:523`, `:601` (`spawn_camps_with_cleared`, `tick_camps`, `destroy_camp_at`), bez wywołań z sesji | `main.ts:43066-43427` (kolejność fazy barbarzyńców), `main.ts:32013` (zniszczenie obozu), `game/barbarians.ts:677` (`barbariansActive`) |
| 9 | BARBARZYNCY-JEDNOSTKI | OTWARTE | `owner_id: PlayerId`, barbarzyńca się nie mieści | `playable.rs:476` (`owner_id: PlayerId`); `ids.rs:60` (`OwnerRef::Barbarian`, nieużywany w stanie jednostek) | `game/barbarians.ts:51` (`BARBARIAN_OWNER_ID = -1`) |
| 10 | SAVE-MIGRACJA-ID-A | CZEKA | brak celu migracji: format Rust v2, web v3; profil zakazuje importu zapisów WEB | `save_load.rs:86` (`CURRENT_SNAPSHOT_VERSION = 2`) | `game/save.ts:116` (`SAVE_VERSION = 3`), `:119-128` (opis `IncompatibleSaveFormatError`), `:705-706` (`if (ver < 3) throw`) |
| 11 | SAVE-MIGRACJA-ID-B | CZEKA | migracja id w sejwach bez celu, jak w 10 (DEC-8) | `save_load.rs:86` (`CURRENT_SNAPSHOT_VERSION = 2`), `:89` (`LEGACY_SNAPSHOT_VERSION = 1`) | `game/save.ts:116` (`SAVE_VERSION = 3`), `:119-128` (opis `IncompatibleSaveFormatError`), `:705-706` (`if (ver < 3) throw`) |
| 12 | DATA-ID-B | OTWARTE | tabela id istnieje, silnik jej nie używa; nazwy PL w stanie | `data/entity_ids.rs:27`; `playable.rs:581` (`type_id`) | `types/unit.ts:52-57` (typ jednostki, `typNazwa`) |
| 13 | TILE-YIELD-DTO | CZĘŚCIOWO | DTO, most i panel gotowe; rzeka i złoże nie wchodzą do plonów | `tile_yield_view.rs:131-140`; `:151`, `:154` (`ma_rzeke: false`, `zloze: None`), `:170` (`river_present` tylko czytany) | `ui/hexContextTooltip.ts:262-271` (`fullTileYield`, rzeka i złoże) |
| 14 | ASYNC-QUERY-DEFAULT | CZĘŚCIOWO | kod zgodny z lekturą; brak testu łańcucha kreator → parametry → mapa | `playable_map_gen.rs:113-138` (`session_gen_opts`); `tests/playable_mapgen_d1b.rs:171,229` (testy istniejące) | `ui/newGameFlow.ts:474-478` (`resetAdvLandOnWorldTypeChange`), `main.ts:44959` (`landFraction`), `map/generator.ts:186-187` (progi od udziału lądu) |
| 15 | I18N-TEKSTY-SILNIK | OTWARTE | błędy silnika jako gotowy tekst, PL i EN mieszane | `bridge.rs:821-835` (`BridgeError`, bez klucza i argumentów); `playable.rs:1386-1443` (`Display` dla `PlayableError`, EN i PL) | `main.ts:16480` (PL na stałe w tekście) |
| 16 | WALKA | CZĘŚCIOWO | formuły z pinu; dane jednostek i kontr starsze; atak AI na człowieka odłożony; D-ZMA-7 | `ai_turn_attack.rs:492`; `city_capture_apply.rs:1528`; `ai_auto_siege.rs:17` | `main.ts:35986` |
| 17 | PRODUKCJA/WZROST | CZĘŚCIOWO (w grze praktycznie OTWARTE) | ekonomia, produkcja i wzrost nie są wołane z tury | `production_queue.rs:394`; `turn_economy_wire.rs:234` (bez wołających w `src`) | `main.ts:38356`, `:39765` |
| 18 | NAUKA | CZĘŚCIOWO | koszty zgodne z pinem (10c §5); AI bada z premii trudności; gracz nie bada w turze | `ai_turn_research.rs:414` (dochód miast = 0.0), `:523` (`run_ai_research_selection`); `bridge.rs:49-183` (enum komend mostu, zero trafień na badania) | `main.ts:38975-38990` (pula Nauki AI z miast), `main.ts:34917-34970` (`runAiResearchForOwner`), `main.ts:39013` (badania gracza) |
| 19 | DYPLOMACJA AI | CZĘŚCIOWO | hamulec działa, relacja nie zmienia się na War; brak `decideAIDiplomacy`; `DeclareWar` odrzucany | `ai_diplomacy_turn.rs:254`; `bridge.rs:1661`; `war_turn_forced.rs:231`; `war_turn_declare.rs:110` | `main.ts:11705-11713`; `game/ai.ts:6818` |
| 20 | SYMULACJA 100 TUR | OTWARTE | brak testu 100 tur i statystyk; bez 17 i 19 świat stoi | `tests/p6_wire_war_pipeline.rs:291` (3 tury), `tests/p6_tura_ai_db3.rs:808` (6 ticków oblężenia), `tests/p6_tura_ai_d.rs:115` (70 kroków nauki), `playable.rs:1652` (sesja zawsze z człowiekiem), `turn_war_inputs.rs:830` (`human_ids.is_empty()`), `ai_turn_attack.rs:243` (los bitwy), `playable_map_gen.rs:590` (ziarno 0 → czas) | `main.ts:39827` (`Math.random` w id jednostek), `game/auto-battle-power.ts:155` (`Math.random`) |

## 2. Jedna kolejność (bez duplikatów)

Odsyłacze: „10a B4-x” = `10a §3`; „10b kol.” = `10b §4`; „10c x” = `10c §5`. Każdy temat ma jeden ID w tej tabeli.

### 2a. Małe, niezależne (po kolei; różne pliki mogą iść równolegle)

| Lp | ID | Temat | Rozmiar | Zależności | Poz. |
|---|---|---|---|---|---|
| 1 | ADV-A1 | `victoryMode` do `VictoryTurnInput` (10b kol. 1) | S | — | 4 |
| 2 | 20a | Sym. 100 tur, kilka ziaren, bez paniki, dwa przebiegi (10c 20a) | S | — | 20 |
| 3 | 18a | Test tabelaryczny kosztów i drzewa nauki na pinie (10c 18a) | S | — | 18 |
| 4 | B4-B-SIEGE | `end_map_siege` czyści blokady jak web (10a B4-B, §3 wiersz 2) | S | — | 3, 16 |
| 5 | ADV-A2 | `off` → 0 miast-państw; alias `rivals` (10b kol. 2) | S | dział D4 (liczniki generatora) | 4 |
| 6 | TILE-YIELD-C | rzeka i złoże w plonach (10b kol. 4) | S | dział D4 (poz. 8) | 13 |
| 7 | JAKOSC-B1 | klucze zapisu i porządek listy `unsupported` (10b kol. 5) | S | 1, 5 | 7 |
| 8 | ASYNC-TEST | 4 typy świata przez kreator i silnik (10b kol. 6) | S | dział D5 (harness) | 14 |
| 9 | B4-E | producent OBU kluczy kontaktu (10a §3 pkt 6, Z5: 17 wywołań odkrycia i 11 kontaktu w web), z wpięciem zasięgu widzenia gracza. Korekta r5 (zarzut 16): rozmiar M, więc wiersz nie należy do „małych” w tej tabeli; orkiestrator przenosi go do §2b bez zmiany Lp 9 | M (250–400), orientacyjnie | VIS-1 (w zakresie tego tematu; bez DEC, §3) | 19 |
| 10 | 16e | premie struktur, łupy, odwrót, weteran (10c 16e) | M | — | 16 |
| 11 | 20b | statystyki na turę (10c 20b) | S | — | 20 |

### 2b. Duże, zależne (sekwencja)

| Lp | ID | Temat | Rozmiar | Zależności | Poz. |
|---|---|---|---|---|---|
| 12 | EKON-A | ekonomia miast w fazie Economy i sejw (10c 17c–17d; 10a Z1) | L | DEC-7 | 17, 3, 6, 18, 20 |
| 13 | 17e | kolejki i wzrost w fazie Production (10c 17e) | M | 12 | 17 |
| 13a | B4-B-LIMIT | limit miast AI (10a B4-B, §3 wiersz 2): bez skutku w grze przed wzrostem ludności (17d) i kolejkami (17e) | S | 12, 13 | 3 |
| 14 | 18b | nauka z miast do puli AI (10c 18b) | S | 12 | 18 |
| 15 | ADV-B1 | koszt budynków AI z tempem i markerami (10b kol. 3) | S | 13 (efekt); nie równolegle z TURA-AI-D i B4-H (ten sam plik `ai_turn_exec.rs`) | 5 |
| 16 | B4-A (=19a) | skutki wojny z hamulca: relacja `War`, zerwanie umów, sojusze (10a kol. 1) | M (200–350) | — | 19, 3 |
| 17 | 19b | `DeclareWar` przez `declare_war_by_player` (10c 19b) | S/M | 16 | 19 |
| 18 | B4-C (=16c) | zdobycie AI–AI i auto-pokój, D-ZMA-7 (10a kol. 3) | M (200–300) | 16 | 16 |
| 19 | B4-D (=16d) | szturm AI na obronione miasto, `StormDeferred` (10a kol. 4) | M/L (250–400) | 16; dla AI–AI także 18 | 16 |
| 20 | B4-F (=19c) | `forcedWar` w turze (10a kol. 6) | M (250–400) | 16, 9 | 19 |
| 21 | B4-G (=19d–19f) | `decideAIDiplomacy`: pokój i wojna; trybut, sojusz, handel; oferty dla gracza (10a kol. 7) | L (800+), w 2–3 częściach | 16, 9, 17, DEC-3 | 19 |
| 22 | B4-I | all-in na stolicę i kampania wodza (10a kol. 9) | M | 16 | 19, 16 |
| 23 | B4-H | `decideDefensiveCopyTurn` (10a kol. 8) | L (400–600) | 12, 13 | 19 |
| 24 | 19g | test oceny propozycji na pinie (10c 19g) | M | CZEKA na DEC-10 (zakres G3: regeneracja wektorów) | 19 |
| 25 | DATA-ID-B1–B4 | `UnitTypeId`, `TechId`, `CivId`; technologie, jednostki, cywilizacje (10b kol. 7–8) | M; L (3 części) | ECHO G3: warstwa tłumacząca w harnessie (bez DEC) | 12 |
| 26 | DATA-ID-B5 | id w DTO i rendererze (10b kol. 9) | M | 25; dział D3 (osobna zgoda) | 12 |
| 27 | SAVE-ID | migracja id w sejwach (10 i 11) | — | DEC-8; 25 | 10, 11 |
| 28 | I18N-A | klucz i argumenty w `BridgeError` (10b kol. 10) | M | dział D5 | 15 |
| 29 | I18N-B | nazwy encji z danych (10b kol. 11) | L | 25, dział D5 | 15 |
| 30 | OBOZY-A | stan obozów, heksów, sejw, skala, spawn (10a kol. 2) | M/L (300–450) | — | 8 |
| 31 | OBOZY-B | zniszczenie obozu przy ruchu gracza i AI (10a kol. 3) | S/M (80–150) | 30 | 8 |
| 32 | BARB-A | właściciel barbarzyński w stanie (10a kol. 1) | L | DEC-1 | 9 |
| 33 | BARB-B | tick obozów tworzy jednostki i garnizony (10a kol. 4) | M | 30, 32 | 9 |
| 34 | BARB-C | decyzje lądowe i wykonawca (10a kol. 5) | L (500–700) | 33, DEC-2 | 9 |
| 35 | BARB-D | Ludy Morza (10a kol. 6) | M/L | 34 | 9 |
| 36 | 17f | deficyt złota, utrzymanie, głód armii (10c 17f) | M | 12 | 17 |
| 37 | 17g | administrator miasta (10c 17g) | M | 12 | 17 |
| 38 | 17h | komendy mostu: kolejka, wykup, podział pracy (10c 17h) | M | 13 | 17 |
| 39 | 18c | badania gracza w turze i sejwie (10c 18c) | M | 12 | 18 |
| 40 | 18d | epoka właściciela z badań (10c 18d) | M | 14 | 18 |
| 41 | 18e | komendy mostu: wybór i kolejka badań (10c 18e) | S/M | 39 | 18 |
| 42 | 16f | atak AI na człowieka (10c 16f) | L | DEC-2, 16e | 16 |
| 43 | ADV-B2 | `battleAlwaysManual` ze znacznikiem wersji (10b kol. 12) | M | okno przed bitwą: NIE_SPRAWDZONO | 5 |
| 44 | SZYBKOSC-B | reszta: badania człowieka i ekonomia (10b kol. 13) | nieszacowane | 12, 39 | 6 |
| 45 | 20c | tryb bez człowieka (10c 20c) | M | DEC-4 | 20 |
| 46 | 20d | progi sensowności po 17, 18, 19 (10c 20d) | S | 12, 16, 21 | 20 |

### 2c. Dane (repin do pinu i regeneracja wektorów; CZEKA na DEC-10, zakres G3)

| ID | Temat | Rozmiar | Zależności |
|---|---|---|---|
| 16a | Repin `units.json`, `counters.json`, `combat-params.json` (10c 16a); test `tests/p6_1d_civ_bonuses.rs:161` (hash `dataFnv.units`) odnawiany w tym temacie | M | DEC-10 (G3) |
| 16b | Test tabelaryczny jednostka × jednostka (10c 16b) | M | 16a; DEC-10 (G3) |
| 17a | Repin `econ-params.json` i `terrain-improvements.json` oraz parser `ai_rush_*` (10c 17a) | S/M | DEC-10 (G3) |
| 17b | Ponowne wygenerowanie wektorów ekonomii, wzrostu i produkcji (10c 17b) | L | 17a; DEC-10 (G3) |

## 3. Decyzje produktowe (DECISION_REQUIRED)

Numeracja DEC-n. DEC-6 pozostaje usunięta (numer się nie powtarza). Pytanie o zakres G3 wraca jako DEC-10 (korekta r3, zarzut 14); do jego rozstrzygnięcia tematy z §2c i 19g są zablokowane.


VIS-1 (korekta r3, zarzut 13; bez DEC): producent klucza `diplomaticallyDiscoveredOwners` ma być zasilany zasięgiem widzenia gracza, z sojuszami, jak web. Web: `refreshFog()` liczy `const vis = currentVisible();` (`gra/src/main.ts:13478`) i zaraz potem `updateDiplomaticDiscovery(vis)` (`:13479`; definicja `:22528`), które wywołuje `computeDiplomaticContacts(visible, cities, units)` (`:22529`; `gra/src/game/diplomacy-layers.ts:253`). `currentVisible()`: definicja `main.ts:13007-13040` (doc od `:12987`), czyli zasięg własny `ownPlayerVisibleHexes()` (`:12968-12985`) plus unia z `currentVisibleForOwner()` dla sojuszników (`:13008-13011`, `:13059`). Rust: odpowiednik to `current_visible` (`rust-port/engine/src/domain/state.rs:1378`), z gałęzią sojuszy w `state.rs:1384-1391` (zasięg własny `own_player_visible_hexes`, `state.rs:1353`). W `rust-port/engine/src` jedynym wołającym `current_visible` jest `refresh_fog` (`state.rs:1441`, wywołanie `:1451`), odpowiednik `refreshFog`, który nie ma kroku odkrywania kontaktów. Producenta brak: `ai_turn_core/overlays.rs:27` („The session port has no discovery producer”), `brake_inputs.rs:173`. Zakres B4-E: wpiąć producenta po `refresh_fog` na `current_visible`, z zasięgiem sojuszniczym (§2a, wiersz 9). To jest tylko część B4-E: pozostali producenci z 10a §3 pkt 6 wchodzą do tego samego tematu (korekta r5, zarzut 16).

| Nr | Pytanie (źródło) | Skutek dla gry bez decyzji |
|---|---|---|
| DEC-1 | Barbarzyńca w stanie: `owner_id` na `OwnerRef` (zalecane) czy osobna lista (10a P1) | Barbarzyńcy nie wchodzą do gry; poz. 9 zablokowana |
| DEC-2 | Atak AI i barbarzyńców na jednostkę gracza: ręczna bitwa przerywająca turę jak web, czy tymczasowo auto-bitwa (10a P2 = 10c P1) | Dziś AI nie atakuje jednostek gracza (`ai_turn_attack.rs:492`); 16f i BARB-C zablokowane |
| DEC-3 | Kolejność faz: Rust ma Diplomacy przed Ai; gdzie wpiąć `decideAIDiplomacy` (10a P3) | Nie wiadomo, czy AI wypowiada wojnę przed czy po ruchu gracza; B4-G zablokowane |
| DEC-4 | Sesja bez człowieka (tryb widza) (10c P2) | Sesja zawsze ma gracza (`playable.rs:1652`); 20c i symulacja bez gracza niemożliwe |
| DEC-5 | Los auto-bitwy: deterministyczny w Rust (`ai_turn_attack.rs:243`) czy `Math.random` jak web (`game/auto-battle-power.ts:155`) (10c P3) | Wyniki bitew AI rozjadą się z webem przy tym samym stanie |
| DEC-7 | Zakres ekonomii miast: EKON-A jako podtemat 17 czy osobny temat (Z4 w 11-evaluator-r1). Rekomendacja: podtemat 17 | Bez EKON-A: ludność nie rośnie, kolejki stoją, AI nie zakłada miast, nauka AI = 0 |
| DEC-8 | Migracja id w sejwach: ECHO F2 („NOWE id slug + migracja”) czy profil (`docs/decyzje/R-PROC-AUTOBOT-RUST-TAURI.md:69`: bez migracji starych zapisów, bez importu WEB). Rekomendacja 10b: wstrzymać do wydania | Poz. 10 i 11 zostają CZEKA |
| DEC-9 | Poz. 7: klucze top-level zapisu jak web (Q46) czy NIE DOTYCZY (10b §5 pkt 2). Rekomendacja: NIE DOTYCZY | Bez zmiany gra się nie zmienia; tylko zgodność formatu |
| DEC-10 | Zakres ECHO G3 (`runs/R-CLAUDE-DATA-ID-ROZPOZNANIE-20261221/raport-10-operator-r1.md:61`, punkt 5: „Wektory: BEZ regeneracji”). Czy dotyczy tylko tłumaczenia nazw PL→id w harnessie (odczyt Operatora), czy także repinu i regeneracji wektorów danych. Za wąskim odczytem: bullet opisuje warstwę tłumaczącą. Za szerokim: tekst nie zawęża „bez regeneracji”; precedens `bac05bbd` (DATA-REPIN-BUDYNKI-B, przodek bazy TAK) zrobił repin do `07d2fbd72` z generatorem wektorów `gen-budynki-b-vectors.mjs` | Bez odpowiedzi blokuje 16a, 16b, 17a, 17b i 19g. Dla 16a dodatkowo hash `dataFnv.units` w `tests/p6_1d_civ_bonuses.rs:161` |

## 4. Kandydaci spoza przydziału (dla orkiestratora)

| Nr | Znalezisko | Źródło | Dla kogo |
|---|---|---|---|
| K1 | Plądrowanie stolicy nie przenosi puli Nauki AI: `get_nauka_pool` (`city_capture_apply.rs:608`) zwraca 0.0 | 10a Z2 | 18b |
| K2 | Nieaktualne komentarze: `ai_turn_research.rs` (nagłówek o braku puli), `ai_turn_core.rs` (epoka = 1) | 10a Z3; 10c Z2 | porządek, bez zmiany zachowania |
| K3 | `tests/data_compliance.rs:1` pilnuje pinu `edb8fb56` i nie wykrywa dryfu 11 plików | 10c Z1 | dział D5 (harness) |
| K4 | `ui-params.json` ma o 2 ustawienia nowej gry mniej niż pin | 10c Z3 | dział D6 (ustawienia) |
| K5 | `villageRewardsEnabled=false` nie trafia do generatora: wioski mimo wyłączenia | 10b §6 | dział D4 poz. 6, 10 |
| K6 | Trzy ustawienia kreatora nie są wysyłane do silnika | 10b §6 | ustawienia |
| K7 | Plony gór i pustyni są przybliżone: 4 typy terenu zamiast 8 | 10b §2, 10c §5 | dział D4 poz. 7 |

## 5. Numery pytań (K3)

| Numer | Ustalenie |
|---|---|
| Q64 | ZNALEZIONE: TILE-YIELD-DTO (`runs/R-CLAUDE-DTO-NAZWY-PLONY-ROZPOZNANIE-20261221`, 10b §7) |
| G3 | ZNALEZIONE: ECHO G3 w `git show 31fb0ac5:dyspozycje/rust-port/REJESTR-RUST.md:4196` (sekcja „ECHO G — DATA-ID”): „wektory webowe bez regeneracji — warstwa tłumacząca nazwa PL→id w harnessie testów”. Źródło rozumowania Operatora: `runs/R-CLAUDE-DATA-ID-ROZPOZNANIE-20261221/raport-10-operator-r1.md:61`, punkt 5 „Wektory: BEZ regeneracji”. Tekst ECHO nie zawęża „bez regeneracji” do nazw; odczyt „tylko nazwy” jest interpretacją Operatora, nie zapisem właściciela. Web jest źródłem prawdy, więc repin do `07d2fbd72` jest wiernym przeniesieniem: to argument dla DEC-10, nie jego rozstrzygnięcie. Rozstrzygnięcie: DEC-10 (§3). Wpis „CZĘŚCIOWO” z `runs/R-CLAUDE-DATA-ID-ROZPOZNANIE-20261221/raport-10-operator-r1.md:61` zastąpiony tym wierszem. |
| Q46 | CZĘŚCIOWO: jedna wzmianka (`runs/R-CLAUDE-I18N-ROZPOZNANIE-20261221/raport-10-operator-r1.md:106`); treść brak; DEC-9 |
| Q76 | CZĘŚCIOWO: wzmianka (`runs/R-CLAUDE-DATA-ID-ROZPOZNANIE-20261221/raport-10-operator-r1.md:73`) |
| Q9, Q9-B, Q18, Q41 | NIEZNALEZIONE w `runs/`. Występują jako etykiety w `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:120-122,130` (poz. 4, 5, 6, 14). Inne „Q9”/„Q18” w repo dotyczą innych tematów |

## 6. Zakres weryfikacji w tej rundzie

Sprawdzone w kodzie w Obronie r1 (linia odczytana): `ai_diplomacy_turn.rs:254`; `ai_turn_research.rs:414`; `turn_war_pipeline.rs:234`; `playable.rs:461, 581, 1652, 2269, 2314, 2734`; `ai_turn_core/overlays.rs:24, 35-37, 141`; `ai_turn_exec.rs:263, 406-408`; `start_found.rs:62`; `tile_yield_view.rs:151, 154, 170`; `ai_turn_attack.rs:243, 492`; `ai_auto_siege.rs:17`; `city_capture_apply.rs:608, 1528`; `production_queue.rs:394`; `turn_economy_wire.rs:234`; `war_turn_forced.rs:231`; `war_turn_declare.rs:110`; `bridge.rs:1661`; `diplomacy_player_war.rs:311`; `ai_peace_city_offer.rs:5`; `data/entity_ids.rs:27`; `save_load.rs:86, 89`; `tests/p6_1d_civ_bonuses.rs:161`; `tests/data_compliance.rs:1`; `data/units.json:743`; `data/econ-params.json:655, 662`; `data/economy_society.rs:310-313`; `docs/decyzje/R-PROC-AUTOBOT-RUST-TAURI.md:69`; web (pin): `main.ts:11650, 11705, 11713, 13300, 13301, 13324, 13325, 22531, 22559, 23497, 35986, 36730, 37307, 37311, 38356, 39765, 42039, 42040, 43479`; `game/ai.ts:6818`; `game/auto-battle-power.ts:155`; `game/save.ts:116, 119-128`.
Odwołania niewymienione tutaj są cytowane wyłącznie przez sekcję raportu 10a–10c, którą wskazano, i nie były powtórzone w tej rundzie.
Przodkostwo scaleń (K2): 10b §8.
Korekta r3 (zarzuty 12–14), odczyt w tej rundzie. Rust (`rust-port/engine/src/…`, drzewo = baza): `domain/ai_auto_siege.rs:603`, `domain/ai_turn_exec.rs:406-408,748`, `domain/playable.rs:148-151,476,581,1386-1443,1652`, `domain/save_load.rs:140-198`, `domain/barbarians.rs:424,523,601`, `domain/ids.rs:60`, `data/entity_ids.rs:27`, `domain/tile_yield_view.rs:131-140,151,154,170`, `domain/playable_map_gen.rs:113-138,590`, `tests/playable_mapgen_d1b.rs:171,229`, `bridge.rs:49-183,821-835`, `domain/ai_turn_research.rs:414,523`, `domain/turn_war_inputs.rs:830`, `domain/ai_turn_attack.rs:243`, `domain/state.rs:1353,1378,1384-1391,1441,1451`, `domain/ai_turn_core/overlays.rs:27`, `domain/brake_inputs.rs:173`, `tests/p6_wire_war_pipeline.rs:291`, `tests/p6_tura_ai_db3.rs:808`, `tests/p6_tura_ai_d.rs:115`. Web (`git show 07d2fbd72:gra/src/…`): `main.ts:12968-12985,12987,13007-13040,13008-13011,13059,13479,22528-22529,16480,34917-34970,35986,36730,32013,38975-38990,39013,39827,42772-42781,37473-37475,43066-43427,44959`, `game/diplomacy-layers.ts:253`, `game/save.ts:450-454`, `game/barbarians.ts:51,677`, `types/unit.ts:52-57`, `ui/hexContextTooltip.ts:262-271`, `ui/newGameFlow.ts:474-478`, `map/generator.ts:186-187`, `game/auto-battle-power.ts:155`. Bez wykonania cargo (temat tylko do odczytu).
Korekta r3b (zarzuty 9 i 10), odczyt w tej rundzie: Rust `domain/save_load.rs:86` (`CURRENT_SNAPSHOT_VERSION = 2`), `:89` (`LEGACY_SNAPSHOT_VERSION = 1`) w drzewie bazy `5aa0efdb9`; web `git show 07d2fbd72:gra/src/game/save.ts`: `:116` (`SAVE_VERSION = 3`), `:119-128` (opis i klasa `IncompatibleSaveFormatError`), `:705-706` (`if (ver < 3) throw`). Legenda „D6” (§0, wiersz 9): odwołania `10c-operator-r1.md:11`, `:207`, `12-obrona-r1.md:11`, `:32` sprawdzone w tej rundzie i oznaczone jako DEC-10. Pozostałe „D6” w 10a–10c i 12 to dział D6.
