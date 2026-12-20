# R-CLAUDE-KATALOG-PAYLOAD-ROZPOZNANIE-20261220 — rozpoznanie (tylko odczyt), runda 1/5

BAZA: 291e16244 (= rust-port-wip/civ3-claude-20261220). Brak zmian kodu; zmieniony jest wyłącznie ten plik.
Pomiar: jednorazowy harness poza repo (`/tmp/claude-0/s/652261097068/scratchpad/katalog-payload/harness`, `#[path]` na `rust-port/engine/src/bridge.rs`, `EngineBridge<CivEngineAdapter>`, build release). Dane: `.../katalog-payload/20-pomiar-przed.txt`, `21-pomiar-zdarzenia.txt`. Wejścia = żądania z `runs/R-CLAUDE-NATIVE-MAPA-DUZA-20261220/ipc.json` (Standardowy 168x120, seed 13732, rzymianie, kamien).

## 1. Odpowiedź na pytanie D: co jest w 1,35 MB katalogu

`get_new_game_catalog` (`rust-port/engine/src/bridge.rs:1098`) odpowiada `result: State{state}` — handler po zbudowaniu katalogu woła `adapter.execute(GetState)` i dokleja PEŁNY stan sesji. Katalog (`newGameCatalog`) to tylko ~55 kB. Stan zawiera `map.tiles[]` domyślnej sesji (20 160 kafli, bo `CivEngineAdapter::default()` = `PlayableGame::new(StartGameParams::default())`, bridge.rs:1224-1231, generuje mapę 168x120 już przy starcie aplikacji, jeszcze przed kreatorem).

| Wywołanie (zmierzone, release) | Całość B | `result.state` B | z tego `state.map.tiles` B | `newGameCatalog` B | Udział tiles |
|---|---:|---:|---:|---:|---:|
| start (bez argumentów, `main.ts:108`) | 1 354 272 | 1 299 315 | 1 297 145 | 54 878 | 95,8 % |
| base (mapa+epoka+świat+macierz cywilizacji, `main.ts:163`) | 1 419 021 | 1 299 315 | 1 297 145 | 119 638 | 91,4 % |
| availability (cywilizacja×epoka, `main.ts:181`) | 1 354 289 | 1 299 315 | 1 297 145 | 54 905 | 95,8 % |

Rozkład `newGameCatalog` (B): `civs` 28 633, `cityNamesPools` 18 602, `civMatrixProfile` 63 771 (tylko base), `uiParams` 4 214, `eStartParams` 3 166, `constants` 195, `newGameQueries` 539, `worldQueries` 342, boole/liczby ~5. Pozostałe pola `state` (cities, params, status, units, …) razem ~2,2 kB.

Rozkład `state.map.tiles` (64,3 B/kafel, 20 160 kafli): `position{x,y}` 311 040 B (24,0 %), `terrain` 147 778 B (11,4 %), `passable` 93 344 B (7,2 %), reszta to nawiasy/nazwy kluczy. Teren: Water 12 704, Plains 5 085, Forest 1 573, Hills 798; passable 7 456. Pole `position` w pełni wyprowadzalne z indeksu (jak `coord` w render_session).

Pomiar czasu po stronie Rust (release, wg harnessu): `handle` 0,5–1,6 ms, serde `to_string` 1,3–1,7 ms (jednorazowo 10 ms przy zimnym starcie). Czas `JSON.parse` w WebView i koszt przesłania IPC: NIE_ZMIERZONO (brak WebView w tym środowisku; wcześniejszy proxy z RENDER-PAYLOAD: Node 22, 1,39 MB mapy = 4,4 ms).

## 2. Ile razy i kiedy front pobiera katalog

