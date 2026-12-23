# 11-evaluator-r1 — R-CLAUDE-D5-ENV-VULKAN-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ENV-VULKAN-20261223
GOAL: W CI renderera testy z feature gpu wykonują się na programowym adapterze Vulkan (lavapipe) zamiast być pomijane, a ciche pominięcie czerwieni job.
ZMIANY/COMMIT: Oceniany commit 2ead702b7 (gałąź claude-wip/d5-env-vulkan, baza d2d838efc). Diff względem bazy: 3 pliki. `.github/workflows/rust-renderer.yml` (+42/−8, trzy hunki: komentarz nagłówkowy linie 18–31, job linux kroki 65–77, job msrv kroki 97–109; job web-compare nietknięty). Pliki `runs/.../00-dispatch.md` i `runs/.../10-operator-r1.md` są w allowliście. `rust-port/renderer/**` bez zmian. `git diff --check`: czysto. Allowlista zachowana.

TESTY:

Ustalenia (numerowane):

1. K1 (pomiar PRZED) potwierdzony z logów CI, pobranych przez `gh run view --job` (tylko odczyt), run 51273882111:
   - job linux (158384958934, „Format, clippy and tests (no GPU)”): 53 linie `SKIPPED ... no GPU adapter`, conclusion success, czas 13m34s.
   - job msrv (158384958621): 53 linie SKIPPED, czas 8m24s, conclusion success.
   - job web-compare (158384958917): 0 linii SKIPPED, czas 5m08s. Log zawiera `WEB COMPARE quality=Medium msaa samples=1 ... RESULT frame=PASS roi=PASS`, czyli lavapipe działa na obrazie CI i wgpu renderuje na prawdziwym adapterze Vulkan. To mocny argument, że ta sama instalacja `mesa-vulkan-drivers libvulkan1` działa także w jobach linux/msrv.
   - Kroki linux z logu CI: „Tests (CPU only)” 320,7 s; „Tests (feature gpu, probe skips…)” 364,4 s (testy GPU pominięte).
   - Lokalny pomiar PRZED (48 testów FAILED przez GL, `WGSL textureLoad from depth textures`) nie był ponownie odtwarzany; przyjmuję go z raportu Operatora jako nieweryfikowany.

2. K2 (workflow) zweryfikowany przez odczyt pliku:
   - Oba joby mają krok instalacji lavapipe przed testami gpu. Uzasadnienia dla braku nie trzeba.
   - Krok testów: `set -o pipefail`, `cargo test ... 2>&1 | tee "$RUNNER_TEMP/gpu-tests.log"`, potem `grep -qE 'SKIPPED.*no GPU adapter'` → `::error::` i `exit 1`. Wzorzec zgadza się z tym, co drukują wszystkie helpery w `tests/` (26 linii w `tests/`, każda z „no GPU adapter”, także `gpu_probe.rs:45`). Żadnej linii `SKIPPED` bez tej frazy w `tests/` ani `src/` nie znalazłem (poza komentarzami).
   - Job web-compare i jego strażnik bez zmian (poza zakresem D1).

3. K3 (pomiar PO) powtórzony samodzielnie, w prywatnym CARGO_TARGET_DIR w worktree evaluatora, z flagami z dispatchu (CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, CARGO_BUILD_JOBS=2), komenda `cargo test --locked --all-targets --features gpu --no-fail-fast`:
   - EXIT=0.
   - Linii `SKIPPED`: 0.
   - Linii z adapterem llvmpipe: 51 (`backend=Vulkan device_type=Cpu`, Mesa 25.2.8).
   - Suma wyników z linii `test result`: passed 922, failed 0, ignored 2. Zgadza się z raportem Operatora.
   - Ignorowane: `atlas_gpu.rs` `upload_and_read_back_every_level` (`#[ignore]`) i `pick_timing_168x120` (timing).
   - Log: /tmp/claude-0/s/978716030049/scratchpad/eval-r1-gpu-test.log

4. K4: żaden test GPU nie pada na lavapipe (0 FAILED, 0 panicked). Nie potrzeba DECISION_REQUIRED.

