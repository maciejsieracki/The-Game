# 19 — Evaluator, runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WINDOWS-GPU3D-KOMPILACJA-TESTOW-20261225
GOAL: Kontrola Windows (tauri-windows-check.yml) kompiluje testy src-tauri (--all-targets) dla cech domyślnych i gpu3d, bez utraty kroków bez testów; strażnik wykrywa wyłączenie wymaganego kroku także wtedy, gdy nagłówek joba ma komentarz.
ZMIANY/COMMIT: oceniany commit fa16260df4a382910a71f93b27b2f0faba73dd1c (gałąź claude-wip/d5-windows-testy), baza f5337bf88d3c351f3cd22cc577733320babde293. Diff względem bazy: 4 pliki, wszystkie na allowliście: .github/workflows/tauri-windows-check.yml (+16), tools/bramki-przed-push.map.json (+17/-2), tools/tauri-windows-check.test.mjs (nowy, 380 linii), dyspozycje/autobot/runs/.../00-dispatch.md (+41). Delta rundy 3 (db3929d370..fa16260df4): wyłącznie tools/tauri-windows-check.test.mjs (+48/-6), zgodnie z 18-operator-r3. Brak zmian w src-tauri, rust-port, Cargo.toml, Cargo.lock, gra/. Ewaluator nie zmieniał kodu i nie commitował.