Źródło: `ipc.json` próby natywnej (11 wpisów) + kod frontu.
- Start aplikacji: 1× `createNewGameCatalogReader(tauriTransport).load()` (`src-tauri/frontend-v2/src/main.ts:108`). W `ipc.json` NIE uchwycone (log zaczyna się później) — wartość Rust 1 354 272 B zmierzona harnessem, w IPC NIE_ZMIERZONO.
- Otwarcie kreatora: `prepareQueries` (`main.ts:156-196`): 1× base (`:163`, 1 417 550 B w IPC) + po 1× dla każdej unikalnej pary (`civ.startEpochs`, epoka) poza wybraną (`:171-187`) = 8 w próbie (3 listy startEpochs × 3 epoki − 1), po 1 353 721-1 353 722 B. Razem 9 wywołań = 12 253 333 B (bajty UTF-8 wg Rust, zgodne z RENDER-PAYLOAD). `resLen` w `ipc.json` liczy ZNAKI, nie bajty: suma tych 9 wywołań to 12 247 321-12 247 322 znaków; różnica ~6 kB (≈6 011 B) wynika ze znaków nie-ASCII (polskie diakrytyki i inne w nazwach/opisach), które w UTF-8 zajmują 2+ bajty przy 1 znaku. Cache `catalogReads` (`main.ts:126-153` (`readCatalog` :139)) deduplikuje tylko identyczne klucze w jednej sesji frontu; nowe `prepareQueries` po zmianie ustawień (mapa/epoka/świat/gęstości/miasta-państwa/cywilizacja — klucz `baseKey` `main.ts:159`) wywołuje kolejne base (+ availability dla nowych kluczy).
- Jedno otwarcie kreatora = 10 wywołań ≈ 13,6 MB (13 607 605 B wg Rust); każda zmiana klucza base = +1,42 MB.
- Front NIE czyta `result.state`: `catalogFromResponse` (`controller/newGameCatalog.ts:276-296`) sprawdza tylko `result.kind === 'state'`; odpowiedź ma typ `result: { kind: 'state'; state: unknown }` (`newGameCatalog.ts` interfejs `GetNewGameCatalogResponse`). Wszystkie dane kreatora pochodzą z `newGameCatalog`.
- Availability (`civAvailableAtEpoch`) to funkcja czysta `is_civ_available_at_game_epoch` (bridge.rs:1089-1097) od listy epok — 8 wywołań IPC o rozmiarze jednego boola.

## 3. Jak robi to web (pin 07d2fbd72)

Kreator webowy (`gra/src/ui/newGameFlow.ts:2125-2160`, wywołania z `gra/src/main.ts:26247,26300`) działa w procesie na danych statycznych (`gameData()`: civs, cityNamesPools). `buildStartPreview` (`gra/src/game/start-preview.ts`) liczy podgląd klastra z danych cywilizacji i etykiety mapy, bez wygenerowanej mapy. Web też ma domyślną mapę przed kreatorem: `gra/src/main.ts:2123` (`let map = generateMap(DEFAULT_WIDTH, DEFAULT_HEIGHT, SEED)`) wykonuje się przy starcie aplikacji, przed `showMainMenu`/`showNewGameFlow` (~:26225-26250); mapa wybrana w kreatorze powstaje po „Start” (`doStartGame` → `generateMap*`). Prawdziwa jest tylko różnica kształtu danych: katalog/podgląd kreatora (`buildStartPreview`) nie niesie mapy ani stanu sesji, podczas gdy odpowiedź Rust `get_new_game_catalog` dokleja pełny `State` z `map.tiles`. Samo istnienie domyślnej mapy przy starcie NIE jest różnicą względem webu.

## 4. Pytanie C: kto zależy od `state.map.tiles` w odpowiedzi create_session

Zmierzone: `create_session` 1 300 355 B (`state.map.tiles` 1 298 083 B = 99,8 %; bez tiles 2 263 B) ORAZ zdarzenie `StateChanged` z tym samym stanem: `events[0]` 1 300 354 B (dodatkowe 1,3 MB, w `ipc.json` niewidoczne, bo to emit zdarzenia, nie odpowiedź IPC). Ten sam stan niosą też `get_state` (1 299 378 B), każde następne polecenie ze stanem i zapis (`SaveGame` zwraca `State`).

