# 13 Final Control — R-CLAUDE-D5-CI-GPU3D-E2E-20261223, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-E2E-20261223
GOAL: test new_game_move_end_turn_frames działa w CI na programowym Vulkanie (lavapipe), a brak adaptera w CI jest błędem, nie cichym pominięciem.
ZMIANY/COMMIT: stan 90298926b970c90bf5ea229ea85d61a473927045 (gałąź claude-wip/d5-ci-gpu3d-e2e), baza 19b3bf882 (merge-base = baza, zakres = allowlista).
- .github/workflows/tauri-gpu3d.yml (nowy, +120)
- src-tauri/src/gpu3d/e2e_tests.rs (+27/-5): hunk 21–28 (import GpuError), hunk 395–427 (funkcja report() i obsługa braku adaptera na początku testu). Asercje nietknięte.
- dyspozycje/autobot/runs/R-CLAUDE-D5-CI-GPU3D-E2E-20261223/00-dispatch.md (+44, dispatch).
- git diff --check: exit 0. Brak zmian w gra/, renderer, engine i innych workflow.

TESTY (pomiary Final Control na 90298926b, świeży worktree, usunięty po bramkach):
- cargo fmt --check (src-tauri): exit 0.
- cargo clippy --locked --features gpu3d --all-targets: baza i HEAD mają identyczny zbiór ostrzeżeń (1 pre-existing: rust-port/engine/src/bridge.rs:34:10, MSRV). Zero ostrzeżeń w e2e_tests.rs. Brak NOWYCH ostrzeżeń.
- cargo test --locked --features gpu3d --no-run: exit 0. Pierwszy przebieg 10m31 (przerwany sygnałem po 362 crate), dokończenie 10m07; łączny czas CPU user ok. 10m24.
- Wariant V1 (CI-odpowiednik: REQUIRE_GPU=1, pełny crate z cechą, --test-threads=1): 121 passed, 1 ignored (perf_large_map_frame_times, na żądanie), 0 failed; czas testów 218 s, real 3m39s, exit 0.
- Wariant V2 (brak adaptera, REQUIRE_GPU nieustawione, filtr e2e): SKIPPED, exit 0.
- Wariant V3 (brak adaptera, REQUIRE_GPU=1, filtr e2e): FAILED, panic e2e_tests.rs:420:21, exit 101.
- Wariant V4 (brak adaptera, REQUIRE_GPU=1, pełny crate): 120 passed, 1 failed (e2e), exit 101. 18 miejsc SKIPPED w pozostałych testach przechodzi po cichu (ich stdout jest przechwytywany przez libtest; w logu SKIPPED = 0), ale krok jest czerwony.
- Mutacja: linia 483 e2e_tests.rs, marked > 20 zmieniono na marked > 2000000000. Wynik: FAILED, panic e2e_tests.rs:483:5, exit 101. Przywrócono z kopii (cmp identyczny), git status czysty.
- Strażnik (krok Guard, wyciągnięty z YAML, linie 95–119): prawdziwy log przebiegu V1 — exit 0; syntetyczne przypadki A–I zgodne z oczekiwaniem (SKIPPED → 1; FAILED → 1; ok poza oknem 2 linii → 1; brak nazwy testu → 1; brak nazwy adaptera → 1; brak "test result: ok" → 1; ok w tej samej linii → 0; linia adaptera przed nazwą → 0).
- actionlint .github/workflows/tauri-gpu3d.yml: exit 0.
- node tools/cargo-locked-check.mjs: workflow=7, komend-cargo=28, Cargo.lock=7, naruszeń=0, exit 0.
- Brak katalogu src-tauri/frontend-v2/dist w worktree; build i testy przechodzą → crate nie wymaga zbudowanego frontendu, npm nie uruchamiano.

