# DISPATCH R-CLAUDE-R3D-D2-FOCUSHEX-UI-20261223 (dział D2 OKNO; 3D: OPUS low)
KONTEKST: KAMERA-SKOK (d0f04240f) dodał WindowInput::FocusHex (natychmiastowy skok jak web) bez wywołującego w UI.
NAJPIERW: stan PRZED (src-tauri gpu3d --lib, frontend-v2 testy). Web pin 07d2fbd72: wszystkie miejsca, gdzie web woła focus kamery (wybór jednostki z listy, „następna jednostka”, klik miasta w panelu, start tury, zdarzenia) — tabela z liniami main.ts.
GOAL: te same wywołania w porcie: front (frontend-v2) → gpu3d input FocusHex w tych samych sytuacjach co web; czego web nie robi — nie dodawaj.
DOWÓD: test frontu (mock transportu) dla każdego wyzwalacza z tabeli; test gpu3d, że FocusHex z danym q,r ustawia cel kamery; tabela w runs/<ID>/.
ALLOWLISTA: frontend-v2/** (tylko wyzwalacze focus), src-tauri/src/gpu3d/** (tylko obsługa wejścia focus), runs/<ID>/. NIE: move_anim.rs i runtime ruchu (trwa RUCH-SCIEZKA w sesji głównej), renderer, engine.
BRAMKI: src-tauri gpu3d --lib, frontend-v2 test + tsc, clippy (znany incompatible_msrv bridge.rs:34 zaraportuj), fmt, diff --check.
