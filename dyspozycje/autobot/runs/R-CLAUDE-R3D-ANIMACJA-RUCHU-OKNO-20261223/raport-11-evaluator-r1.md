STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-ANIMACJA-RUCHU-OKNO-20261223
GOAL: ruch jednostki w oknie 3D animowany 1:1 jak web, czas jako parametr klatki, koniec = pozycja z silnika.
ZMIANY/COMMIT: oceniany 36baa0679 vs baza e740a7850: 4 pliki, wszystkie w src-tauri/src/gpu3d/** (mod.rs +1, move_anim.rs nowy 454, runtime.rs +109/-3, scene.rs +18). Zero zmian w rust-port, territory.rs, web_compare, .github, gra/. Zakres = allowlista.
TESTY (własny świeży worktree, detach 36baa0679):
- src-tauri cargo test --features gpu3d --lib gpu3d: 74 passed, 0 failed, 1 ignored (zgodne z raportem Operatora).
- clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv: rc=0 (wyjątek msrv = znany CLIPPY-MSRV-BRIDGE poza allowlistą).
- cargo fmt --check OK; git diff --check OK.
- rust-port/renderer --lib move_anim: kompiluje, 0 testów (renderer nietknięty).
- run.sh all medium: NIE_ZMIERZONO (zero diffu w rust-port; sceny statyczne nie mogą się zmienić) — akceptuję uzasadnienie.
- Formuła web zweryfikowana w pinie 07d2fbd72 main.ts:31001 (ANIM_SEG_DUR 0.14), :44060 (dt=min(.,0.1)), :44073-44090 (t+=dt/0.14, przeskok segmentów, koniec seg>=len-2 && t>=1) — zgodna z MoveAnimation/frame_dt; test okna sprawdza t0/t_mid/koniec liczbowo, brak animacji bez ruchu.
BLOKADY: brak.
UWAGI (nie blokujące, poza zakresem allowlisty):
1. Front (frontend-v2/src) nie wysyła dziś MoveUnit — w praktyce ślizg uruchomi się dopiero, gdy rozkaz ruchu trafi do sesji; ścieżka brana z podglądu trasy (pathRoute) poprzedniej klatki, bez niej ruch >1 heksa skacze. Pełny parytet wymaga movePath w odpowiedzi silnika (osobny temat).
2. Każdy reload (SessionChanged) kasuje trwający ślizg — jeśli front po ruchu wyśle kolejną komendę ze zdarzeniami w <0.14 s × kroki, animacja przeskoczy. Do sprawdzenia w próbie natywnej.
3. object_batches przebudowywane co klatkę ślizgu (krótko).
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
