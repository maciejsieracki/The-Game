STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-B-20261221
GOAL: scena bitwy 3D jak web (pin 07d2fbd72): rozstawienie, kamera, animacje; minimum B1 = model sceny + STATYCZNY RENDER rozstawienia z testem wektorowym
ZMIANY/COMMIT: oceniany 2718d1771d2ea4d8873b44a16b437a3965f473d2; diff vs baza 18b737db6: renderer/src/battle/open.rs (+97), battle/mod.rs (+2) — w allowliście.
TESTY (własny worktree, wyczyszczony):
  cargo test (renderer, pełny, bez gpu i z --features gpu): wszystkie binarki ok, 0 failed
  clippy --all-targets -D warnings (bez/z gpu): czysto; cargo fmt --check: OK; git diff --check: OK
  open.rs = wierny port 1:1 gra/src/battle/battleSceneOpen.ts@07d2fbd72 (Set, idempotentne delete, isOpen); odniesienia main.ts:6742/:44285 zgodne.
USTALENIA:
  1. Kryterium B1 z dispatchu („statyczny render rozstawienia z testem wektorowym”) NIE spełnione. Dostarczono tylko 35-liniowy rejestr flag.
     rust-port/renderer/src/gpu/* nie ma żadnej ścieżki rysowania bitwy (gpu/decor.rs:32 „battle: separate topics”; grep 'battle' w src/gpu = tylko ten komentarz).
  2. Raport operatora twierdzi, że rysowanie BattleScene3 na GPU jest „poza allowlistą” — FAŁSZ: allowlista = rust-port/renderer/src/** (obejmuje src/gpu). Poza allowlistą jest tylko wpięcie w src-tauri.
  3. Drobne: wiersz tabeli w battle/mod.rs „battleScene.ts (units, dynamics, picking) | — | — | 3–5” jest nieaktualny (moduły units/dynamics/picking istnieją) — przy okazji poprawić.
OCZEKIWANA POPRAWKA (Obrona): w renderer/src/gpu dodać ścieżkę rysowania statycznego pola bitwy + rozstawienia (field::BattleField + units) offscreen, z testem (--features gpu, np. offscreen piksele/liczba instancji vs wektory z field/units), raport z mapą web→Rust; B2 = animacje GPU + wpięcie src-tauri.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ten sam ID)
DEPLOY/PUSH: NIE WYKONANO
