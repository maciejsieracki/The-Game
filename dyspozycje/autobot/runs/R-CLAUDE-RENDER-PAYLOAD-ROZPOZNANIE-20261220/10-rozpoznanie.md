# R-CLAUDE-RENDER-PAYLOAD-ROZPOZNANIE-20261220 — rozpoznanie (tylko odczyt), runda 1/5

BAZA: f24bb6591. Pomiar: jednorazowy harness poza repo (kopia źródeł w `pomiar/`, nie jest częścią gry): `payload-probe` buduje sesję z IDENTYCZNYM `create_session` jak próba natywna (params z `runs/R-CLAUDE-NATIVE-MAPA-DUZA-20261220/ipc.json`, seed 13732, Standardowy 168×120), woła `GetRenderMap`/`GetRenderFrame` przez `EngineBridge` i liczy bajty JSON per pole. Sprawdzenie zgodności: map 1 394 517 + frame 3 549 801 + obwiednia `{"sessionGeneration":1,"map":…,"frame":…}` 39 = **4 944 357 B = dokładnie zmierzone w próbie natywnej**.

## 1. Skąd 4,9 MB (stan PRZED, tura 1, 20 160 kafli)

`render_session` (`src-tauri/src/lib.rs:208`) zwraca `RenderSessionSnapshot { sessionGeneration, map, frame }` (struct `RenderSessionSnapshot`, `lib.rs:173`) = pełne `RenderMapPayload` + `RenderFramePayload`, serializowane serde_json do jednego łańcucha JSON.

| Pole | Bajty | Udział całości | Uwaga |
|---|---:|---:|---|
| `frame.hexState[]` (20 160 × ~174 B) | 3 506 280 | 70,9 % | 9 pól na kafel (`HexDynDto`, `rust-port/view-model/src/map.rs:138-157`), bez `skip_serializing_if`, więc nulle i `false` są wysyłane |
| – `coveringImprovement` | 564 480 | 11,4 % | 100 % `false` |
| – `villagePresent` | 463 680 | 9,4 % | 100 % `false` |
| – `improvementKey` | 443 520 | 9,0 % | 100 % `null` |
| – `ulepszenie` | 403 200 | 8,2 % | 100 % `"brak"` |
| – `ulepszenia` | 362 880 | 7,3 % | 100 % `null` |
| – `nakladka` | 361 307 | 7,3 % | 92,2 % `"brak"`; 1 573 kafli `"las"` |
| – `terraces` | 342 720 | 6,9 % | 100 % `false` |
| – `roadMask` | 262 080 | 5,3 % | 100 % `0` |
| – `zloze` | 262 080 | 5,3 % | 100 % `null` |
| – nawiasy/przecinki obiektów | ~42 k | 0,8 % | |
| `map.hexes[]` (20 160 × ~69 B) | 1 394 432 | 28,2 % | `HexStaticDto` (`map.rs:92-99`) |
| – `coord {q,r}` | 492 480 | 10,0 % | 100 % wyprowadzalne z indeksu: `hexes[i].coord == (i % width, i / width)` (kontrakt `map.rs:121-123`, `validate_map`); zweryfikowane na 20 160/20 160 |
| – `terenBazowy` | 458 432 | 9,3 % | 3 wartości: morze 12 704 (63 %), rownina 6 658, wzgorza 798 |
| – `rzekaKrawedzie` | 403 200 | 8,2 % | 100 % `[]` (rzeki w sesji nieobecne — MAPGEN-C/D jeszcze nie wpięte; patrz ryzyko §4) |
| `frame.fog.state[]` | 40 330 | 0,8 % | 20 160 liczb 0/1/2; w ramce tury 1 tylko {0,2} |
| reszta ramki (territory, cities, units, owners, overlays, stacks, viewer, reveal, turn…) | ~3 200 | 0,07 % | |
| reszta mapy (`width`,`height`,`seed`,`rivers`,`riverRenderPaths`) | ~75 | ~0 % | |

Wniosek: **~99,9 % ładunku to dane per kafel, z czego prawie wszystko to wartości domyślne lub wyprowadzalne z indeksu**. Efektywna informacja (3 typy terenu + 1 573 kafli lasu + mgła 0/2) to kilkadziesiąt kB.

Pozostałe duże odpowiedzi IPC w tej samej próbie (`ipc.json`, `resLen`): `get_new_game_catalog` 9× po 1,35–1,42 MB = 12,25 MB; `create_session` 1 300 348 B (z czego `state.map.tiles[]` 1 298 118 B: `position`/`terrain`/`passable` × 20 160). Razem 18,49 MB przez IPC dla jednego „Nowa gra”; `render_session` to 26,7 %. Front czyta z `create_session` tylko `state.map.width/height` i `tiles.length` (`src-tauri/frontend-v2/src/main.ts:20,247`).

