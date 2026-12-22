STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-E-20261222
GOAL: oswietlenie bitwy jak web (battleScene.ts:3439-3466 pin 07d2fbd72) + ACES exp. 1.05 (:3419-3420); mapa swiata bez zmian.
ZMIANY/COMMIT: ea097faef (1 commit nad baza 673497f97 = merge-base z origin/rust-port-wip/civ3-claude-20261220). 6 plikow w rust-port/renderer/src/** i tests/** = allowlista; src-tauri bez zmian.
  Kod porownany z webem (git show 07d2fbd72): swiatla ambient 0xfff8e0 0.45 / hemi 0xbfd4ff,0x4a4030 0.35 / sun 0xffe8b0 1.15 (pos-target) / fill 0x8090c0 0.30 czytane z field.lights; ACES = three r169 (exposure/0.6, macierze, RRTAndODTFit), kolejnosc tonemap->sRGB->fog. Mapa swiata: web_roblox/NONE -> aces_exposure None -> tone.x=0.
TESTY (swiezy worktree fc-...-r1, wlasny CARGO_TARGET_DIR, usuniety):
  renderer --features gpu: 864 passed, 0 failed. renderer bez gpu: 787 passed, 0 failed. (zgodne z raportami)
  gpu_battle_lights: 4 passed (raporty mowily "3" - drobna niescislosc liczby, bez znaczenia merytorycznego).
  clippy --all-targets --features gpu -D warnings: 0. fmt --check OK. git diff --check OK.
  src-tauri gpu3d --lib: nie uruchomiono (brak zmian w src-tauri).
BLOKADY: brak. Uwagi: (1) liczba testow w gpu_battle_lights 4 a nie 3; (2) pre-existing clippy MSRV src-tauri (engine/bridge.rs:34) poza zakresem.
RUNDY: 1/5
NASTEPNY KROK: integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
