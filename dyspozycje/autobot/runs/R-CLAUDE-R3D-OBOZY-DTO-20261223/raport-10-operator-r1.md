STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-OBOZY-DTO-20261223
GOAL: obozy barbarzyńców ze stanu sesji silnika -> DTO render_session -> renderer session_map (jak syncCampMeshes, mgła jak web). Pole w DTO tylko jeśli silnik ma obozy; jeśli nie — BLOCK z opisem braku.
ZMIANY/COMMIT: brak zmian kodu; commit wyłącznie raportu w dyspozycje/autobot/runs/R-CLAUDE-R3D-OBOZY-DTO-20261223/10-operator-r1.md
TESTY: pominięte (brak zmian kodu — warunek BLOCK z dispatchu rozstrzygnięty odczytem); cargo nie uruchamiane, brak katalogu .target.
BLOKADY:
 1. Web (pin 07d2fbd72, gra/src/main.ts:3401-3427 syncCampMeshes, :3430-3447 syncSettlementMeshFog, :13488 wywołanie w refreshFog): dane z tablicy `barbCamps` ({id,q,r}) w stanie gry; model buildObozBarbarzyncow na topYAt(q,r), rotY z WIOSKA_OBOZ_LAYOUT; mgła: ukryty gdy heks ani widoczny, ani odkryty, odkryty = przyciemnienie (fogBrightnessForHex); synchronizacja co refreshFog (po turze).
 2. Silnik Rust NIE przechowuje obozów w stanie sesji: typ BarbCamp i funkcje (spawn_barbarian_camps/tick_barbarian_camps, rust-port/engine/src/domain/barbarians.rs:210-235, :1067-1083) są czystymi funkcjami bez wywołań z sesji; `git grep` BarbCamp/spawn_barbarian_camps poza barbarians.rs i testami = 0 trafień w rust-port/engine/src i src-tauri/src. Jawne potwierdzenie: engine/src/domain/ai_auto_siege.rs:21 „Barbarians are not units of the session state”; ai_march_guard.rs:20 (grace barbarzyńców nie w stanie sesji).
 3. Renderer już dokumentuje lukę: renderer/src/improvements/sync/mod.rs:51-53 (NIE_ZMIERZONO — DTO nie ma pola obozów; SiegeCampDto to obóz oblężniczy, inny obiekt).
 4. Dodatkowo: transport render_session (src-tauri/src/render_payload.rs) jest poza allowlistą (NIE: src-tauri), więc nawet przy obozach w silniku pole kompaktowego DTO wymagałoby zgody na src-tauri.
 Zgodnie z dispatchem nie wymyślam pola DTO ani obozów.
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator — temat wstępny w silniku: barbarzyńcy w stanie sesji (state.barb_camps + spawn/tick w advance_turn jak web, sejw), dopiero potem OBOZY-DTO (z allowlistą obejmującą src-tauri/src/render_payload.rs i frontowy dekoder).
DEPLOY/PUSH: NIE WYKONANO
