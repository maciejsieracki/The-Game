# 20-obrona-r3 — R-CLAUDE-D5-ENV-VULKAN-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ENV-VULKAN-20261223
GOAL: W CI renderera testy z feature gpu wykonują się na programowym adapterze Vulkan (lavapipe) zamiast być pomijane, a ciche pominięcie czerwieni job.
ZMIANY/COMMIT: baza 403175f9a132ee17d1008506aed957818bedc5cf (gałąź claude-wip/d5-env-vulkan, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-env-vulkan). Zmiany w tej rundzie wyłącznie w allowliście:
- `.github/workflows/rust-renderer.yml` — tylko linie komentarzy: nagłówek (linie 24–28, zdanie o libtest i sposobie zapisu SKIPPED), komentarz przy `timeout-minutes` joba linux (linie 45–50, warunki pomiaru), komentarz przy `timeout-minutes` joba msrv (linie 98–99, 468 s pod obciążeniem). Kroki, strażnik, nazwy jobów i limity czasu bez zmian.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-ENV-VULKAN-20261223/20-obrona-r3.md` (ten raport) oraz `20-obrona-r3-k3-per-test.tsv` (wynik każdego testu K3, 924 wiersze).
Commit: SHA w polu `commit` odpowiedzi strukturalnej (commit tej rundy, po 403175f9a). `rust-port/**`, `gra/`, `WERSJE.md` nietknięte. Plik `19-evaluator-r3.md` (nieścieżony, zapis Evaluatora) nie został dodany do commita.
TESTY:
- Zmiana wyłącznie w komentarzach: `git diff` nie zawiera żadnej zmienionej linii niebędącej komentarzem (sprawdzone grep-em po liniach `+`/`-`). Kod kroków i strażnika identyczny z 403175f9a, więc pełny bieg cargo nie był powtarzany w tej rundzie.
- `actionlint` v1.7.7 (binarka poza repo) na `.github/workflows/rust-renderer.yml`: rc=0, bez błędów.
- `git diff --check`: rc=0.
- Replay strażnika: nie powtarzano, strażnik nie został zmieniony (patrz diff powyżej).
- K3 — wynik każdego testu (wynik z bieg Evaluatora r3 na commicie 403175f9a, log `/tmp/claude-0/s/978716030049/scratchpad/r3-eval/k3-cargo.log`, `cargo test --locked --all-targets --features gpu --no-fail-fast -- --test-threads=1`, lavapipe `llvmpipe (LLVM 20.1.2, 256 bits)`, Mesa 25.2.8):
  - 924 wiersze w pliku `20-obrona-r3-k3-per-test.tsv` (format: binarka, nazwa testu, wynik): 922 `ok`, 2 `ignored`, 0 `FAILED`.
  - Ignorowane: `tests/atlas_gpu.rs::upload_and_read_back_every_level`, `tests/pick_terrain_accel.rs::pick_timing_168x120`.
  - Spójność: parser (skrypt `k3-parse.py` w scratchpadzie) dopasował wyniki do 117 linii `test result:` — dla każdej binarki liczba `ok` i `ignored` równa polom z tej linii; suma `passed` = 922, `failed` = 0, `ignored` = 2. Pierwsza wersja parsera pominęła testy `should panic` (`to_fixed_rejects_digits_above_100 - should panic`); poprawiono i powtórzono.
  - Suma czasów 117 binarek (`finished in`) z tego samego logu: 468,26 s.
  - Zastrzeżenie: wynik pochodzi z biegu Evaluatora, nie z biegu Operatora; w tej rundzie nie uruchomiono cargo ponownie (zmiana tylko w komentarzach).
- K8 (przebieg rust-renderer na gałęzi po pushu): nie wykonano — wymaga pushu, poza zakresem tej roli.
BLOKADY:
1. K8 otwarte: wymaga pushu i przebiegu CI; bez osobnej autoryzacji nie wykonywane.
2. Przyczyna SIGSEGV w CI nie potwierdzona (lokalnie Mesa 25.2.8 nie odtworzyła awarii, CI: Mesa 26.2.4 / LLVM 22.1.2). Serializacja jest środkiem zaradczym.
3. Pozycja do decyzji (odpowiedź 2): nazwa joba `Format, clippy and tests (no GPU)` — celowo bez zmian wg dispatchu.
4. Pozycja do decyzji (odpowiedź 6): poza allowlistą (rust-port/renderer/**): `tests/gpu_battle_lights.rs:148` (eprintln! SKIPPED), `tests/atlas_gpu.rs:101` (nieaktualny komunikat #[ignore]), `tests/gpu_probe.rs:13-14` (ten sam opis libtest co w nagłówku workflow).
RUNDY: 3/5
NASTĘPNY KROK: Final Control r3 (ten sam ID, nowy commit po 403175f9a). Integracja przez orkiestratora po Final Control. Push i K8 wyłącznie po osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora r3

1. PRZYJMUJĘ — zarzut dotyczy braku ustaleń blokujących przed FC; nie ma czego naprawiać, zmian w tym punkcie nie wprowadzono. Dowód: `19-evaluator-r3.md`, sekcja Orzeczenie: „defenseNeeded: false”, „Brak wady w zakresie tematu wymagającej poprawki”.

2. DO DECYZJI CZŁOWIEKA — zarzut trafny co do treści: nazwa joba `name: Format, clippy and tests (no GPU)` (`.github/workflows/rust-renderer.yml:43`) nie zgadza się z tym, że testy gpu biegną na lavapipe (krok `Tests (feature gpu, on lavapipe, serial; ...)`, linia 85). Nie zmieniono nazwy, bo dispatch to wprost zastrzega: `00-dispatch.md`, dopisek RUNDA 2/5 — „nazwa joba bez zmian”; w R1 Operator zostawił ją „celowo wg dispatchu (D1)”. Zmiana nazwy zmienia nazwę checka w GitHub, więc decyzja należy do działu (D1 albo nowa decyzja), a nie do wytworu. Jeśli dział zdecyduje o zmianie, to jednoliniowa poprawka w `name:` joba linux.

3. PRZYJMUJĘ — warunki pomiaru dopisane w komentarzu joba linux (`rust-renderer.yml` linie 45–50): 379 s to wall kroku testów gpu (Operator R3-4, inne tematy na tych samych 4 rdzeniach); 468 s to suma czasów 117 binarek (`finished in`) z biegu Evaluatora r3 (obciążony host), sprawdzona: 468,26 s. Przy 468 s job linux ≈ 13,5 + 1 + 7,8 ≈ 22,3 min < 30 min. Ten sam pomiar przeniesiony do komentarza msrv (linie 98–99): 468 s → ≈ 17,2 min; poprzedni limit 20 min zostawiałby 2,8 min (poniżej progu 5 min z reguły R2-1), limit 25 min zostawia ≈ 7,8 min. Dowód: `git diff` (tylko linie komentarzy), `grep -n '468' .github/workflows/rust-renderer.yml`.

4. PRZYJMUJĘ — zdanie „libtest captures only print macros” zastąpiono (linie 24–28): probe pisze „straight to stderr (std::io::stderr, see `report` in tests/gpu_probe.rs)”, a „libtest captures the print!/eprint! macros, so the line stays visible in a plain `cargo test` run without --nocapture”. Dowód: `rust-port/renderer/tests/gpu_probe.rs:22-25` (`writeln!(err, ...)` na `std::io::stderr()`), `git diff` linie 24–28. Zdanie o `eprintln!` w teście zaliczonym (Known gap) bez zmian i zgodne z `gpu_battle_lights.rs:148`.

5. PRZYJMUJĘ — wynik każdego testu K3 podany: plik `dyspozycje/autobot/runs/R-CLAUDE-D5-ENV-VULKAN-20261223/20-obrona-r3-k3-per-test.tsv`, 924 wiersze (922 `ok`, 2 `ignored`, 0 `FAILED`). Źródło: log biegu K3 Evaluatora na 403175f9a (`/tmp/claude-0/s/978716030049/scratchpad/r3-eval/k3-cargo.log`), sparsowany skryptem; spójność z 117 liniami `test result:` potwierdzona (sumy per binarka zgadzają się, passed 922, failed 0, ignored 2). Zastrzeżenie: wynik nie pochodzi z biegu Operatora r3; w tej rundzie nie powtórzono cargo (zmiana tylko w komentarzach).

6. DO DECYZJI CZŁOWIEKA — fakty potwierdzone, naprawa poza allowlistą tematu: (a) `rust-port/renderer/tests/gpu_battle_lights.rs:148` — `eprintln!("SKIPPED [{test}]: no GPU adapter ({e})");` (libtest przechwytuje, strażnik nie widzi); pokrywa to `gpu_probe`, bo ten zawsze pisze SKIPPED przez `report()` w tym samym biegu; (b) `rust-port/renderer/tests/atlas_gpu.rs:101` — `#[ignore = "needs a GPU adapter (none in the container); ..."]`, komunikat nieaktualny, bo lavapipe daje adapter; (c) `rust-port/renderer/tests/gpu_probe.rs:13-14` — ten sam opis „libtest captures only the print macros”, który w tej rundzie poprawiono w nagłówku workflow (odpowiedź 4). Dispatch: „Kod rust-port/renderer/** bez zmian”, więc żadnej z tych zmian nie wykonano. Decyzja: osobny temat D1 albo rozszerzenie allowlisty. K8 pozostaje otwarte (odpowiedź: BLOKADY 1).

## Zmiany w pliku (podsumowanie diffu)

- nagłówek (linie 24–28): opis zapisu SKIPPED przez `std::io::stderr` i zakres libtest (print!/eprint!).
- job linux (linie 45–50): warunki pomiaru 379 s / 468 s, szacunek ≈ 22,3 min < 30 min.
- job msrv (linie 98–99): 468 s → ≈ 17,2 min, margines przy 25 min ≈ 7,8 min.
- Bez zmian: kroki testów, strażnik `SKIPPED`, `set -eo pipefail`, `--test-threads=1`, `--no-fail-fast`, nazwy jobów, limity czasu, job web-compare.

## Orzeczenie

- Status: PASS-WITH-NOTES. Zarzuty 1, 3, 4, 5 przyjęte i naprawione lub zamknięte dowodem; 2 i 6 oznaczone jako DO DECYZJI CZŁOWIEKA (poza zakresem tej roli, wymagają decyzji działu).
- K8 otwarte do osobnej autoryzacji pushu.
- DEPLOY/PUSH: NIE WYKONANO.
