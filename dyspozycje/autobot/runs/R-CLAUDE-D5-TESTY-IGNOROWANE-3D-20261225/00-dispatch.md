# 00-dispatch — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 38e8e9e92670a0f6cf8d06c431334b120f4475d9
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ignorowane-3d, gałąź claude-wip/d5-ignorowane-3d

## WYZWALACZ
Rejestr D5 poz. 84. Testy z `#[ignore]` w src-tauri/src/gpu3d i w rust-port/renderer/tests to głównie pomiary kosztu. Żaden workflow ich nie uruchamia, więc mogły przestać działać i nikt o tym nie wie.

## GOAL
Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary.

## KRYTERIA
- G1: spis wszystkich `#[ignore]` w src-tauri i rust-port/renderer na bazie (rejestr podaje 9 i 3; policz sam): plik:linia, nazwa testu, powód, czy potrzebuje GPU, profil (release/dev), pliki lub zmienne środowiska, czy coś zapisuje.
- G2: każdy uruchomiony lokalnie na lavapipe (jeden po drugim, z limitem czasu na test): wynik, czas real i user, pomiar, a dla niedziałających dokładny błąd i przyczyna. Test, którego nie dało się uruchomić lub dokończyć, to „nie sprawdzono” z powodem, nie „działa”.
- G3: job tylko na żądanie (workflow_dispatch), nie blokuje żadnego push. UWAGA: plików workflow nie ma na gałęzi main, a GitHub zna workflow dopiero po jego pierwszym przebiegu. Nowy plik z samym workflow_dispatch nie dałby się uruchomić. Rozwiąż to: wejście (input) w istniejącym workflow, który już ma workflow_dispatch, albo nowy plik z wyzwalaczem push wyłącznie na własną ścieżkę. Uzasadnij wybór i podaj gotowe polecenie `gh api … dispatches`.
- G4: brak adaptera GPU, pominięcie albo zero uruchomionych testów czerwieni ten job. Job nazywa każdy niedziałający test, a jeden padnięty nie zatrzymuje pozostałych. Pomiary trafiają do Step Summary bez progów (progi to decyzja poza tym tematem).
- G5: nowy `#[ignore]` bez dopisania na listę wykrywa szybki strażnik (Node, tools/) wpięty w istniejący job i w bramki lokalne. Powód w `#[ignore = "…"]` wymagany.
- G6: niedziałających testów nie naprawiaj ani nie usuwaj: podaj listę z przyczyną i działem właściciela (D1/D2/D3 według rejestru).
- G7: mutacje: nowy #[ignore] spoza listy; test z listy usunięty z kodu; pusty filtr (0 testów): każda czerwieni.
- G8: actionlint, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, strażniki workflow (rust-testy-po-lint, rust-lint-coverage, cargo-locked-check), mapa bramek z testem K2, KOD-EN z `--base 38e8e9e92670a0f6cf8d06c431334b120f4475d9`, `git diff --check` zielone.

## ALLOWLISTA
.github/workflows/tauri-gpu3d.yml i rust-renderer.yml (tylko wejście i job na żądanie) albo jeden nowy plik workflow; tools/ (strażnik, lista, testy, mapa bramek); katalog runu. Bez zmian w kodzie Rust, Cargo.toml, Cargo.lock. tauri-gpu3d.yml zmienia też niescalona poz. 74 (rust-port-wip/claude-d5-gpu3d-wolne-fc@a0912113f): sprawdź `git merge-tree` z nią i podaj wynik. Nowe komentarze po angielsku.

## PLAN TESTÓW
G2, G7, G8. Cargo z CARGO_BUILD_JOBS=2, debuginfo wyłączone. Sprawdź `df -h /` przed budową release; przy mniej niż 8 GB przerwij i zgłoś.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
`cargo test -- --ignored` z błędnym filtrem kończy się kodem 0 i „0 passed”. Zielone liczy się tylko wtedy, gdy nazwa testu i jego „ok” są w logu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU 2026-12-30 (runda 1, przed Evaluatorem)
Ewaluację rundy 1 przerwał limit użycia 2026-12-25. Dział dołączył wip e5fad4d3f (poz. 74 jest już na wip) i rozwiązał konflikt w .github/workflows/tauri-gpu3d.yml: obie listy paths, krok „Timing summary” na końcu joba gpu3d, po nim job `ignorowane`. Test K2 wymagał lokalnej bramki dla tools/gpu3d-czasy.mjs, więc dział dodał bramkę `gpu3d-czasy-testy` do mapy. Obie zmiany podlegają ocenie jak praca Operatora. Uwaga o konflikcie z poz. 74 z 10-operator-r1.md jest nieaktualna. Zakres diffu licz względem e5fad4d3f.

