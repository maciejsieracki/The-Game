STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-WODA-ANIMACJA-20261223
GOAL: animacja wody/oceanu/wybrzeży w rendererze 1:1 z webem; czego web nie animuje — nie dodawać.
ZMIANY/COMMIT: brak zmian w kodzie (web nic nie animuje — patrz ustalenia); dodany wyłącznie ten raport w dyspozycje/autobot/runs/R-CLAUDE-R3D-WODA-ANIMACJA-20261223/10-operator-r1.md.

USTALENIA (web, pin 07d2fbd72, przez git show):
- gra/src/render/scene.ts:3015-3040 — ocean = statyczny PlaneGeometry + MeshLambertMaterial(palette.deepOcean), position OCEAN_BED_Y, bez uniformu czasu, bez aktualizacji per klatka. Tafla wody = heksy Morze/Wybrzeże (statyczne pryzmy/instancje, scene.ts:2252-2567, brzeg :2932-2983).
- W gra/src/render/*.ts i gra/src/main.ts brak ShaderMaterial, onBeforeCompile z uniformami, uniforms:, map.offset/texture offset — git grep pusty.
- Pętla klatek mapy świata main.ts:44043+ (renderLoop): dt, animacja ruchu jednostek, etykiety galerii/oblężeń, camCtrl.update, setZoomLod/LOD, minimapa, cienie na żądanie. Jedyny „wodny” element per klatkę to ambience audio (main.ts ~44311: computeWaterView co ~0,5 s → setAmbienceWaterView) — dźwięk, nie grafika.
- Jedyna animacja czasowa w render/* poza bitwą to pulsowanie markerów oblężenia (port już istnieje: renderer src/models/misc/siege.rs:611 pulse).
- Wniosek: web NIE animuje wody, oceanu ani wybrzeży na mapie świata. Zgodnie z GOAL („czego web nie animuje — nie dodawaj”) parytet = brak animacji; renderer Rust również jej nie ma (grep u_time/wave/elapsed w src: brak poza bitwą/ruchem/oblężeniem). Dodanie parametru czasu bez efektu byłoby martwym kodem.

TESTY:
- PRZED (= PO, brak zmian kodu): cargo check --tests (renderer, bez gpu) rc=0, bez ostrzeżeń; cargo check --tests --features gpu rc=0, bez ostrzeżeń. CARGO_TARGET_DIR w worktree, usunięty po bramce.
- Test „dwie klatki t0≠t1 różnią się w pikselach wody” — NIE DOTYCZY (brak animacji w webie; test byłby sprzeczny z parytetem). run.sh all medium / web_compare — NIE URUCHOMIONO (zero zmian kodu ⇒ metryki z definicji bez zmian).
- clippy/fmt/src-tauri gpu3d — NIE URUCHOMIONO (brak zmian w .rs); git diff --check czysty.
BLOKADY: brak. Uwaga dla orkiestratora: temat do zamknięcia jako „nie dotyczy (web nie animuje)”; ewentualna animacja wody byłaby świadomym odstępstwem od webu → tylko pytanie ABC do właściciela.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator — weryfikacja ustaleń w webie (git grep na pinie).
DEPLOY/PUSH: NIE WYKONANO
