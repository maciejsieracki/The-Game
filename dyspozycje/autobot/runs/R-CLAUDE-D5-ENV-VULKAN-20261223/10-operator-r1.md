# 10-operator-r1 — R-CLAUDE-D5-ENV-VULKAN-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ENV-VULKAN-20261223
GOAL: W CI renderera testy z feature gpu wykonują się na programowym adapterze Vulkan (lavapipe) zamiast być pomijane, a ciche pominięcie czerwieni job.
ZMIANY/COMMIT: `.github/workflows/rust-renderer.yml` (commit 8415647c6, zmiana tylko w jobach linux i msrv oraz w komentarzu nagłówkowym). Katalog runs/ tematu (ten raport). Kod `rust-port/renderer/**` bez zmian. Job web-compare i lista scen high bez zmian (D1).
TESTY:

K1 PRZED (pomiar, tylko odczyt):
- CI, run 51273882111 (gałąź rust-port-wip/civ3-claude-20261220, 2026-12-23 07:14Z), job „Format, clippy and tests (no GPU)” (linux): 53 linie `SKIPPED ... no GPU adapter` (wgpu: brak ICD Vulkan, brak GL). Czas joba 13m34s.
- CI, ten sam run, job msrv: 53 linie SKIPPED, czas 8m24s. Job web-compare: 5m08s, bez SKIPPED.
- Lokalnie (kontener bez ICD Vulkan): 0 linii SKIPPED, bo wgpu znajduje adapter GL (llvmpipe, Mesa 25.2.8). Wynik: 50 testów FAILED, 872 passed, 2 ignored. Wszystkie 50 błędów to ten sam błąd walidacji: `WGSL textureLoad from depth textures is not supported in GLSL` (create_render_pipeline, label 'mesh pipeline'). To inny tryb niż CI (czerwony, nie cichy). Log: /tmp/claude-0/s/978716030049/scratchpad/d5-env-vulkan-logs/pre-gpu-nofailfast.keep.log

K3 PO (lokalnie, po `apt-get install -y --no-install-recommends mesa-vulkan-drivers libvulkan1`, Mesa 25.2.8):
- Komenda: `cargo test --locked --all-targets --features gpu --no-fail-fast` (CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, CARGO_BUILD_JOBS=2, prywatny CARGO_TARGET_DIR; katalog usunięty po bramkach). Exit 0.
- Linii SKIPPED z powodu braku adaptera: 0.
- Adapter: 48 linii `adapter name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan`, plus `GPU PROBE: adapter found: ... backend=Vulkan device_type=Cpu`.
- Wyniki: 922 passed, 0 failed, 2 ignored. Ignored: `atlas_gpu.rs:101` (`upload_and_read_back_every_level`, #[ignore] z komunikatem „needs a GPU adapter (none in the container)”, komunikat już nieaktualny; poza zakresem, plik w rust-port/renderer) oraz jeden test czasowy #[ignore]. 922 = 872 dawnych passed + 50 dawnych FAILED.
- Wynik każdego testu: lista 922 wierszy `ok` w /tmp/claude-0/s/978716030049/scratchpad/d5-env-vulkan-logs/post-per-test.txt, pełny log: .../post-gpu-lavapipe.log.
- Czas testów (wall / user CPU / sys): PRZED 214 s / 273 s / 4 s (z błędami GL, szybciej bo testy padają); PO 331 s / 430 s / 7 s. Maszyna dzielona z innymi tematami (4 rdzenie), czasy zaszumione.

K2 workflow:
- Job linux: nowy krok „Install Mesa lavapipe” (apt-get update + install mesa-vulkan-drivers libvulkan1) przed testami gpu. Krok testów gpu: `set -o pipefail`, `cargo test ... 2>&1 | tee "$RUNNER_TEMP/gpu-tests.log"`, potem `grep -qE 'SKIPPED.*no GPU adapter'` → `::error::` i `exit 1`.
- Job msrv: ten sam krok instalacji i ten sam strażnik. Lavapipe dodany, więc uzasadnienia braku nie potrzeba.
- Job web-compare: nietknięty.
- Nazwy jobów zostawiłem bez zmian, żeby nie zmienić nazw wymaganych checków. Nazwa linux „(no GPU)” jest już nieprawdziwa. Zmiana wymaga decyzji właściciela.

K4: żaden test GPU nie pada na lavapipe. Progi i kod renderera bez zmian. DECISION_REQUIRED nie jest potrzebne.

K5 czas (szacunek, nie pomiar na CI):
- linux: baseline 13m34s + apt ok. 0,5–1 min + wykonanie testów GPU (lokalnie ok. +2 min wall) ≈ 16–17 min, limit 20 min. Margines ok. 3 min, więc ryzyko przekroczenia istnieje. Gdyby CI przekroczył limit, podział jobu należy do D1 / CI-TESTY-WOLNE.
- msrv: baseline 8m24s + apt + testy GPU ≈ 11–12 min, limit 20 min.
- MSRV 1.87 nie była mierzona lokalnie (brak toolchaina 1.87 w kontenerze).

K6 strażnik sprawdzony w obie strony. Replay bloku `run:` z fałszywym cargo (`/tmp/claude-0/s/978716030049/scratchpad/d5-env-vulkan-logs/guard-test.sh`, powłoka `bash -e`):
- log z linią SKIPPED → krok czerwony, rc=1, `::error::gpu tests skipped`;
- log czysty → rc=0;
- czerwony cargo (exit 101) → rc=101, pipefail przepuszcza kod wyjścia.
- Ten sam grep na realnym logu CI (linux): 53 trafienia (krok by padł). Na lokalnym logu PO: 0 (krok przechodzi).

K7 actionlint v1.7.7 (zbudowany przez `go install` poza repo, w scratchpad/tools-bin): plik po zmianie rc=0, bez ostrzeżeń; oryginał też rc=0. shellcheck nie uruchomiony (brak w kontenerze). Komentarz nagłówkowy i nazwy kroków zaktualizowane (już nie mówią, że testy GPU są pomijane). `git diff --check`: czysto.

K8 (po pushu, dział D5): NIE WYKONANO. Wymaga push i autoryzacji właściciela.

Pozostałe uwagi:
- Znana luka: `eprintln!` z SKIPPED w tests/gpu_battle_lights.rs:148 jest przechwytywany przez libtest i nie trafia do logu, więc strażnik go nie widzi. Poprawka (report()) leży w rust-port/renderer, poza allowlistą tematu. Kandydat do D1 lub osobnego tematu.
- Commit: wiadomość zawiera dwie linie na końcu. Co-Authored-By ustawiony na „Claude Haiku 5.5 <noreply@anthropic.com>” zgodnie z atrybucją systemową (dispatch podawał „Claude <noreply@anthropic.com>”; do rozstrzygnięcia przez orkiestratora).

BLOKADY:
- K8 wymaga push (poza zakresem tego etapu).
- MSRV 1.87 nie zmierzona lokalnie; krok msrv z lavapipe nie był uruchomiony w CI. Ryzyko niezweryfikowane.
- Szacunek czasu linux (K5) niepotwierdzony na CI.
- shellcheck nie uruchomiony.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (przegląd commita 8415647c6 względem allowlisty, K1–K7, zakresu zmian i luk powyżej), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
