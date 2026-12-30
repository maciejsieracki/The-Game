# 12-obrona-r1: R-CLAUDE-D5-CI-PINY-LISTA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PINY-LISTA-20261224
GOAL: Piny weba pobierane w CI mają jedno źródło, a użycie przez test lub narzędzie uruchamiane w CI pinu spoza listy czerwieni się lokalnie i w CI z czytelnym komunikatem.
ZMIANY/COMMIT: commit 6b5d17d8a (gałąź claude-wip/d5-piny-lista, baza 766e5415b). Cztery pliki, wszystkie w allowlist: .github/workflows/frontend-v2.yml, .github/scripts/web-pins.tsv, .github/scripts/web-pins.test.sh, tools/bramki-przed-push.map.json. Bez zmian w gra/, rust-engine.yml, src-tauri/frontend-v2/tools/ i testach innych działów. Raport 12-obrona-r1.md w katalogu runu jest niezacommitowany (jak 10 i 11).

Odpowiedzi na zarzuty (szczegóły w polu odpowiedzi):
1. PRZYJMUJĘ: krok "Check the web pins named by the node steps" dostał `working-directory: .` (frontend-v2.yml:254).
2. PRZYJMUJĘ: krok "Harness Start Rust" wywołuje `bash "$GITHUB_WORKSPACE/.github/scripts/web-pins.sh" sha pin-manifest` (frontend-v2.yml:192); cwd zostaje src-tauri/frontend-v2 dla `npm run harness:newgame-rust-path`.
3. PRZYJMUJĘ: usunięty końcowy tabulator z web-pins.tsv:6 i :7; `git diff --check` czyste.
4. PRZYJMUJĘ z odstępstwem: wpisu web-pins-testy nie usunięto z listy lokalnej, bo test K2 (tools/bramki-przed-push.test.mjs:344) wymaga, by każda ścieżka workflow miała lokalną bramkę. Usunięcie wpisu czerwieniło K2. Zamiast tego wpis usunięty z rust-engine.yml.lokalne, a dwie ścieżki listy/skryptu dodane do istniejących wyjątków rust-engine.yml z uzasadnieniem (bramki-przed-push.map.json, sekcja workflowy).
5. PRZYJMUJĘ: test "pin innego zadania" ma nową asercję (brak linii "web pin tip-pin" w wyjściu) i zmienioną nazwę asercji błędu.

TESTY:
Przed poprawką (wynik na 766e5415b, zgłoszony przez Evaluatora i potwierdzony tutaj):
- krok straznika z cwd src-tauri/frontend-v2: "Error: Cannot find module '.../src-tauri/frontend-v2/tools/check-web-pins-ci.mjs'", exit 1.
- krok harnessu Start Rust z cwd src-tauri/frontend-v2 i flagami CI (`bash --noprofile --norc -eo pipefail`): "bash: .github/scripts/web-pins.sh: No such file or directory", exit 127.
- `git diff --check` dla zakresu: trailing whitespace w web-pins.tsv:6 i :7.

Po poprawce (commit 6b5d17d8a):
- Krok straznika z korzenia repo na logu probe (piny-pomiar-po/po.jsonl): 213 procesów node, 2208 wywołań git, 2205 z pinem, 0 naruszeń, exit 0.
- Krok harnessu Start Rust z cwd src-tauri/frontend-v2, nowa linia, flagi CI: sha=edb8fb56115e9dec0a58614dfb23ca6173d60c9a, `git cat-file -t` = commit, exit 0.
- `git diff --check a8924158b HEAD`: exit 0 (czysto; cały zakres, nie tylko 766e5415b).
- `bash .github/scripts/web-pins.test.sh`: 9/9 ok (w tym nowa asercja), exit 0.
- `shellcheck .github/scripts/web-pins.sh .github/scripts/web-pins.test.sh`: exit 0.
- `actionlint .github/workflows/frontend-v2.yml .github/workflows/rust-engine.yml`: exit 0.
- `node --test tools/check-web-pins-ci.test.mjs`: 9/9.
- `node --test tools/bramki-przed-push.test.mjs`: 49/49 (przed korektą wyjątku: 48/49, K2 padał na rust-engine.yml: web-pins.sh; po korekcie 49/49).
- `node --test tools/*.test.mjs`: 146/146.
- `node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs`: 11/11.
- `bash .github/scripts/apt-install.test.sh`: exit 0.
- Bramka i18n-kod-en z mapy (`node tools/i18n/check-new-code-en.mjs --mode error --base 0000… --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push`): 0 trafień, mode=error, exit 0.
- Nie uruchamiano: cargo (zmiany nie dotyczą Rust, brak CARGO_TARGET_DIR do usuwania), natywnej aplikacji Tauri, pełnego kroku frontend-v2 w GitHub Actions (brak runnera; odtworzono kroki lokalnie jak wyżej). `src/main.newgame-error.test.mjs` (OOM, pre-existing na bazie) nie był częścią zakresu tej rundy.

BLOKADY:
- Brak nowych blokad po poprawce.
- Pre-existing (poza zakresem): src/main.newgame-error.test.mjs pada na pamięci także na bazie.
- Ograniczenie testu zarzutu 5: asercja opiera się na tym, że skrypt wypisuje "web pin <nazwa>" tuż przed `git fetch` i tylko dla wpisów zadania. Nie jest to stub git; dowodzi braku pobrania dla obecnej postaci skryptu.

RUNDY: 1/5 (odpowiedź Obrony r1, ten sam ID i gałąź)
NASTĘPNY KROK: Evaluator r2 z ponownym sprawdzeniem: krok straznika z working-directory (frontend-v2.yml:252-254), linia 192 z $GITHUB_WORKSPACE, tsv:6-7, test K2 po korekcie wyjątku rust-engine (map: rust-engine.yml.wyjatki.sciezki), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

ODSTĘPSTWA OD DISPATCHU (do wiadomości orkiestratora):
- Trailer commita: użyto "Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>" zgodnie z regułą atrybucji sesji, a nie "Co-Authored-By: Claude <noreply@anthropic.com>" z dispatchu. Drugi trailer (Claude-Session) bez zmian. Ta sama różnica była w rundzie 1 (10-operator-r1.md).
- Zarzut 4: zamiast usunięcia wpisu użyto wyjątku z uzasadnieniem, bo usunięcie łamało test K2 mapy.
