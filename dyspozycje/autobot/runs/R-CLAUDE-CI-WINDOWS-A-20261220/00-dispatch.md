# Dispatch — R-CLAUDE-CI-WINDOWS-A-20261220 (część A z 2) · runda 1/5
Źródło: uwagi FC porządków A (Q2 w kolejce). Modele: Operator/Obrona/Evaluator/FC = SONNET.
BAZA: rust-port-wip/civ3-claude-20261220 = 90881ba5d (parity-v2 c1038bf29 + porządki A: hooki before*Command `{script, cwd: "frontend-v2"}`, devUrl 127.0.0.1:1420, README frontend-v2 pinuje tauri-cli 2.13.0 jako NOT MEASURED).
GOAL: workflow `.github/workflows/tauri-windows.yml` zbuduje instalatory z bieżącym frontendem: przed `cargo tauri build` jest Node + `npm ci` w `src-tauri/frontend-v2` (hook beforeBuildCommand wymaga node_modules), a wersja tauri-cli w CI i w README jest jedna i zgodna z crate `tauri =2.11.5` / `tauri-build =2.6.3` (src-tauri/Cargo.toml).
Zakres:
1. Kroki CI: `actions/setup-node` (wersja Node zgodna z repo — sprawdź `.nvmrc`/`package.json engines`/README; lokalnie Node 22), cache npm opcjonalnie, `npm ci` z `working-directory: src-tauri/frontend-v2`. Nie zmieniaj triggerów (`autobot/real24-staging`, workflow_dispatch) ani artefaktów.
2. Wersja tauri-cli: ustal zgodność ze źródeł/metadanych crates.io (`curl -s https://crates.io/api/v1/crates/tauri-cli/<wersja>/dependencies` — zależność tauri-utils/tauri-bundler vs tauri-utils używane przez tauri 2.11.5 w src-tauri/Cargo.lock). Wybierz jedną wersję (preferencja: zgodna z Cargo.lock projektu) i ujednolić CI + `src-tauri/frontend-v2/README.md`; uzasadnij liczbami/wersjami. Czy obiektowe hooki `{script, cwd}` są obsługiwane przez wybraną wersję CLI (źródła tauri-cli z crates.io, rozpakowane w scratchpadzie) — i z jakim cwd bazowym (rozstrzyga NIE_ZMIERZONO z porządków A).
3. Walidacja statyczna YAML (python yaml.safe_load / actionlint jeśli dostępny bez instalacji systemowej).
ALLOWLISTA: `.github/workflows/tauri-windows.yml`, `src-tauri/frontend-v2/README.md`. Zakaz: wszystko inne; NIE uruchamiamy CI na GitHubie (to akcja zewnętrzna — część B, zgoda właściciela).
Kryteria końca: YAML poprawny; diff minimalny; raport z dowodami (plik:linia w źródłach tauri-cli dla cwd hooka, wersje zależności); `git diff --check`.
Commit w worktree (autor Claude <noreply@anthropic.com>, ostatnia linia tylko `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`). Bez push/merge/PR.
Część B: uruchomienie workflow na GitHubie (workflow_dispatch) i odczyt artefaktów — wymaga zgody właściciela.
