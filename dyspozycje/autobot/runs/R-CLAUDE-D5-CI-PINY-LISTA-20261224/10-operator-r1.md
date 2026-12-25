# 10-operator-r1: R-CLAUDE-D5-CI-PINY-LISTA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PINY-LISTA-20261224
GOAL: Piny weba pobierane w CI mają jedno źródło, a użycie przez test lub narzędzie uruchamiane w CI pinu spoza listy czerwieni się lokalnie i w CI z czytelnym komunikatem.
ZMIANY/COMMIT: commit 766e5415b8b8a4548c4581d19b61e86f3113c20f (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-piny-lista, gałąź claude-wip/d5-piny-lista, baza 3b833576b = dispatch). Allowlista zachowana. Pliki:
- .github/scripts/web-pins.tsv (nowy): jedyna lista pinów; kolumny: nazwa, pełny SHA, zadania, do czego, plik kontrolny. 5 pinów frontend-v2, 07d2fbd72 dla frontend-v2 i rust-engine.
- .github/scripts/web-pins.sh (nowy): `fetch <zadanie>` (git fetch --depth=1 + cat-file, brak pinu = błąd), `sha <nazwa>`.
- .github/scripts/web-pins.test.sh (nowy): test na płytkim klonie lokalnego origin (bez sieci).
- .github/workflows/frontend-v2.yml: kroki pobierania i git archive korzystają ze skryptu (0 ręcznych pętli z SHA); krok testów web-pins; probe git (WEB_PINS_PROBE) dołączony do kroków node; krok "Check the web pins named by the node steps" przed ostatnim krokiem odczytów; paths (push i pull_request) o nowe pliki.
- .github/workflows/rust-engine.yml: dwa kroki fetch (Linux i Windows) przez skrypt; paths o list i skrypt.
- tools/check-web-pins-ci.mjs (nowy): straznik (exit 0 / 1 pin spoza listy zadania / 2 błąd harnessu).
- tools/check-web-pins-ci.probe.mjs (nowy): probe child_process; loguje wywołania git (execFile, execFileSync, spawn, spawnSync, exec, execSync, także przez sh -c). Komentarz nie jest wywołaniem.
- tools/check-web-pins-ci.test.mjs (nowy): 9 testów (lista, wykrywanie, probe end-to-end, CLI straznika).
- tools/bramki-przed-push.map.json: bramka web-pins-testy, reguła dla nowych plików, wpisy lokalne obu workflow, rozbieżność dla kroku straznika.
- Raport (ten plik) nie jest w commicie (niezacommitowany w worktree).

