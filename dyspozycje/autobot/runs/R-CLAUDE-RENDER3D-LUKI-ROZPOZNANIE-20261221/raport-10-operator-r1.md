STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-RENDER3D-LUKI-ROZPOZNANIE-20261221
GOAL: lista niedokończonych prac w rust-port/renderer względem weba (pin 07d2fbd72) i planu, z propozycją 5–10 tematów A/B.
ZMIANY/COMMIT: brak zmian (temat tylko do odczytu, dispatch zakazuje zmian). Baza = HEAD worktree ef0b8cad933ceee43417ede0d1d06a5f4d48cffb, `git status --porcelain` = 0 linii przed i po.
TESTY: pomiar statyczny (bez cargo, żeby nie zużywać dysku: 13 GB wolne). Liczby PRZED = PO (brak zmian):
- renderer: 18 podmodułów, ok. 98 tys. linii .rs; `#[test]` w src+tests = 738; plików tests/ = 91.
- `wgpu::` używane tylko w raster/atlas/{gpu,upload}.rs, core/merge_decor.rs, lib.rs, tests/{atlas_gpu,gpu_probe}.rs; `src/gpu.rs` = 10 linii (sam re-eksport wgpu); lib.rs: "Scaffold only ... No rendering is implemented yet".
- tests/unit_core_model_rule.rs:284-288: każda `Base::ALL` buduje się (`build_base(..).is_ok()`), więc modele jednostek są kompletne na CPU.
- src-tauri: `RenderClient::new(source, MapDetailQuality::High)` (src-tauri/src/lib.rs:227) składa `MapScene` na CPU, ale do webview idzie tylko DTO (render_payload.rs, format 2); frontend-v2 rysuje mapę jako SVG 2D (frontend-v2/src/rendering/visibleMapSvg.ts, 48 linii, `<path>` per teren). Brak three.js i brak wgpu w natywnym oknie.
- spike-gpu-embed (RR-T1): kod gotowy (3870 linii), wynik przebiegu u właściciela NIE_ZMIERZONO (P4-15 §8 pkt 1: „czekają na przebieg u właściciela”); D-RR-2 niepotwierdzone.
- Testy cargo renderera: NIE_ZMIERZONO w tej rundzie (temat dokumentacyjny).
BLOKADY: (1) wynik spike'a RR-T1 (wgpu pod webview Tauri, Windows/Linux) nie jest znany: to decyzja/pomiar u właściciela przed pierwszym tematem z rysowaniem w oknie; (2) w worktree (sparse) brak REJESTR-RUST.md, P4-3-RUST-RENDERER-ARCH.md, PLAN-PORT-RUST-TAURI-20261020.md i REPIN-DELTA-5*.md (nie ma ich też w drzewie HEAD) — plan porównany przez P4-15, NIEPODPIETE-MODULY.md (dotyczy tylko engine/domain) i kod.

## Wniosek główny
Warstwa CPU renderera (sceny, siatki, modele 90 plików/46 tys. linii, rzeki, decor, miasta, cuda, bitwa 3D, etykiety, raster tekstu, pick, kamera) jest w dużej mierze przeniesiona i przetestowana. Niedokończone jest prawie wszystko, co dotyczy GPU i okna: żaden piksel 3D nie trafia do natywnego okna. Gracz w Tauri widzi płaską mapę SVG.

