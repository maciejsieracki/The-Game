STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-ANIMACJA-RUCHU-OKNO-20261223
GOAL: ruch jednostki w oknie 3D animowany 1:1 jak web (0.14 s/heks, liniowo, dt<=0.1), czas jako parametr klatki, koniec = pozycja z silnika.
ZMIANY/COMMIT: 36baa06796aab81a72d91b6c481be42b8122e5b5; baza e740a7850 jest przodkiem (merge-base OK). Diff: 4 pliki w src-tauri/src/gpu3d/** (mod.rs, move_anim.rs nowy, runtime.rs, scene.rs), +579/-3. Zakres = allowlista; rust-port, territory.rs, web_compare, .github, gra/ nietknięte.
TESTY (świeży worktree FC, detach 36baa0679):
- src-tauri cargo test --features gpu3d --lib gpu3d: 74 passed, 0 failed, 1 ignored (zgodne z Operatorem/Evaluatorem).
- clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv: brak ostrzeżeń (wyjątek = znany CLIPPY-MSRV-BRIDGE w engine/bridge.rs, poza allowlistą).
- cargo fmt --check OK; git diff --check OK.
- Web pin 07d2fbd72 main.ts:31001 (ANIM_SEG_DUR=0.14), :44060 (dt=min(.,0.1)), :44073-44090 (przeskok segmentów, koniec seg>=len-2 && t>=1) potwierdzone; zgodne z renderer move_anim.rs (ANIM_SEG_DUR, frame_dt) używanym przez gpu3d/move_anim.rs. Test window_loop_glides_a_player_move_along_the_route sprawdza t0/t_mid/koniec liczbowo.
- run.sh all medium: NIE_ZMIERZONO — zero diffu w rust-port/renderer, sceny statyczne bez zmian; uzasadnienie akceptowane.
BLOKADY: brak.
UWAGI: (1) ścieżka z podglądu trasy poprzedniej klatki; bez niej ruch >1 heksa skacze — pełny parytet wymaga movePath w DTO (osobny temat). (2) reload kasuje trwający ślizg. (3) przebudowa object_batches co klatkę ślizgu. Tezy raportów Operatora i Evaluatora potwierdzone.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
