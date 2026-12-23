# 15-evaluator-r2 — R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223
GOAL: Znany jest aktualny stan obu ścieżek Windows (rust-engine i instalator Tauri) dla bieżącego wip, z przyczyną każdej czerwonej i z listą tego, czego CI na Windows w ogóle nie sprawdza.
ZMIANY/COMMIT: Oceniany commit 74138c95e (gałąź claude-wip/d5-ci-windows-odczyt), baza e6bc726a2. Zakres diffu: 6 plików, wszystkie w `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223/` (00-dispatch.md, 10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 14-operator-r2.md, RAPORT.md), +556 wierszy. Poza allowlistą nic. Względem bazy bez zmian: src-tauri, rust-port, .github, gra. `git diff --check` czysto. Kodu nie zmieniano, nic nie commitowano. Worktree oceny (detached 74138c95e) usunięto po bramkach; prywatny CARGO_TARGET_DIR usunięto.
TESTY:
- K1, lista przebiegów (gh api, odczyt 2026-12-23 ok. 11:15Z): 51305519683, 51293765484, 51279417140, 51204577778, 51201926534 — numery, SHA, conclusions i czasy startu/końca zgodne z RAPORT.md. Naprawa S-fix 9f0fa1973 jest przodkiem ead7da9fe (compare: ahead) i obu S-tip 4a0c6d4dc oraz f4e4568f0.
- K1, anulowany job Windows 158491127638 (przebieg 51305519683): logi odczytane i policzone: 3817 ok, 0 FAILED, 1 ignored, edge_tax_for_work_amount_bitexact ok — zgodnie z raportem. Job Linux 158491127950: 4845 ok, 0 FAILED, 2 ignored — zgodnie z raportem.
- K1, przebieg w toku: 51313722316, job Windows 158519376291 nadal in_progress przy 11:15:36Z (start 10:50:36Z). Brak zakończonego wyniku Windows dla S-fix — zgodnie z raportem.
- K2, ostatni przebieg z obydwoma jobami 51279417140 (Windows 158403135171, Linux 158403135279): policzone skryptem `python3 -I`: 4846 ok / 1 FAILED / 2 ignored na obu systemach, 4674 unikalnych nazw, zbiory nazw identyczne (0 różnic w obu kierunkach), jedyny FAILED: edge_tax_for_work_amount_bitexact — zgodnie z raportem. Pozostałe liczby z logów w scratchpadzie zgodne: 158451284038 (4642/1/2), 158451283335 (4847/1/2), 158155870167 i 158155870633 (4845/1/2; 4673 nazw). Test tauri_shell_wires_the_same_command_and_event_contract FAILED w 157802887367 — zgodnie z raportem.
- K3: `.github/workflows/tauri-windows.yml` ten sam blob b2f7af8e7 w 659faae09 i w 4a0c6d4dc; trigger push tylko na autobot/real24-staging (linie 3–10), timeout-minutes: 30 (linia 23), build `cargo tauri build --bundles msi,nsis --ci` bez --features (linia 62). Ostatni przebieg 50624195667 (659faae09, success, 2026-12-20) — zgodnie z raportem. Drzewa src-tauri: 347 (659→03d5c365d), 351 (659→4a0c6d4dc). Liczby: Cargo.lock +770/−19, Cargo.toml +19/−0, capabilities/map3d.json +7/−0, frontend-v2/package.json +14/−3, gpu3d runtime.rs +465/−2 i scene.rs +83/−2 — zgodne. 03d5c365d..be1bb4e2b: 10 commitów, 9 plików, +899/−5 — zgodne.
- K4a: cfg w gpu3d/mod.rs na liniach 203 i 208 (atrybuty), 531 (makro cfg!); main.rs:1 windows_subsystem — zgodne. Brak cfg(unix)/cfg(windows) i sekcji [target.*] w src-tauri. Cargo.toml: `default = []`, `gpu3d = [...]` — zgodne.
- K4b, własny pomiar na świeżym worktree 74138c95e (src-tauri identyczne z e6bc726a2, `--locked`, CARGO_INCREMENTAL=0, prywatny target):
  - `cargo check --locked --target x86_64-pc-windows-msvc` (domyślne features): EXIT 0, 195 Compiling, 91 Checking, 0 errors, real 4m25s. Zgodne z FC r1 (195/91/0). Dzięki temu stan S-cargo-default PASS jest potwierdzony logiem w tej ocenie (w r2 Operator miał tylko wynik FC bez logu). Log: /tmp/claude-0/s/978716030049/scratchpad/eval-r2-logs/check-default.log
  - `cargo check --locked --target x86_64-pc-windows-msvc --features gpu3d`: EXIT 101, `could not compile wgpu-hal (lib) due to 10 previous errors`, lokalizacje w suballocation.rs: 83:71, 299:32, 306:17, 338:32, 345:17, 377:32, 384:17 (bez 305). Zgodne z RAPORT K4c. Log: /tmp/claude-0/s/978716030049/scratchpad/eval-r2-logs/check-gpu3d.log