## Tabela kryteriów końca (K1–K6 z dispatchu; odnotowane też pkt 3 i 5 rozstrzygnięć)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: brak adaptera i brak REQUIRE_GPU=1 → test zielony z komunikatem SKIPPED na stderr | `VK_ICD_FILENAMES=/nonexistent.json VK_DRIVER_FILES=/nonexistent.json WGPU_BACKEND=vulkan cargo test --locked --features gpu3d new_game_move_end_turn_frames -- --test-threads=1` → `SKIPPED [new_game_move_end_turn_frames]: no GPU adapter (No suitable graphics adapter found; ... gl not requested ...)`, `ok`, exit 0 | spełnione |
| K1b: brak adaptera i REQUIRE_GPU=1 → test pada z komunikatem | jw. z REQUIRE_GPU=1 → `FAILED`, panic e2e_tests.rs:420:21 `GPU adapter required, NoAdapter(...): install Mesa lavapipe (mesa-vulkan-drivers) or unset REQUIRE_GPU`, exit 101 | spełnione |
| K2: z adapterem zachowanie i asercje bez zmian | REQUIRE_GPU nieustawione, filtr e2e → `e2e: name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan device_type=Cpu`, ok, exit 0. Diff: zmieniony tylko blok wejściowy testu (408–425); asercja w linii 483 działa (mutacja czerwona) | spełnione |
| K3: workflow ubuntu-latest, biblioteki Tauri jak w tools/cloud-setup.sh, mesa-vulkan-drivers, cargo test --locked --features gpu3d, REQUIRE_GPU=1 na poziomie kroku, --test-threads=1, zakres wszystkich testów gpu3d, wyjaśniony frontend/dist, brak npm run build w gra/ | YAML: runs-on ubuntu-latest (L65); apt (L81) = pakiety cloud-setup.sh bez xvfb/xauth/webkit2gtk-driver (świadome) + mesa-vulkan-drivers libvulkan1; env REQUIRE_GPU=1 na kroku (L88); cargo (L91) z --locked, --features gpu3d, --test-threads=1; V1: 121 passed, 0 failed, więc zakres = cały crate bez filtra; dist: zbędny (pkt wyżej); brak npm | spełnione |
| K4: strażnik — log musi zawierać nazwę testu z ok i nazwę adaptera; SKIPPED z brakiem GPU = czerwony krok | Guard na prawdziwym logu V1: exit 0; linia 35 `test gpu3d::e2e_tests::new_game_move_end_turn_frames ... e2e: name="llvmpipe ..."`, linia 36 `ok`. Przypadki A–I jak wyżej. SKIPPED w logu V1: 0 | spełnione z odstępstwem: ok w 2 kolejnych liniach po nazwie zamiast jednej linii (report() pisze na stderr w środku linii testu). Odstępstwo zaakceptowane (pkt 3) |
| K5: wyzwalacze push i pull_request (src-tauri/**, rust-port/engine/**, renderer/**, view-model/**, workflow), permissions contents: read, concurrency, timeout z uzasadnieniem | YAML L34–60: wszystkie wymienione ścieżki obecne w obu wyzwalaczach; permissions contents: read (L55–56); concurrency (L58–60); timeout-minutes 30 (L66) z uzasadnieniem w nagłówku (L25–32) | spełnione z dodatkami zaakceptowanymi (pkt 6): rust-port/client/** i rust-port/i18n/** (path-deps, src-tauri/Cargo.toml L22 i L25), workflow_dispatch, src-tauri/** obejmuje frontend-v2 (include_str! w camera.rs:723 i render_payload.rs:584 — test wymaga tych plików) |
| K6: przebieg CI na gałęzi po pushu przez dział; w raporcie NIE WYKONANO | Nie mierzalne lokalnie: wymaga pusha i uruchomienia na GitHub, co jest poza zakresem Final Control | NIE WYKONANO (oczekiwane) |

Kryteria niemierzalne lokalnie, wymienione osobno: K6 (przebieg na GitHub runnerze). Nie zmierzono też instalacji apt na runnerze (pakiety sprawdzone statycznie względem cloud-setup.sh, nie zainstalowane).

## Rozstrzygnięcia zarzutów (numer = numer zarzutu)

1. ODDAL — zarzut informacyjny, bez ustaleń blokujących. Nic do naprawy.
2. DO DECYZJI CZŁOWIEKA — zarzut trafny. W bazie 19b3bf882 jest 18 miejsc eprintln!("SKIPPED ...") + return w testach gpu3d: scene.rs 11 (1090, 1181, 1347, 1446, 1554, 1713, 1863, 2004, 2213, 2374, 2520), runtime.rs 4 (1881, 2032, 2254, 2358), present.rs 2 (481, 559), plate_pick.rs 1 (470). Wszystkie w #[test], wszystkie przechodzą po cichu bez adaptera (V4: stdout przechwycony, SKIPPED w logu = 0). Ryzyko dla tego kroku jest ograniczone: bez adaptera e2e pada, więc krok jest czerwony (V4: exit 101). Poprawka wymaga zmian poza allowlistą i jest zakazana dispatchem. Decyzja o osobnym temacie należy do orkiestratora/właściciela.
3. NAPRAW (wykonane w 90298926b) — strażnik zmieniony na okno 2 linii, zweryfikowany na prawdziwym logu i 9 przypadkach. Odstępstwo od literalnej jednej linii uzasadnione: report() pisze bezpośrednio na stderr i wstawia się w linię testu. Zaakceptowane.
4. NAPRAW (poza repo) — numer 34:10 jest poprawny: clippy w HEAD i bazie wskazuje bridge.rs:34:10 (MSRV, try_update). Uwaga do odpowiedzi: linia 258 leży wewnątrz fn validate (zaczyna się w 255), a nie jest jej nagłówkiem; nie zmienia to ustalenia. Raport operatora (poza commitem) nie był czytany zgodnie z dispatchem, więc stan jego poprawki nie jest zweryfikowany.
5. ODDAL — nagłówek poprawiony w 90298926b (L25–32). Obserwacja nieblokująca: pomiary Final Control — testy CI-odpowiednik 3m39s (real), build 10m31 (przerwany) + 10m07 (dokończenie), łączny czas CPU build ok. 10m24. Wall time pod obciążeniem (4 rdzenie współdzielone z innymi tematami) jest wyższy niż najgorszy pomiar z nagłówka (14m43s dla samego buildu), więc zapas 7 minut nie jest szeroki. Przy nieobciążonym runnerze build powinien się zmieścić wyraźnie poniżej. Jeśli orkiestrator uzna zapas za za mały, podniesienie timeoutu jest zmianą progu (DECISION_REQUIRED), nie poprawką.
6. ODDAL — (a) pakiety bez xvfb/xauth/webkit2gtk-driver: zaakceptowane, test zielony z DISPLAY nieustawionym (V1 bez X). (b) Ścieżki path-deps i frontend-v2 potwierdzone w kodzie (Cargo.toml L22, L25; camera.rs:723; render_payload.rs:584); workflow_dispatch zaakceptowany. (c) Trailery w 90298926b i b9bbba6e4: Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session — zgodnie z atrybucją sesji (reminder systemowy). Rozbieżność z dispatchem (który podawał Claude) wskazana, bez zmiany.
7. ODDAL — zakres e2e_tests.rs potwierdzony: dwa hunki (21–28 import; 395–427 report + obsługa braku adaptera). Asercje nietknięte, potwierdzone mutacją w linii 483.

## Stan kontroli
- Nie poprawiano kodu, nie commitowano, nie pushowano, nie mergowano, nie tworzono PR, nie zmieniano gra/, nie uruchamiano natywnej aplikacji Tauri.
- Worktree FC (fc-D5-CI-GPU3D-E2E-20261223-r1) i tymczasowy worktree bazy usunięte; katalogi .target usunięte. Logi pomiarów zostały w /tmp/claude-0/s/978716030049/scratchpad/fc-D5-CI-GPU3D-E2E-20261223-r1-logs.
- Uwaga porządkowa: moje błędne polecenie utworzyło plik /gpu3d-tests.log (348 B) w katalogu głównym systemu (zmienna RUNNER_TEMP nie była ustawiona). Próba usunięcia została zablokowana przez zabezpieczenie (usuwanie krytycznej ścieżki wymaga zatwierdzenia człowieka). Do usunięcia ręcznie: rm /gpu3d-tests.log.

BLOKADY: brak blokujących. Ograniczenia: K6 (przebieg na GitHub) poza zakresem; apt na runnerze nieprzetestowany; pozostałe 18 skipów (pkt 2) nie w tym temacie.
RUNDY: 1/5. Ostatni werdykt: PASS-WITH-NOTES. Decyzja wymagana: brak blokującej; do decyzji człowieka: pkt 2 (osobny temat) i ewentualnie pkt 5 (timeout).
NASTĘPNY KROK: integracja przez orkiestratora po decyzji w pkt 2; następnie (osobna autoryzacja) push i przebieg CI na gałęzi (K6).
DEPLOY/PUSH: NIE WYKONANO