## 2. Kto konsumuje ładunek (front i Rust)

Front (`src-tauri/frontend-v2/src`): jedyny konsument `render_session` to `main.ts:235-299`.
- `map`: `projectVisibleMap` (`src/rendering/visibleMap.ts:84-135`) używa tylko `width`, `height`, `hexes[].coord` (walidacja zakresu + duplikaty), `hexes[].terenBazowy`, `rivers`, `riverRenderPaths`. `rzekaKrawedzie` jest w typie (`visibleMap.ts:10`), ale nieczytane.
- `frame`: typ `{turn, units, hexState}` (`main.ts:27`), czytane tylko `frame.turn` (`main.ts:256`) i — dopiero po rozwinięciu `<details>` — pełny zrzut `JSON.stringify(…, null, 2)` (`main.ts:282`, leniwie, nie blokuje pierwszego rysunku). `hexState` i `fog` NIE są używane przez front.
- Pozostałe konsumpcje DTO mapy/ramki w froncie to tylko typy (`viewmodel/types.ts:1941-1990`, `controller/bridgeTypes.ts`), nie ścieżka `render_session`.

Rust: `render_session` buduje `RenderClient` (`lib.rs:213`), który w procesie, bez JSON, składa `MapStatic::from_dto` + scenę (`rust-port/client/src/lib.rs:447-466`, `on_state_changed_for_generation` :505) — tak działa także przyszły natywny renderer 3D (`rust-port/renderer/src/decor/placement/mod.rs:184-200` czyta `hex_state` równoległe do `map.hexes` jako struktury Rust). Po złożeniu sceny shell **klonuje** `last_map`/`last_frame` (`lib.rs:102,127` oraz `lib.rs:222-228`) tylko po to, żeby je wysłać do frontu. Czyli dane do JSON-a są pełną kopią, której Rust-renderer nie potrzebuje przez IPC.

## 3. Jak robi to web (pin 07d2fbd72)

Web nic nie serializuje do renderu: `GameMap.hexes` (obiekt klucz `"q,r"` → `Hex`) jest czytany w procesie przez `render/*` (np. `gra/src/render/cities.ts:488`, `cityOkolicaOverlay.ts:63`, `mapRenderStyle.ts:80-81`). Serializacja/klonowanie w webie występuje tylko (a) `postMessage` z workera generatora (`gra/src/map/genWorker.ts:36-43`, structured clone, raz przy generacji) i (b) zapis gry: `gra/src/map/mapSnapshot.ts` — web SAM trafił na ten sam problem (surowy JSON 168×120 ≈ 4,1 MB) i rozwiązał go formatem kolumnowym + słownik stringów + listy rzadkie `[indeks, wartość]` dla pól rzadkich (`zloze`, `ulepszenia`, `improvementKey`), nagłówek pliku `mapSnapshot.ts:1-38`. Zalecany kierunek redukcji ma więc precedens w webie (parytet duchem), a pole-per-kafel „wszystko wprost" jest cechą portu, nie weba.

## 4. Pomiar rozkładu czasu (Rust, to samo wejście)

| Etap | release | dev (unoptimized; binarka próby natywnej była dev: `civ3-target/debug/civ-desktop`, README harnessu :16-29) |
|---|---:|---:|
| `create_session` w silniku | 39–49 ms | 285–340 ms |
| `GetRenderMap` | 13–16 ms | 26–29 ms |
| `GetRenderFrame` | 22–26 ms | 62–73 ms |
| `RenderClient` map+MapStatic (kumul.) | 13–20 ms | 35–37 ms |
| `RenderClient` + ramka + scena (kumul.) | 74–99 ms | 271–306 ms |
| serde `to_value`+`to_string` map+frame | 37–50 ms | 181–203 ms |
| `JSON.parse` 4,94 MB (Node 22, proxy dla WebView) | 14,8 ms (śr. 20 powt.) | — |
| `JSON.parse` samej mapy 1,39 MB | 4,4 ms | — |

Interpretacja (z zastrzeżeniem): zmierzone w próbie 366 ms „create_session→start render_session" zgadza się z dev-owym `create_session` w silniku (285–340 ms) — NIE z rozmiarem render_session. Pozostałe ~505 ms (876 − 5 − 366) „render_session→mapa na ekranie" w dev to w przybliżeniu: kompozycja `RenderClient` ~270–300 ms + serializacja ~100–200 ms + transfer/`JSON.parse`/SVG (NIE_ZMIERZONO osobno w WebKitGTK). **Rozmiar JSON to więc ok. jedna czwarta do jednej trzeciej czasu tej fazy; reszta to dev-owy narzut Rust i nie zniknie po samej kompresji ładunku.** Czas transferu IPC `ipc://localhost` oraz parse w WebKitGTK: NIE_ZMIERZONO (brak instrumentacji natywnej; wymagałaby zmiany `main.ts`/harnessu).

