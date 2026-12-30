# 23-evaluator-r4 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ocenić commit 48d990c502 (poprawka ustalenia 1 Final Control r3: wpisy WGPU_*) oraz stan tematu względem kryteriów G1–G8 z dispatchu i dopisków działu, mierząc samodzielnie w świeżym worktree na commicie 77b9806155.

ZMIANY/COMMIT:
- Oceniany: 77b9806155 (raport operatora r4, 22-operator-r4.md); poprawka kodu: 48d990c502 (jedyny plik: tools/ignorowane-testy-lista.json, +2 wiersze w srodowiskoWspolne i srodowisku T03 — brak zmian w kodzie Rust, Cargo, gra/, workflow, WERSJE.md).
- Zakres diffu względem e5fad4d3f (baza od dopisku działu r1): 13 plików, 2105+ / 2−, wszystkie w allowliście: .github/workflows/tauri-gpu3d.yml; tools/bramki-przed-push.map.json; tools/ignorowane-testy.mjs, .test.mjs, tools/ignorowane-testy-lista.json; katalog runu. Diff względem bazy 38e8e9e9 pokazuje 99 plików, ale 86 z nich pochodzi z wcześniej dołączonego wip e5fad4d3f (inne tematy), nie z tego tematu.
- Ewaluator nie zmienił żadnego pliku repo. Usunięto świeży worktree eval-Y-IGNOROWANE-3D-20261225-r4, katalog .target (CARGO_TARGET_DIR w wt-ignorowane-3d) i kopie zapasowe mutacji.