Zależności od `tiles` w odpowiedzi (grep po `src-tauri/frontend-v2/src`, `src-tauri/src`, `rust-port/engine/tests`, `rust-port/engine/src/bridge.rs`):
- Front: JEDYNE użycie `main.ts:247` (`state.map.tiles?.length` w tekście „Rust zwrócił mapę W × H (N kafli)”, typ `main.ts:20`). Mapa rysowana jest z `render_session`, nie z `state.map.tiles`. Pozostałe `tiles` w froncie (`viewmodel/types.ts:434` `OkolicaTileDto`, `visibleMapSvg.ts` `data-tiles`, panele miasta) to inne struktury.
- Testy bridge/engine odwołujące się do `map.tiles` robią to na stanie w procesie (`state.map.tiles` mutowane lub porównywane: `p4_371_reselect.rs:44`, `p6_zdobycie_miasta_a_bridge.rs:65`, `p6_k5loop_wiring_b.rs:83,1020`, `p4_save_load_bridge.rs:186,848`, `playable_map_generation.rs:50-175`), NIE na JSON odpowiedzi. Test na JSON: `bridge_contract.rs:1236` (`assert!(event_json["state"].get("map").is_some())`) — wymaga klucza `map`, nie `tiles`; `bridge_contract.rs` używa `BridgeResult::State{state}` w `state_from` (:19-27).
- Zapis gry: `save_game_text` (bridge.rs:868) serializuje `game.save_json()` osobno od `state` w odpowiedzi — mapa w zapisie nie zależy od tiles w odpowiedzi IPC.
- Skrypty harnessu (`src-tauri/frontend-v2/tools`, `scripts`): brak odwołań do `tiles` (grep pusty).

## 5. Propozycje (PRZED → PO; PO = obliczenie na zmierzonych rozmiarach, NIE wdrożone)

Suma katalogu przy jednym otwarciu kreatora (10 wywołań): PRZED 13 607 605 B.

| # | Wariant | Rozmiar po | Redukcja | Ryzyko |
|---|---|---:|---:|---|
| K1 | Bridge: odpowiedź katalogu niesie „lekki” `state` bez `map.tiles` (np. `adapter.state_light()` lub klon z `tiles=[]` — klon 20 160 kafli kosztuje, lepiej metoda adaptera bez klonu mapy), reszta kontraktu bez zmian (`result.kind=="state"`) | 636 155 B (start 57 127 + base 121 876 + 8×57 144) | −95,3 % (−12,97 MB) | niskie: front ignoruje `state`; testy `get_new_game_catalog_*` sprawdzają `matches!(result, State)` i `kind=="state"`, `state` nie jest asercją; zmiana tylko w bridge.rs + 1-2 testy |
| K2 | Front: pojedyncze zapytanie availability-batch (macierz cywilizacja×epoka w jednej odpowiedzi) albo lokalne wyliczenie z `civs.epoki_startowe` | −8 z 10 wywołań IPC | zysk = latencja, nie bajty po K1 | średnie: nowa komenda/pole (kontrakt `bridgeTypes.ts`, `bridge_contract.rs:54` lista komend) albo duplikacja reguły w TS (web ma ją w procesie, więc parytet OK) |
| K3 | Cache frontu: `base` tylko dla zmian kluczy wpływających na wynik (obecnie `baseKey` zawiera cały input, w tym `civKey`/`startEpochs`) | −0…n × (1,42 MB lub po K1 122 kB) | zależy od użycia | niskie, ale po K1 mało warte |
| K4 | create_session (i każde `State`): `map.tiles` pominięte w drucie (`EngineState` wire bez tiles, np. `#[serde(skip)]` na wire + `map.tileCount`), `main.ts:247` używa `tileCount` | create_session 2,3 kB + zdarzenie 2,3 kB zamiast 2×1,30 MB | −99,8 % na wywołanie | średnie: zmiana kontraktu `EngineState` (bridge_contract.rs:1236 wymaga `map`; DTO w `bridgeTypes.ts`; ewentualni konsumenci spoza repo/harnessu — brak znalezionych); wpływa na KAŻDĄ komendę zmieniającą stan (każda tura/ruch = dziś 1,3 MB odpowiedzi + 1,3 MB zdarzenia) |
| K5 | Nie generować mapy domyślnej sesji przy starcie (`CivEngineAdapter::default()`, bridge.rs:1224) — uwaga: web też generuje domyślną mapę przy starcie (`gra/src/main.ts:2123`), więc K5 nie wynika z parytetu, to wyłącznie optymalizacja CPU startu | oszczędność CPU startu (czas: NIE_ZMIERZONO) | — | wysokie: sesja domyślna jest założeniem wielu testów i `get_state` przed `create_session`; nie rekomendowane w tym temacie |

