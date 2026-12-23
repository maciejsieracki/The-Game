# 13 — Plan zbiorczy dla działu D6 (po Obronie r1)

TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223 · kod: baza `5aa0efdb9`, HEAD worktree `63c0eff2` · pin web: `07d2fbd72`
Źródła: 10a, 10b, 10c (po korekcie Obrony r1), 11 (Evaluator r1), 12 (Obrona r1).
Ten plik jest jedynym źródłem kolejności i listy decyzji. W sprzeczności z 10a–10c wygrywa ten plik.
Plik nie zmienia kodu. Pozycje „ZROBIONE” nie są potwierdzone uruchomieniem; testów nie uruchamiano (temat tylko do odczytu).
Korekta r2 (zarzuty Evaluatora 2, 6, 10 i 11): zastrzeżenie G3 z pełną listą tematów (§3, §5); wiersz 4 §2a rozdzielony, limit miast AI jako 13a (§2b); VIS-1 zdefiniowane w §3 bez DEC; kryterium K2 jedno dla czterech ROZPOZNANIE (10b §8, 12 pkt 1).
Oznaczenia (zarzut 10): `DEC-n` = decyzja właściciela z §3; „dział Dn” = dział z `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` (D1 renderer, D2 okno, D3 silnik-DTO, D4 mapgen, D5 CI-narzędzia-i18n, D6 rozgrywka). W tym pliku goły zapis „Dn” nie oznacza działu ani decyzji. Oznaczenia „D1–D9” w 10a–10c i 12 są historyczne (odpowiadają DEC-n z §3) i nie są tu przepisywane.

## 1. Stan pozycji 2–20

| Nr | Temat | Stan | Luka (skrót) | Dowód Rust | Dowód web (pin) |
|---|---|---|---|---|---|
| 2 | TURA-AI-D-B3 | ZROBIONE (w swoim zakresie) | reszta przeszła do B4 (poz. 3) | scalenie `4540a9b8`: przodek bazy TAK | 10a §2 |
| 3 | TURA-AI-D-RESZTA | CZĘŚCIOWO | hamulec wojny nie ustawia relacji `War` (C5); złoto i Nauka z miast = 0 (EKON-A); brak `decideAIDiplomacy` | `ai_diplomacy_turn.rs:254`; `ai_turn_research.rs:414` | `main.ts:11650`, `:11705`, `:11713` |
| 4 | USTAW-ADV-A | OTWARTE | `victoryMode` ignorowany; `off` nie działa; pace nie trafia do gracza | `playable.rs:2734` (stała) | `main.ts:43479` |
| 5 | USTAW-ADV-B | CZĘŚCIOWO | ruch i koszt jednostek działają; koszt budynków AI bez tempa (bez skutku do 17e); `battleAlwaysManual` nie wpięte | `ai_turn_exec.rs:406-408` | 10b §2 |
| 6 | USTAW-SZYBKOSC-TRUDNOSC-B | CZĘŚCIOWO | start i AI gotowe; badania człowieka i ekonomia miast brak | `playable.rs:2314` (faza Economy = tylko oblężenie) | `main.ts:38356` |
| 7 | USTAW-JAKOSC-B | CZĘŚCIOWO | brak kluczy top-level zapisu; nit komentarza | 10b §2 | 10b §2 |
| 8 | OBOZY-BARBARZYNCOW | OTWARTE | czyste funkcje bez wywołań; brak stanu obozów, sejwu i fazy | `playable.rs:2269` (`advance_turn`, brak gałęzi Barbarians) | 10a §4 |
| 9 | BARBARZYNCY-JEDNOSTKI | OTWARTE | `owner_id: PlayerId`, barbarzyńca się nie mieści | 10a §4 | 10a §4 |
| 10 | SAVE-MIGRACJA-ID-A | CZEKA | brak celu migracji: format Rust v2, web v3; profil zakazuje importu zapisów WEB | `save_load.rs:86` | `save.ts:116`, `:119-128` |
| 11 | SAVE-MIGRACJA-ID-B | CZEKA | jak 10 | jak 10 | jak 10 |
| 12 | DATA-ID-B | OTWARTE | tabela id istnieje, silnik jej nie używa; nazwy PL w stanie | `entity_ids.rs:27`; `playable.rs:581` | 10b §2 |
| 13 | TILE-YIELD-DTO | CZĘŚCIOWO | DTO, most i panel gotowe; rzeka i złoże nie wchodzą do plonów | `tile_yield_view.rs:151`, `:154` (`ma_rzeke: false`, `zloze: None`), `:170` (`river_present` tylko czytany) | 10b §2 |
| 14 | ASYNC-QUERY-DEFAULT | CZĘŚCIOWO | kod zgodny z lekturą; brak testu łańcucha kreator → parametry → mapa | 10b §2 | 10b §2 |
| 15 | I18N-TEKSTY-SILNIK | OTWARTE | błędy silnika jako gotowy tekst, PL i EN mieszane | 10b §2 | 10b §2 |
| 16 | WALKA | CZĘŚCIOWO | formuły z pinu; dane jednostek i kontr starsze; atak AI na człowieka odłożony; D-ZMA-7 | `ai_turn_attack.rs:492`; `city_capture_apply.rs:1528`; `ai_auto_siege.rs:17` | `main.ts:35986` |
| 17 | PRODUKCJA/WZROST | CZĘŚCIOWO (w grze praktycznie OTWARTE) | ekonomia, produkcja i wzrost nie są wołane z tury | `production_queue.rs:394`; `turn_economy_wire.rs:234` (bez wołających w `src`) | `main.ts:38356`, `:39765` |
| 18 | NAUKA | CZĘŚCIOWO | koszty zgodne z pinem (10c §5); AI bada z premii trudności; gracz nie bada w turze | `ai_turn_research.rs:414` | 10c §5 |
| 19 | DYPLOMACJA AI | CZĘŚCIOWO | hamulec działa, relacja nie zmienia się na War; brak `decideAIDiplomacy`; `DeclareWar` odrzucany | `ai_diplomacy_turn.rs:254`; `bridge.rs:1661`; `war_turn_forced.rs:231`; `war_turn_declare.rs:110` | `main.ts:11705-11713`; `game/ai.ts:6818` |
| 20 | SYMULACJA 100 TUR | OTWARTE | brak testu 100 tur i statystyk; bez 17 i 19 świat stoi | 10c §5 | 10c §5 |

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
| 9 | B4-E | producent OBU kluczy kontaktu (10a §3 pkt 6, Z5), z wpięciem zasięgu widzenia gracza | S/M | VIS-1 (w zakresie tego tematu; bez DEC, §3) | 19 |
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
| 24 | 19g | test oceny propozycji na pinie (10c 19g) | M | regeneracja wektorów (bez DEC, chyba że wejdzie zastrzeżenie G3 z §3) | 19 |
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