TESTY (mierzone przez Ewaluatora na 77b9806155):
- G1 spis: w src-tauri/src/gpu3d 11 atrybutów #[ignore] (runtime 2, resize_leak_tests 1, map_ui_tests 1, scene 3, siege_tests 3, state_event 1), w rust-port/renderer/tests 3 (pick_terrain_accel 1, view_frame_objects 2). Razem 14, zgodnie z listą (14 wpisów). Rejestr podaje 9 i 3 — liczba 9 dla gpu3d jest nieaktualna (poprawna: 11). Uwaga: gpu_offscreen.rs:8 wspomina `#[ignore]` tylko w komentarzu, nie jest atrybutem.
- G1 pola listy: 14 wpisów z plik, funkcja, profil, gpu, zapisuje, srodowisko, limitSekund, dzial — odczytane, kompletne.
- Poprawka 48d990c502 (ustalenie 1 FC r3): PRZYJĘTA. Sprawdzone: wszystkie cytowane linie odczytu (resize_leak_tests.rs:213 w fn new, runtime.rs:152 w init_gpu, runtime.rs:190 msaa_env_override wołane z init_gpu:178 i sync_antialias:217, runtime.rs:3064, mod.rs:267/271/690, renderer context.rs:60-62) istnieją i zawierają wskazane wywołania wgpu *_from_env / PowerPreference::from_env. Nazwy WGPU_* są w źródłach wgpu-30.0.1/wgpu-types-30.0.1 (BACKEND, POWER_PREF, ADAPTER_NAME, GL_DEBUG_FNS, DX12_*); src-tauri/Cargo.lock: wgpu 30.0.1. Wpis T03 (resize_leak_tests.rs:648) poprawny.
- Nit w nowym wpisie: „runtime.rs:3064” jest w `window_frames_do_not_accumulate_gpu_resources` (test NIE oznaczony #[ignore]); wpis mówi o czytających w ogólnym sensie, ale nie jest to test z listy. Nieblokujące.
- Straznik `node tools/ignorowane-testy.mjs --straznik`: rc 0, „OK: 14 #[ignore] w zrodle, 14 wpisow na liscie”.
- `node --test tools/ignorowane-testy.test.mjs`: 39/39 pass. Pełny zestaw `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 522/522 pass, 0 fail.
- G5/G7 mutacje (w świeżym worktree, każda cofnięta przez kopię pliku, git diff czysty):
  - M-a: nowa funkcja z #[ignore = "mutacja-eval spoza listy"] w state_event.rs (koniec pliku) → rc 1, „#[ignore] spoza listy”, „liczba #[ignore] (15) rozni sie od listy (14)”.
  - M-b: zdjęty atrybut #[ignore] z 3 testów scene.rs → rc 1, „wpis z listy bez #[ignore] w kodzie” dla T05–T07.
  - M-c (wcześniej, operator r3): --tylko T99 → rc 2, pusty filtr nie jest zielony. Pokryte testem „running 0 tests” (ocenWynik).
- G4 (kod runnera, linie 234–240 i 611–613): SKIPPED, „running 0 tests”, brak „running 1 test”, brak „ok. 1 passed; 0 failed” → FAIL; jeden czerwony nie zatrzymuje pozostałych (test uruchomWszystkie); exit 1 przy czerwonym. Zgodne z G4.
- G8:
  - `git diff --check` względem 38e8e9e9 i względem e0122e7468: czysto.
  - actionlint .github/workflows/tauri-gpu3d.yml: OK.
  - KOD-EN `node tools/i18n/check-new-code-en.mjs --mode error --base 38e8e9e9…`: rc 0, 0 hit(s), 43 warning(s). Ostrzeżenia są nieblokujące (polskie słowa w asercjach testów, np. ignorowane-testy.test.mjs:420 „brak”); patrz uwaga 4.
  - Strażniki workflow: rust-testy-po-lint, rust-lint-coverage, cargo-locked-check — rc 0 każdy.
  - Mapa bramek (K2): testy bramki i mapy w pełnym zestawie 522/522 pass.
- G3: workflow_dispatch z wejściem `testy_ignorowane` w istniejącym pliku tauri-gpu3d.yml (zgodne z wariantem 1 G3). Uzasadnienie z dopisku działu r2 potwierdzone: `gh api repos/maciejsieracki/The-Game/actions/runs?event=workflow_dispatch` pokazuje przebiegi tauri-windows.yml (success) na gałęziach rust-port-wip/civ3-claude-20261220 i rust-port-wip/claude-d5-cargo-lock-fc, czyli workflow bez pliku na main. Job `ignorowane`: `if: github.event_name == 'workflow_dispatch' && inputs.testy_ignorowane`, nie jest wyzwalany przez push/pull_request; paths zawierają tools/ignorowane-testy*.mjs i listę. Gotowe polecenie w 10-operator-r1.md:84 (gh api -X POST …/dispatches). Ręczny przebieg na GitHubie nie był wykonany — zgodnie z dopiskiem nie jest podstawą oceny.
- G2 (pomiar na lavapipe, jeden test po drugim, limit 900 s, czas real i user, poza zegarem kompilacja):
  - T04 gpu3d::map_ui_tests::map_ui_cost_168x120 (release, gpu=false): ZMIERZONE przez Ewaluatora w świeżym worktree (commit 77b9806155, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, debuginfo 0, TEST_OPT_LEVEL=1, REQUIRE_GPU=1 przez runner): OK, real 20.0 s, user 20.0 s, dowód „running 1 test” i „test result: ok. 1 passed; 0 failed” w wyjściu, pomiar median/max w sekcji „### T04”. Budowa grupy release około 6,5 min (cała komenda real 6m35s, user 12m20s, poza zegarem testu).
  - T01–T03, T05–T14: NIE zmierzone w tej rundzie przez Ewaluatora. Jedyny istniejący pomiar (14-operator-r2.md, tabela T01–T14) został przez Operatora r3 uznany za metodycznie nieważny (kompilacja w mierzonym czasie, zarzut 3 r2), a Operator r3 i r4 odłożyli powtórkę na „Evaluatora r3”, który jej nie wykonał. Brak ważnego pomiaru dla 13 z 14 testów.
- DEV/release: T01–T03, T05–T14 wymagają builds grupy dev (gpu3d lib dev) i renderera dev/release; przed budową wolne miejsce na / to 16–17 GB (próg 8 GB spełniony).

BLOKADY:
- Brak blokady technicznej dla poprawki 48d990c502 ani dla G1, G3, G4, G5, G7, G8.
- G2 niezamknięte: 13 z 14 testów bez ważnego pomiaru w tej rundzie i bez ważnego pomiaru w r2 (metoda unieważniona przez Operatora r3). To jest brak dowodu, nie „działa”.
- Pozycje działu poza zakresem tematu (nie są blokadami tego tematu): dług rust-port/engine/tests (FC r1 poz. 6), osierocone rustc po limicie budowy (FC r1 poz. 7).
- Dopisek działu „brak przebiegu na GitHubie nie jest podstawą FAIL” — przyjęte jako zasada oceny G3 (nie oceniam braku przebiegu jako FAIL). Nie dotyczy G2.

RUNDY: 4/5 (ta runda: ocena poprawki 48d990c502 i stanu G1–G8). Po rundzie 5 limit — jeśli G2 nie zostanie zamknięte w rundzie 5, temat wymaga decyzji właściciela (LIMIT-5-EXCEEDED).

NASTĘPNY KROK: Obrona r4 (lub Operator r5 z tym samym ID) — zmierzyć G2 dla T01–T03 i T05–T14 w czystym worktree na commicie z listą: `node tools/ignorowane-testy.mjs --uruchom --tylko Txx`, z kompilacją poza zegarem (np. najpierw `cargo test --no-run` z tymi samymi zmiennymi CARGO_*, potem runner), z zapisem wyniku, real i user dla każdego testu, dyskiem `df -h /` przed każdą grupą budowy, usunięciem .target po bramce. Następnie Evaluator r5 weryfikuje tabelę. Poprawka kodu nie jest potrzebna dla poprawki 48d990c502 — zostaje.

DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (dla Obrony)

1. G2 niezamknięte: brak ważnego pomiaru lavapipe dla T01–T03 i T05–T14 (13 z 14). Oczekiwana poprawka: powtórzyć pomiar wg G2 z kompilacją poza zegarem, wynik dla każdego testu w tabeli (real, user, wynik, dowód libtest), a dla niedziałających przyczynę; test bez pomiaru zapisać jako „nie sprawdzono” z powodem. Wynik zapisać w raporcie runu (Operator r5 lub Obrona r4). Bez zmian w kodzie.
2. Nit: tools/ignorowane-testy-lista.json, srodowiskoWspolne, wpis „WGPU_* (wgpu 30.x)”: odwołanie „runtime.rs:3064” wskazuje na test `window_frames_do_not_accumulate_gpu_resources` (runtime.rs:3062), który nie jest na liście (brak #[ignore]). Oczekiwana poprawka: usunąć 3064 z listy czytających albo dopisać, że to test poza listą.
3. Nit: 00-dispatch / ZADANIA-DZIALOW: rejestr podaje 9 #[ignore] w gpu3d, w źródle jest 11 (pozostałe 14 razem). Oczekiwana poprawka: poprawić liczbę w rejestrze (poza tym tematem, dział).
4. Nit: tools/ignorowane-testy.test.mjs:420 i pokrewne asercje mają polskie słowa w kodzie (43 ostrzeżenia KOD-EN, nieblokujące). Oczekiwana poprawka: angielskie komunikaty asercji, jeśli reguła KOD-EN ma być bez ostrzeżeń.
