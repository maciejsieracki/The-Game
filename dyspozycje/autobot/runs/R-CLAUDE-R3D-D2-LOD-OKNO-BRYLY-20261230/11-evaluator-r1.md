STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LOD-OKNO-BRYLY-20261230
GOAL: Okno map3d na każdym poziomie oddalenia pokazuje te same warstwy terenu i dekoru co web (pin 07d2fbd72).

## ZMIANY/COMMIT

Oceniony commit: `3a62ba222c8f26a24c794e571f399f6bc0a31a7b` (kod: `a84f8a9b8e`), baza `ba3deb8f5172f63c2791cb13a8ec087561d5a794`. Evaluator kodu nie zmieniał i nie commitował; jedyny nowy plik to ten raport.

Zakres diffu (cały przeczytany) mieści się w allowliście: `src-tauri/src/gpu3d/{scene,runtime}.rs`, `rust-port/renderer/src/gpu/session_map.rs` (ogólny typ istniejącej funkcji) i katalog runu. `object_batches_with_units` bez zmian. `lib.rs` bez zmian (`bridge_contract` nie dotyczy).

## Ustalenia

1. `src-tauri/src/gpu3d/scene.rs:4061` (`fn desert_dto`): przy przenoszeniu `show_dto` / `apply_dto` diff skasował też komentarz dokumentujący `desert_dto`, który nie miał się zmienić. Poprawka: przywrócić nad funkcją dwie linie z bazy: `/// The session map with every fourth flat hex a desert, every fourth a` / `/// forest, all visible: DTO, a dune, an oasis and a jungle hex.` Drobne, bez wpływu na działanie. Usunięte razem z nim `#[allow(clippy::type_complexity)]` nie jest potrzebne (clippy czysty).

Uwagi bez wymaganej poprawki:

- Nowy test pętli okna nie przechodzi przez `World::reload` (używa `recompose`). Istniejąca linia `scene.set_zoom_flags(&self.zoom)` w `reload` (`runtime.rs:498`) ma teraz nowy skutek (bryły po wczytaniu nowej sesji przy oddaleniu), a ten test go nie pilnuje. To wniosek z czytania kodu, bez mutacji.
- Największe spójne skupisko różnic (próg 16) wyszło mi 5 / 5 / 3 px (sąsiedztwo 4) na poziomach 1 / 2 / 4; `tabela-lod.md` podaje 5 / 5 / 2. Bez znaczenia dla wniosku.
- Web `GameMap` w porównaniu ma domalowane góry i płytkie morze: silnik ich dziś nie daje (`render_frame.rs`, `terrain_labels`). Raport Operatora mówi o tym otwarcie.

## Kryteria końca (zmierzone samodzielnie)

1. `tabela-lod.md`: PRAWDA. Sprawdziłem flagi i linie w `scene.ts` / `zoomLod.ts` / `picker.ts` na pinie: `styledDecor` chowa góry, wzgórza, las, dżunglę, brzeg i `styledOverlays`; siatki pod `coastDecorInst` i `terrainDetailInst` w stylu `roblox` mają 0 instancji, a `DEKOR_ENABLED = false`.
2. Od poziomu 2 bryły i brzeg znikają, wracają po przybliżeniu, mgła poprawna: PRAWDA. Test pętli okna zielony; bryły wracają jako te same `Arc`.
3. Zrzuty i różnice: PRAWDA. Odtworzyłem obie strony: uruchomiłem w swoim worktree sondę Operatora (port) i jego skrypt web na zbudowanej paczce (1053 pliki `gra/` identyczne z pinem). Trójkąty web = port na poziomach 0-4: 444704, 444704, 112136, 112136, 108338. MAE na poziomach 1 / 2 / 4: 0,189 / 0,029 / 0,019 (zgodne z raportem). Wariantu PRZED nie budowałem osobno.
4. Brak budowania list od nowa: PRAWDA. Test liczy budowy, a mutacja usuwająca wczesny powrót w `set_zoom_lod` go czerwieni. `list_cache.rs` bez zmian.
5. Test przez pętlę okna i rysowaną listę: PRAWDA (`route_cmd`, `tick_camera`, `World::render`, `draw.batches`).

Mutacje (własne, na kopii pliku; uruchamiane oba nowe testy):

| mutacja | pętla okna | pick |
|---|---|---|
| bez `retain_terrain_at_zoom` w `world_batches` | czerwony | czerwony |
| pick zawsze z bryłami | zielony | czerwony |
| `set_zoom_flags` nie zapisuje `styledDecor` | czerwony | czerwony |
| `set_zoom_lod` nie woła `set_zoom_flags` | czerwony | zielony |
| `retain` zostawia brzeg | czerwony | zielony |
| klucz cache picka bez `solids_visible` | zielony | czerwony |
| `set_quality` gubi `zoom_styled_decor` | zielony | czerwony |
| `set_zoom_lod` bez wczesnego powrotu | czerwony | zielony |

Każda z 8 mutacji czerwieni co najmniej jeden test. Istniejące testy nie zostały usunięte ani osłabione: `exported_batches` i `terrain_batch_count` stosują to samo `retain_terrain_at_zoom`, a `show_dto` / `apply_dto` delegują do przeniesionych funkcji.

## TESTY

Rust 1.100.1, własny świeży worktree (usunięty po ocenie, `.target` też):

- `src-tauri`: `cargo test --features gpu3d --lib`: 397 zielonych, 0 czerwonych, 13 `ignored`.
- `src-tauri`: clippy `--all-targets -D warnings` z cechą `gpu3d` i bez: czyste; `cargo fmt --check`: czysto.
- `rust-port/renderer`: fmt czysto; clippy `--features gpu --all-targets`: czyste; `cargo test --features gpu --lib`: 154 zielone.
- `git diff --check`: czysto.
- `frontend-v2`: `npm run build` 0 (potrzebne dla Tauri); `typecheck` 0; `node --test` (jawna lista): 214 testów, 209 zielonych, 0 czerwonych, 5 pominiętych; `check` 0; `harness:i18n` 0; `typecheck:harness` 0.
- `check-new-code-en.mjs`: kod 0, 1 ostrzeżenie (`Nakladka::Brak`).
- `bramki-przed-push.mjs --base ba3deb8f…`: kod 0 (szybkie bramki zielone; długie i tylko-CI nieuruchomione przez to narzędzie).
- Próbne scalenie (`merge-tree`) z `2bc8bf483e`, `d41fbb2289`, `6dda2dd29d`, `d050e5928c`, `01c2b0bdea`, `55572e35a5` i wip `ede04721a5`: czyste. Scalonego drzewa sam nie budowałem.

NIE_ZMIERZONO: natywne okno, Windows, czas klatki, pełne testy integracyjne `rust-port/renderer` (w tym `web_compare`).

BLOKADY: brak.
RUNDY: 1/10
NASTĘPNY KROK: Obrona (ustalenie 1), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
