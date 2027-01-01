STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CANCEL-WIP-20261231
GOAL: Na gałęzi rust-port-wip/civ3-claude-20261220 trwający przebieg CI dobiega do końca (nowszy push go nie anuluje); na innych gałęziach zachowanie bez zmian; strażnik w tools/ pilnuje reguły.
ZMIANY/COMMIT: Stan zweryfikowany: d63be6dc3d5ffa12cccdb8839a4012eb691286ee (gałąź claude-wip/d5-ci-cancel). Merge-base z bazą 5c0d709ef8: ancestor OK. Zakres diffu = allowlista: 13 plików .github/workflows/*.yml (concurrency), tools/ci-cancel-wip.test.mjs (nowy), katalog runu (00-dispatch.md, 12-obrona-r1.md). Brak zmian poza allowlistą. Gra/ nietknięte.
TESTY:
- node --test tools/ci-cancel-wip.test.mjs: tests 5, pass 5, fail 0.
- node --test tools/*.test.mjs (cały zestaw): tests 715, pass 715, fail 0, rc=0.
- actionlint .github/workflows/*.yml (wszystkie 14 plików): rc=0, bez błędów.
- git diff --check 5c0d709ef8 HEAD -- .github tools: rc=0.
- Cargo nie uruchamiany (zmiany wyłącznie w YAML i JS); nie powstał CARGO_TARGET_DIR, nic do usunięcia.
- Worktree przeglądu /tmp/claude-0/s/978716030049/scratchpad/fc-5-CI-CANCEL-WIP-20261231-r1 usunięty (git worktree remove + prune).

TABELA KRYTERIÓW END (K1-K4, dispatch RUNDA 1/10; brak dopisków rund 2+):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista wszystkich workflow z concurrency i ich grup; każdy uruchamiany na wip poprawiony | grep -n -A4 -E '^\s*concurrency:' .github/workflows/*.yml: 14 plików z concurrency. 13 ma cancel-in-progress: ${{ github.ref != 'refs/heads/rust-port-wip/civ3-claude-20261220' }} (actionlint, bridge-contract, cargo-locked, dependency-audit, frontend-v2, msrv, rust-engine, rust-lint, rust-renderer, tauri-gpu3d, tauri-windows-check, tauri-windows, tools-testy). code-language.yml: cancel-in-progress: ${{ github.event_name == 'pull_request' }}; na push grupa to code-language-push-${{ github.run_id }}, więc na wip nic nie jest anulowane. | spełnione |
| K2: test node pilnuje reguły i czerwienieje po mutacji | node --test tools/ci-cancel-wip.test.mjs: 5/5 pass. Test zawiera 3 testy mutacyjne (literal true w tools-testy.yml, zmieniony ref w msrv.yml, literal true w code-language.yml), które asercją wymagają naruszenia (violations.length === 1). Nie wykonałem dodatkowej, zewnętrznej mutacji pliku na dysku. | spełnione |
| K3: actionlint, wszystkie tools/*.test.mjs, git diff --check | actionlint rc=0; node --test tools/*.test.mjs: 715/715 pass, rc=0; git diff --check: rc=0 | spełnione |
| K4: opisać, że GitHub trzyma najwyżej 1 oczekujący przebieg w grupie (pośrednie SHA mogą nie dostać przebiegu) | grep -rn -i -E 'oczekuj|pending|najwy|GitHub trzyma|queue' w .github/workflows/tauri-gpu3d.yml, msrv.yml, tools/ci-cancel-wip.test.mjs i katalogu runu: jedyne trafienie to sam tekst kryterium w 00-dispatch.md. Opisu nie ma w komentarzach workflow, w teście ani w raporcie obrony 12-obrona-r1.md. | NIESPEŁNIONE |

KRYTERIA NIEMIERZALNE: brak.

ZARZUTY:
1. NAPRAW. Zarzut trafny w stanie przed poprawką. Na d63be6dc komentarz .github/workflows/tauri-gpu3d.yml linie 127-130 mówi już, że cancel-in-progress jest true na każdym refie poza rust-port-wip/civ3-claude-20261220, a na tym refie false (linia 134). Poprawka jest w HEAD, zweryfikowana grepem i diffem vs baza.

ODPOWIEDZI NA ZARZUTY:
Brak odpowiedzi na zarzuty; zarzut 1 liczony jako PRZYJMUJĘ, zgodnie z §3c pkt 2. Wynik zgodny z faktami w repo (NAPRAW wykonane w d63be6dc).

USTALENIA DO NAPRAWY (defenseNeeded=true):
1. K4 niespełnione. Dodać do .github/workflows/tauri-gpu3d.yml (w bloku komentarza nad concurrency, np. po linii 130) opis, że GitHub trzyma w grupie najwyżej jeden oczekujący przebieg i że na rust-port-wip/civ3-claude-20261220 pośrednie SHA mogą nie dostać przebiegu (zastępowane przez nowszy oczekujący). Ten sam opis, krótko, w bloku komentarza wspólnym dla gałęzi wip (np. nad concurrency w .github/workflows/msrv.yml), albo jako jedno zdanie w 12-obrona-r1.md, który jest w allowlist katalogu runu. Zmiana wyłącznie komentarzowa; po niej powtórzyć: actionlint .github/workflows/*.yml, node --test tools/*.test.mjs, git diff --check.
2. Nit w 12-obrona-r1.md: odwołanie "linia 133" dla cancel-in-progress w tauri-gpu3d.yml jest nieaktualne, właściwa linia to 134. Poprawić numer linii w raporcie obrony.

WERDYKTY PER ZARZUT:
- Zarzut 1 (komentarz tauri-gpu3d.yml:127-128): NAPRAW (już wykonane w d63be6dc, zweryfikowane).

RUNDY: 1/10
NASTĘPNY KROK: Obrona r2: wykonać ustalenie 1 (K4) i 2 (nit linii), commit w claude-wip/d5-ci-cancel; potem Evaluator i Final Control r2 z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO
