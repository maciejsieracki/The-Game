STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-CI-WINDOWS-A-20261220
GOAL: tauri-windows.yml buduje z bieżącym frontendem (Node + npm ci), jedna wersja tauri-cli zgodna z crate'ami.
ZMIANY/COMMIT: .github/workflows/tauri-windows.yml, src-tauri/frontend-v2/README.md (patrz git log claude-wip/ci-windows-a)
PRZED: CI pin tauri-cli 2.6.0, README 2.13.0 (niezgodne), brak setup-node/npm ci.
Dowody: tauri-cli 2.11.5 deps: tauri-utils ^2.9.3, tauri-bundler ^2.9.4 (lock: tauri-utils 2.9.3, tauri 2.11.5, tauri-build 2.6.3); 2.13.0: tauri-utils ~2.11.0 (poza lockiem); 2.6.0: ^2.5.0. MSRV cli 2.11.5 = 1.77.2. Node: lockfile engines ^20.19||^22.12||>=24 -> "22".
cwd hooka: tauri-cli 2.11.5 src/build.rs:158 set_current_dir(dirs.tauri) przed hookiem (build.rs:188); src/dev.rs:148; src/helpers/mod.rs:78-97 current_dir(cwd) -> względne cwd = src-tauri. {script,cwd} obsługiwane (ScriptWithOptions; także 2.6.0).
PO: yaml.safe_load OK (8 kroków, kolejność Rust -> Node -> npm ci -> cli -> build); git diff --check czysto; actionlint niedostępny. `npm ci --dry-run` w frontend-v2 OK (97 pakietów).
TESTY: statyczne; CI na GitHubie NIE uruchomione; działanie cli end-to-end NIE_ZMIERZONO.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; część B (workflow_dispatch) wymaga zgody właściciela.
DEPLOY/PUSH: NIE WYKONANO
