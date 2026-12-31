# 11-evaluator-r1: R-CLAUDE-D5-CI-PINY-LISTA-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PINY-LISTA-20261224
GOAL: Piny weba pobierane w CI mają jedno źródło, a użycie przez test lub narzędzie uruchamiane w CI pinu spoza listy czerwieni się lokalnie i w CI z czytelnym komunikatem.
ZMIANY/COMMIT: ocena commita 766e5415b8b8a4548c4581d19b61e86f3113c20f (baza dispatchu a8924158b, dispatch 3b833576b). Diff: 10 plików, wszystkie w allowlist (.github/workflows/frontend-v2.yml, .github/workflows/rust-engine.yml, .github/scripts/web-pins{.sh,.test.sh,.tsv}, tools/check-web-pins-ci{.mjs,.probe.mjs,.test.mjs}, tools/bramki-przed-push.map.json). Brak zmian w gra/, src-tauri/frontend-v2/tools/, testach i kodzie innych działów. Ocena w świeżym worktree --detach (usunięty po ocenie). Nic nie commitowano ani nie zmieniano w gałęzi tematu.

## Ustalenia (FAIL)

1. `.github/workflows/frontend-v2.yml:256` — krok „Check the web pins named by the node steps” wywołuje `node tools/check-web-pins-ci.mjs`, ale job ma `defaults.run.working-directory: src-tauri/frontend-v2` (linia 89) i krok nie ma `working-directory`. Plik `tools/check-web-pins-ci.mjs` leży w korzeniu repo, więc w CI wynik to `MODULE_NOT_FOUND` (exit 1). Krok ma `if: always()`, więc każdy run frontend-v2 będzie czerwony, niezależnie od pinów. Reprodukcja: `cd src-tauri/frontend-v2 && node tools/check-web-pins-ci.mjs --job frontend-v2 --log <log>` → błąd modułu. Poprawka: dodać `working-directory: .` (jak kroki z liniami 124 i 148) albo wywołać `node "$GITHUB_WORKSPACE/tools/check-web-pins-ci.mjs"`.

2. `.github/workflows/frontend-v2.yml:192` — krok „Harness Start Rust kreatora nowej gry (jsdom)” (linie 184–194) wywołuje `pin_sha="$(bash .github/scripts/web-pins.sh sha pin-manifest)"` bez `working-directory`, więc dziedziczy `src-tauri/frontend-v2` z defaults joba. Skrypt nie istnieje pod tą ścieżką; `bash --noprofile --norc -eo pipefail` kończy krok kodem 127. Reprodukcja: z katalogu `src-tauri/frontend-v2` → `bash: .github/scripts/web-pins.sh: No such file or directory`, exit 127; z korzenia repo → `edb8fb56115e9dec0a58614dfb23ca6173d60c9a`, exit 0. Baza używała bezwzględnej ścieżki `git -C "$GITHUB_WORKSPACE" archive` (baza linia 175). Poprawka: `working-directory: .` na tym kroku albo `bash "$GITHUB_WORKSPACE/.github/scripts/web-pins.sh" sha pin-manifest`. Raport operatora twierdzi, że symulacja CI odtwarzała krok w kolejności CI, ale wykonywała go z korzenia repo, więc nie złapała tego błędu.

3. `.github/scripts/web-pins.tsv:6` i `:7` (wiersze `repin-ui3-9b019a7d` i `portbase-dde5e903`) kończą się tabulatorem po pustej kolumnie „plik kontrolny”. `git diff --check a8924158bcede5d277e2f651522daba4de1399c3 766e5415b8b8a4548c4581d19b61e86f3113c20f` zgłasza „trailing whitespace” w obu wierszach; dispatch (P6) wymaga zielonego `git diff --check`. Raport operatora podaje „git diff --check: czysto”, co dla tego zakresu jest nieprawdą. Poprawka: usunąć końcowy `\t` z obu wierszy (parsery czytają 4 kolumny; brakująca piąta kolumna daje pusty plik kontrolny w `web-pins.sh` i w `parseList`).

4. (nit) `rust-engine.yml` w mapie `tools/bramki-przed-push.map.json` (sekcja `workflowy` → `rust-engine.yml` → `lokalne`) dodaje `web-pins-testy`, ale workflow rust-engine nie uruchamia `web-pins.test.sh` ani `check-web-pins-ci.test.mjs`. Test jest wykonywany tylko w frontend-v2 (który wyzwala się na zmianę `web-pins.sh`). Poprawka: usunąć wpis z `rust-engine.yml.lokalne` albo dodać krok testu do rust-engine.yml.

5. (nit) `.github/scripts/web-pins.test.sh` (test „fetch: a pin listed for another job is not fetched for this job”) sprawdza tylko, że `fetch frontend-v2` kończy się błędem, bo lista nie ma pinu dla tego zadania. Nazwa mówi o braku pobrania. Poprawka: zmienić nazwę na „a job with no pin for it is an error” albo dodać asercję, że `git fetch` nie został wywołany.