TESTY (własny pomiar w świeżym worktree detached fa16260df4, usunięty po ocenie; logi: /tmp/claude-0/s/978716030049/scratchpad/eval-r3-logs/):
- E1 (PRZED, tylko odczyt gh api): run 51736651034: default 06:06:14→06:08:59 = 165 s, gpu3d 06:08:59→06:09:49 = 50 s; run 51730479993: default 128 s, gpu3d 39 s; run 51729646498: default 104 s, gpu3d 31 s. Wszystkie success. Czas CPU (user) z logów CI niedostępny. SPEŁNIONE.
- E2: workflow ma 4 kroki na windows-latest w src-tauri: 2 plain (bez zmian) i 2 z --all-targets (default, gpu3d). src-tauri/Cargo.toml nie ma sekcji [dev-dependencies] (grep rc 1), więc zestaw cech jest identyczny. Krok plain zostaje jako osobna brama, uzasadnienie w komentarzu workflow. SPEŁNIONE.
- E3: `cargo +1.100.1 check --locked --target x86_64-pc-windows-msvc --all-targets`: rc 0 (106 s); z `--features gpu3d`: rc 0 (32 s). Ostrzeżenie `civ-desktop@0.1.0: GNU compiler is not supported for this target` to tylko kompilacja krzyżowa, bez linkowania i uruchomienia testów. Dowód objęcia jednostki testów: tymczasowy `#[cfg(test)] const EVAL_MUT_R3: u32 = "not a number";` na końcu src-tauri/src/lib.rs dał rc 101, `could not compile civ-desktop (lib test)`. Plik przywrócony z kopii, cmp OK. Zgodność z Windows NIE jest dowiedziona (tylko CI). SPEŁNIONE jako kompilacja krzyżowa.
- E4: brak błędów kompilacji w kodzie testów pod msvc dla obu zestawów cech; brak zmian w src-tauri. SPEŁNIONE.
- E5: własny spis (grep include_str!/include_bytes!/include!/#[path]/concat!/env!) w src-tauri: odczyty przy kompilacji w src-tauri/src/** (testdata/*.json, gpu3d/runtime.rs przez build_ghost.rs:1237), src-tauri/capabilities/battle-panels.json (panel_window.rs:746, pokryte capabilities/**), src-tauri/frontend-v2/public/map3d/input.js (camera.rs:967, jawnie w paths obu zdarzeń), rust-port/engine/src/bridge.rs (#[path] lib.rs:11, pokryte engine/src/**). siege_tests.rs:1562 concat!(env!("CARGO_MANIFEST_DIR"), ...) jest używany tylko w gałęzi zapisu w czasie uruchomienia, nie przy kompilacji. Brak src-tauri/tests, benches, examples. SPEŁNIONE. Poza zakresem (nie kod testów): src-tauri/icons/** czytane przez tauri_build w build.rs, nie ma w paths; gap sprzed zmiany, osobny temat.
- E6: timeout-minutes: 60 bez zmian. Czas dodatkowy --all-targets nie jest zmierzony lokalnie i wymaga przebiegu CI działu, więc nie podaję szacunku jako faktu. Część lokalna SPEŁNIONA, reszta BLOKADA CI.
- E7: `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 409/409 pass, rc 0 (w tym bramki-przed-push, mapa, strażnik Windows 50/50). Mutacja na prawdziwym pliku (kopia workflow): usunięcie --all-targets z kroku gpu3d daje czerwień strażnika (not ok: testy 1, 8, 9, 12, 13, 16); plik przywrócony z kopii, cmp OK. tools/bramki-przed-push.map.json parsuje się jako JSON. Strażnik w CI uruchamia frontend-v2.yml (find src tools -name '*.test.mjs', wyzwalacz .github/workflows/**). SPEŁNIONE.
- E8: actionlint .github/workflows/tauri-windows-check.yml rc 0; KOD-EN `--base f5337bf88d3c351f3cd22cc577733320babde293`: rc 0, 0 hit, 0 warning, 396 linii w 2 plikach; `git diff --check f5337bf88d3c351f3cd22cc577733320babde293 HEAD`: rc 0. SPEŁNIONE.

Sondy strażnika (własne, na kopiach w pamięci, nie w gałęzi):
- Wykrywane jako czerwone (fail closed): `if:` z wartością null (wartość w następnej linii), `if: ${{ always() }}`, `if: false` na poziomie joba po `steps:`, nagłówek `shared-deps-guard: {}` (unrecognized job header), `steps:  # komentarz` (brak kroków), `runs-on: "windows-latest"` (brak kroku), krok w stylu flow `- { ..., if: false }` (brak kroku).
- Nagłówek joba z komentarzem (`shared-deps-guard:  # komentarz`) i z cudzysłowem: poprawnie kończy poprzedni job; mutacje testowe z tych form są czerwone. Ustalenie 1 z rundy 2 (FC r2) jest zamknięte.

Ustalenia:
1. tools/tauri-windows-check.test.mjs:130 (oraz :134 dla kluczy na poziomie joba). Porównanie `value !== 'false'` dostaje wartość razem z komentarzem YAML, bo regexy keyValues (:39) biorą `(.*?)` do końca linii. Dla wymaganego kroku z linią `continue-on-error: false # x` strażnik zgłasza `step "..." is disabled: continue-on-error: false # x`, mimo że komentarz w linii 122 mówi, że `continue-on-error: false` jest dozwolone. To fałszywy alarm (fail closed), nie luka. Oczekiwana poprawka: w stepBlockers obciąć komentarz YAML z wartości przed porównaniem (np. `value.replace(/[ \t]+#.*$/, '').trim()`), dodać test „continue-on-error: false # komentarz stays green”. `if: false # komentarz` ma nadal być czerwone.

Uwagi bez wpływu na werdykt (poza tym tematem albo do decyzji):
a. Komentarz w workflow (około linii 111–114) twierdzi, że „the lib unit is reused by the --all-targets step”. Nie zmierzono tego ani w CI, ani lokalnie. To twierdzenie o cache cargo, nie o poprawności kroków.
b. src-tauri/icons/** jest czytane przez tauri_build w build.rs i nie ma w paths. Gap sprzed zmiany, poza kodem testów; kandydat na osobny temat.
c. Flow-style krok jest zgłaszany jako brakujący (fail closed). Akceptowalne.
d. Opis pracy z rundy 3 w 18-operator-r3 zgadza się z diffem (+48/-6, jeden plik). Trailer commitu zgodny z regułą atrybucji sesji.

BLOKADY:
- Windows nie jest zielony w sensie CI: zmierzono kompilację krzyżową i strażnik tekstowy, bez linkowania i uruchomienia testów. Rozstrzyga przebieg na windows-latest po wypchnięciu przez dział.
- E6 (czas dodatkowego joba): wymaga przebiegu CI działu.

RUNDY: 3/5. Poprzedni werdykt: FC r2 FAIL (ustalenie 1: nagłówek joba z komentarzem). Runda 3 tę lukę zamyka; pozostaje nit z ustalenia 1 powyżej.
NASTĘPNY KROK: Obrona r3 może poprawić ustalenie 1 (nit, fałszywy alarm) w tym samym ID, potem Final Control r3 na tym samym ID. Bez push, merge i PR.
DEPLOY/PUSH: NIE WYKONANO
