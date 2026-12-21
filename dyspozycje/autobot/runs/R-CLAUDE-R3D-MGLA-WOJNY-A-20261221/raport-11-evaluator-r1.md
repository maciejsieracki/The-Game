STATUS: BLOCK (INFRA: brak miejsca na dysku podczas pełnych bramek)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MGLA-WOJNY-A-20261221
GOAL: mgła wojny (3 stany) i woda/wybrzeże na mapie sesji w 3D jak web (pin 07d2fbd72).
ZMIANY/COMMIT: oceniany 230353112267830c6bfb930105256a8014d0bc59, baza 8b65aa9f4 (1 commit). Diff: gpu.rs (deklaracje), gpu/fog_of_war.rs (nowy), gpu/session_map.rs (podpięcie), session_map/mod.rs (session_fog_sets), tests/gpu_fog_of_war.rs, 3 PNG w runs/<ID>/ — w całości w allowliście. Brak gra/, engine, src-tauri.
TESTY (własny worktree eval-...-r1, llvmpipe Vulkan):
  - cargo test --features gpu --test gpu_fog_of_war: 2 passed, 0 failed; liczby identyczne z raportem Operatora (widoczne 6032/6032, odkryte 346.6→146.3 x0.422, nieodkryte FOG_HIDDEN 6048/6048, drawn 18848/27910, wszystko odkryte → 0 px FOG_HIDDEN).
  - cargo fmt --check: OK; git diff --check baza..HEAD: OK.
  - Pełny cargo test (gpu i bez), clippy -D warnings (gpu i bez): NIE_ZMIERZONO — "No space left on device (os error 28)"; df: 149 MB wolne, wspólny CARGO_TARGET_DIR civ3-target = 33 GB.
Przegląd kodu: zgodny z pinem wg cytowanych linii (fogBrightnessForHex, applyTerrainFog przez kolor materiał×bri, ZERO_MATRIX dla bri<=0, tło oceanu/FOG_HIDDEN wg showOceanBackdrop, fog off = ALL_KEYS). Wad w zakresie nie stwierdzono.
UWAGI (nie blokujące): kryterium "obiekty na heksach nieodkrytych ukryte" spełnione tylko dla pryzm/gór/wzgórz/brzegu — jednostek/miast/dekoru na mapie sesji jeszcze nie ma (część B); woda bez nowych parametrów (pin nie ma animacji wody — twierdzenie Operatora nieweryfikowane przeze mnie grepem pinu); LOD styledDecor nieodwzorowany.
BLOKADY: dysk 100% — orkiestrator musi zwolnić miejsce (stare binarki w civ3-target), potem powtórzyć pełne bramki Evaluatora.
RUNDY: 1/5
NASTĘPNY KROK: zwolnienie dysku → ponowna ocena (pełny cargo test gpu/bez gpu + clippy) tego samego commitu; Obrona niepotrzebna.
DEPLOY/PUSH: NIE WYKONANO
