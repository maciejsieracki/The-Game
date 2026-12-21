STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SPIKE-RRT1-R2-20261221
GOAL: pomiar RR-T1 (wgpu w oknie Tauri) z jednego przebiegu pod Xvfb z SPIKE_AUTOPILOT=1, porownanie z r1, aktualizacja recepty Windows.
ZMIANY/COMMIT: a729b0521 (rodzic 01ba1bd17); diff a729b05^..a729b05 = 11 plikow, wszystkie w dyspozycje/autobot/runs/R-CLAUDE-R3D-SPIKE-RRT1-R2-20261221/**; 0 plikow w rust-port/ i gra/. Dispatch 695bb433b jest przodkiem a729b05.
TESTY (zmierzone ponownie w swiezym worktree): log: adapter Vulkan/llvmpipe Cpu, surface 1280x800 Bgra8UnormSrgb Fifo (642 ms); JSON: frames_presented=10477, skipped=0; checks P1 FAIL (autopilot), P2/P3/P6 NIE_ZMIERZONO, P4a/P4b/P5/P7 PASS; IPC p95 4,885/5,121 ms; RSS t=10..65 s 218,7->236,2 MiB. Zrzut 1400x900: panel (900,0,380x800) i pasek (10,10,320x36) = jeden kolor (63,89,149) -> teza "webview niewidoczny nad wgpu" potwierdzona. MD5 obu PNG identyczne. Recepta zawiera opis autopilota.
BLOKADY: brak.
UWAGI: (1) twierdzenie o 7 zrzutach z identycznym MD5 niesprawdzalne (w repo 2). (2) RSS "+17,6 MiB" liczone od t=10 s, nie t=0 (195 MiB); wnioski bez zmian. (3) przyczyna koloru trojkata 196 vs 140 NIE_ZMIERZONO. (4) run-stdout.txt pusty. (5) wniosek o warstwach dotyczy Xvfb bez kompozytora; to NIE jest wykazanie "3D pod webview" - P1 pozostaje FAIL/do oceny czlowieka, potrzebne osobne tematy (widocznosc webview nad wgpu na X11, przebieg Windows).
RUNDY: 1/5
NASTEPNY KROK: integracja orkiestratora (tylko dokumentacja/dowody); decyzja o tematach nastepnych.
DEPLOY/PUSH: NIE WYKONANO