- K5: w commicie nie ma zmian workflow ani kodu; rekomendacje nie zostały wykonane (rerun, dispatch, zmiana wyzwalaczy) — zgodnie z dispatchem.
- Poza zakresem oceny (informacja, nie wada): origin/rust-port-wip/civ3-claude-20261220 po fetchu w tej ocenie wskazuje 87c7d6f17, a nie S-tip 4a0c6d4dc. Dispatch dopuszcza późniejsze przesunięcie tipu. Cargo na S-tip nadal niewykonane (BLOKADY Operatora).

BLOKADY: Brak blokad w zakresie oceny. Stan CI jest odczytem na jedną chwilę (patrz informacja powyżej).

RUNDY: 2/5. Ocena r2 na commicie 74138c95e.

NASTĘPNY KROK: Obrona r2 — poprawka pkt 1–3 w RAPORT.md (ten sam TEMAT i gałąź, bez zmian kodu i workflow), następnie Final Control r2. Pkt 1 i 2 są w zakresie tematu (błędne lub niepoparte liczby w raporcie); pkt 3 to uzupełnienie uzasadnienia.

DEPLOY/PUSH: NIE WYKONANO

## Ustalenia do naprawy przez Obronę (defenseNeeded = true)

1. RAPORT.md:52 (K1, pkt 5): "Czas joba Windows: 43–75 min w ostatnich przebiegach z testami". Górnej granicy 75 nie ma w tabeli K1. Czasy jobów Windows z testami to 46 min 28 s (158403135171), 61 min 26 s (158451284038), 43 min 33 s (158155870167); anulowany 158491127638 trwał 42 min 41 s. Oczekiwana poprawka: "43–61 min" (z przytoczonymi wartościami) albo podanie źródła dla 75 min.
2. RAPORT.md:177 (K5, pkt 5): "krok testów 34–60 min" nie ma źródła w raporcie; tabela K1 podaje czasy całych jobów, nie kroków. Oczekiwana poprawka: podać czas kroku z konkretnego logu (plik i job) albo zastąpić zakres czasami jobów z K1.
3. RAPORT.md:51 (K1, pkt 4): wniosek "kod engine na S-tip jest taki sam jak w f4e4568f0" wymienia tylko rust-port/engine/**, rust-port/i18n/** i rust-engine.yml. Engine zależy od civ-view-model (rust-port/engine/Cargo.toml:11, `../view-model`), a ta ścieżka jest poza filtrem workflow. Wniosek jest prawdziwy (`git diff --name-only f4e4568f0 4a0c6d4dc -- rust-port` daje 0 plików), ale raport powinien to nazwać. Oczekiwana poprawka: dopisać rust-port/view-model do sprawdzonych ścieżek z wynikiem "bez zmian". Opcjonalnie jedno zdanie, że zmienione w f4e→S-tip locales/{pl,en}/session.ftl nie są czytane przez engine (engine nie zależy od civ-i18n, a rust-port/i18n/src/lib.rs nie włącza session.ftl).

## Metoda

Diff liczony względem bazy e6bc726a2 w świeżym worktree. Logi jobów pobrane przez `gh api` (GET) i liczone skryptem `python3 -I` z regexem wyników `^test (.+) \.\.\. (ok|FAILED|ignored)`. Bez rerunów, bez pushów, bez PR i bez zmian w kodzie.
