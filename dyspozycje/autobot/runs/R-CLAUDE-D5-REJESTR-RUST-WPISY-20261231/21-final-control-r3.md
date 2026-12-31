STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REJESTR-RUST-WPISY-20261231
GOAL: Poz. 149 — dwa wpisy w dyspozycje/rust-port/REJESTR-RUST.md: (a) MSRV renderera (job msrv, wpis R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230), (b) wyłączenie 3D na macOS (R-CLAUDE-P4-3D-DOMYSLNIE-20261231). Final Control rundy 3 na stanie 7a0f196024 (gałąź claude-wip/d5-rejestr-rust).

ZMIANY/COMMIT: Brak zmian przez FC (nie commitowano, nie poprawiano kodu). Zakres 042e469dbd..7a0f196024: 15 plików, 4749 wstawień, 0 usunięć. Allowlista (dyspozycje/rust-port/REJESTR-RUST.md + katalog runu R-CLAUDE-D5-REJESTR-RUST-WPISY-20261231/): wszystkie 15 plików w allowlist. Pliki w gra/: 0. Baza: merge-base 7a0f196024 z 042e469dbd = 042e469dbd (zgodnie z dispatchem). Plik REJESTR-RUST.md jest nowy względem bazy — status zamierzony wg dopisku D5 (Wariant A), zarzut o K2 zamknięty przez decyzję orkiestratora.

TESTY: Pomiary na stanie 7a0f196024 (worktree /tmp/claude-0/s/978716030049/scratchpad/fc-ESTR-RUST-WPISY-20261231-r3, usunięty po pomiarach). Brak bramek cargo/npm — DOMAIN INFRA, bez kodu do budowy; nie tworzono CARGO_TARGET_DIR.

