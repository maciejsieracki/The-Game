STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LOD-OKNO-BRYLY-20261230
GOAL: Okno map3d na każdym poziomie oddalenia pokazuje te same warstwy terenu i dekoru co web (pin 07d2fbd72).

## ZMIANY/COMMIT

Commit z kodem: `a84f8a9b8e` (baza `ba3deb8f51`, przed nim commit dispatchu `6aae735e53`). Ten raport jest w osobnym, następnym commicie.

Przyczyna: `SessionScene::world_batches` składała listę okna z całego terenu; `styledDecor` działał tylko na las, dżunglę, wydmy i oazy.

- `src-tauri/src/gpu3d/scene.rs`: scena trzyma `styledDecor` kamery (`set_zoom_flags`, także po przebudowie w `set_quality`); `world_batches` wycina bryły `solid:*` i brzeg `coast:*` funkcją `retain_terrain_at_zoom`, tą samą co poza oknem. `TerrainBatchCache` trzyma wszystkie warstwy, więc po przybliżeniu wracają te same `Arc`.
- `scene.rs`, `pick_hex`: przy wyłączonym `styledDecor` pick nie trafia już w niewidoczne bryły (web `input/picker.ts:199-212`). Lista picka jest budowana od nowa tylko przy zmianie `styledDecor`.
- `rust-port/renderer/src/gpu/session_map.rs`: `retain_terrain_at_zoom` przyjmuje także `SharedBatch` (ogólny typ, bez zmiany zachowania).
- `src-tauri/src/gpu3d/runtime.rs`: tylko testy (nowy test pętli okna, licznik budowanych list pod `cfg(test)`, `ListWindow::compose` i pomiar `perf_large_map_frame_times` ustawiają flagi jak `World::set_zoom_lod`).
- Progi poziomów: bez drugiej kopii, okno używa `core::zoom_lod` jak dotąd.
- Flagi i warstwy: `tabela-lod.md`. Zrzuty: `lod-przed-po-web.png`.

Ustalenie wobec treści dispatchu: `beachMesh`, `duneMesh`, `hillBumpMesh` i `dekorGroup` w stylu gry (`roblox`) nie mają instancji (`scene.ts:1822-1952, 1909, 1922`), więc nie ma czego chować. Wydmy i oazy gry to `styledOverlays` pod `styledDecor` i port chował je poprawnie już wcześniej.

## Kryteria końca

1. `tabela-lod.md`: PRAWDA.
2. Od poziomu 2 bryły i brzeg znikają, po przybliżeniu wracają, mgła poprawna po obu przejściach: PRAWDA (test pętli okna; liczby w tabeli: trójkąty portu po zmianie równe web na poziomach 0-4: 444704, 444704, 112136, 112136, 108338).
3. Zrzuty poziomów 1, 2, 4 i różnice: PRAWDA. MAE względem web po zmianie 0,189 / 0,029 / 0,019 (przed: 0,189 / 2,900 / 0,886). Zostają różnice pikseli na krawędziach, największe spójne skupisko 5 px (próg 16). Różnic warstw brak.
4. Brak budowania list od nowa: PRAWDA. Test liczy budowy: 0 przy zmianie oddalenia w obrębie poziomu, przy staniu i przesuwaniu kamery; dokładnie 1 na zmianę poziomu; po powrocie te same partie terenu (`Arc::ptr_eq`).
5. Test przez pętlę okna: PRAWDA. `window_loop_drops_solids_and_shore_from_level_2_like_the_web` (kółko, `route_cmd`, `tick_camera`, `World::render`, lista `draw.batches`); drugi test `window_pick_ignores_the_solids_the_zoom_hides`.

Czerwienienie po cofnięciu (mutacje na kopii pliku, plik przywrócony):

| mutacja | test pętli okna | test picka |
|---|---|---|
| bez `retain_terrain_at_zoom` w `world_batches` | czerwony (`level 2: solid:gora`) | zielony |
| pick zawsze z bryłami | zielony | czerwony |
| `set_zoom_flags` nie zapisuje `styledDecor` | czerwony | czerwony |

Test funkcji `zoom_lod_flags` nie jest tu używany jako dowód.

## TESTY

