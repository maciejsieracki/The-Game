# 10-operator-r1 — R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223
GOAL: Każda komenda cargo w CI, która rozwiązuje zależności, używa zapisanego Cargo.lock (`--locked`); nieaktualny Cargo.lock daje czerwone CI.
RUNDA: 1/5

## ZMIANY/COMMIT

- Commit: `da194181c` na gałęzi `claude-wip/d5-cargo-lock` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-cargo-lock`), rodzic `d8fa59015` (dispatch), baza `95a54afbb`.
- Allowlista (5 plików, `git add` konkretnych ścieżek, bez `add -A`):
  - `.github/workflows/rust-engine.yml`: 4 linie (clippy i bench --no-run, Linux i Windows) dostały `--locked`.
  - `.github/workflows/tauri-windows.yml`: `cargo tauri build --bundles msi,nsis --ci -- --locked`.
  - `.github/workflows/cargo-locked.yml`: nowy osobny workflow strażnika (K4).
  - `tools/cargo-locked-check.mjs`: nowy strażnik (K2).
  - `tools/cargo-locked-check.test.mjs`: nowy zestaw testów (K3).
- Cargo.lock: BEZ ZMIAN (K5: `--locked` nie zawodzi na żadnym lockfile).
- `gra/`: nietknięte. Brak `Cargo.toml` w `gra/` (0 plików).
- Ten raport jest niescommitowany (untracked) w `runs/`, zgodnie z kontraktem; SHA commita podane wyżej.

## Recon (własne przeszukanie na BAZIE)

Przeszukano wszystkie 4 pliki `.github/workflows/*.yml` (komendy jednoliniowe i bloki `run: |`, z kontynuacjami `\`):

- Bez `--locked`, rozwiązują zależności: `rust-engine.yml:83` (clippy, job linux), `:87` (bench --no-run, linux), `:193` (clippy, windows), `:197` (bench --no-run, windows) oraz `tauri-windows.yml:62` (`cargo tauri build`).
- Już z `--locked`: pozostałe komendy test/clippy/bench w `rust-engine.yml` i `rust-renderer.yml`, `cargo install tauri-cli --version 2.11.5 --locked`.
- Pominięte celowo: `cargo fmt` (nie rozwiązuje zależności), `cargo --version`.
- Poza zakresem strażnika (zakres = workflow): `.github/scripts/fmt-check-batches.sh` (tylko rustfmt), `tools/cloud-setup.sh` (`cargo install --locked`), `tools/clean-test-binaries.sh` (bez wywołań cargo).

## PRZED (pomiar na bazie)

- `cargo metadata --locked --format-version 1`: exit 0 dla 7/7 lockfile'ów (`rust-port/{client,engine,i18n,renderer,spike-gpu-embed,view-model}`, `src-tauri`).
- Strażnik na bazie (przed K1): exit 1, 5 naruszeń:

```
FAIL .github/workflows/rust-engine.yml:83: brak --locked
     cargo clippy --all-targets -- -D warnings
FAIL .github/workflows/rust-engine.yml:87: brak --locked
     cargo bench --bench engine_modules --no-run
FAIL .github/workflows/rust-engine.yml:193: brak --locked
     cargo clippy --all-targets -- -D warnings
FAIL .github/workflows/rust-engine.yml:197: brak --locked
     cargo bench --bench engine_modules --no-run
FAIL .github/workflows/tauri-windows.yml:62: cargo tauri: brak --locked po `--` (argumenty po `--` trafiają do cargo build)
     cargo tauri build --bundles msi,nsis --ci
cargo-locked-check: workflow=4 komend-cargo=24 Cargo.lock=7 naruszeń=5
```

Strażnik czerwieni na bazie dokładnie w miejscach z recon.

- Czas PRZED nie był mierzony. Zmiana nie wpływa na czas kompilacji (`--locked` tylko kontroluje lockfile), więc porównanie czasów nie jest tu miarą.

## PO (pomiar po zmianach)

- `cargo metadata --locked`: exit 0 dla 7/7 (czas real / user CPU): client 0.30 s / 0.08 s; engine 0.22 s / 0.06 s; i18n 0.15 s / 0.07 s; renderer 0.27 s / 0.10 s; spike-gpu-embed 0.65 s / 0.34 s; view-model 0.19 s / 0.05 s; src-tauri 0.44 s / 0.25 s.
- Strażnik na repo: `cargo-locked-check: workflow=5 komend-cargo=26 Cargo.lock=7 naruszeń=0`, exit 0.
- Mapa wersji lockfile'ów przed i po: identyczna (`cmp` na `lockdiff-before.txt` i `lockdiff-after.txt` w scratchpadzie).
- `actionlint` (`/usr/local/bin/actionlint`) na `rust-engine.yml`, `tauri-windows.yml`, `cargo-locked.yml`: exit 0.
- `git diff --cached --check`: exit 0. `node --check` obu plików `.mjs`: OK.
- `.target` nie powstał (`cargo metadata` nie tworzy katalogu target), więc nie było czego usuwać. Nie uruchomiono natywnej aplikacji Tauri, nie uruchomiono `npm ci`, nie kompilowano kodu Rust.

## TESTY

### Testy strażnika (K3): `node --test tools/cargo-locked-check.test.mjs`

14/14 pass, exit 0. Przypadki:

1. Poprawna komenda `cargo test --locked --all-targets`: brak naruszeń.
2. Jednoliniowa `cargo clippy --all-targets -- -D warnings`: naruszenie, plik:linia `:8`.
3. Blok wieloliniowy z kontynuacją `\` bez `--locked`: naruszenie, linia startowa `:9`.
4. Blok z `--locked` w drugiej linii kontynuacji: poprawny.
5. `--locked` tylko w komentarzu (`cargo clippy --all-targets # --locked`): naruszenie.
6. `--locked` tylko w komentarzu pełnej linii bloku: naruszenie.
7. `--locked` w komentarzu końcowym bloku: naruszenie.
8. `cargo test -- --locked` (po `--` dla zwykłego cargo): naruszenie z powodem „przed `--`”.
9. `cargo tauri build`: bez `--locked` i z `--locked` przed `--` to naruszenia; `... -- --locked` jest poprawne.
10. `cargo fmt`, `cargo --version`, `cargo install ... --locked`: brak naruszeń.
11. Łańcuch `cargo test --locked 2>&1 | tee log && cargo bench --no-run`: naruszenie tylko dla `cargo bench`.
12. `checkSegment`: `echo cargo build` nie jest komendą; `cargo fmt` poza zakresem.
13. Lockfile, kontrola dodatnia: świeży Cargo.lock w katalogu tymczasowym przechodzi `cargo metadata --locked`.
14. Lockfile, nieaktualny: dopisana zależność `ryu` bez aktualizacji lockfile daje błąd `cargo metadata --locked` (exit 101).

### Mutacje strażnika (K3, „test musi czerwienieć”)

Mutacje wykonano na kopiach w `/tmp/claude-0/s/978716030049/scratchpad/mut-A` i `mut-B` (nie przez `git checkout`):

- Mutacja A, ignorowanie separatora `--` (`const before = rest;`): test 8 czerwieni (`not ok 8`), exit 1.
- Mutacja B, brak usuwania komentarzy shellowych: testy 5 i 7 czerwienią (`not ok 5`, `not ok 7`), exit 1.
- Pierwsza wersja testu 5 (komentarz po `--`) przepuszczała mutację B, bo reguła `--` łapała przypadek sama. Test poprawiono (komentarz bez separatora `--`), po poprawce mutacja B jest wykrywana.

### Kontrola negatywna na repo

Cofnięcie `--locked` w dwóch liniach clippy w kopii `rust-engine.yml` daje `FAIL ...:83` i `FAIL ...:193`, exit 1. Przywrócenie daje exit 0.

## K1 — składnia `cargo tauri build -- --locked` (dowód)

Wersja z `tauri-windows.yml` to tauri-cli 2.11.5. Pobrano jej paczkę `.crate` z static.crates.io do `/tmp/claude-0/s/978716030049/scratchpad/tauri-cli-src/` i przeczytano źródło (CLI nie zainstalowano ani nie uruchomiono, bo kompilacja jest kosztowna):

- `src/build.rs`: pole `pub args: Vec<String>` bez atrybutu, czyli argument pozycyjny; clap przyjmuje w nim tokeny po `--`.
- `src/interface/rust/desktop.rs` (~l. 259): `build_cmd.args(&options.args);` po `build_cmd.arg("build")`, czyli `cargo build --locked ...`.

Ryzyko resztkowe: nie wykonano `cargo tauri build --help` na zainstalowanym CLI. Pierwszy przebieg CI tauri-windows potwierdzi składnię (K6, NIE WYKONANO).

## K2 — strażnik `tools/cargo-locked-check.mjs`

- Node, bez nowych zależności. Eksportuje funkcje testowane. Uruchamiany CLI.
- Część 1, workflow: każda komenda cargo rozwiązująca zależności (lista: build, check, clippy, test, bench, run, doc, install, metadata, tree, fetch, package, publish, rustc, tauri) musi mieć `--locked` lub `--frozen`. Dla zwykłego cargo przed `--`, dla `cargo tauri` po `--`. Wynik: `FAIL plik:linia` i kod 1.
- Część 2, lockfile: każdy śledzony (`git ls-files`) Cargo.lock z sąsiednim Cargo.toml przechodzi `cargo metadata --locked`. Pliki w `gra/` pomijane. Zero znalezionych workflow albo lockfile'ów to błąd narzędzia (kod 2), nie zielony wynik.
- Wyjątki: tablica `EXCEPTIONS` z obowiązkowym `reason` (walidacja przy imporcie). Obecnie pusta.
- Ograniczenia: strażnik skanuje tylko `.github/workflows/*.yml|yaml` (zakres K2), nie skrypty `.sh`. Wewnętrzne `cargo metadata --no-deps` wywoływane przez samo tauri-cli nie jest objęte, bo nie jest komendą w workflow.

## K4 — osobny workflow `.github/workflows/cargo-locked.yml`

Uzasadnienie miejsca: `rust-engine.yml` ma `paths` ograniczone do `rust-port/engine` i `rust-port/i18n`, a `tauri-windows.yml` działa tylko przy push na `autobot/real24-staging` z `src-tauri/**`. Zmiana samego workflow w innym miejscu albo Cargo.lock innego crate'a nie uruchomiłaby ich strażnika. Osobny workflow ma wyzwalacze: `.github/workflows/**`, `**/Cargo.toml`, `**/Cargo.lock`, `tools/cargo-locked-check*.mjs`, `!gra/**` (dla `pull_request`, `push` i `workflow_dispatch`). Kroki: `node --test` na testach, potem `node tools/cargo-locked-check.mjs`. Toolchain: `dtolnay/rust-toolchain@stable`.

## K5 — różnice wersji między lockfile'ami (opis, bez ujednolicania)

- Crate'y w więcej niż jednej wersji między 7 lockfile'ami: 92. Pełna lista (wszystkie 92 crate'y, wersje i lockfile'y, w których występują) jest w pliku `dyspozycje/autobot/runs/R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223/lockdiff-before.txt` (kopia z `/tmp/claude-0/s/978716030049/scratchpad/lockdiff-before.txt`, wygenerowana skryptem `lockdiff.py`, stan przed zmianami; po zmianach brak różnic w lockfile'ach).
- Bezpośrednie zależności crate'ów linkowanych przez `src-tauri` (`civ-client`, `civ-engine`, `civ-view-model`, `civ-i18n`, `civ-renderer`), które różnią się względem `src-tauri/Cargo.lock` (skrypt `direct-diff.py`):
  - `rust-port/engine`: `serde_json` 1.0.154 vs 1.0.151 w src-tauri.
  - `rust-port/i18n`: `log` 0.4.35 vs 0.4.34 w src-tauri.
  - `rust-port/renderer`: `png` 0.18.1; src-tauri ma 0.17.16 i 0.18.1.
  - `rust-port/client` i `rust-port/view-model`: brak różnic bezpośrednich.
- Przykłady różnic pośrednich: `serde` 1.0.229 (większość) vs 1.0.230 (i18n); `wgpu-*` i `naga` 30.0.1 (renderer, spike) vs 30.0.2 (src-tauri); `zerocopy` 0.8.63 vs 0.8.66; `roxmltree` 0.21.1 (renderer) vs 0.21.2 (client, src-tauri); `svgtypes` 0.16.1 vs 0.16.2.
- Nic nie ujednolicono. Podniesienie wersji to osobny temat (dispatch K5).

## K6 — przebieg CI na gałęzi

NIE WYKONANO. Push i rerun CI wykonuje dział poza etapami agentów.

## BLOKADY

- Brak blokad technicznych.
- Rozbieżność do decyzji Final Control (nie blokada techniczna): plik `00-dispatch.md` (commit `d8fa59015`) NIE zawiera wymogu trailera `Co-Authored-By` ani `Claude-Session` (`git show d8fa59015:dyspozycje/autobot/runs/R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223/00-dispatch.md | grep -i 'co-authored|trailer|Claude-Session'` → brak trafień). Wymóg `Co-Authored-By: Claude <noreply@anthropic.com>` pochodzi z treści zlecenia orkiestratora dla rundy 1, a nie z pliku dispatchu. Commit `da194181c` ma trailer zgodny z atrybucją sesji ustawioną w systemie: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Linia `Claude-Session:` jest identyczna. Zmiana trailera to jedna poprawka commita (`--amend`), jeśli Final Control wymaga dokładnie wartości z zlecenia rundy.
- Ograniczenia (nie blokady): składnia tauri z punktu K1 potwierdzona źródłowo, nie uruchomieniowo; strażnik nie skanuje skryptów `.sh`.

## RUNDY

1/5. Werdykt tej rundy: PASS-WITH-NOTES. Bez FAIL, bez limitu.

## NASTĘPNY KROK

Evaluator R1 (to samo ID, gałąź `claude-wip/d5-cargo-lock`, commit `da194181c`). Weryfikacja Evaluatora: kontrola wyniku strażnika na repo (exit 0) i na bazie (exit 1, 5 miejsc), testy 14/14, mutacje A/B, actionlint, oraz składnia `cargo tauri build -- --locked` w źródle tauri-cli 2.11.5. Potem Final Control, a na końcu integracja orkiestratora. Bez push, merge i PR na tym etapie.

## DEPLOY/PUSH

NIE WYKONANO.
