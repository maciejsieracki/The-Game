# Dispatch — R-CLAUDE-NATIVE-HARNESS-C-20261220 (porządek, jednoczęściowy) · runda 1/5
Źródło: próba natywna NATIVE-HARNESS-B (`dyspozycje/autobot/runs/R-CLAUDE-NATIVE-HARNESS-B-20261220/RAPORT.md`) + uwagi FC NATIVE-HARNESS-A. Modele: SONNET.
BAZA: rust-port-wip/civ3-claude-20261220 = <SHA commitu tego dispatchu>.
GOAL: instrukcja harnessu natywnego prowadzi do działającej próby za pierwszym razem:
1. `src-tauri/frontend-v2/tools/native-harness/README.md` (+ sekcja w `src-tauri/frontend-v2/README.md`): binarka do próby budowana z wbudowanym frontendem — `npx vite build` w frontend-v2, potem `cargo build --locked --features tauri/custom-protocol` w src-tauri (bez tego debug ładuje `devUrl` 127.0.0.1:1420 → „Could not connect”, próba 1 z NATIVE-HARNESS-B) albo `cargo tauri build`; podać ścieżkę binarki `civ-desktop`.
2. `run.sh`: wczesne wykrycie — po starcie, jeśli strona pokazuje „Could not connect to 127.0.0.1” (sprawdzenie w run-newgame.mjs przed szukaniem przycisku), komunikat „binarka ładuje devUrl — zbuduj z custom-protocol” i rc=1 zamiast ogólnego „brak przycisku”.
3. Uwagi FC A: `out-*` (domyślny katalog wyjścia) w `.gitignore` (frontend-v2 lub narzędzia), trap INT/TERM z `exit`, sprawdzenie, że Xvfb faktycznie wystartował.
ALLOWLISTA: `src-tauri/frontend-v2/tools/native-harness/**`, `src-tauri/frontend-v2/README.md` (sekcja harnessu), `src-tauri/frontend-v2/.gitignore`. Zakaz: produkt, Rust, gra/.
ZAKAZ: uruchamiania aplikacji natywnej. Testy: `node --check`, `bash -n`, test na sucho (brak binarki → rc=2), test detekcji devUrl jednostkowo (funkcja rozpoznająca tekst strony wydzielona i przetestowana `node --test`), `pgrep` bez wiszących procesów, `npm run check` rc=0, `git diff --check`.
Commit w worktree (autor Claude <noreply@anthropic.com>, ostatnia linia tylko `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`). Bez push/merge/PR.
