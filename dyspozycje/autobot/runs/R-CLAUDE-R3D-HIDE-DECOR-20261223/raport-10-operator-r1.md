STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-HIDE-DECOR-20261223
GOAL: hideDecorAtHex (bryły/dekor na heksach miast i cudów) w renderze i picku jak web (pin 07d2fbd72)
ZMIANY/COMMIT: 2b3cc0015b7d20716995d53cb8f4f466a0dbcf1b (gałąź claude-wip/r3d-hidedecor, worktree op-hd-wt)
  - src/terrain/mod.rs: TerrainScene::set_decor_hidden / decor_hidden — bryły gora/wzgorze + instancje coast na heksach zestawu = ZERO_MATRIX, pryzmat zostaje; przebudowa tylko przy zmianie zestawu (zwraca bool), heks opuszczający zestaw dostaje oryginalną macierz.
  - src/view/frame.rs: MapScene::apply po cityRenderer.sync wylicza zestaw miasta+cuda i woła set_decor_hidden; terrain_pick_scene czyta te macierze (pick spada na pryzmat jak w webie), doc poprawiony.
  - src/session_map/objects.rs: las chowany także pod miastami (wcześniej tylko cuda), pole decor_hidden; src/gpu/session_map.rs: session_world_batches stosuje je do brył.
  - testy: tests/decor_hide_hex.rs (nowy), tests/gpu_session_objects_cpu.rs (+1), tests/view_frame.rs (sekwencja webowa + set_decor_hidden).
ROZPOZNANIE WEB: hideDecorAtHex (scene.ts:3172-3215) wołane: założenie miasta (main.ts:16158), enforceNoForestUnderCities (:16201), reapplyCityHexDecorHides po wczytaniu (:16211), cud ukończony (:5264) i reapplyWonderHexDecorHides (:4312), ulepszenia (syncImprovementDecorForHex :16884-17014, tarasy/farma na lesie), :16801, :42967. Chowa: las/pnie, śnieg, krzewy, szczyty, hillBump, bryły gora/wzgorze, kępy las/djungla, instancje wybrzeża, mikrodekor łąka/równina, plaża/wydma/oaza, nakładki styledOverlays; pryzmat przywraca. Pick: terrainPickMeshes = pryzmy + goraInst + wzgorzeInst (scene.ts:3688) dzielą te same macierze → zero = brak trafienia bryły. applyOverlayFog/setFog respektują decorHiddenHexKeys (:3295, :3608) — w porcie mgła tylko dalej zeruje, więc ukrycie przetrwa. Brak showDecor (permanentne); port wyprowadza zestaw ze stanu, więc zniszczone miasto przywraca bryłę (różnica tylko gdy web ma miasto usunięte bez nowego buildScene — NIE_ZMIERZONO).
TESTY:
  PRZED (stan bazowy, git stash): run.sh cities: frame MAE 0.39 SSIM 0.9805; ROI city@10,8 MAE 0.67, @12,5 0.66, @13,10 0.80 — PASS.
  PO: run.sh all rc=0 (12 scen PASS); cities identycznie MAE 0.39 / ROI 0.67/0.66/0.80 (≤ przed; miasta sceny stoją na płaskich heksach, teren w teście rysowany osobno — scena nie dotyka brył). Progi bez zmian, lista SCENES nietknięta.
  cargo test --no-fail-fast: bez gpu 117 binarek 806 passed 0 failed; --features gpu 911 passed 0 failed.
  decor_hide_hex: 3/3 (miasto na wzgórzu i cud na górze: 0 brył na heksie, sąsiednie macierze bajt w bajt; ten sam zestaw = brak przebudowy; przywracanie; pick z warstw renderu == pick webowy z solid_hidden na 20480 promieniach, 36 promieni zmienia heks względem wersji bez ukrycia — test dyskryminuje).
  clippy --all-targets (z gpu i bez) -D warnings OK; cargo fmt --check OK; git diff --check OK. CARGO_TARGET_DIR usunięty.
BLOKADY: brak
UWAGI: (1) Ukrycia od ulepszeń (tarasy, farma na lesie) i placów budowy cudów (wonderBuildSites, luka L5) poza zakresem — brak w DTO. (2) Mikrodekor łąki/pustyni i nakładki nie są rysowane w porcie, więc nie ma czego chować. (3) Brak sceny web_compare z miastem na wzgórzu (lista SCENES zamrożona przez GRANICE r4) — dowód przez test CPU pick/macierzy, nie przez obraz.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
