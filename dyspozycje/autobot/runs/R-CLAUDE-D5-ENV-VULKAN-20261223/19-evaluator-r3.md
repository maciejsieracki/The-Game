# 19-evaluator-r3 — R-CLAUDE-D5-ENV-VULKAN-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ENV-VULKAN-20261223
GOAL: W CI renderera testy z feature gpu wykonują się na programowym adapterze Vulkan (lavapipe) zamiast być pomijane, a ciche pominięcie czerwieni job.
ZMIANY/COMMIT: ocenany commit 403175f9a132ee17d1008506aed957818bedc5cf (gałąź claude-wip/d5-env-vulkan). Zakres względem bazy d2d838efc: `.github/workflows/rust-renderer.yml` (joby linux i msrv oraz komentarz nagłówkowy; job web-compare identyczny z bazą) oraz katalog `dyspozycje/autobot/runs/R-CLAUDE-D5-ENV-VULKAN-20261223/`. Poza allowlistą: brak. `rust-port/**`, `gra/` i `WERSJE.md` nietknięte. Ewaluator nie commitował. Jedyny nowy plik w worktree tematu to ten raport (zapis wymagany dispatchem, nieścieżony).
TESTY:
- Kryterium K1 (pomiar przed, tylko odczyt gh api): run 51273882111, job 158384958934 (Format, clippy and tests, linux) — 53 linie `SKIPPED ... no GPU adapter`. Zgodne z raportem Operatora r1.
- K2 (workflow, odczyt kodu): oba kroki gpu mają `set -eo pipefail`, `cargo ... 2>&1 | tee "$RUNNER_TEMP/gpu-tests.log"`, po nim `grep -qE 'SKIPPED.*no GPU adapter'` z `::error::` i `exit 1`. Krok lavapipe (apt mesa-vulkan-drivers libvulkan1) obecny w linux i msrv. Zgodne.
- K3 (własny bieg w świeżym worktree @403175f9a, CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, DEBUG=0): `cargo test --locked --all-targets --features gpu --no-fail-fast -- --test-threads=1` — rc=0; 117 binarek; 922 passed, 0 failed, 2 ignored (`upload_and_read_back_every_level`, `pick_timing_168x120`); 0 linii SKIPPED; 0 panic. Adapter: `GPU PROBE: adapter found: name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan device_type=Cpu` (Mesa 25.2.8, lokalnie). Wynik per test: 861 linii `... ok` plus 61 linii `ok` w osobnej linii (przeplot z bezpośrednim zapisem na stderr przez `report()`), razem 922, zgodnie z sumą `test result`. Log: `/tmp/claude-0/s/978716030049/scratchpad/r3-eval/k3-cargo.log`. Czas: 634 s wall od zimnego builda (włącznie z kompilacją); suma czasów binarek testowych 468 s przy obciążonym hoście (inne tematy na 4 rdzeniach). Operator podał 379 s w lepszych warunkach; różnica dotyczy warunków pomiaru, nie zmiany kodu.
- K4: na lavapipe 0 FAILED, więc nie ma przypadku DECISION_REQUIRED.
- K5 (przeliczenie z obu pomiarów): linux ≈ 13,5 + ~1 (apt) + 6,3–7,8 (gpu seryjnie) ≈ 20,8–22,3 min < 30 min; msrv ≈ 8,4 + ~1 + 6,3–7,8 ≈ 15,7–17,2 min < 25 min. Zapas wystarczający w obu wariantach.
- K6 (replay strażnika, sam wykonany): fałszywy `cargo` wyciągnięty z YAML dosłownie, `bash --noprofile --norc -eo pipefail` z `RUNNER_TEMP` (oba joby). A: log SKIPPED, cargo rc=0 → krok rc=1. B: czysty log, rc=0 → 0. C: czysty log, rc=101 → 101. D: SKIPPED, rc=101 → 101. E: SIGSEGV, rc=101 → 101. F: FAIL, rc=101 → 101. G: sama linia `SKIPPED: no GPU adapter (request_adapter error: ...)`, rc=0 → 1. Wynik zgodny z oczekiwaniem w 14/14 przypadkach.
- K7: `actionlint` v1.7.7 na pliku ocenianym i bazowym: rc=0. `git diff --check d2d838efc 403175f9a`: rc=0. Komentarze o pomijaniu testów GPU w allowlistowym obszarze są zaktualizowane (patrz Uwagi, pozycje 3 i 4 — nie blokują).
- K8: NIE ZMIERZONE. Wymaga pushu i przebiegu CI na gałęzi, poza uprawnieniami Ewaluatora.
- Dodatkowo: `rust-port/**` nietknięty (brak zmian w zakresie); zmiana joba web-compare zero.
- Sprzątanie: worktree `eval-E-D5-ENV-VULKAN-20261223-r3` i jego `.target` usunięte (`git worktree prune`). Logi zostały w scratchpad `r3-eval/`.