Rekomendacja: K1 (najtańsze, największy zysk, praktycznie zerowe ryzyko, parytet z webem), potem K4 (większy zysk w trakcie gry niż K1; wymaga decyzji o kontrakcie), K2/K3 opcjonalnie. Nie ma w tym progów liczbowych do decyzji.

## 6. Plan A/B z allowlistami (zalecenie; dispatche po decyzji właściciela, jedna część naraz, SONNET — to nie `rust-port/renderer`)

- A = K1 (lekki stan w odpowiedzi katalogu). Allowlista: `rust-port/engine/src/bridge.rs` (handler `GetNewGameCatalog`, metoda adaptera dla stanu bez tiles lub budowa `EngineState` z pustym `tiles` bez klonowania mapy), `rust-port/engine/tests/bridge_contract.rs` (+ test: odpowiedź katalogu < 200 kB i `state.map.tiles` nieobecne/puste; `state` nadal obecny), ewentualnie `src-tauri/frontend-v2/src/controller/newGameCatalog.ts` (komentarz typu), `dyspozycje/autobot/runs/<ID>/*`. Testy: `cargo test -p civ-engine --test bridge_contract` (+ testy `new_game_catalog_bridge_tests` w bridge.rs), `npm run build` w frontend-v2 tylko jeśli dotknięty TS (bez zmian `gra/`). Pomiar PO: ten sam harness, cel 636 155 B (±) dla 10 wywołań.
- B = K4 + K2 (tiles poza drutem w odpowiedziach/zdarzeniach `State`; availability-batch). Allowlista: `rust-port/engine/src/bridge.rs` (kształt `EngineState` na drucie, `tileCount`), `rust-port/engine/tests/bridge_contract.rs` (:1236 itd.), `src-tauri/frontend-v2/src/main.ts` (:20, :247), `src-tauri/frontend-v2/src/controller/bridgeTypes.ts`/`commands.ts` (typy), ewentualnie `controller/newGameCatalog.ts`/`main.ts:156-196` dla K2. Zależność: B po A (inna zmiana tego samego handlera w bridge.rs).

## 7. Pytania ABC (bez progów)

1. K4: czy odpowiedź/zdarzenie `State` ma przestać zawierać `map.tiles` (mapa tylko przez `render_session`/`get_render_map`), czy zostawić tiles dla przyszłych konsumentów (np. własny front 2D/narzędzia)? Rekomendacja: usunąć z drutu, bo web nie serializuje mapy, front jej nie używa, a pełna mapa jest dostępna przez `get_render_map`. To decyzja o kontrakcie, nie o liczbie.
2. K5: czy domyślna sesja z wygenerowaną mapą przy starcie ma zostać (NIE rekomendowane do zmiany tu)?

## 8. Weryfikacja i ograniczenia

- Zmiany w repo: tylko ten plik. Harness i pomiary poza repo (scratchpad), bez `gra/`, bez Tauri.
- NIE_ZMIERZONO: czas `JSON.parse`/przesyłu w WebView; rzeczywisty rozmiar wywołania startowego w IPC (nieuchwycone w `ipc.json`); czas generowania mapy domyślnej przy starcie.
- `git diff --check`: czysto (patrz raport operatora).