### 2c. Dane (repin do pinu i regeneracja wektorów; bez DEC, chyba że wejdzie zastrzeżenie G3 z §3)

| ID | Temat | Rozmiar | Zależności |
|---|---|---|---|
| 16a | Repin `units.json`, `counters.json`, `combat-params.json` (10c 16a); test `tests/p6_1d_civ_bonuses.rs:161` (hash `dataFnv.units`) odnawiany w tym temacie | M | — |
| 16b | Test tabelaryczny jednostka × jednostka (10c 16b) | M | 16a |
| 17a | Repin `econ-params.json` i `terrain-improvements.json` oraz parser `ai_rush_*` (10c 17a) | S/M | — |
| 17b | Ponowne wygenerowanie wektorów ekonomii, wzrostu i produkcji (10c 17b) | L | 17a |

## 3. Decyzje produktowe (DECISION_REQUIRED)

Numeracja DEC-n. DEC-6 usunięta w rundzie 1 (zarzut 2): ECHO G3 dotyczy tłumaczenia nazw DATA-ID, nie repinu danych (§5, wiersz G3).

Zastrzeżenie do G3 (korekta r2, zarzut 2): jeśli właściciel czyta „bez regeneracji” jako zasadę ogólną, zastrzeżenie obejmuje wszystkie tematy, które odnawiają wektory webowe: 16a (repin i hash `dataFnv.units` w `tests/p6_1d_civ_bonuses.rs:161`), 16b (nowy generator), 17a (repin `econ-params.json`, 10c §6 pkt 1), 17b (wektory ekonomii) i 19g (test na pinie, jeśli odnawia wektory). Wtedy wracają jako DEC. Do tego czasu tematy są bez DEC (§2b, §2c).

