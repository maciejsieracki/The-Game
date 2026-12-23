# Inwentarz dekoracji mapy: web (pin 07d2fbd72) vs renderer Rust — R-CLAUDE-R3D-DEKOR-PARYTET-20261223

Styl gry w pinie = `roblox` (`GAME_MAP_RENDER_STYLE`), więc w `gra/src/render/scene.ts`
`styledTerrain = true` i `useStyledDecor = true`. Gałęzie stylu `civ` / `minecraft`
(stożki lasu, krzewy na wzgórzach `shrubMesh`, płaska plaża `beachMesh`, instancjonowane
wydmy/baseny/palmy) nie są stylem gry i nie są portowane.

| element | web (plik:linia, włączony?) | Rust | dowód |
|---|---|---|---|
| Las (kępy L0–L3) | `scene.ts:2348-2374` (`nakladka===Las`, `lasGeometria`, `lasy-modele.ts`) — WŁĄCZONY | jest: `decor/forest.rs`, `decor/placement/mod.rs`, `gpu/decor.rs::forest_batches` | `tests/decor_web_parity.rs`, `tests/decor_placement_scene.rs`, `tests/gpu_decor.rs` |
| Dżungla (kępy D0–D4) | `scene.ts:2354-2363` (`isWarmJungleForestHex`, `djungla-modele.ts`) — WŁĄCZONY | jest: `decor/jungle.rs` + to samo rozmieszczenie | jw. |
| Polana (L4, pnie) | `scene.ts:1717-1719` (wariant dynamiczny, nie przy budowie) — poza budową sceny | model jest (`forest.rs`), rozmieszczenie zdarzeniowe poza DTO | `decor_web_parity.rs` (geometria) |
| Góry (bryły G0–G4) | `scene.ts:2419-2434` (`goraGeometria`, `teren-gory-wzgorza.ts`) — WŁĄCZONY | jest: `decor/relief.rs`, bryły w budowie terenu | `tests/terrain_web_parity.rs`, scena `terrain`/`hills` web_compare |
| Wzgórza (bryły W0–W4) | `scene.ts:2466-2483` (bez `tarasy`) — WŁĄCZONY | jest: `decor/relief.rs` | scena `hills` web_compare |
| Tarasy na wzgórzu | `tarasy-model.ts` (ulepszenie) — WŁĄCZONY | jest: `decor/terraces.rs` + warstwa ulepszeń | `tests/improvements_web_parity.rs` |
| Brzeg: piasek lądu + woda wybrzeża | `scene.ts:2527-2538` (`collectRobloxCoastWaterInst`, `collectRobloxLandCoastSandInst`) — WŁĄCZONY | jest: `terrain/coast.rs` | scena `coast` web_compare, `tests/core_web_parity.rs` |
| **Wydmy pustyni** | `scene.ts:2568-2576` → `mapRenderStyle.ts:1918-1945` `buildStyleDune` (`hash2D(…,9) < 0.34`, ikosaedr `0xffd54a`) — WŁĄCZONY | **BRAK rozmieszczenia przed tematem** (model `decor/style.rs::build_style_dune` był, nieużywany na mapie) → **PORT**: `decor/placement/desert.rs`, `gpu/decor.rs::desert_batches`, `session_map/objects.rs` | `tests/decor_desert_placement.rs` (wektory z wykonania kodu pinu, bit w bit), web_compare przed/po |
| **Oazy pustyni** | `scene.ts:2594-2607` (`rnd()` LCG `:2041-2045` dla KAŻDEGO heksa Pustynia; `<1/6` → `buildOaza()` z `oaza-pustynia.ts:201`, `rotacjaOazy`; `2×palmCount` dodatkowych losowań) — WŁĄCZONY | **BRAK rozmieszczenia przed tematem** (model `decor/desert.rs::build_oaza` był) → **PORT** jw. (`SceneLcg`) | jw. |
| Mikrodekor łąk/równin (kamyki, krzaczki, kwiaty, trawy) | `dekor-laki-rowniny.ts`, `scene.ts:1903-1909` `DEKOR_ENABLED = false` — WYŁĄCZONY | model jest (`decor/meadow.rs`), nie rozmieszczany | nie portować (zgodnie z pinem) |
| Mikrodekor pustyni (część B `oaza-pustynia.ts`) | `scene.ts:96` „NIE wpięty (decyzja A — DEKOR_ENABLED=false)” — WYŁĄCZONY | model jest (`decor/desert.rs` część B), nie rozmieszczany | nie portować |
| Krzewy na wzgórzach (`shrubMesh`), stożki lasu, czapy śniegu, plaża `beachMesh` | `scene.ts:2378-2414` (stożki lasu), `:2438-2462` (szczyt + śnieg), `:2486-2520` (kopiec + krzewy), `:2555-2564` (plaża) — tylko styl `civ` (`useStyledDecor=false`) | brak (celowo) | styl nieużywany w grze |
| Skały / bagno / kry / trzciny | brak w pinie (`types/hex.ts:12-24` — brak terenu bagna/lodu; brak modeli w `render/*`) | brak | `git grep` pinu: brak trafień |
| Ulepszenia, złoża, wioski, obozy | `main.ts` (DEKOR-A) — WŁĄCZONE | jest (`improvements::sync::MapObjectsLayer`) | sceny `improvements`/`resources`/`villages`/`metals`/`animals`/`camps` |

Wpięcie: wydmy/oazy są budowane raz przy `SessionObjects::new` (teren statyczny), ukrywane
na heksach miast i cudów (`hideDecorAtHex`, `scene.ts:3174-3177`), przy mgle pomijane gdy
`fogBrightnessForHex <= 0` i przyciemniane `applyFogDimToObject3D` (`scene.ts:3507-3513`),
rysowane tylko przy `zoomFlags.styledDecor` (razem z lasem).

Rysowanie (GPU): web scala każdą ciężką grupę w jeden mesh (`collapseToMergedMesh`,
`scene.ts:2796-2830`) i rysuje grupę na heks; Rust rysuje każdy rodzaj instancjonowanie —
jedna partia na mesh szablonu (wydma: 1, oaza: tyle co meshy `buildOaza`), jedna instancja na
widoczną nakładkę (`placement × macierz węzła`; wydma: szablon pierwszej wydmy przeskalowany
o `duneW / duneW_szablonu`). Zgodność wierzchołków z grupą weba w świecie: test
`desert_batches_match_group_world_vertices` (tolerancja 1e-4, `f32`). Liczba partii nie
rośnie z liczbą heksów pustyni (`gpu_session_objects.rs`: limit < 2000 partii obiektów).