Tabela kryteriów końca (K1–K3 z dispatchu + dopisek D5):

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: oba wpisy w formacie pliku | Odczyt dyspozycje/rust-port/REJESTR-RUST.md:4268–4283 (14 nowych linii, dwa nagłówki `## 2026-12-30 …` i `## 2026-12-31 …`, wpisy w punktach `- **…**`, jak w reszcie pliku) | spełnione |
| K1b: SHA 40c687be58 istnieje i jest w origin/rust-port-wip/claude-d5-msrv-no-run-fc (tip 7e42c0460c) | `git cat-file -t 40c687be58…` → commit; `git merge-base --is-ancestor 40c687be58… origin/rust-port-wip/claude-d5-msrv-no-run-fc` → rc=0 | spełnione |
| K1c: job msrv w rust-renderer.yml, linie 162–192; krok `cargo test --locked --all-targets --features gpu --no-run` w linii 191; brak Mesa | `git show 7e42c0460c:.github/workflows/rust-renderer.yml \| cat -n` → job `msrv:` l.162, krok l.190–191; msrv.yml nie zawiera tego joba | spełnione |
| K1d: Mesa lavapipe w jobie linux, linie 131–135 (1.100.1) | Ten sam plik: l.131–135 krok „Install Mesa lavapipe”, l.99–101 `Install Rust 1.100.1` w jobie `linux` | spełnione |
| K1e: strażnik `tools/msrv-spojnosc.test.mjs`, test „msrv job compiles the test targets on 1.88, no run, no lavapipe” | `git show 7e42c0460c:tools/msrv-spojnosc.test.mjs \| grep -n` → l.309 | spełnione |
| K1f: poz. 86 wskazuje msrv.yml (błąd) | `git show 7e42c0460c:.github/workflows/msrv.yml`: `cargo check --locked` (l.90), `cargo check --locked --all-targets` (l.101), brak joba renderera | spełnione |
| K1g: SHA f2684057bc (merge P4) w origin/rust-port-wip/claude-d5-partia2-fc; NIE w origin/rust-port-wip/civ3-claude-20261220 | `merge-base --is-ancestor f2684057bc …partia2-fc` → rc=0; `… …civ3-claude-20261220` → rc=1 | spełnione |
| K1h: SHA 9d9b58aab (kod P4) — to samo: w partia2, nie w civ3 | `merge-base --is-ancestor 9d9b58aab …partia2-fc` → rc=0; `… civ3-claude-20261220` → rc=1 | spełnione |
| K1i: `src-tauri/Cargo.toml:21 @ f2684057bc` (`default = ["gpu3d"]`) | `git show f2684057bc:src-tauri/Cargo.toml \| cat -n` → l.21 = `default = ["gpu3d"]` | spełnione |
| K1j: `src-tauri/src/gpu3d/mod.rs:749–752 @ f2684057bc` (supported(macos) zwraca błąd) | `git show f2684057bc:src-tauri/src/gpu3d/mod.rs \| cat -n` → l.749–752 `fn supported(macos: bool)` z gałęzią `if macos { return Err("the 3D window is not offered on macOS") }` | spełnione |
| K1k: `mod.rs:312 @ f2684057bc` (cfg not macos przy oknie map3d) | Ten sam plik: l.312 `#[cfg(not(target_os = "macos"))]` | spełnione |
| K1l: `mod.rs:950 @ f2684057bc` (test the_3d_view_is_not_offered_on_macos) | Ten sam plik: l.949–950 `#[test] fn the_3d_view_is_not_offered_on_macos()` | spełnione |
| K1m: w commicie 5769fbe te numery linii wskazują inny kod | `git show 5769fbe:src-tauri/src/gpu3d/mod.rs \| cat -n` → l.749–752 to `let window = window_for(…)` / `mpsc::channel()` (inny kod) | spełnione |
| K1n: SHA 050919b90a (raport FC r1 P4) i 92945f2e22 (źródło kopii) istnieją jako commity | `git cat-file -t` → commit dla obu | spełnione |
| K1o: liczby CI (586–1067 s, mediana 758 s, 145/7/0 z 152, 209/6/79) | Nie odtworzono w całości: wynik i zakres 8 przebiegów są w pliku dowodowym runu, którego katalogu FC nie czyta (zakaz z dispatchu). Próbka: `gh api …/actions/runs/51677271171/jobs` → „MSRV 1.88 build and tests (feature gpu)”, success, 754 s wall (zgodne z zakresem). Liczb 152/209/79 nie przeliczono. | nie zmierzono w pełni (patrz BLOKADY/uwagi) |
| K1p: pomiar lokalny cargo 2m38s / 128 binarek | Wpis sam oznacza „NIE ODTWORZONO” (brak pliku dowodowego). Nie jest tezą wpisu, lecz oznaczoną luką. | oznaczone w wpisie jako niezmierzone |
| K2: tylko dopisanie względem źródła | `git diff --no-index <(git show 92945f2e22:dyspozycje/rust-port/REJESTR-RUST.md) dyspozycje/rust-port/REJESTR-RUST.md` → 14 insertions, 0 deletions | spełnione (względem źródła kopii; zgodnie z dopiskiem D5) |
| K3: git diff --check | `git diff --check 042e469dbd 7a0f196024` → brak wyjścia, rc=0 | spełnione |

Kryteria niemierzalne: brak poza punktem K1o (liczby CI w pliku dowodowym runu, którego katalog FC nie czyta zgodnie z dispatchem) — wymienione osobno wyżej.

Zarzuty: brak (lista pusta). Odpowiedzi: brak. Nie ma zarzutów do orzekania NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

Uwagi (nie wymagają poprawki przed integracją):
1. Metryki CI (K1o) nie są w formie plik:linia ani SHA; wskazują plik dowodowy runu. Próbka jednego przebiegu jest zgodna. Pełne 8 przebiegów i liczby 145/7/0 (152) oraz 209/6/79 nie zostały przeliczone przez FC. Wpis sam zaznacza, co nie zostało odtworzone.
2. Pomiar lokalny cargo (2m38s, 128 binarek) i kompilacja macOS (NIE_ZMIERZONO) są oznaczone w wpisie jako niezmierzone — uczciwe, bez wpływu na tezy wpisu.
3. Plik REJESTR-RUST.md jest nowy względem bazy 042e469dbd (zamierzone wg dopisku D5). Od scalenia kanoniczny jest plik na wip.

BLOKADY: brak blokad FC. Ograniczenie pomiaru: K1o w pełni (patrz wyżej) — nie blokuje, bo wpis nie opiera tez decyzyjnych na tych liczbach poza przytoczeniem.

RUNDY: 3/10 (bez limitu). Decyzja wymagana: nie.

NASTĘPNY KROK: Orkiestrator — integracja wg obiegu (Final Control PASS-WITH-NOTES → integracja na wip po decyzji właściciela o wdrożeniu/push); FC nie integruje.

DEPLOY/PUSH: NIE WYKONANO