VIS-1 (pytanie zdefiniowane w korekcie r2, zarzut 10; bez DEC): czy producent klucza `diplomaticallyDiscoveredOwners` ma być zasilany zasięgiem widzenia gracza. Rozstrzygnięcie: tak, bo web jest źródłem prawdy. Web: `updateDiplomaticDiscovery(vis)` (`gra/src/main.ts:13479`, definicja :22528) liczy kontakt przez `computeDiplomaticContacts(visible, cities, units)` (`gra/src/game/diplomacy-layers.ts:253`). Rust ma już funkcję zasięgu gracza `own_player_visible_hexes` (`rust-port/engine/src/domain/state.rs:1353`, wołaną w `state.rs:1372` i `:1384`). Brak jest wpięcia producenta w turze (10a §3 pkt 6). To wierne przeniesienie, a nie decyzja produktowa (`docs/decyzje/R-PROC-AUTOBOT-RUST-TAURI.md:69`), więc wpięcie jest w zakresie B4-E (§2a, wiersz 9). Odsyłacz w 10a (tabela „Zalecany podział pozycji 3”, wiersz 5, „D7 w 13”) był błędny: D7 to DEC-7, zakres EKON-A.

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
| G3 | ZNALEZIONE: ECHO G3 w `git show 31fb0ac5:dyspozycje/rust-port/REJESTR-RUST.md:4196` (sekcja „ECHO G — DATA-ID”, ta sama co G1, G2, G4): „wektory webowe bez regeneracji — warstwa tłumacząca nazwa PL→id w harnessie testów”. Zakres: tłumaczenie nazw przy DATA-ID; tekst nie mówi o repinie danych. Repin do pinu `07d2fbd72` jest wiernym przeniesieniem webu (web = źródło prawdy; precedens: commit `bac05bbd` DATA-REPIN-BUDYNKI-B, pin `07d2fbd72`, razem z generatorem wektorów `gen-budynki-b-vectors.mjs`), więc nie jest decyzją właściciela. Zastrzeżenie: jeśli właściciel czyta „bez regeneracji” jako zasadę ogólną, obejmuje też 16a, 16b, 17a, 17b i 19g (pełna lista w §3) i wtedy wraca jako DEC. Wpis „CZĘŚCIOWO” z `runs/R-CLAUDE-DATA-ID-ROZPOZNANIE-20261221/raport-10-operator-r1.md:61` zastąpiony tym wierszem. |
| Q46 | CZĘŚCIOWO: jedna wzmianka (`runs/R-CLAUDE-I18N-ROZPOZNANIE-20261221/raport-10-operator-r1.md:106`); treść brak; DEC-9 |
| Q76 | CZĘŚCIOWO: wzmianka (`runs/R-CLAUDE-DATA-ID-ROZPOZNANIE-20261221/raport-10-operator-r1.md:73`) |
| Q9, Q9-B, Q18, Q41 | NIEZNALEZIONE w `runs/`. Występują jako etykiety w `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:120-122,130` (poz. 4, 5, 6, 14). Inne „Q9”/„Q18” w repo dotyczą innych tematów |

## 6. Zakres weryfikacji w tej rundzie

Sprawdzone w kodzie w Obronie r1 (linia odczytana): `ai_diplomacy_turn.rs:254`; `ai_turn_research.rs:414`; `turn_war_pipeline.rs:234`; `playable.rs:461, 581, 1652, 2269, 2314, 2734`; `ai_turn_core/overlays.rs:24, 35-37, 141`; `ai_turn_exec.rs:263, 406-408`; `start_found.rs:62`; `tile_yield_view.rs:151, 154, 170`; `ai_turn_attack.rs:243, 492`; `ai_auto_siege.rs:17`; `city_capture_apply.rs:608, 1528`; `production_queue.rs:394`; `turn_economy_wire.rs:234`; `war_turn_forced.rs:231`; `war_turn_declare.rs:110`; `bridge.rs:1661`; `diplomacy_player_war.rs:311`; `ai_peace_city_offer.rs:5`; `data/entity_ids.rs:27`; `save_load.rs:86, 89`; `tests/p6_1d_civ_bonuses.rs:161`; `tests/data_compliance.rs:1`; `data/units.json:743`; `data/econ-params.json:655, 662`; `data/economy_society.rs:310-313`; `docs/decyzje/R-PROC-AUTOBOT-RUST-TAURI.md:69`; web (pin): `main.ts:11650, 11705, 11713, 13300, 13301, 13324, 13325, 22531, 22559, 23497, 35986, 36730, 37307, 37311, 38356, 39765, 42039, 42040, 43479`; `game/ai.ts:6818`; `game/auto-battle-power.ts:155`; `game/save.ts:116, 119-128`.
Odwołania niewymienione tutaj są cytowane wyłącznie przez sekcję raportu 10a–10c, którą wskazano, i nie były powtórzone w tej rundzie.
Przodkostwo scaleń (K2): 10b §8.