## Zweryfikowane (zgodne z dispatchem)

- P1: `web-pins.sh` i `web-pins.tsv` istnieją; oba workflow używają skryptu; w workflow nie ma żadnego 7+-znakowego hex SHA (grep). Zestawy pinów na zadanie zgodne z bazą: frontend-v2 = 5 (86d510c, 9b019a7d, dde5e903, edb8fb56, 07d2fbd7), rust-engine = 07d2fbd7. Skrypt ma tryb 100755.
- P2: guard w Node bez nowych zależności; probe `--import` obejmuje execFile/execFileSync/spawn/spawnSync/exec/execSync i `sh -c`; komentarz z obcym SHA nie jest wywołaniem (M3).
- P3: `paths` obu workflow obejmują listę, skrypt, test i guard; krok testów web-pins jest w frontend-v2; wpis w mapie i reguła dla nowych plików są. Wady krok guardu: finding 1.
- P4 (sam, na świeżym worktree i płytkim klonie):
  - M1 (usunięty wiersz 9b019a7d z kopii listy, log operatora po): exit 1, naruszenia w `verify-port-completeness.test.mjs` i w ścieżce z listy.
  - M2 (nowy skrypt: `execFileSync git show <4bbef081d…>` i `spawnSync sh -c 'git cat-file …'`, probe włączony): exit 1, 2 naruszenia z nazwą skryptu.
  - M3 (komentarz `// git show <obcy SHA>`): exit 0, 0 wywołań.
  - M4 (07d2fbd7 tylko dla rust-engine, log po): exit 1.
  - `git clone --depth=1` + `git fetch --depth=1 origin 766e5415b`: `web-pins.sh fetch frontend-v2` → 5/5 obecne, exit 0; `fetch rust-engine` → 1/1, exit 0; `sha pin-manifest` → edb8fb56…, `git rev-parse --is-shallow-repository` = true.
  - `web-pins.test.sh`: 8/8 ok, exit 0.
- P5 (replay logów probe operatora z listy z 766e5415b, bez ponownego uruchomienia kroków CI): przed (baza) 213 procesów node, 2208 wywołań git, 2205 z pinem, 0 naruszeń, exit 0; po 213/2208/2205, 0, exit 0; wip 212/2208/2205, 0, exit 0. Pinów użytych w logu: 07d2fbd72, 9b019a7d8, 86d510c, edb8fb56, dde5e903 (wszystkie na liście frontend-v2).
- P6:
  - `node --test tools/check-web-pins-ci.test.mjs`: 9/9.
  - `node --test tools/bramki-przed-push.test.mjs`: 49/49.
  - `node --test tools/*.test.mjs`: 146/146.
  - `node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs`: 11/11.
  - `bash .github/scripts/apt-install.test.sh`: pass.
  - `actionlint .github/workflows/frontend-v2.yml .github/workflows/rust-engine.yml`: exit 0.
  - `shellcheck .github/scripts/web-pins.sh .github/scripts/web-pins.test.sh`: exit 0.
  - Bramka `i18n-kod-en` z mapy (`check-new-code-en.mjs --mode error --base 0000… --fallback-base origin/main --base-candidate … --push`): 0 trafień, exit 0. Goła komenda z dispatchu (`--mode error` bez `--base`) kończy się błędem „--base wymagany”; to wada dispatchu, nie commita.
  - `git diff --check` dla zakresu a8924158..766e5415: FAIL (finding 3).
  - `npm run check`, harnessy frontendu i `node --test` całego frontendu nie uruchamiane przeze mnie (operator: exit 0; newgame-error pada na OOM także na bazie, poza zakresem).
- Granice: brak zmian w gra/; brak push, PR, merge; cargo nieuruchamiany (zmiany nie dotyczą Rust); brak natywnej aplikacji Tauri.

## Ograniczenia oceny

- Nie uruchamiałem pełnego kroku frontend-v2 w GitHub Actions; reprodukcja w findingach 1–2 odtwarza job defaults (working-directory) lokalnie przez te same polecenia w tym samym katalogu.
- Guard widzi tylko git wywoływany z node (zgodnie z dispatchem); git z kroków bash i subkomendy spoza listy (fetch, log, diff) nie są sprawdzane.

BLOKADY:
- Findings 1, 2 i 3 blokują READY_FOR_DEPLOY: dwa kroki frontend-v2 padają w każdym runie CI, a `git diff --check` jest czerwony.
- Pre-existing (poza zakresem): `src/main.newgame-error.test.mjs` pada na OOM także na bazie.

RUNDY: 1/5 (wynik: FAIL; wada w zakresie tematu, procedura naprawcza: ten sam ID i gałąź)
NASTĘPNY KROK: Operator, poprawki findings 1–3 (opcjonalnie 4–5) w tym samym temacie, nowy commit; potem Evaluator r2 z ponownym pomiarem kroków z working-directory job defaults i `git diff --check`; potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
