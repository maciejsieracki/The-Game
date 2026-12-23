STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-RUCH-SCIEZKA-20261223
GOAL: pełna ścieżka ruchu z silnika w animacji okna map3d; reload w trakcie ślizgu jak web; w klatkach ślizgu przebudowa tylko batchy jednostek.
ZMIANY/COMMIT: oceniany c634a196f vs baza e484a86a6; 7 plików (engine bridge.rs, playable.rs, playable_movement.rs, tests/p4_1h_move_q6.rs; src-tauri gpu3d move_anim.rs, runtime.rs, scene.rs) — w allowliście; brak territory.rs/cache granic, dekor, web_compare, .github, frontend-v2, gra/. Cały diff przeczytany.
TESTY (własny worktree eval-...-r1, świeży target):
- engine bridge_contract 34/34, p4_1h_move_q6 24/24, --lib 241/241; fmt rc=0.
- src-tauri --features gpu3d --lib gpu3d: 72 passed, 0 failed, 1 ignored; fmt rc=0.
- git diff --check e484a86a6..HEAD rc=0.
- clippy: NIE_ZMIERZONO przeze mnie (raport Operatora: engine czysto; src-tauri znany incompatible_msrv bridge.rs:34).
Ocena kryteriów: (1) movePath z silnika (MoveUnit → PlayerMoveRecord{seq,unit_id,from,path}), fallback z podglądu usunięty — zgodne z webem (startAnimatedMove zawsze z silnika). (2) reload w trakcie ślizgu: move_anim=None, żeton na celu — test pokrywa. (3) tick_move splice tylko zakresu jednostek; test: 0 pełnych przebudów / 8 jednostkowych, lista rysowania == pełna przebudowa (t0, t_mid, koniec, po reload). Test 3 heksy bez podglądu: t0/t_mid/koniec obecne.
BLOKADY: brak. Uwagi (nie wady w zakresie): ruchy marszów z AdvanceTurn nadal bez animacji (kandydat na temat); rekord poza JSON mostu (kontrakt bez zmian); clippy src-tauri blokowany przez CLIPPY-MSRV-BRIDGE.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
