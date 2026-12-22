# Pomiary R-CLAUDE-R3D-WYDAJNOSC-DUZA-MAPA-20261222

Warunki (identyczne PRZED/PO): `cargo test --release --features gpu3d --lib perf_large_map -- --ignored --nocapture`
(src-tauri/src/gpu3d/runtime.rs, `perf_large_map_frame_times`); sesja domyślna 168x120 po `FoundFirstCity`,
offscreen 1280x800, adapter headless (llvmpipe, CPU), 5 klatek po 1 klatce rozgrzewki, średnia.
Kadr „start” = `CameraController::for_world_map`, „maxZoom” = ten sam fokus z `dist = dist_limits().1`.
Preset: `set_quality(tier, Medium)`; MSAA 4x tylko w `High` (`ctx.set_antialias`). Cienie wg `zoom_flags_at`.
„CPU batche” = etykiety/ikony miast tej klatki + skład listy rysowania (bez uploadu/GPU);
„klatka” = CPU+GPU do zakończenia `device.poll(wait)`; llvmpipe nie rozdziela CPU/GPU (GPU = CPU),
więc czas GPU osobno: NIE_ZMIERZONO (brak timestamp query na llvmpipe w tej ścieżce).

| kadr | preset | ścieżka | CPU batche ms | CPU+GPU klatka ms | batche | draw calle | trójkąty |
|---|---|---|---|---|---|---|---|
| start | Low | PRZED (legacy) | 2.0 | 133.0 | 538 | 538 | 442802 |
| start | Medium | PRZED (legacy) | 2.2 | 146.0 | 538 | 538 | 442802 |
| start | High | PRZED (legacy) | 3.5 | 215.7 | 538 | 538 | 442802 |
| maxZoom | Low | PRZED (legacy) | 2.8 | 159.3 | 538 | 538 | 442802 |
| maxZoom | Medium | PRZED (legacy) | 3.6 | 161.2 | 538 | 538 | 442802 |
| maxZoom | High | PRZED (legacy) | 3.6 | 186.4 | 538 | 538 | 442802 |

Przebieg PO (ten sam test; legacy = ścieżka sprzed zmiany, cached = nowa ścieżka okna):

| kadr | preset | ścieżka | CPU batche ms | CPU+GPU klatka ms | batche | draw calle | trójkąty |
|---|---|---|---|---|---|---|---|
| start | Low | legacy | 2.3 | 181.9 | 538 | 538 | 442802 |
| start | Low | PO (cached) | 0.3 | 36.9 | 538 | 538 | 442802 |
| start | Medium | legacy | 1.9 | 140.7 | 538 | 538 | 442802 |
| start | Medium | PO (cached) | 0.3 | 39.2 | 538 | 538 | 442802 |
| start | High | legacy | 5.0 | 225.5 | 538 | 538 | 442802 |
| start | High | PO (cached) | 0.3 | 59.9 | 538 | 538 | 442802 |
| maxZoom | Low | legacy | 1.9 | 128.0 | 538 | 538 | 442802 |
| maxZoom | Low | PO (cached) | 0.3 | 36.4 | 538 | 538 | 442802 |
| maxZoom | Medium | legacy | 2.3 | 160.7 | 538 | 538 | 442802 |
| maxZoom | Medium | PO (cached) | 0.2 | 27.8 | 538 | 538 | 442802 |
| maxZoom | High | legacy | 2.1 | 194.4 | 538 | 538 | 442802 |
| maxZoom | High | PO (cached) | 0.4 | 51.1 | 538 | 538 | 442802 |

Wynik: klatka 3,6–5,8x szybsza (np. start/Medium 146 → 39 ms, start/High+MSAA 216 → 60 ms).
Liczba batchy/draw calli/trójkątów bez zmian (538/538/442802) — obraz bajt w bajt identyczny
(test `large_map_draw_list_is_cached_and_frames_match`, 320x200).

Uwaga: rozrzut legacy między przebiegami (np. start/Low 133 vs 182 ms) = szum współdzielonej maszyny.

## Porównanie ze strategią webu (pin 07d2fbd72, git grep gra/src)
- Teren/dekor: `InstancedMesh` z `frustumCulled = false` (scene.ts:1789-1977) — web NIE robi frustum cullingu
  terenu; „chunki” (scene.ts:1455-1466, C3_CHUNK_*) to porcjowanie BUDOWY sceny w czasie (14 ms budżet),
  nie przestrzenne chunki renderu. Brak cullingu w porcie = parytet, nie luka.
- LOD: `setZoomLod`/`zoomFlags` — już w porcie (`World::set_zoom_lod`, przebudowa obiektów tylko przy zmianie poziomu).
- Luka parytetu (naprawiona): three.js trzyma bufory geometrii, skompilowane programy i mapę cieni między
  `renderer.render`; port tworzył co klatkę shader, layouty, pipeline'y, wszystkie bufory (upload ~442 tys. trójkątów)
  i nową `ShadowMapCache` (cień przerysowywany co klatkę mimo `autoUpdate=false`), a lista batchy terenu była
  składana od nowa co klatkę.
- Markery oblężenia (MIASTO-OKNO): nadal budowane co klatkę w `city_alert_batches` (scene.rs — poza zakresem,
  trwa ZAZNACZENIE-3D); ich bufory są teraz uploadowane tylko przy zmianie treści (sprite'y-billboardy zmieniają
  się z kamerą). Koszt w tej sesji: brak oblężeń, mierzalnie pomijalny (CPU batche ≤ 0,4 ms).