## DOPISEK DZIAŁU 2026-12-30, RUNDA 2 (rozstrzygnięcie G3)
Pytanie „czy workflow_dispatch zadziała bez pliku na main” to sprawa faktu, nie decyzji człowieka. W tym repo zadziałało dla workflow, którego nie ma na main: tauri-windows.yml uruchomiony przez workflow_dispatch na rust-port-wip/civ3-claude-20261220 (2026-12-20) i na rust-port-wip/claude-d5-cargo-lock-fc (2026-12-23), odczyt `gh api repos/{owner}/{repo}/actions/runs?event=workflow_dispatch`. GitHub zna workflow po jego pierwszym przebiegu, a tauri-gpu3d.yml ma ich wiele (stan active). Wybór istniejącego pliku z wejściem jest więc zgodny z G3.
Faktyczne ręczne uruchomienie z wejściem testy_ignorowane=true wykona dział po wypchnięciu gałęzi -fc, przed zgłoszeniem do integracji. Etapy oceniają G3 z pliku i polecenia; brak przebiegu na GitHubie nie jest podstawą FAIL ani DECISION_REQUIRED, tylko uwagą.
Pozycja 6 z Final Control r1 (#[ignore] w rust-port/engine) jest poza zakresem; dział zgłosi ją osobno.

## DOPISEK DZIAŁU 2026-12-30, RUNDA 5
Po FC dział dołączył nowy wip i strażnik poczerwieniał (test „the real list matches the sources”): lista pamięta numery linii testów (T01, T02, T08–T11), a D2 zmieniło te pliki. Tak każda edycja pliku przez inny dział czerwieniłaby CI, choć testy `#[ignore]` się nie zmieniły.
- R1: przesunięcie linii testu nie czerwieni strażnika. Test jest rozpoznawany po pliku i nazwie funkcji. Czerwone nadal: nowy `#[ignore]` spoza listy, wpis bez testu w kodzie, brak powodu, dwa testy o tej samej nazwie w pliku nierozróżnione.
- R2: pole `linia` usuń z listy albo uczyń czysto informacyjnym; wszystkie miejsca, które go czytają (runner, podsumowanie, testy), zgodne.
- R3: test: wstawienie linii nad testem zostawia strażnika zielonym; mutacje G7 nadal czerwone.
- R4: bramki G8 na bieżącym wip.
Reszty nie zmieniaj. Zakres diffu licz od df25aaf40.

## DOPISEK 2026-12-30, RUNDA 6 (zgoda właściciela)
Właściciel w sesji działu D5, formularz: „A: limit 10” (rundy 6–10 Sonnet medium, 3D Sonnet high). Model rundy 6: sonnet, effort medium.
Zakres: na scaleniu z wip 3d6991d6a doszły nowe testy #[ignore] (m.in. window_list_cost_168x120 w gpu3d/runtime.rs, perf_battle_layer w gpu3d/siege_tests.rs) spoza tools/ignorowane-testy-lista.json.
- U1: dopisz każdy nowy #[ignore] do listy (pola jak w innych wpisach; dział właściciela wg rejestru).
- U2: uruchom każdy dopisany test osobno na lavapipe runnerem (--tylko), wynik i czas w raporcie; niedziałających nie naprawiaj, nazwij.
- U3: strażnik zielony, node --test tools, actionlint, KOD-EN, git diff --check.
- U4: opisz w komunikacie strażnika, co autor nowego #[ignore] ma dopisać (plik, pola), jeśli dziś tego nie mówi.

## DOPISEK 2026-12-30, RUNDA 7 (nowy test po dołączeniu wip)
Po merge wip 62a2ddbdf (commit ec1b6dbb1186e0ef968df4c4857a5fb35a895c5c) strażnik jest czerwony: src-tauri/src/gpu3d/resize_leak_tests.rs:737 perf_battle_frame_over_a_distant_map ma #[ignore] spoza listy (17 w źródle, 16 wpisów). Dopisz wpis, uruchom test na lavapipe i zapisz wynik; popraw liczby testów tam, gdzie lista lub workflow je podają (czas joba 360 min: sprawdź, czy nadal wystarcza). Reszty nie zmieniaj. Zakres diffu rundy: od ec1b6dbb1186e0ef968df4c4857a5fb35a895c5c.
