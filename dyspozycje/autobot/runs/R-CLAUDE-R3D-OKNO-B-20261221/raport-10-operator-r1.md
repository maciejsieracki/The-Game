STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-OKNO-B-20261221
GOAL: prezentacja klatki okna map3d bez sciezki CPU (GPU->powierzchnia, bez readback do RAM)
ZMIANY/COMMIT: brak zmian w kodzie; HEAD worktree = 93b98c2633ded1db4ac73f476416acc70fc100dc (baza, dispatch 93b98c263)
TESTY: nie uruchamiano (brak zmian; pomiar PRZED = stan OKNO-A: 35 z cecha / 18 bez wg dispatchu). NIE_ZMIERZONO ponownie.
BLOKADY: publiczne API civ-renderer nie zwraca tekstury. render_world -> render_batches -> render_batches_with (rust-port/renderer/src/gpu/draw.rs:1012-1232) tworzy wewnetrznie teksture koloru (Rgba8Unorm, MESH_TARGET_FORMAT, usage RENDER_ATTACHMENT|COPY_SRC), a na koncu zawsze wola read_texture_rgba8 i zwraca RgbaImage (RAM). Nie ma wariantu przyjmujacego wlasny widok/teksture ani zwracajacego wgpu::Texture; target_texture() i funkcje wewnetrzne sa prywatne. Brak wiec zrodla dla copy_texture_to_texture ani renderu wprost do widoku powierzchni bez zmiany rust-port/renderer (zakazanej w allowliscie).
 Minimalne API do dodania w rust-port/renderer (osobny temat, dispatch grafika/Opus albo zgoda wlasciciela): 
  (1) pub fn render_batches_with_target(ctx, width, height, batches, camera, lights, clear_color, effects) -> Result<wgpu::Texture, GpuError> -- cialo render_batches_with bez koncowego read_texture_rgba8; teksture tworzyc z usage RENDER_ATTACHMENT|COPY_SRC|TEXTURE_BINDING; render_batches_with = to + read_texture_rgba8 (zachowanie bez zmian);
  (2) pub fn render_world_texture(...) -> Result<wgpu::Texture, GpuError> analogicznie do render_world (+ eksport w gpu.rs, MESH_TARGET_FORMAT juz pub).
 Po stronie src-tauri (po (1)/(2)): Presenter trzyma teksture klatki; sciezka domyslna: wiazanie widoku tej tekstury w Blitter (bez write_texture; Rgba8Unorm -> surface sRGB wymaga konwersji w shaderze lub widoku, udokumentowac), copy_texture_to_texture tylko gdy format powierzchni == Rgba8Unorm i COPY_DST; fallback = obecny upload RgbaImage; test wyboru sciezki + test bajt-w-bajt na llvmpipe.
RUNDY: 1/5 (BLOCK techniczny, wymaga zmiany poza allowlista)
NASTEPNY KROK: orkiestrator: dispatch tematu w rust-port/renderer (render do tekstury, po KAMERA-A/CUDA-A zeby uniknac konfliktow) lub zgoda wlasciciela na rozszerzenie allowlisty OKNO-B; potem ponowna runda OKNO-B.
DEPLOY/PUSH: NIE WYKONANO
