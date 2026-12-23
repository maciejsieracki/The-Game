STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-HIDE-DECOR-20261223
GOAL: hideDecorAtHex (bryły/dekor na heksach miast i cudów) w renderze i picku jak web (pin 07d2fbd72)
ZMIANY/COMMIT: oceniany 2b3cc0015b7d20716995d53cb8f4f466a0dbcf1b vs baza 7f1f5155e; 7 plików, tylko rust-port/renderer/src/** i tests/** (allowlista OK; gpu_web_compare.rs/SCENES, run.sh, entry.ts, src-tauri, .github nietknięte). Diff src przeczytany w całości.
TESTY (własny worktree eval--R3D-HIDE-DECOR-20261223-r1, własny CARGO_TARGET_DIR, usunięte):
  cargo fmt --check OK; git diff --check OK.
  cargo test --no-fail-fast: bez gpu 117 binarek 806 passed / 0 failed; --features gpu 911 / 0 (zgodne z raportem Operatora).
  decor_hide_hex 3/3, gpu_session_objects_cpu 6/6, view_frame 28/28.
  clippy --all-targets -D warnings: bez gpu i z gpu OK.
  run.sh all (WEB_COMPARE_SCENES=all) rc=0, 12/12 scen PASS; cities ROI 0.67/0.66/0.80 = przed (log ev-wc.log).
OCENA: set_decor_hidden zeruje gora/wzgorze/coast, zapamiętuje oryginały, przywraca po opuszczeniu zestawu, no-op przy tym samym zestawie; fog (terrain_fog) tylko zeruje dalej na kopii batchy, więc ukrycie trwa. Pick MapScene czyta te same macierze. Zestaw miasta+cuda zgodny z solid_hidden_hexes.
UWAGI (nie blokują): (1) zbiór liczony w 3 miejscach (frame.rs, objects.rs, view::solid_hidden_hexes) — duplikacja logiki, ryzyko rozjazdu; (2) scena cities nie ma miasta na wzgórzu, więc web_compare nie dyskryminuje zmiany — dowód tylko testem CPU (lista SCENES zamrożona); (3) ulepszenia/place budowy cudów poza DTO, jak w raporcie.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
