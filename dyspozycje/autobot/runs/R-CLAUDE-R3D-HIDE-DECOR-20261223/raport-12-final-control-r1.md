STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-HIDE-DECOR-20261223
GOAL: hideDecorAtHex (bryły gora/wzgorze, coast, las) na heksach miast i cudów w renderze i picku jak web (pin 07d2fbd72)
ZMIANY/COMMIT: 2b3cc0015b7d20716995d53cb8f4f466a0dbcf1b; merge-base z 7f1f5155e = 7f1f5155e (bezpośredni potomek). 7 plików, wyłącznie rust-port/renderer/src/** i tests/** — allowlista OK (SCENES, run.sh, entry.ts, src-tauri, .github nietknięte).
TESTY (świeży worktree fc--R3D-HIDE-DECOR-20261223-r1, prywatny CARGO_TARGET_DIR, usunięte):
  fmt --check OK; git diff --check OK; clippy --all-targets --features gpu -D warnings rc=0.
  --features gpu: decor_hide_hex 3/3, gpu_session_objects_cpu 6/6, view_frame 29/29; bez gpu decor_hide_hex 3/3.
  Pełnych suit i run.sh nie powtarzano (Evaluator: 806/0, 911/0, run.sh all rc=0 12/12, cities ROI = przed) — przyjęte z logu ev-wc.log.
WERYFIKACJA TEZ: web woła hideDecorAtHex dla miast (main.ts:16158/16201/16211) i cudów (:4312, :5264) — zgodne z zestawem miasta+cuda. set_decor_hidden: no-op przy niezmienionym zestawie, zeruje i przywraca oryginały; wywołanie przed fog w session_world_batches. Teza Evaluatora potwierdzona.
UWAGI: (1) zbiór liczony w kilku miejscach (duplikacja); (2) web_compare nie dyskryminuje zmiany (brak miasta na wzgórzu w scenie cities) — dowód testem CPU; (3) ulepszenia (main.ts:16801/16884) i place budowy cudów poza zakresem/DTO; (4) drobna rozbieżność liczby testów view_frame (Evaluator 28, FC z gpu 29) — bez znaczenia.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
