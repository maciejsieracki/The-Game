# 00-dispatch — R-CLAUDE-R3D-MGLA-WOJNY-B-20261221 (część B)

DOMAIN: GAME · 3D: KAŻDY etap OPUS 5.5 effort LOW · BAZA: wip HEAD (po MGLA-WOJNY-A)

## GOAL
Na mapie sesji 3D (session_map) pojawiają się obiekty jak web: jednostki, miasta (z obrysami), dekor (las/dżungla, ulepszenia, złoża, wioski), cuda — z istniejących modułów gpu/objects, decor, wonders, sprites/plates — zasilane z render_session; mgła wojny ukrywa/przyciemnia je jak web (pin 07d2fbd72: applyFog*/fogDim w scene.ts i render/*). Zweryfikuj grepem pinu (scene.ts, mapRenderStyle.ts), czy woda ma animację/parametry — jeśli tak, odwzoruj; jeśli nie, udokumentuj z liniami pinu. LOD styledDecor jak web (jeśli w pinie aktywne).

## ZROBIONE (nie powtarzać)
MAPA-SESJI-A (teren z kompaktu), MGLA-WOJNY-A (mgła pryzm/gór/wzgórz/brzegu, tło FOG_HIDDEN), objects/decor/wonders/sprites/plates/pick/effects jako moduły.

## Kryteria końca
Test offscreen: mapa sesji z obiektami (fixture) — obiekty widoczne w widocznych heksach, ukryte w nieodkrytych, w odkrytych-niewidocznych wg webu (np. jednostki wroga ukryte, miasta/dekor przyciemnione — sprawdź w pinie); liczba batchy; determinizm; pełny cargo test renderera z gpu i bez 0 failed; clippy, fmt, diff --check. Zrzuty PNG do runs/<ID>/.

## Allowlista
rust-port/renderer/src/session_map/**, gpu/session_map.rs, gpu/fog_of_war.rs, gpu/decor.rs/objects.rs/wonders.rs (tylko podpięcie mgły), gpu.rs/lib.rs (deklaracje), tests/gpu_session_*.rs, tests/gpu_fog_of_war*.rs, tests/fixtures/session_map/**, runs/<ID>/**.
Zakazy: gra/, engine, src-tauri, frontend-v2 (trwa FRONT-PRZELACZNIK); push/merge/PR; git add -A. CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, usunąć po bramce.