5. K5 (czas): szacunek Operatora (linux ok. 16–17 min wobec limitu 20 min) jest wiarygodny rzędem wielkości, ale nie jest pomiarem na CI. Baza z CI to 13m34s (suma kroków ok. 804 s, zgodna). Dodatek to apt (rzędu dziesiątek sekund) i czas wykonania testów GPU na lavapipe, którego nie da się wyizolować z lokalnego pomiaru PO/PRZED przy zaszumionej maszynie. Margines ok. 3 min. Nie jest to wada, ale wynik wymaga potwierdzenia po pierwszym przebiegu CI (K8).

6. K6 (strażnik w obie strony) zreplikowany przeze mnie na dosłownym bloku `run:` z workflow (`/tmp/claude-0/s/978716030049/scratchpad/eval-guard-r1/step.sh`, powłoka `bash -e`) z fałszywym cargo:
   - cargo drukuje `SKIPPED [x]: no GPU adapter` → rc=1 (krok czerwony), `::error::` na stdout.
   - cargo czysty → rc=0.
   - cargo czerwony (exit 101) → rc=101 (pipefail przepuszcza kod).
   - Ten sam grep na logach CI: linux 53 trafienia, msrv 53. Na moim logu PO: 0.

7. K7: actionlint v1.7.7 (`/tmp/claude-0/s/978716030049/scratchpad/tools-bin/actionlint`, zbudowany poza repo) na nowym pliku: rc=0, bez ostrzeżeń. Na bazie: rc=0. shellcheck nie uruchomiony (brak w kontenerze). Komentarz nagłówkowy i nazwy kroków zaktualizowane, nie opisują już pomijania jako stanu normalnego. Nazwa joba linux „(no GPU)” jest nieprawdziwa (patrz nit 2).

8. K8 (przebieg na gałęzi po pushu): NIE WYKONANO. Wymaga pushu, czego ten etap nie robi. Poprawnie oznaczone przez Operatora.

Nity (nie blokują, defenseNeeded=false):

N1. Znana luka (zgodna z opisem w komentarzu workflow, potwierdzona): `rust-port/renderer/tests/gpu_battle_lights.rs:148` używa `eprintln!("SKIPPED [...]: no GPU adapter ...")`. libtest przechwytuje print-makra, więc linia nie trafia do logu i strażnik tego testu nie widzi. Wpływ na cel jest ograniczony: gdy adaptera brak, ponad 20 innych plików testowych drukuje SKIPPED przez `writeln!(stderr)` i krok i tak czerwieni się. Pełne domknięcie wymaga zmiany `gpu_battle_lights.rs` na `report()` (wzorzec z `gpu_probe.rs`), czyli poza allowlistą tego tematu. Kandydat do D1 lub osobnego tematu.

N2. Nazwa joba `Format, clippy and tests (no GPU)` (linux, linia 34) jest już nieprawdziwa. Operator zostawił ją świadomie, żeby nie zmieniać nazw wymaganych checków. Decyzja właściciela.

N3. `rust-port/renderer/tests/atlas_gpu.rs:101`: komunikat `#[ignore]` „none in the container” jest nieaktualny. Plik jest poza allowlistą, problem istniał wcześniej.

N4. Nie zweryfikowano MSRV 1.87 z lavapipe: toolchain 1.87 nie jest zainstalowany w kontenerze evaluatora. Kod Rust jest ten sam, zmienia się tylko runtime adaptera, a ścieżka wgpu na lavapipe działa już na stable (CI web-compare). Ryzyko niskie, niezweryfikowane.

N5. Trailer commita 8415647c6 zawiera `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z atrybucją systemową. Sprawdzenie formalne, bez wpływu na treść.

BLOKADY:
- K8 wymaga pushu i uruchomienia CI (poza zakresem Evaluatora).
- K5: czas joba linux nie zmierzony na CI; estymacja 16–17 min wobec limitu 20 min.
- MSRV 1.87 nie uruchomiony z lavapipe (N4).
- shellcheck nie uruchomiony.
- Brak wady wymagającej poprawki w zakresie tematu, więc nie ma blokady w sensie FAIL.

RUNDY: 1/5 (werdykt Evaluatora r1: PASS-WITH-NOTES, bez wad w zakresie)
NASTĘPNY KROK: Final Control (przegląd tego raportu i raportu Operatora), potem integracja przez orkiestratora. Po pushu (osobna autoryzacja): przebieg rust-renderer na gałęzi, pomiar czasu joba linux i brak linii SKIPPED (K8, K5).
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: prywatny `.target` evaluatora i worktree `evaluator-E-D5-ENV-VULKAN-20261223-r1` usuwane po zapisie raportu.
