# DISPATCH R-CLAUDE-R3D-OBOZY-DTO-20261223 (3D: OPUS low)
KONTEKST: SCENY-3 (525615d5c) — scena camps porównuje przeniesiony model obozu barbarzyńców, ale renderer nie ma ścieżki DTO: obozy ze stanu sesji nie trafiają do mapy 3D.
NAJPIERW: stan PRZED (renderer gpu/bez, view-model/engine testy dotknięte); nie kompiluje → BLOCK. Web pin 07d2fbd72: syncCampMeshes — skąd dane (state.barbarianCamps?), widoczność pod mgłą, aktualizacja po turze.
GOAL: obozy barbarzyńców ze stanu sesji silnika → DTO render_session (kompaktowe, jak reszta) → renderer session_map objects, rysowane jak syncCampMeshes (mgła jak web). Pole w DTO tylko jeśli silnik ma obozy; jeśli silnik ich nie ma — raport BLOCK z opisem braku (bez wymyślania).
DOWÓD: test CPU: sesja z obozem → batch modelu obozu na heksie; ukryty pod mgłą jak web; scena camps w run.sh medium+high rc=0 bez zmian metryk; rozmiar DTO 168x120 nadal ≤ limit testu.
ALLOWLISTA: rust-port/engine/src/** (tylko DTO render_session), rust-port/view-model/** jeśli DTO tam, rust-port/renderer/src/session_map/** i loader DTO, testy, runs/<ID>/. NIE: src-tauri (trwa ANIMACJA-RUCHU-OKNO), territory.rs (GRANICE-CACHE), tools/web_compare, .github.
BRAMKI: engine test (dotknięte moduły + bridge_contract), renderer gpu/bez, clippy -D warnings, fmt, diff --check.