BLOKADY:
1. K8 (przebieg rust-renderer na gałęzi po pushu, bez linii SKIPPED w linux) — otwarte, wymaga osobnej autoryzacji pushu.
2. Przyczyna SIGSEGV w CI nie jest potwierdzona (lokalnie Mesa 25.2.8 nie odtwarza, CI używa Mesa 26.2.4 / LLVM 22.1.2). Serializacja jest środkiem zaradczym, co Operator sam oznaczył. Nie blokuje werdyktu tego tematu; jeśli SIGSEGV wróci w K8, sprawa idzie do D1.
3. Luki poza allowlistą (rust-port/renderer, znane, kandydaci do D1; nie wpływają na werdykt):
   - `rust-port/renderer/tests/gpu_battle_lights.rs:148` — `eprintln!("SKIPPED ...")` jest przechwytywany przez libtest w zaliczonym teście i nie trafia do logu. Strażnik go nie widzi, ale pokrywa to `gpu_probe` (zawsze działa w tym samym biegu i pisze SKIPPED przez `report()`), więc brak adaptera nadal czerwieni job.
   - Test `upload_and_read_back_every_level` jest `#[ignore]` z komunikatem „none in the container”, a na lavapipe adapter istnieje (FC r2, U4).

RUNDY: 3/5
NASTĘPNY KROK: Final Control r3 (ten sam ID, ten sam commit 403175f9a). Integracja przez Orkiestratora po FC. Push i K8 wyłącznie po osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

## Uwagi (nie blokują, nie wymagają poprawki przed FC)

1. `.github/workflows/rust-renderer.yml:42` — nazwa joba `Format, clippy and tests (no GPU)` jest myląca, bo job uruchamia testy gpu na lavapipe. Dispatch zostawił nazwę celowo (D1). Nie blokuje.
2. `.github/workflows/rust-renderer.yml:44-45` — komentarz „379 s locally (R3-4) = ~21 min at most”. Mój pomiar sumy binarek pod obciążeniem to 468 s, co daje ok. 22,3 min dla linux. Nadal w limicie 30 min. Warto dopisać, że pomiar był w warunkach obciążonych. Nie blokuje.
3. `.github/workflows/rust-renderer.yml:23-25` (U2 z FC r2) — zdanie „libtest captures only print macros” jest poprawne tylko dlatego, że `eprint!`/`eprintln!` też są makrami print. Sformułowanie jest mylące. Opcjonalnie: „libtest captures the print!/eprint! macros; the probe writes straight to stderr”. Nie blokuje.
4. Raport Operatora r3 podaje wynik K3 zbiorczo (922 passed). Dispatch wymaga wyniku każdego testu. Pełny rozkład (861 + 61 = 922, 2 ignored) podany powyżej i w logu. Nie zmienia werdyktu.
5. Pre-existing (poza allowlistą, D1): pozycje 3a i 3b z sekcji BLOKADY.

## Orzeczenie

- Status: PASS-WITH-NOTES. Commit 403175f9a spełnia K1–K7 zmierzone samodzielnie i w świeżym worktree. Zakres zmian = allowlista. Brak wady w zakresie tematu wymagającej poprawki.
- defenseNeeded: false.
- K8 otwarte do osobnej autoryzacji pushu.
- DEPLOY/PUSH: NIE WYKONANO.
