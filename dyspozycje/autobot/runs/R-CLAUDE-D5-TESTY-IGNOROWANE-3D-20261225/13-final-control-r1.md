# 13-final-control-r1 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy #[ignore] gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary (G1–G8 z dispatchu).
ZMIANY/COMMIT: Weryfikowany stan 08fe7fd55a3ad4d40eaedc9df4d8059471628cbd (claude-wip/d5-ignorowane-3d), worktree FC detached. Zakres liczony względem e5fad4d3f (merge-base z 38e8e9e92670a0f6cf8d06c431334b120f4475d9 jest 38e8e9e, e5fad4d3f jest przodkiem HEAD): 8 plików, +1228/−2: .github/workflows/tauri-gpu3d.yml; tools/ignorowane-testy.mjs; tools/ignorowane-testy.test.mjs; tools/ignorowane-testy-lista.json; tools/bramki-przed-push.map.json; katalog runu (00-dispatch, 10-operator-r1, 12-obrona-r1). Wszystko w allowliście. Poza zakresem: 0 plików gra/ (także względem 38e8e9e), 0 plików .rs, 0 zmian Cargo.toml/Cargo.lock. Diff względem 38e8e9e (94 pliki) zawiera pracę z innych wątków wniesioną przez e5fad4d3f, nie tę tematu. FC nie zrobił commitu.
TESTY: (szczegóły w tabeli K1 niżej)
- actionlint .github/workflows/tauri-gpu3d.yml: exit 0 (wszystkie workflow: exit 0).
- node tools/ignorowane-testy.mjs --straznik: "OK: 14 #[ignore] w zrodle, 14 wpisow na liscie", exit 0.
- node --test tools/ignorowane-testy.test.mjs: 19/19; tools/gpu3d-czasy.test.mjs: 22/22; tools/bramki-przed-push.test.mjs: 65/65.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 502 pass, 0 fail, exit 0.
- check-new-code-en --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9: rc 0, 0 trafień, 24 ostrzeżeń (nie blokują).
- git diff --check e5fad4d3f HEAD: rc 0; git diff --check 38e8e9e HEAD: rc 0.
- Nie uruchomiono żadnego testu #[ignore] na lavapipe (patrz BLOKADY).
BLOKADY:
1. G2 nie zmierzone (infra). Dysk wspólny: df -h / pokazywał 6.5–7.8 GB wolne (próg z dispatchu: 8 GB przed budową release). Budowa dev (grupa src-tauri gpu3d, lib) została przerwana na etapie civ_renderer/civ_engine o 07:59 UTC. Target usunięto (rm -rf). Żadnego testu nie uruchomiono.
2. gh niezalogowany tutaj (GH_TOKEN odrzucony), więc polecenie dispatchu nie zostało wykonane ani zweryfikowane na GitHub.
3. Realne pomiary real/user, Step Summary i progi czasu nie istnieją bez przebiegu, więc nie są zmierzone.
RUNDY: 1/5
NASTĘPNY KROK: Operator r2: korekta komentarza przy timeout-minutes (zarzut 2, ustalenie 1). Decyzja właściciela: ustalenie 2 (G3, workflow nieobecny na main). FC r2: pomiar G2 na świeżym worktree po zwolnieniu dysku do ≥ 8 GB wolnego (ustalenie 3).
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (werdykty)

1. NAPRAW. Poprawka w HEAD: .github/workflows/tauri-gpu3d.yml:126 `group: tauri-gpu3d-…-${{ inputs.testy_ignorowane && 'reczny' || 'auto' }}`, cancel-in-progress bez zmian (:127). Push i PR nie mają inputs, więc trafiają do grupy -auto, jak wcześniej. Ręczny przebieg z flagą dostaje grupę -reczny. Zweryfikowane statycznie (actionlint 0). Pozostałe ryzyka, odnotowane tu, bez poprawki w kodzie: (a) dispatch bez flagi nadal anuluje push w grupie -auto (opisane w komentarzu :121–124); (b) dwa ręczne przebiegi z flagą anulują się nawzajem (ta sama grupa, cancel-in-progress: true), tego komentarz nie opisuje. Zachowanie na GitHub nie zmierzone.

2. NAPRAW — niedokończone, potrzebna kolejna runda. Podniesienie limitu do 360 jest w HEAD (:281). Komentarz (:276–280) nazywa 360 min maksimum i podaje „worst case: 14 testów × 900 s = 210 min plus budowy (każda do 3600 s), apt i Rust”. Zmierzone w tabeli: lista ma 4 unikalne grupy budowy (grupaBudowy): src-tauri|gpu3d|lib|dev (T01–T11), renderer|-|test:pick_terrain_accel|release (T12), renderer|-|test:view_frame_objects|dev (T13), renderer|gpu|test:view_frame_objects|dev (T14). Przy limicie 3600 s na każdą budowę najgorszy przypadek to 4 × 60 + 210 = 450 min plus apt i Rust, czyli więcej niż 360. Komentarz tego nie mówi, a implikuje, że 360 wystarcza. Poprawka: w komentarzu podać liczbę grup i sumę, wprost zapisać, że 360 nie gwarantuje zapisu Step Summary, albo dopisywać do GITHUB_STEP_SUMMARY po każdym teście. Wybór między tymi dwoma należy do Operatora. Ryzyko resztkowe (przebieg realnie ponad 360 min) pozostaje niezmierzone.

