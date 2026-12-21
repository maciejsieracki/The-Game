STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MAPA-SESJI-A-20261221
GOAL: renderer rysuje całą mapę sesji (także 168×120) z kompaktowego render_session (format 2) w 3D jak web; A = adapter DTO→scena terenu + podział jak web + test wydajności offscreen.

ZMIANY/COMMIT: 1551020b66084e34b07b6d185bde44e5704a75d1 (gałąź claude-wip/r3d-mapa-sesji-a, baza a742ab685), 7 plików, +901/−0, wyłącznie allowlista:
- renderer/src/session_map/mod.rs (nowy): CompactSessionMap/CompactTerrain (lustro pól src-tauri/src/render_payload.rs — renderer nie ma serde, a typ transportowy jest w src-tauri, więc część B wypełnia strukturę z odpowiedzi), dekoder RLE terenu i mgły z walidacją (rozmiar, nieparzyste runy, indeks słownika, run zerowy, pokrycie, stan mgły, indeksy rzadkie), map_view → pełne MapViewDto, terrain_hex_state (tarasy), session_terrain_data → ISTNIEJĄCY view::terrain_data, build_session_terrain → build_terrain; build_chunks = porcje web C3.
- renderer/src/gpu/session_map.rs (nowy): session_map_batches (statystyki: heksy, porcje, batche, instancje), render_session_map (render_batches, światła web_roblox). gpu/draw.rs NIEZMIENIONY.
- lib.rs / gpu.rs (w tym repo gpu.rs pełni rolę gpu/mod.rs): tylko deklaracje modułów i eksport.
- tests/gpu_session_map_cpu.rs (4 testy CPU), tests/gpu_session_map.rs (test gpu 168×120), tests/fixtures/session_map/mod.rs (deterministyczny generator 168×120 + koder format 2 wg reguł render_payload.rs).
Brak zmian engine, src-tauri, gra/, Cargo.toml.

Web (pin 07d2fbd72, scene.ts): teren NIE jest dzielony przestrzennie — jeden InstancedMesh na typ terenu (:1788), relief jeden na wariant (:1866-1883). „Chunki” C3 (:1454-1466, :2212-2219, :2671-2685) to porcje czasu budowy pętli po heksach (1200, a >20000 heksów 2000) z oddaniem klatki; nie zmieniają wyniku. Port: instancing per typ już w TerrainScene/terrain_batches; build_chunks odtwarza podział porcji (dla 168×120 = 20160 heksów → 11 porcji po 2000) dla progresywnej budowy w części B.

TESTY:
- PRZED (baza, ścieżka z pełnego DTO, ten sam test, llvmpipe LLVM 20.1.2 / Vulkan, profil dev): build sceny 175,9 ms, klatka 496,6 ms (pierwsza, z inicjalizacją pipeline).
- PO (kompakt format 2): build 233,8 ms (dekodowanie + build), klatka 331,4 ms, ponowna klatka 296,4 ms. 168×120: hexes=20160, chunks=11, batches=26, instances=27915; tło 0/256000 px; klatka kompakt == klatka pełne DTO bajt w bajt; deterministyczna. Realne GPU: NIE_ZMIERZONO. Czasy pojedynczego przebiegu, nie statystyka.
- Zgodność typu terenu: wybrane heksy (narożniki, środek, co 997.) — coord, terrain i warstwa pryzmy zgodne z DTO; 1 pryzma na heks; TerrainData z kompaktu == z pełnego DTO; mgła zdekodowana == źródło.
- cargo test (bez gpu): 772 passed, 0 failed. cargo test --features gpu: 828 passed, 0 failed.
- cargo clippy --all-targets -D warnings: rc 0 z gpu i bez. cargo fmt --check OK. git diff --check OK.

BLOKADY: brak. Uwagi: (1) mgła jest dekodowana i walidowana, ale nie nakładana na scenę (apply_terrain_fog — temat RZEKI-MGLA); (2) build z kompaktu ~58 ms wolniejszy od pełnego DTO w profilu dev (dekodowanie do pełnego DTO, potem istniejący adapter) — świadomie jedna ścieżka adaptera; (3) PRZED zmierzone na ścieżce z pełnego DTO, bo przed zmianą nie istniała ścieżka z kompaktu.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