PRZED (kod z `HEAD` przed zmianą): `cargo test --features gpu3d --lib -- gpu3d::scene:: gpu3d::runtime::`: 64 zielone, 0 czerwonych, 6 pominiętych (`ignored`). Pomiar PRZED pokazał na poziomach 2-4 nadmiar 193212 trójkątów (1614 brył wzgórz i gór, 1355 instancji brzegu).

PO (Rust 1.100.1):

- `src-tauri`: `cargo test --features gpu3d --lib`: 397 zielonych, 0 czerwonych, 13 `ignored`.
- `src-tauri`: clippy `--all-targets -D warnings` z cechą `gpu3d` i bez: czyste; `cargo fmt --check`: czysto.
- `rust-port/renderer`: fmt czysto; clippy `--features gpu --all-targets`: czyste; `cargo test --features gpu --lib -- session_map fog_of_war list_cache terrain`: 8 zielonych.
- `git diff --check`: czysto.
- `frontend-v2`: `typecheck` 0; `node --test` (jawna lista `tools/*.test.mjs` i `src/i18n/i18n.test.mjs`): 214 testów, 209 zielonych, 0 czerwonych, 5 pominiętych; `npm run check` 0; `harness:i18n` PASS; `typecheck:harness` 0.
- `node tools/i18n/check-new-code-en.mjs --base ba3deb8f… --head HEAD`: kod 0, 0 trafień, 1 ostrzeżenie (nazwa wariantu `Nakladka::Brak`).
- `node tools/bramki-przed-push.mjs --base ba3deb8f…`: kod 0, szybkie bramki zielone. NIE URUCHOMIŁ (tylko CI albo `--pelne`): m.in. pełne `renderer-testy`, `renderer-clippy` (zrobiony osobno wyżej), `client-testy`, `frontend-v2-testy-node` (zrobione osobno wyżej), workflowy CI.
- `bridge_contract`: nie dotyczy (`lib.rs` bez zmian).

NIE_ZMIERZONO: natywne okno, Windows, czas klatki, pełne testy `rust-port/renderer`.

## Próbne scalenie (`git merge-tree`, HEAD z commitem kodu)

| gałąź | SHA | wynik |
|---|---|---|
| `claude-d2-esc-nakladki-fc` (D2-91) | `2bc8bf483e` | czysto |
| `claude-d2-pixelratio-fc` (D2-92) | `d41fbb2289` | czysto |
| `claude-d2-minimapa-kamera-fc` (D2-14) | `6dda2dd29d` | czysto |
| `claude-d2-podpowiedzi-fc` (D2-70) | `d050e5928c` | czysto |
| `claude-d2-blokada-okien-fc` (D2-78) | `01c2b0bdea` | czysto |
| `claude-d2-awaria-gpu-fc` | `55572e35a5` | czysto |
| `claude-wip/d2-bitwa-dzwieki` | `2e9c14c9a9` | czysto |
| `claude-wip/d2-klawisze-zapisu` | `9f5a6db7c8` | czysto |
| `claude-wip/d2-gen-ekran` | `1b3f2f2985` | konflikt w `frontend-v2/tools/dom-harness/expected-newgame-diffs.json` (pliku ten temat nie zmienia) |
| wip `civ3-claude-20261220` | `ede04721a5` | czysto |

Scalone drzewo z wip (`ede04721a5`) zbudowane i sprawdzone: `gpu3d::scene::` i `gpu3d::runtime::`: 66 zielonych, 0 czerwonych.

## Uwagi

- Sesja silnika daje dziś tylko równiny, wzgórza, las i wodę (`rust-port/engine/src/domain/render_frame.rs:395-402`), więc w grze okno nie ma jeszcze gór ani brzegu. Zmiana działa na wzgórzach z silnika; góry i brzeg w testach i na zrzutach są domalowane w DTO. Nie zmieniane (poza allowlistą).
- Pick bez niewidocznych brył to rozszerzenie listy warstw z dispatchu; bez niego okno trafiałoby w bryłę, której nie rysuje, czyli w błąd opisany i naprawiony w web (`picker.ts`, R-RUCH-WZGORZA).
- Pomocnik `draw` w `e2e_tests.rs` (nie zmieniony) bierze obiekty dla oddalenia kamery, a teren wg flag zapisanych w scenie. Jest tylko testowy i nie zmienia obrazu okna.
- Narzędzia pomiaru (tymczasowy test-sonda, łatka strony web) leżały poza repozytorium albo były usuwane przed commitem.

BLOKADY: brak.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