3. NAPRAW (zweryfikowane). tools/ignorowane-testy.mjs:51 LIMIT_BUDOWY_SEKUND = 3600; :359 spawnSync(… timeout: LIMIT_BUDOWY_SEKUND*1000); :340–345 wynikBudowy mapuje ETIMEDOUT na kod 124 z powodem „przekroczono limit budowy 3600 s”. Sprawdzenie: spawnSync('sleep',['10'],{timeout:1000}) daje error.code=ETIMEDOUT, a wynikBudowy zwraca kod 124 (wynik: przekroczono limit budowy 3600 s). Test „wynikBudowy: a build cut off…” przechodzi. Ryzyko resztkowe, nieusunięte i odnotowane: po zabiciu cargo procesy rustc mogą zostać osierocone (spawnSync zabija tylko proces bezpośredni).

4. NAPRAW (zweryfikowane). tools/ignorowane-testy.mjs:53 LIMIT_LINII_POMIARU = 80; :255–257 slice i znacznik „(obcieto N linii pomiaru, limit 80 na test)”. Probe formatujPodsumowanie dla 85 linii: linie 0–79 są, znacznik „obcieto 5”. Teza „max 42 linie (T03)” nie jest zmierzona (brak przebiegu), ale nie ma wpływu na poprawność mechanizmu.

