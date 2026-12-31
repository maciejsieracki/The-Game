# 22-operator-r4 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Usunąć z listy #[ignore] (tools/ignorowane-testy-lista.json) brak zmiennych WGPU_* czytanych przez wgpu przy tworzeniu instancji i adaptera (ustalenie 1 Final Control rundy 3) i potwierdzić straznik oraz testy straznika.

ZMIANY/COMMIT:
- Commit: 48d990c502013c63189de500b06ec0a89764849d (gałąź claude-wip/d5-ignorowane-3d, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ignorowane-3d). Parent: e0122e7468.
- Allowlista: tools/ignorowane-testy-lista.json (jedyny plik zmieniony w commicie kodu).
- Zmiana 1: srodowiskoWspolne — nowy wpis „WGPU_* (wgpu 30.x)” z listą: WGPU_BACKEND, WGPU_POWER_PREF, WGPU_ADAPTER_NAME, WGPU_GL_DEBUG_FNS, WGPU_DX12_* i pozostałe WGPU_* czytane przez wgpu przy InstanceDescriptor::*_from_env, PowerPreference::from_env, Backend::from_env. Miejsca odczytu wpisane wg wskazań Final Control.
- Zmiana 2: srodowisko testu T03 (resize_leak_tests.rs:648) — dopisany wpis „WGPU_*” z odwołaniem do resize_leak_tests.rs:213 (zgodnie z zasadą, że REQUIRE_GPU jest już i we wspólnym wpisie, i w T03).
- Weryfikacja wskazań przed zapisem: w src-tauri/src i rust-port/renderer/src `wgpu::Instance::new(...*_from_env)` i `PowerPreference::from_env` występują pod liniami 213 (resize_leak_tests), 152/3064 (runtime), 267/271/690 (mod.rs), 60-62 (renderer context.rs). Nazwy zmiennych sprawdzone w źródłach wgpu w ~/.cargo/registry (wgpu-types 30.0.1: adapter.rs, backend.rs, instance.rs; wgpu 30.0.1: util/init.rs — WGPU_ADAPTER_NAME).
- Nie zmieniano kodu Rust, Cargo.toml, Cargo.lock, gra/, workflow ani WERSJE.md.
- Pliki untracked 11-evaluator-r1.md, 13-final-control-r1.md, 15-evaluator-r2.md (cudze, z poprzednich rund) nie zostały dodane do commita.

TESTY:
- JSON: `JSON.parse` tools/ignorowane-testy-lista.json — OK.
- `node tools/ignorowane-testy.mjs --straznik` — rc 0: „ignorowane-testy: OK: 14 #[ignore] w zrodle, 14 wpisow na liscie, wszystkie z powodem”.
- `node --test tools/ignorowane-testy.test.mjs` — 39 pass, 0 fail, 0 cancelled, 0 skipped.
- `git diff --check` — czysto.
- Bez przebiegu testów Rust/lavapipe (zgodnie z poleceniem); bez cargo, więc nie powstał katalog .target do usunięcia.

BLOKADY: brak dla tej poprawki. Poza zakresem tej rundy (nie wykonywane): G2 (przebieg lavapipe), G3 (ręczne uruchomienie workflow na GitHubie — po wypchnięciu przez dział), G8 (actionlint, pełna bramka K2/KOD-EN) — wg instrukcji rundy 4 nie powtarzane.

RUNDY: 4/5 (ta runda: poprawka ustalenia 1 Final Control r3).

NASTĘPNY KROK: Evaluator rundy 4 (ten sam TEMAT, ID bez zmian) — ocena commita 48d990c502 względem ustalenia 1; następnie Final Control. Raport kontrolny trzeba zapisać w katalogu runu; ten plik jest dołączony w osobnym commicie raportu.

DEPLOY/PUSH: NIE WYKONANO

## Uwagi
- Trailery commita: wg kontekstu sesji (reguła atrybucji) użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zamiast wariantu `Claude <noreply@anthropic.com>` z dispatchu. Claude-Session bez zmian. Jeśli orkiestrator wymaga dosłownego dispatchu, trzeba to poprawić przed integracją (amend na 48d990c502 wymaga zgody, bo commit nie jest wypchnięty; nie wykonano).
- Ustalenie 1 dotyczyło braku wpisu — w straźniku nie ma walidacji treści srodowiskoWspolne (grep po `srodowiskoWspolne`/`wspolne` w tools/ignorowane-testy.mjs nie daje wyniku), więc poprawka jest dokumentacyjna; straznik i testy przechodzą przed i po zmianie.
