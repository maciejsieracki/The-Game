STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LOD-OKNO-BRYLY-20261230
GOAL: Okno map3d na każdym poziomie oddalenia pokazuje te same warstwy terenu i dekoru co web.
ZMIANY/COMMIT: oceniany stan 643b8a32a5ef6b4095500c5cbcbadd19c7dbe3b6 (gałąź claude-wip/d2-lod-bryly). Final Control nie zmieniał kodu i nie commitował.
RUNDY: 1/10

## Zarzuty

1. **NAPRAW** (zarzut zasadny; naprawa już wykonana w 7e1bacd041, nie wymaga dalszej pracy).
   - `src-tauri/src/gpu3d/scene.rs:4061-4062` ma obie linie, funkcja `desert_dto` zaczyna się w linii 4063. Tekst jest identyczny z bazą ba3deb8f51 (tam linie 3974-3975).
   - `#[allow(clippy::type_complexity)]` nie wrócił. Clippy `--all-targets -- -D warnings` z cechą gpu3d i bez: kod 0.
   - Commit 7e1bacd041 dodaje tylko te 2 linie.
   - Teza z odpowiedzi "397 zielonych, 0 czerwonych": potwierdzona (397 passed, 0 failed, 13 ignored).

## Zakres

- merge-base(HEAD, ba3deb8f51) = ba3deb8f5172f63c2791cb13a8ec087561d5a794.
- Zmienione: `runs/<ID>/**` (6 plików), `src-tauri/src/gpu3d/{runtime,scene}.rs`, `rust-port/renderer/src/gpu/session_map.rs`. Wszystko w allowliście. W rendererze uogólniona jest tylko sygnatura istniejącej `retain_terrain_at_zoom` (`Borrow<TerrainBatch>`), żeby przyjęła listę `SharedBatch`.
- Brak zmian w `gra/`, `rust-port/engine`, `.github/`. `object_batches_with_units` nietknięte.

## Kryteria końca

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1. `tabela-lod.md`: warstwa, flaga i plik:linia weba, port przed i po na poziomach 0-4, ocena | Plik przeczytany: tabela flag i tabela warstw mają te kolumny. `git show 07d2fbd72:...` potwierdza: `zoomLod.ts:36-115` (progi i flagi), `scene.ts:3349-3410`, `:3507-3523`, `:1804/1813` (0 instancji), `:1909` (`DEKOR_ENABLED=false`), `:1970-1982`, `:3642-3650`, `mapRenderStyle.ts:40`, `main.ts:44286-44289`, `picker.ts:199-212` | spełnione |
| K2a. Od poziomu 2 bryły gór i wzgórz oraz brzeg znikają | `cargo test ... window_loop_drops_solids window_pick_ignores_the_solids` z `--nocapture`: 2 passed, brak SKIPPED. `check_level` na każdym poziomie 0-4: `solid:gora`, `solid:wzgorze`, `coast:` tylko na 0-1, `prism:` zawsze | spełnione |
| K2b. Wracają po przybliżeniu | Ten sam test: po powrocie do poziomu 0 te same `Arc` co przed oddaleniem | spełnione |
| K2c. Mgła poprawna po obu przejściach | Ten sam test, pętla `far_first` true i false: widoczny = 1,0, odkryty = jasność przygaszona, nieznany = brak bryły | spełnione |
| K3. Zrzuty port i web na poziomach 1, 2, 4; różnice wypisane | `lod-przed-po-web.png` (1936x2520) obejrzany: kolumny przed / po / web. Porównanie pikseli kolumn (PIL): cały kadr po kontra web MAE 0,240 / 0,038 / 0,025 na poziomach 1 / 2 / 4; środek x4 0,508 / 0,142 / 0,224. Przed kontra web na poziomie 2: cały kadr 2,944, środek 19,512. Różnice opisane w tabeli (krawędzie rasteryzacji; brak miast, jednostek, granic po obu stronach) | spełnione (zrzutów nie generowałem od nowa) |
| K4. Trzymanie kamery i zoom w obrębie poziomu nie budują list; SharedBatch i `gpu/list_cache.rs` sprawne | Test pętli okna: licznik `LIST_BUILDS` bez przyrostu przy zoomie w poziomie, staniu i przesuwie; dokładnie 1 budowa na zmianę poziomu; graniastosłupy i warstwy po powrocie to te same `Arc` (`ptr_eq`). Testy porównujące z `exported_batches` w pełnym zestawie zielone | spełnione |
| K5a. Test przez prawdziwą pętlę okna i rysowaną listę | `LodLoop`: `route_cmd`, `tick_camera`, `World::render`, odczyt `world.draw.batches` | spełnione |
| K5b. Czerwienieje po cofnięciu | Mutacje przez kopię pliku: m1 bez `retain_terrain_at_zoom` w `world_batches` (oba nowe testy czerwone); m2 `set_zoom_lod` bez `set_zoom_flags` (test okna czerwony); m3 pick z `terrain_pick_scene(true)`, m4 cache picku bez `solids_visible`, m5 `set_quality` gubi flagę (test picku czerwony). Pliki przywrócone, `git status` czysty | spełnione (wyjątek jednej linii: uwaga 1) |
| K5c. Testy nieusunięte i nieosłabione | Liczba `#[test]`: scene.rs 44 -> 45, runtime.rs 26 -> 27; `#[ignore]` bez zmian; diff linii usuniętych: tylko przeniesienie `show_dto`/`apply_dto` do `test_show`/`test_apply` i `set_zoom_shadows` -> `set_zoom_flags` | spełnione |
| K5d. Bramki zielone | patrz TESTY | spełnione |