## Kryteria końca K1 — pomiar na 08fe7fd55a

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| G1 spis #[ignore] src-tauri i renderera: plik:linia, nazwa, powód, GPU, profil, pliki/env, zapis; liczba policzona samodzielnie | grep -rn '#\[ignore' w repo: 11 w src-tauri/src/gpu3d, 3 w rust-port/renderer/tests (pick_terrain_accel.rs:252, view_frame_objects.rs:193, :240), razem 14. Skrypt FC na znajdzIgnorowane: 14 znalezionych, każda pozycja listy zgodna (plik:linia, nazwa). Pola w tabeli poniżej. | spełnione (uwaga: rejestr podawał 9 w src-tauri, spis daje 11) |
| G2 każdy test uruchomiony na lavapipe jeden po drugim z limitem; wynik, real, user, pomiar; błąd i przyczyna | Nie uruchomiono. Budowa przerwana przy df 6.5–7.8 GB wolne (próg 8 GB). | NIESPEŁNIONE w tej weryfikacji (nie sprawdzono, powód infra) |
| G3 job tylko na żądanie, nie blokuje push; wejście w istniejącym workflow; gotowe polecenie gh api | Warunek jobu: tauri-gpu3d.yml:274 `if: github.event_name == 'workflow_dispatch' && inputs.testy_ignorowane`; input :113; paths push/PR bez job ignorowane. Polecenie: `gh api -X POST repos/maciejsieracki/The-Game/actions/workflows/tauri-gpu3d.yml/dispatches -f ref=claude-wip/d5-ignorowane-3d -F 'inputs[testy_ignorowane]=true'` — nie wykonano (gh niezalogowany). origin/main (0eca8e6858): `git ls-tree -r origin/main -- .github/workflows` = 0 plików. | CZĘŚCIOWO: warunek zgodny; wykonalność dispatchu niezweryfikowana i zagrożona (ustalenie 2) |
| G4 brak adaptera, pominięcie albo zero testów czerwieni job; jeden padnięty nie zatrzymuje reszty; nazwy; pomiary w Step Summary bez progów | Probe ocenWynik: zeroTests → FAIL „zero testow uruchomionych”; SKIPPED → FAIL; ignoredOnly → FAIL; green → OK; panic kod 101 → FAIL; kod 124 → TIMEOUT. uruchomWszystkie: test „one failing test does not stop the others” przechodzi. formatujPodsumowanie: nazwy czerwonych i pomiary bez progów (test przechodzi). | spełnione na poziomie kodu; brak przebiegu w realnym procesie (nie zmierzone) |
| G5 strażnik w istniejącym jobie i w bramkach lokalnych; powód wymagany | Krok straznik: tauri-gpu3d.yml:173 (gpu3d) i :299 (ignorowane). Mapa: bramka ignorowane-testy, lokalne: ["ignorowane-testy","gpu3d-czasy-testy"]. Mutacje w kopii worktree: M1 nowy #[ignore] spoza listy → rc 1; M2 atrybut zdjęty z T12 → rc 1; M3 bare #[ignore] → rc 1 „brak powodu”; M4 zmiana nazwy funkcji → rc 1; M5 po przywróceniu → rc 0. | spełnione |
| G6 niedziałające nie naprawiane ani nie usuwane; lista z przyczyną i działem | vs e5fad4d3f: 0 zmian w .rs, więc nic nie naprawiono ani nie usunięto. Lista ma pola powod i dzial (D1/D2) dla 14 pozycji. Wyników czerwonych brak (G2 nie zmierzone). Zgodności z rejestrem nie sprawdzono. | nie sprawdzono (zależy od G2) |
| G7 mutacje: nowy #[ignore] spoza listy; test z listy usunięty; pusty filtr czerwieni | M1, M2/M4 jak wyżej (rc 1). Pusty filtr: ocenWynik z „running 0 tests” → FAIL „zero testow uruchomionych (zly filtr)”; test „an empty filter … is red (G7 mutation 3)” przechodzi. Prawdziwy cargo z pustym filtrem nie uruchomiony (brak budowy). | spełnione dla strażnika i klasyfikatora; rzeczywisty cargo nie zmierzony |
| G8 actionlint; node --test tools/*.test.mjs tools/i18n/*.test.mjs; strażniki rust-testy-po-lint, rust-lint-coverage, cargo-locked-check; mapa bramek z testem K2; KOD-EN --base 38e8e9e; git diff --check | actionlint: 0. Suite: 502/502. Strażniki: pliki tools/rust-testy-po-lint*, rust-lint-coverage*, cargo-locked-check* przechodzą w suite. Mapa bramek: bramki-przed-push.test 65/65 (K2 w tym). KOD-EN: rc 0, 0 trafień. diff --check: rc 0 (dwa zakresy). | spełnione |
| Allowlista; gra/ bez zmian; brak zmian w kodzie Rust, Cargo | git diff --name-only e5fad4d3f HEAD: 8 plików, wszystkie w allowliście; gra/ w 38e8e9e..08fe7fd: 0; .rs i Cargo: 0. | spełnione |
| Poz. 74 (rust-port-wip/claude-d5-gpu3d-wolne-fc@a0912113f): merge-tree | git merge-tree --write-tree HEAD a0912113f: rc 0, tylko drzewo 6fb269157857…, bez konfliktów. | spełnione |
| Plan: df przed budową release (≥ 8 GB); CARGO_BUILD_JOBS=2; target usuwany po bramce | df: 6.5–7.8 GB wolne; budowa przerwana; .target usunięty. | NIESPEŁNIONE (próg dysku, infra) |
| Czasy real/user i pomiary na lavapipe, progi poza tematem | Nie zmierzone (brak przebiegu). | nie sprawdzono |

Kryteria niezmierzone osobno, z powodem: G2 (wszystkie 14 testów, real/user, pomiar), G6 (lista czerwonych i zgodność z działami), realny adapter-less run dla G4, rzeczywisty cargo dla G7, Step Summary i realne czasy, wykonalność gh api dispatch (gh niezalogowany).

Pozycje listy (G1) — id | plik:linia | funkcja | cel | crate/feature | profil | GPU | zapisuje | dział:
- T01 | src-tauri/src/gpu3d/runtime.rs:2577 | perf_large_map_frame_times | lib | src-tauri/gpu3d | dev | tak | nie | D2
- T02 | src-tauri/src/gpu3d/runtime.rs:3159 | perf_window_frame_handoff | lib | src-tauri/gpu3d | dev | tak | nie | D2
- T03 | src-tauri/src/gpu3d/resize_leak_tests.rs:648 | battle_over_a_drawn_map_changes_free_gpu_resources | lib | src-tauri/gpu3d | dev | tak | nie | D2
- T04 | src-tauri/src/gpu3d/map_ui_tests.rs:622 | map_ui_cost_168x120 | lib | src-tauri/gpu3d | dev | nie | nie | D2
- T05 | src-tauri/src/gpu3d/scene.rs:4287 | window_decor_cost_168x120 | lib | src-tauri/gpu3d | dev | nie | nie | D2
- T06 | src-tauri/src/gpu3d/scene.rs:4829 | window_overlay_cost_168x120 | lib | src-tauri/gpu3d | dev | nie | nie | D2
- T07 | src-tauri/src/gpu3d/scene.rs:5204 | window_unit_owner_cost_168x120 | lib | src-tauri/gpu3d | dev | nie | nie | D2
- T08 | src-tauri/src/gpu3d/siege_tests.rs:1139 | perf_bars_to_the_camera | lib | src-tauri/gpu3d | dev | nie | nie | D2
- T09 | src-tauri/src/gpu3d/siege_tests.rs:1832 | perf_siege_step_and_frame | lib | src-tauri/gpu3d | dev | tak | nie | D2
- T10 | src-tauri/src/gpu3d/siege_tests.rs:2606 | perf_battle_panels | lib | src-tauri/gpu3d | dev | nie | nie | D2
- T11 | src-tauri/src/gpu3d/state_event.rs:111 | perf_refresh_reads_on_the_largest_map | lib | src-tauri/gpu3d | dev | nie | tak, tylko przy CIV_STATE_EVENT_DUMP (state.json, render.json) | D2
- T12 | rust-port/renderer/tests/pick_terrain_accel.rs:252 | pick_timing_168x120 | test:pick_terrain_accel | renderer | release | nie | nie | D1 (w teście progi avg/p99 < 1 ms — poza tematem wg dispatchu)
- T13 | rust-port/renderer/tests/view_frame_objects.rs:193 | cost_168x120 | test:view_frame_objects | renderer | dev | nie | nie | D1
- T14 | rust-port/renderer/tests/view_frame_objects.rs:240 | cost_168x120_batches | test:view_frame_objects | renderer/gpu | dev | nie | nie | D1

Powody (z listy, pole powod): T01, T02, T04–T07, T09–T11, T13, T14 — „measurement…”, „slow, run on demand”, „timing…” (pełne brzmienie w tools/ignorowane-testy-lista.json). Każdy ma niepusty powód w atrybucie (straznik).

## Ustalenia (do naprawy lub decyzji)

1. (defenseNeeded, Operator r2) .github/workflows/tauri-gpu3d.yml:276–281: komentarz „Worst case” pod timeout-minutes: 360 jest fałszywy. Cztery grupy budowy po 3600 s plus 14 × 900 s dają 450 min, a nie mieszczą się w 360. Poprawić komentarz (suma, brak gwarancji 360) albo dopisywać do GITHUB_STEP_SUMMARY po każdym teście.
2. (DO DECYZJI CZŁOWIEKA, poza Obroną) Wykonalność ręcznego dispatchu: GitHub przyjmuje workflow_dispatch tylko dla workflow zarejestrowanego na gałęzi domyślnej. Gałąź domyślna origin/main (0eca8e6858) nie ma żadnego pliku w .github/workflows, więc polecenie gh api dla tauri-gpu3d.yml prawdopodobnie zwróci 404, także przy wejściu w istniejący workflow. To ustalenie wynika z faktów repo i z reguły GitHub, nie z przebiegu. Wymaga decyzji: plik na main, czy inna droga uruchomienia. Dopóki to nie jest rozstrzygnięte, G3 nie jest spełnione.
3. (infra, nie poprawka kodu) G2 nie zmierzone: po zwolnieniu dysku do co najmniej 8 GB wolnego uruchomić na świeżym worktree wszystkie 14 testów jeden po drugim (node tools/ignorowane-testy.mjs --uruchom --tylko Txx, z CARGO_BUILD_JOBS=2 i profilem jak w CI), zapisać real/user i pomiary, a dla czerwonych przyczynę i dział.
4. (nit) Klasyfikacja limitu: po SIGKILL z --kill-after timeout kończy się kodem 137 (zmierzone: `timeout --kill-after=1 1 bash -c 'trap "" TERM; sleep 5'` → rc 137). Test ignorujący SIGTERM dostanie FAIL „kod wyjscia 137” zamiast TIMEOUT „limit 900 s”. Nadal czerwony, ale przyczyna jest mylna. Poprawka opcjonalna.
5. (nit) Ręczne przebiegi z flagą anulują się nawzajem (grupa -reczny, cancel-in-progress: true). Komentarz tego nie opisuje.
6. (informacyjne, poza zakresem G1) rust-port/engine/tests zawiera 8 atrybutów #[ignore] (np. p6_order_lane.rs:1530 bez powodu, p6_d4_civ_capacity.rs ×4, playable_map_generation.rs:254, r3d_podswietlenie_budowy.rs ×2). Strażnik ich nie skanuje, mimo że mapa bramek ma wzorzec rust-port/engine/** dla strażnika. Zgłosić jako dług.
7. (nit) Nowy kod ma polskie identyfikatory (sprawdzListe, znajdzIgnorowane, …). KOD-EN ma rc 0 i 24 ostrzeżenia. Zgodne z resztą tools/.
8. (zweryfikowane, residual) Osierocone procesy rustc po zabiciu cargo przez timeout budowy (ustalenie odpowiedzi 3) pozostają nieusunięte.

## Porządki

Worktree FC i kopia do mutacji usunięte. Target usunięty. Nie pushowano, nie mergowano, nie tworzono PR, nie zmieniano gra/, nie uruchamiano natywnej aplikacji Tauri.

DEPLOY/PUSH: NIE WYKONANO