## 5. Propozycje redukcji (PRZED → PO; PO = prototyp na zmierzonym ładunku, NIE wdrożone)

Prototyp liczony Pythonem na `map.json`/`frame.json` wygenerowanych harnessem (ten sam seed). Warianty dotyczą TYLKO odpowiedzi `render_session` (DTO powłoki `RenderSessionSnapshot`, `lib.rs:173`), nie kontraktu `engine_command`/`GetRenderMap`/`GetRenderFrame`.

| # | Wariant | Rozmiar odp. | Redukcja | Ryzyko dla kontraktu mostu |
|---|---|---:|---:|---|
| 0 | stan obecny | 4 944 357 B | — | — |
| R1 | tylko `frame`: `hexState` rzadkie `[[indeks,{pola≠domyślne}]]` + `fog` RLE | 1 439 593 B | −70,9 % | niskie: front nie czyta `hexState`/`fog`; zmiana typu `RenderSessionSnapshot.frame` w `main.ts:27` |
| R2 | tylko `map`: kolumnowo (`dict`, `terrainRle` 853 przebiegi, `rzekaSparse`), bez `coord` | 3 555 568 B | −28,1 % | średnie: `projectVisibleMap` oczekuje `RenderMapDto` z `hexes[].coord` (`visibleMap.ts:8-14`) — wymaga dekodera `expandMap` albo przepisania projekcji; testy `visibleMap*.test.mjs` |
| R1+R2 | oba (RLE terenu) | 50 804 B | −99,0 % | j.w.; `terrainRle` zależy od struktury mapy (kontynenty → mało przebiegów; w najgorszym razie 20 160 par ≈ 280 kB) |
| R1+R2 (idx) | oba, teren jako tablica indeksów `[0,1,2…]` (bez RLE) | 85 537 B | −98,3 % | j.w., stały rozmiar niezależny od układu |
| R1+R2 (b64) | oba, teren jako base64 bajtów | 72 101 B | −98,5 % | wymaga dekodowania base64 w froncie; wygoda nieproporcjonalna do zysku vs idx |
| R3 | `frame` zredukowany do `{turn}` (bez `hexState`, `fog`, reszty) | 5 787 B (z mapą RLE) | −99,9 % | ZMIANA ZNACZENIA: usuwa z IPC dane ramki, które front i tak ignoruje; blokuje przyszły front 2D/3D czytający `frame` z IPC — wtedy wrócą przez `engine_command{GetRenderFrame}`; wymaga decyzji produktowej (patrz §7) |
| R4 | kompresja gzip całego ładunku (referencja) | 72 999 B | −98,5 % | brak natywnej obsługi w `ipc://` Tauri 2.11; wymagałaby własnego dekompresora w WebView; NIE rekomendowane (CPU po obu stronach, a struktura rzadka kompresuje się „za darmo" lepiej przez format) |

Wartość graniczna (skalowanie): R1 rośnie z liczbą kafli NIEdomyślnych, nie z polem mapy. Po wpięciu MAPGEN-C/D (rzeki, wioski, złoża w stanie sesji) i w trakcie gry (ulepszenia, drogi) liczba wpisów rzadkich wzrośnie; typowo ułamek procent kafli, więc rząd 10^1–10^2 kB, nie MB. `rzekaSparse` analogicznie. Mgła w trakcie gry ma wartości 0/1/2 w plamach; RLE jest w najgorszym przypadku ~2 bajty/przebieg, a fallback to tablica 20 160 cyfr (~40 kB).

Oszczędności po stronie Rust (niezależne od formatu): R5 — usunąć klony `last_map.clone()`/`last_frame.clone()` (`lib.rs:102,127`) i końcowe `source.last_*.clone()` (`lib.rs:222-228`) przez przekazanie własności/enkodowanie bezpośrednio z `&MapViewDto`; R6 — w profilu dev ustawić `[profile.dev.package."*"] opt-level = 3` w `src-tauri/Cargo.toml` (dev-owa kompozycja `RenderClient` ~270–300 ms vs 74–99 ms w release; dotyczy tylko budowy dev używanej przez harness natywny, NIE zmienia kodu gry). Zysk R5/R6: NIE_ZMIERZONO w aplikacji (harness w release/dev pokazuje rząd wielkości różnicy dev↔release, ~3–4× na składowych).

## 6. Plan tematów A/B (bez wdrażania; każdy: dwie części, jedna naraz, SONNET — to „programowanie wokół 3D", nie `rust-port/renderer`)

**RENDER-PAYLOAD-A (kontrakt powłoki + Rust)** — nowe DTO `render_session` (kompaktowe), bez zmiany `engine_command`.
- Allowlista: `src-tauri/src/lib.rs` (struct `RenderSessionSnapshot` + funkcja kodująca; sygnatura komendy `render_session` BEZ zmian — test tekstowy `rust-port/engine/tests/bridge_contract.rs:1330-1334` pilnuje `#[tauri::command]\nfn render_session(` i `generate_handler![engine_command, render_session]`), ewentualny nowy plik `src-tauri/src/render_payload.rs` (wraz z testami jednostkowymi: kodowanie RLE/rzadkie, wynik dla fixture 168×120 ≤ próg, round-trip), `src-tauri/Cargo.toml` (R6, opcjonalnie, osobno).
- Kryteria: dla seed 13732/Standardowy rozmiar odpowiedzi ≤ ustalony próg (decyzja ABC), round-trip dekoder↔DTO bez straty (porównanie z `MapViewDto`/`HexDynDto`), `cargo test -p civ-desktop`, `cargo fmt --check`.
- Zależności: nie dotyka `rust-port/view-model` ani `engine`.

**RENDER-PAYLOAD-B (front + harness)** — dekoder i konsumpcja.
- Allowlista: `src-tauri/frontend-v2/src/main.ts` (typ `RenderSessionSnapshot` :24-28, `rendered.frame.turn`, zrzut JSON), `src/rendering/visibleMap.ts` (+ `expandMap` albo projekcja z kolumn), `src/rendering/visibleMap.test.mjs`, `visibleMapSvg.test.mjs`, `src/main.session-render.test.mjs`, `tools/native-harness/run-newgame.mjs` (kryterium PASS nie zależy od `res.length`, ale raport czasów tak), ewentualnie `tools/` Chromium `harness:mapa-duza` (`run-newgame.mjs` :84 sprawdza `paths>0` — bez zmian).
- Kryteria: testy `.mjs` + `tsc`; próba natywna (osobna zgoda ABC wg stałej zasady) — porównanie rozmiaru odpowiedzi i czasu klik→klatka.

**Poza zakresem tego rozpoznania, do osobnych tematów (większy wpływ na „Nowa gra" jako całość):**
- RENDER-PAYLOAD-C: `create_session` 1,3 MB (`state.map.tiles` powielają mapę; front czyta tylko `width/height/tiles.length`) — ale `EngineState.map` jest częścią stabilnego kontraktu stanu i zapisów (ryzyko wyższe: testy `bridge_contract`, `p4_save_load_bridge`); wymaga rozpoznania zależności od `tiles`.
- RENDER-PAYLOAD-D: `get_new_game_catalog` 9× po ~1,35 MB (12,25 MB) — katalog statyczny wysyłany przy każdej zmianie epoki/civ w kreatorze; rozwiązanie: cache po stronie frontu albo delta; osobne rozpoznanie.

## 7. Pytania do właściciela (ABC, NIE rozstrzygam — decyzje progów i zakresu)

1. Zakres ramki w odpowiedzi `render_session`: (A) tylko `turn` + mapa kompaktowa [R3, najmniejsze], (B) rzadki `hexState` + RLE mgły + `turn` [R1, zachowuje semantykę DTO], (C) bez zmian ramki, tylko mapa. Rekomendacja: B (zachowuje wszystko, co przyszły widok potrzebuje, koszt ~1,4 MB→kilkadziesiąt kB w praktyce).
2. Próg docelowy rozmiaru odpowiedzi (np. ≤ 100 kB / ≤ 500 kB) — liczbowy próg = decyzja właściciela.
3. Czy włączyć `[profile.dev.package."*"] opt-level` (R6) — zmienia czas budowy i czasy dev.

## 8. Ograniczenia pomiaru (uczciwie)

- Rozmiar JSON: ZMIERZONY (zgodny co do bajta z próbą natywną, 4 944 357 B). Rozkład per pole: ZMIERZONY dla tury 1 (nowa sesja, bez ulepszeń, wiosek, rzek).
- Czasy Rust: ZMIERZONE w osobnym procesie (harness), nie w oknie Tauri; próba natywna miała jeden pomiar końcowy (876 ms), rozrzut NIE_ZMIERZONO.
- Czas IPC `ipc://` i `JSON.parse` w WebKitGTK: NIE_ZMIERZONO (Node 22 jest tylko przybliżeniem dolnym).
- Rozmiary „PO": wyniki prototypu na zmierzonym ładunku; nie ma wdrożonego kodu, więc rzeczywisty rozmiar i czas po zmianie NIE_ZMIERZONO.
- Zakres weba: dowód z `git show/grep` na pin 07d2fbd72 (pliki wyżej); render weba czyta obiekty w procesie, nie ma odpowiednika IPC.
