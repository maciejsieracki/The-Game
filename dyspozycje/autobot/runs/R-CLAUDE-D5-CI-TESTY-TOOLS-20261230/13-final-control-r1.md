> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-CI-TESTY-TOOLS-20261230

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-TOOLS-20261230
GOAL: każdy plik tools/*.test.mjs i tools/i18n/*.test.mjs biegnie w CI przy zmianie, która może go zepsuć; nowy plik testu wchodzi do CI sam.
ZMIANY/COMMIT: 94b7086b826069d0d40c8113627b972cf32e3581 (gałąź claude-wip/d5-testy-tools). Baza f690d5664bb2f57d88b780124c50a45bcef35382 jest merge-base. Diff: .github/workflows/tools-testy.yml (+116), tools/bramki-przed-push.map.json (+4), 00-dispatch.md w katalogu runu. gra/ nietknięte. Świeży worktree FC (detached) usunięty; nic nie budowano, brak katalogu .target. Nic nie pushowano, nie mergowano, nie tworzono PR.
TESTY: zob. sekcje niżej (node --test, actionlint, KOD-EN, git diff --check, 15 plików, mutacje).
BLOKADY: J5 niespełnione (powtórki bez usunięcia i bez zapisu). Pomiar J1 "sieć" niepełny: nie uruchomiono w trybie bez sieci.
RUNDY: 1/5 (FC r1). Ostatni werdykt: FAIL. Decyzja człowieka: nie wymagana.
NASTĘPNY KROK: Operator, runda 2/5, ten sam ID i gałąź: naprawić ustalenia 1 i 2 z sekcji "Ustalenia". Potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. NAPRAW (zrobione w 94b7086, zweryfikowane). Przed poprawką (3ca5c55) plik tools-testy.yml nie zawiera słowa "todo" (grep pusty), czyli zarzut był trafny. Po poprawce w klonie płytkim commita:
   - plik tylko z test.todo: "tests=1 pass=0 fail=0 skipped=0 todo=1 cancelled=0", krok rc=0, log "todo in tools/zz-todo.test.mjs: ok 1 - later thing # TODO".
   - plik tylko z test.skip: rc=0, log "skipped in ...: ok 1 - skipped thing # SKIP".
   - pusty plik: rc=1, "registers no tests (nothing ran)".
   - assert.fail: rc=1, fail=1.
   - stub sumy (tests 2, pass 1): rc=1, "do not add up". Stub cancelled 1: rc=1, "cancelled". Stub był podstawiony globalnie dla node, więc w logu czerwone są wszystkie pliki; istotny jest wynik pliku-stubu.
   - Uwaga bez poprawki: test.todo z błędem (not ok ... # TODO) daje fail=0 i rc=0; test jest nazwany w logu. Zgodne z zarzutem.
2. NAPRAW (zrobione w 94b7086, zweryfikowane). Komentarz linie 8-10 to teraz "about 20-45 seconds (measured locally: 20-25 s in a clean clone, up to 45 s on a machine loaded by other jobs)", po angielsku. Mój pomiar kroku w świeżym klonie płytkim (trzy przebiegi, czas powłoki): 20.8 s, 23.1 s, 22.6 s, rc=0 we wszystkich. Wartości 24.5 s i 45.2 s z pomiarów operatora nie odtworzyłem (nie mogłem obciążyć maszyny), przyjmuję je jako cytowane.

## Tabela kryteriów końca (K1), pomiar na 94b7086b826069d0d40c8113627b972cf32e3581

Źródło kryteriów: dispatch (J1-J8, plan testów, reguła przeciw samooszukiwaniu, granice) i dwa zarzuty z zadania. Dopisków rund w 00-dispatch.md nie ma poza RUNDA 1/5.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| J1 spis: gdzie w CI, co czyta spoza tools/, czego potrzebuje, czas | Zob. tabelę "J1" niżej: 15 plików, lokalizacje w workflow z grep, czasy z osobnych przebiegów node --test (suma ok. 20.6 s, i18n/check-new-code-en 15.4 s), liczba literałów ścieżek spoza tools/, wywołania git/cargo/bash. | spełnione (fakty zmierzone); sieć: niepełne, zob. niżej |
| J2 jeden krok po wzorcu, uzasadnienie workflow, code-language.yml bez zmian | find tools -name '*.test.mjs' w kroku: 15 plików, zgodne z git ls-files (15). git diff --stat: code-language.yml nie zmieniony. Uzasadnienie w headerze tools-testy.yml:3-10. | spełnione |
| J3 paths obejmują odczyty albo uzasadniony brak paths | Brak filtra paths; uzasadnienie w headerze (lista byłaby długa; testy czytają .github, Cargo.toml, rust-port/, src-tauri/, gra/ itd.). Odczyty spoza tools/ w 15 plikach (bramki 45 literałów, check-new-code-en 33, rust-lint-coverage 26). Koszt zmierzony 20-23 s. | spełnione |
| J4 liczba uruchomionych = liczba plików, 0 dopasowań czerwieni | Zielony przebieg: "Files run: 15 of 15". Mutacja: nowy nietrackowany plik *.test.mjs: "Search found 16 test files, git index has 15", rc=1. Mutacja: zero plików (przeniesione wszystkie *.test.mjs): "No tools/**/*.test.mjs files found", rc=1. | spełnione |
| J5 ujawnienie podwójnych wykonań, usunięcie tam, gdzie pokryte, reszta zapisana | Powtórki zmierzone grepem: 11 wywołań 9 plików (zob. ustalenie 1). Zero usuniętych. Zero zapisanych w headerze, mapie i commicie (grep dubl/powt/duplik/J5: brak trafień). | NIESPEŁNIONE |
| J6 mapa bramek (K2), strażniki workflow, actionlint, permissions/concurrency/timeout z pomiaru | actionlint .github/workflows/*.yml: rc=0. bramki-przed-push.test.mjs: 65/65 (w tym testy K2). permissions: contents: read (ok). concurrency: ok. timeout-minutes: 5, bez pomiaru w pliku (zob. ustalenie 2). | częściowo: timeout bez pomiaru w pliku |
| J7 mutacje: zepsuty strażnik czerwieni krok; nowy błędny plik też, bez zmiany workflow | Usunięcie --all-targets z tauri-windows-check.yml:117 (sed, w klonie, cofnięte przez git checkout): tauri-windows-check.test.mjs exit=1, tests=53 pass=30 fail=23, krok rc=1. Nowy plik z assert.fail: rc=1. Nowy pusty plik: rc=1. | spełnione |
| J8 node --test tools/*.test.mjs tools/i18n/*.test.mjs; actionlint; KOD-EN --base f690d56; git diff --check | node --test (glob z dispatchu): 483 testów, pass 483, fail 0, skipped 0, todo 0, cancelled 0, rc=0, 29.6 s wall. actionlint: rc=0. node tools/i18n/check-new-code-en.mjs --base f690d5664bb2f57d88b780124c50a45bcef35382: "0 hit(s); 0 warning(s); 116 in-scope added line(s) in 1 file(s)", rc=0. git diff --check f690d56 HEAD: rc=0. | spełnione |
| Plan testów: J2-J4 i J7 przez treść kroku w świeżym klonie płytkim | Klon git clone --depth 1 (file://, 20677 plików). Treść kroku wyciągnięta z YAML (pyyaml). Trzy przebiegi: rc=0, 20.8 s, 23.1 s, 22.6 s wall. | spełnione |
| Reguła przeciw samooszukiwaniu: liczba plików, testów, pominięć z logu | 15 plików, 483 testy, pominięcia 0 (brak "skipped in"/"todo in" w logu zielonego przebiegu). Mutacje z pominięciem i todo nazwane w logu (zob. zarzut 1). | spełnione |
| Granice: bez push/PR/merge, gra/ nietknięte, bez natywnej aplikacji Tauri, cargo prywatny target usunięty | git diff --stat f690d56 94b7086: 3 pliki (workflow, mapa, dispatch). Brak PR/push. Nie uruchamiano Tauri. Cargo: cargo-locked-check wywołuje systemowy cargo (generowanie lockfile w katalogu tymczasowym), żadnego prywatnego targetu nie utworzono. | spełnione |
| Odpowiedź 1 (zarzut) | Zob. sekcję "Odpowiedzi na zarzuty". | NAPRAW (zrobione, zweryfikowane) |
| Odpowiedź 2 (zarzut) | Zob. sekcję "Odpowiedzi na zarzuty". | NAPRAW (zrobione, zweryfikowane) |

Kryteria, których nie da się zmierzyć w tym stanie:
- J1, część "sieć": nie uruchomiono kroku bez dostępu do sieci. Grep nie znalazł wywołań klienta HTTP w plikach testów. Dwa pliki (cargo-lock-wersje.test.mjs, ci-raport.test.mjs) mają literały URL, nie sprawdzono, czy są wywoływane.
- J5, zapis powtórek w katalogu runu: katalog raportów nie był czytany (zakaz z dispatchu). Oceniono stan repo: w commicie zapisu nie ma.

## J1 — spis plików (zmierzone)

Plik | Gdzie w CI dziś (plik:linia) | Czyta spoza tools/ (literały, heurystyka) | Potrzebuje | Czas wall (s), osobny node --test
- bramki-przed-push.test.mjs | code-language.yml:47 | 45 | git (spawnSync), pełna historia nie wymagana (przeszło na płytkim klonie) | 1.9
- cargo-lock-wersje.test.mjs | tauri-windows-check.yml:136 | 4 | - | 0.1
- cargo-locked-check.test.mjs | cargo-locked.yml:50 | 1 | cargo (spawnSync w katalogu tymczasowym) | 0.5
- check-web-compare-high.test.mjs | nie w żadnym workflow | 2 | - | 0.4
- check-web-pins-ci.test.mjs | frontend-v2.yml:154 | 2 | git (execFileSync, lokalny origin) | 0.4
- ci-raport.test.mjs | nie w żadnym workflow | 1 | - | 0.1
- gpu3d-czasy.test.mjs | nie w żadnym workflow | 1 | - | 0.4
- i18n/check-new-code-en.test.mjs | code-language.yml:42 | 33 | git (spawnSync), fetch-depth 0 w code-language | 15.4
- msrv-spojnosc.test.mjs | msrv.yml:68; cargo-locked.yml:51 | 8 | - | 0.2
- rust-lint-coverage.test.mjs | rust-lint.yml:62 | 26 | - | 0.2
- rust-testy-po-lint.test.mjs | rust-engine.yml:247; rust-renderer.yml:491 | 2 | - | 0.2
- tauri-windows-check.test.mjs | nie w żadnym workflow | 3 | - | 0.2
- web-compare-lokalnie.test.mjs | nie w żadnym workflow | 1 | bash (spawnSync) | 0.3
- web-compare-pin.test.mjs | rust-renderer.yml:231 | 2 | - | 0.1
- web-compare-podsumowanie.test.mjs | nie w żadnym workflow | 2 | - | 0.4

Suma czasów osobnych przebiegów: ok. 20.6 s. Całość w jednym procesie: 29.6 s (lokalnie, cold). Krok w CI: 20.8-23.1 s.

## Ustalenia (do runda 2)

1. [J5, ważne] Zmiana dubluje 9 plików testów (11 wywołań) bez usunięcia i bez zapisu. Nowy job nie ma filtra paths, więc pokrywa wyzwalacze każdego z tych workflow. Poprawka: usunąć powtórki w: code-language.yml:42 i :47; msrv.yml:68; cargo-locked.yml:50 i :51; rust-lint.yml:62; rust-engine.yml:247; rust-renderer.yml:231 i :491; tauri-windows-check.yml:136; frontend-v2.yml:154. Przy frontend-v2.yml:154 (NODE_OPTIONS z sondami) i rust-renderer.yml:231 (strażnik pinu) najpierw uzasadnić równoważność. Alternatywa: zostawić z zapisanym powodem w headerze tools-testy.yml. Usunięcie w innym workflow jest dozwolone allowlistą z uzasadnieniem.
2. [J6, nit] .github/workflows/tools-testy.yml:27 timeout-minutes: 5. Dopisać w komentarzu nagłówka zmierzony zakres (20-45 s) i powód limitu.

Brak ustaleń w sprawie zarzutów 1 i 2 oraz pozostałych kryteriów.