TESTY:
PRZED (baza 3b833576b = a8924158b + dispatch, bez zmian kodu):
- node --test wszystkich *.test.mjs frontendu: 741 testów, 739 pass, 1 fail: src/main.newgame-error.test.mjs (JavaScript heap out of memory, SIGABRT po ~180 s). Ta sama awaria w PO i na wip, uruchomiona samodzielnie też pada: problem pamięci testu, niezależny od pinów (pre-existing, nie ruszany).
- Pina wywołane przez testy (probe, 2059 wywołań git): 07d2fbd72, 9b019a7d, edb8fb56, 86d510c. npm run check: + dde5e903. harness:newgame (git archive przez sh -c): 86d510c. Wszystkie w 5 pinach frontend-v2; żaden poza listą. Harnessy i18n, rust-path, mapa-duza bez wywołań git z pinem.
- Pomiar sprzed zmiany ujawnił ślepą plamę starego probe'a: wywołania git przez `sh -c` (run-newgame-current.mjs) są niewidoczne, dlatego probe obsługuje sh -c.
- Straznik na logu PRZED (base, 213 procesów node, 2208 wywołań git, 2205 z pinem): exit 0.
PO (worktree, cały krok frontend-v2 odtworzony w kolejności CI, jeden wspólny log):
- node --test: 741/739 pass (ta sama awaria newgame-error).
- npm run check: exit 0. harness:i18n, harness:i18n:mutate, harness:newgame-rust-path (pin-dir z web-pins.sh sha pin-manifest), harness:newgame, harness:mapa-duza: exit 0.
- Straznik na logu PO: 213 procesów node, 2208 wywołań git, 2205 z pinem, 0 naruszeń, exit 0.
- Nowy krok testów web-pins w symulacji CI (NODE_OPTIONS i logi jak w CI): web-pins.test.sh exit 0; node --test tools/check-web-pins-ci.test.mjs 9/9; straznik na logu tego kroku exit 0; check-frontend-ci-paths --dynamic exit 0.
- Wip (rust-port-wip/civ3-claude-20261220, b0c0a948b, tymczasowy worktree usunięty): ten sam krok odtworzony, 730 testów (brak tools/check-frontend-ci-paths.test.mjs w wip), 728 pass, ta sama awaria newgame-error. Straznik: 212 procesów node, 2208 wywołań git, 0 naruszeń, exit 0.
- Mutacja M1 (usunięty wiersz 9b019a7d z kopii listy, log PO): exit 1, 3 naruszenia (verify-repin-r4-exclusions.mjs x2, verify-port-completeness.mjs), komunikat z plikiem, wywołaniem i pinem.
- Mutacja M2 (test wywołuje git show i git cat-file przez sh -c z pinem 4bbef081d spoza listy): exit 1, 2 naruszenia z nazwą skryptu.
- Mutacja M3 (komentarz z obcym SHA, bez wywołania git): exit 0.
- Fetch na prawdziwym płytkim klonie lokalnego repo (file:///home/user/The-Game): frontend-v2 5/5 pinów obecnych (exit 0), rust-engine 1/1 (exit 0). Test skryptu: brak pinu na origin = exit != 0; zły SHA, brak pliku kontrolnego, zadanie bez pinów = błąd; CRLF w liście OK.
- Pomiar czasu (ten sam host, 4 rdzenie współdzielone): npm run check z probe real 15.2–19.1 s / user 15.5–16.6 s; bez probe real 14.3–15.4 s / user 15.4–16.1 s (różnica w szumie). Straznik na logu 2208 rekordów: 0.03 s real, 0.024 s user.
- P6 (na commicie 766e5415b): actionlint (wszystkie workflow) exit 0; shellcheck web-pins.sh/web-pins.test.sh exit 0; bash .github/scripts/apt-install.test.sh: pass; node --test tools/*.test.mjs: 146/146 pass; node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs: 11/11; node --test tools/bramki-przed-push.test.mjs: 49/49; tools/i18n/check-new-code-en.mjs w wariancie gate (--base zerowy, --fallback-base origin/main, --base-candidate wip, --push): 0 trafień, mode=error; git diff --check: czysto. Uwaga: gołe `node tools/i18n/check-new-code-en.mjs --mode error` z dispatchu kończy się błędem "--base wymagany"; użyto polecenia z bramki i18n-kod-en z mapy.
- Cargo nieuruchamiany (zmiany nie dotyczą Rust); bez natywnej aplikacji Tauri.

BLOKADY:
- Pre-existing: src/main.newgame-error.test.mjs pada na pamięci (heap OOM) lokalnie także na bazie. Nie jest związany z pinami; nie naprawiany (poza zakresem).
- Nie odtworzono opisanego w dispatchu przypadku "pin spoza listy w CI" (poz. 33): na bazie i wip żadne wywołanie node nie nazywa pinu spoza pięciu z listy frontend-v2. Nie wskazano źródła awarii; straznik wykrywa taki przypadek, gdy wystąpi w krokach node frontend-v2.
- Ograniczenia pokrycia straznika (udokumentowane w probe i w mapie): git wywołany przez kroki bash (poza skryptem web-pins, który sam weryfikuje obecność), Chromium i inne programy nie są widoczne; $( ) wewnątrz łańcucha poleceń nie jest widoczny.
- rust-engine: straznik runtime nie jest podpięty. Dowód statyczny: 0 wystąpień Command::new("git") w rust-port, 0 wywołań git w tests/suites (python) i w build.rs; krok rust-engine robi tylko fetch przez skrypt. Zakres nie zmieniony (zestaw pinów bez zmian).
- Jednorazowo wcześniej harness:newgame zakończył się exit 2 (run-repin-ui2f, przy świeżym TMPDIR i starym probe); w replayu PO exit 0. Nie badano dalej.
- Odstępstwo od dispatchu: trailer commita to "Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>" zgodnie z instrukcją atrybucji sesji (system), a nie "Co-Authored-By: Claude <noreply@anthropic.com>" z dispatchu. Drugi trailer (Claude-Session) jak w dispatchu.
- Zmiana nazwy wpisu z listy w trakcie: pin-manifest (bez SHA w nazwie w workflow); commit amend lokalny, nie wypchnięty.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (weryfikacja commitu 766e5415b i raportu), potem Final Control; integracja orkiestratora po Final Control.
DEPLOY/PUSH: NIE WYKONANO

Dowody (pliki w scratchpadzie): piny-pomiar-przed/, piny-pomiar-po/ (po.jsonl, steps.txt), piny-pomiar-wip/ (wip.jsonl), piny-mutacje/ (mut-unknown.mjs, mut-comment.mjs, list-m1.tsv), piny-ci-sim/. Ścieżka: /tmp/claude-0/s/978716030049/scratchpad/