Kryteria niezmierzalne w tym środowisku: brak wśród pięciu. Natywne okno i Windows: NIE_ZMIERZONO (poza kryteriami; dispatch zabrania uruchamiania aplikacji).

## Uwagi (nie wymagają poprawki przed integracją)

1. `src-tauri/src/gpu3d/runtime.rs:498` (`scene.set_zoom_flags(&self.zoom)` w `World::reload`) nie ma testu. Po jej cofnięciu (m6) pełny zestaw nadal daje 397 passed, 0 failed. Linia jest potrzebna: tymczasowa sonda (reload nowej sceny przy dalekiej kamerze) pokazała 0 paczek `solid:`/`coast:` z linią i 5 bez niej. Kod jest poprawny; to luka w pokryciu, do ewentualnego domknięcia przy następnej pracy nad tym plikiem.
2. Próbne scalenie (`git merge-tree --write-tree`, tylko tekstowe, bez kompilacji scalonego drzewa): `claude-d2-esc-nakladki-fc` 2bc8bf483e, `claude-d2-pixelratio-fc` d41fbb2289, `claude-d2-minimapa-kamera-fc` 6dda2dd29d oraz lokalny ref `origin/rust-port-wip/civ3-claude-20261220` 03680c5258: wszystkie bez konfliktów. Każde sprawdzone osobno.
3. `check-new-code-en` daje 1 ostrzeżenie nieblokujące (`scene.rs:1587`, "Brak"): to nazwa wariantu `Nakladka::Brak`, fałszywy alarm.

## TESTY (świeży worktree na 643b8a32a5, Rust 1.100.1)

- src-tauri `cargo test --features gpu3d --lib`: 397 passed, 0 failed, 13 ignored.
- src-tauri clippy z gpu3d i bez (`--all-targets -D warnings`): 0 / 0. `cargo fmt --check` (src-tauri, renderer): 0.
- rust-port/renderer: `cargo test --locked` 854 passed, 0 failed, 2 ignored; clippy 0.
- rust-port/client: `cargo test --locked` 293 passed, 0 failed; clippy 0.
- frontend-v2: tsc 0, build 0, `npm run check` 0, `node --test` (jawna lista) 691 pass, 0 fail, 5 skipped, `harness:i18n` 0, `typecheck:harness` 0.
- `git diff --check`: 0. `check-new-code-en --base ba3deb8f51`: 0 trafień, 1 ostrzeżenie.
- `node tools/bramki-przed-push.mjs --base ba3deb8f51`: kod 0; szybkie bramki zielone (w tym `frontend-v2-szybkie` z mutacjami i18n), 0 czerwonych, 0 niesprawdzonych.
- NIE URUCHOMIONO: `bridge-contract-cjs`, `bridge_contract` (lib.rs bez zmian), pełny `web_compare`, MSRV 1.88, kroki Windows.
- `CARGO_TARGET_DIR` usunąłem po całej serii bramek i mutacji, nie po każdej osobno. Worktree Final Control usunięty.

BLOKADY: brak.
NASTĘPNY KROK: push na `rust-port-wip/claude-d2-lod-bryly-fc` i integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
