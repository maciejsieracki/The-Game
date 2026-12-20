# Dispatch — R-CLAUDE-NATIVE-HARNESS-A-20261220 (część A z 2) · runda 1/5
Źródło: kolejka Q5. Modele: Operator/Obrona/Evaluator/FC = SONNET.
BAZA: rust-port-wip/civ3-claude-20261220 = 25b98c24d.
GOAL: harness natywnej próby „Nowa gra” (Xvfb :99 + tauri-driver 2.2.0 + WebKitWebDriver, WebDriver na zbudowanej binarce Tauri) jest narzędziem w repo, a nie plikiem w scratchpadzie: `src-tauri/frontend-v2/tools/native-harness/run-newgame.mjs` + skrypt uruchomieniowy `run.sh` (start Xvfb, tauri-driver, wskazanie binarki przez zmienną środowiskową, sprzątanie procesów) + `README.md` (wymagania, kryterium PASS: dokładnie 1× create_session, polygony SVG = szerokość×wysokość, aria z sessionGeneration; znane ograniczenia: stara klatka zrzutu pod Xvfb).
Wejście: `dyspozycje/autobot/runs/R-CLAUDE-NATIVE-HARNESS-A-20261220/input/run-newgame4.mjs` (wersja, która dała PASS na 75bb726d6). Usuń ścieżki absolutne ze scratchpada (parametryzacja env/argumentami), zachowaj logikę oceny.
ALLOWLISTA: `src-tauri/frontend-v2/tools/native-harness/**`, ewentualnie wpis skryptu w `src-tauri/frontend-v2/package.json` (`harness:native`) i jedna sekcja w `src-tauri/frontend-v2/README.md`.
ZAKAZ: uruchamiania próby natywnej (budowa/uruchomienie binarki Tauri pod WebDriver) — to wymaga zgody właściciela (część B). Dozwolone: `node --check`, `bash -n`, uruchomienie skryptu z `--dry-run`/bez binarki, które musi zakończyć się czytelnym błędem „brak binarki” i rc≠0, bez wiszących procesów (pokaż `pgrep -a Xvfb; pgrep -a tauri-driver` po teście).
Kryteria końca: powyższe testy na sucho z wynikami; `npm run check` rc=0 (jeśli package.json zmieniony); `git diff --check`.
Commit w worktree (autor Claude <noreply@anthropic.com>, ostatnia linia tylko `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`). Bez push/merge/PR.
Część B: jedna próba natywna z harnessu z repo (zgoda właściciela przez ABC).