## Tabela luk (wg wartości dla gracza)
| # | Luka | Web (pin 07d2fbd72) | Rust | Podpięte do okna | Wielkość | Zależności |
|---|---|---|---|---|---|---|
| 1 | Osadzenie wgpu w oknie Tauri (powierzchnia pod/obok webview) | WebGLRenderer w scene.ts (3764 l.) | spike-gpu-embed (bez wyniku), renderer/src/gpu.rs = re-eksport | NIE | M | wynik RR-T1 u właściciela, D-RR-2 |
| 2 | Pierwsza klatka: potoki wgpu (shader terenu/materiałów, bufor wierzchołków z `scene::geometry`, kamera `camera.rs` → uniform) | scene.ts, camera.ts (309 l.) | scene/*, material.rs (6 l.), camera.rs (471 l. CPU) | NIE | L | #1 |
| 3 | Rysowanie terenu + wybrzeża + rzek (wstęgi) | scene.ts:385-1424, riverLod.ts (413) | terrain/*, rivers/*, decor/river_lod.rs (CPU) | NIE | M | #2; dane rzek w sesji = MAPGEN-D2 (Q53), 8 terenów = E1 (Q54) |
| 4 | Jednostki i miasta 3D na mapie (instancje modeli, kolor właściciela, LOD zoomLod/smallPartLod) | units.ts (6950), cities.ts (1034), zoomLod.ts | models/**, map_units/*, cities/*, core/zoom_lod.rs | NIE | L | #2; DATA-ID routing.rs (models/unit_core/routing.rs) po zmianie id |
| 5 | Mgła wojny i przyciemnienie | fogDim.ts (44) + scene.ts | core/fog_dim.rs, view/fog.rs | NIE | S | #3 |
| 6 | Nakładki: zasięg ruchu, podświetlenie budowy, granice terytoriów, okolica miasta | rangeOverlay.ts (910), buildHighlight.ts, cityOkolicaOverlay.ts | models/misc/{range,build_highlight,territory}.rs, cities/overlay/* | NIE | M | #3 |
| 7 | Etykiety/plakietki (atlas tekstu → kwady w świecie) | unitStatPlate.ts, cityMapStatChip.ts | labels/*, raster/atlas/{gpu,upload}.rs (już na wgpu) | NIE | M | #2 |
| 8 | Pick 3D w oknie (klik → heks/jednostka przez raycast) | camera.ts + scene.ts | pick/* (CPU); front ma hexPick.ts dla SVG | częściowo (tylko SVG) | S | #2 |
| 9 | Cuda, ulepszenia, dekoracje (lasy, dżungla, łąki, tarasy, pustynia) | wonderRenderer.ts, improvements.ts, lasy/djungla/dekor-*.ts | models/wonders, improvements/*, decor/* | NIE | M | #3 |
| 10 | Scena bitwy 3D (pole, oblężenie, odtwarzanie) | battle/battleScene.ts | battle/* (11,5 tys. l. CPU) | NIE | M | #2, #8 |
| 11 | Animacje (ruch jednostek, bitwa, rewolta) — interpolacja w pętli klatek | units.ts, battleScene.ts | battle/playback.rs, cities/revolt/*; brak pętli klatek | NIE | M | #2 |
| 12 | Harness porównawczy offscreen 1:1 z webem (RR-T11) | — | brak (tylko tests/gpu_probe.rs) | n/d | M | #2; zrzuty pod Xvfb (lavapipe) |

## Propozycja tematów (kolejno, jeden 3D naraz)
1. R3D-GPU-SPIKE-WYNIK — orkiestrator/właściciel: przebieg spike-gpu-embed na Linux (Xvfb+lavapipe, bez natywnej próby bez zgody ABC) i u właściciela na Windows; decyzja D-RR-2. (bez Workflow lub SONNET, tylko raport)
2. R3D-OFFSCREEN-HARNESS-A/B (OPUS): renderer/src/gpu/** — urządzenie, offscreen render-to-texture, zapis PNG, test pod lavapipe. Allowlista: rust-port/renderer/src/gpu*, rust-port/renderer/tests/gpu_*.rs, Cargo.toml renderera.
3. R3D-TEREN-KLATKA-A/B (OPUS): potok terenu + kamera (uniform), rysowanie `MapScene` terenu/wybrzeża offscreen; porównanie z kolorami web (terrainVis/jitteredTerrainColor, scene.ts:167-230). Allowlista: renderer/src/gpu/**, material.rs, shadery *.wgsl.
4. R3D-OKNO-A (SONNET, wpięcie): src-tauri — powierzchnia wgpu pod webview wg wyniku #1, przekazanie `MapScene` do GPU; B (OPUS): resize/DPI/present. Allowlista A: src-tauri/src/**, rust-port/client/**.
5. R3D-RZEKI-MGLA-A/B (OPUS): wstęgi rzek, mgła/fogDim, nakładki zasięgu. Zależy od MAPGEN-D2 (rzeki w sesji).
6. R3D-JEDNOSTKI-MIASTA-A/B (OPUS): instancjonowanie modeli jednostek/miast, kolor właściciela, LOD.
7. R3D-ETYKIETY-PICK-A (OPUS: kwady atlasu w świecie) / B (SONNET: pick 3D w oknie → komendy frontu).
8. R3D-DEKOR-CUDA-ULEPSZENIA-A/B (OPUS).
9. R3D-BITWA-ANIMACJE-A/B (OPUS): pętla klatek, interpolacja ruchu, scena bitwy.
Bramki każdego tematu: cargo test renderera (+ `--features gpu` pod lavapipe), clippy -D warnings, fmt, zrzut offscreen PNG porównany z web (Chromium headless na tym samym seedzie) z progiem różnicy ustalonym w temacie #2; natywne okno wyłącznie po zgodzie ABC.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET) — weryfikacja liczb i ścieżek; orkiestrator: pytanie ABC o przebieg spike'a RR-T1 (warunek tematów 3–4).
DEPLOY/PUSH: NIE WYKONANO
