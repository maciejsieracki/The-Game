# 11-evaluator-r1 — R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223
GOAL: Każda komenda cargo w CI, która rozwiązuje zależności, używa zapisanego Cargo.lock (`--locked`); nieaktualny Cargo.lock daje czerwone CI.
OCENIANY COMMIT: da194181c91629b1f1f80046e320108d15cf4823 (gałąź claude-wip/d5-cargo-lock), baza 95a54afbb.
RUNDA: 1/5

## ZMIANY/COMMIT

Diff względem bazy (`git diff --stat 95a54afbb da194181c`): 6 plików, +435/-5. Zakres zgodny z allowlistą:

- `.github/workflows/rust-engine.yml` (4 linie: 83, 87, 193, 197 dostały `--locked` przed `--all-targets` / `--bench`).
- `.github/workflows/tauri-windows.yml:62`: `cargo tauri build --bundles msi,nsis --ci -- --locked`.
- `.github/workflows/cargo-locked.yml`: nowy, osobny workflow strażnika (K4).
- `tools/cargo-locked-check.mjs`: nowy strażnik (K2).
- `tools/cargo-locked-check.test.mjs`: nowe testy (K3).
- `dyspozycje/autobot/runs/.../00-dispatch.md`: plik dispatchu dołożony w commicie d8fa59015 (w zakresie runs/).

Brak zmian w `Cargo.lock`, `gra/` i poza allowlistą. `git diff --check 95a54afbb da194181c`: exit 0. Nie poprawiano kodu i nie commitowano.

## WERYFIKACJA KRYTERIÓW (własny świeży worktree na da194181c, usunięty po badaniu)

- K1, komendy cargo bez `--locked` w workflow: własne przeszukanie `git grep -n '\bcargo\b'` po `.github` i `tools` (bez `gra/`). Wszystkie komendy rozwiązujące zależności mają `--locked` (przed `--`) albo, dla `cargo tauri`, `-- --locked`. Pozostałe to `cargo fmt` (nie rozwiązuje zależności), `cargo --version`, `cargo install tauri-cli --version 2.11.5 --locked` i `tools/cloud-setup.sh`/`fmt-check-batches.sh` (poza zakresem workflow). Składnia `cargo tauri build -- --locked` potwierdzona w źródle tauri-cli 2.11.5 (pobrany `.crate` z static.crates.io): `src/build.rs:60` `pub args: Vec<String>` (argumenty pozycyjne po `--`), `src/interface/rust/desktop.rs:259` `build_cmd.args(&options.args)` dla `build_cmd` = `cargo build`. Runtime nieprzetestowany (K6).
- K2, strażnik na repo: `node tools/cargo-locked-check.mjs` → `workflow=5 komend-cargo=26 Cargo.lock=7 naruszeń=0`, exit 0.
- K2, strażnik na bazie (ten sam skrypt skopiowany do worktree bazy, plik nie commitowany): exit 1, 5 naruszeń: `rust-engine.yml:83`, `:87`, `:193`, `:197`, `tauri-windows.yml:62`. Zgodne z recon Operatora.
- K3, testy: `node --test tools/cargo-locked-check.test.mjs` → tests 14, pass 14, fail 0, exit 0.
- K3, mutacje testów (pliki przywrócone, `git diff` pusty):
  - wyłączenie gałęzi `cargo tauri` → `not ok 9` (brak `--locked` po `--` w tauri), 13 pass / 1 fail;
  - wyłączenie kontroli `--locked` przed `--` → `not ok 8`, 13 pass / 1 fail.
  Operator pokazał też mutacje A (ignorowanie `--`) i B (brak usuwania komentarzy), które czerwienią testy 8 i 5/7.
- Mutacje strażnika na repo (każda cofnięta przez zapis i odtworzenie pliku):
  - usunięcie `--locked` z `rust-engine.yml:83` → `FAIL :83`, exit 1;
  - `--locked` przeniesione przed `--` w tauri → `FAIL tauri-windows.yml:62`, exit 1;
  - `--locked` tylko w komentarzu w `rust-renderer.yml:72` → `FAIL :72`, exit 1;
  - nieaktualny lockfile (dopisana zależność w `rust-port/i18n/Cargo.toml`) → `FAIL rust-port/i18n/Cargo.lock` i `FAIL src-tauri/Cargo.lock`, exit 1. Uwaga: zależność w tej mutacji nie istnieje w crates.io, więc test pokazuje błąd rozwiązania; poprawny przypadek „stale lock” z istniejącą zależnością (`ryu`) jest w teście K3 i przechodzi.
- BRAMKI: `actionlint` na trzech zmienionych workflow: exit 0; `actionlint` na całym katalogu: exit 0; `git diff --check`: exit 0.
- K4: osobny workflow `cargo-locked.yml`, wyzwalacze `.github/workflows/**`, `**/Cargo.toml`, `**/Cargo.lock`, `tools/cargo-locked-check*.mjs`, `!gra/**`, kroki `node --test` i `node tools/cargo-locked-check.mjs`. Uzasadnienie wyboru miejsca w raporcie Operatora zgadza się z `paths` w `rust-engine.yml` i `tauri-windows.yml`. Zgodne.
- K5: brak zmian lockfile'ów. Spot-check różnic wersji: `serde_json` 1.0.154 (rust-port/engine) vs 1.0.151 (src-tauri); `log` 0.4.35 (rust-port/i18n) vs 0.4.34 (src-tauri). Zgodne z raportem.
- K6: przebieg CI na gałęzi — NIE WYKONANO (zgodnie z dispatchem).
- Cargo: nie uruchamiano `cargo build`/`test` (brak `.target`), więc nie było czego usuwać. Nie uruchamiano natywnej aplikacji Tauri ani `npm ci`.

## ZNALEZIONE USTALENIA

1. Luka w strażniku (K2): `checkSegment` w `tools/cargo-locked-check.mjs` (ok. l. 96–118) zwraca `null`, gdy pierwszy token po `cargo` zaczyna się od `-` (globalne flagi przed podkomendą, np. `cargo -v build`, `cargo --quiet test`), oraz nie rozpoznaje `cargo` poprzedzonego wrapperem lub ścieżką (`timeout 600 cargo test`, `/usr/bin/cargo build`). Zmierzone: `checkSegment('cargo -v build') === null`, `checkSegment('cargo --quiet test') === null`, `checkSegment('timeout 600 cargo test') === null`, `checkSegment('/usr/bin/cargo build') === null`; `scanWorkflowText` dla `cargo -v build` zwraca 0 naruszeń. Obecne workflow nie zawierają takich form (sprawdzone grepem), więc obecny stan repo jest czysty, ale przyszła komenda ominie strażnik. Oczekiwana poprawka: przed wyznaczeniem podkomendy pomijać tokeny zaczynające się od `-` (poza `--version`, `-V`, `--help`, `-h`), usuwać prefiks ścieżki (`path.basename(toks[0]) === 'cargo'`) oraz wrappery `timeout <n>`/`time`; dopisać w `tools/cargo-locked-check.test.mjs` przypadki `cargo -v build`, `timeout 600 cargo test`, `/usr/bin/cargo build` z oczekiwanym naruszeniem.
2. Niedokładność raportu Operatora (nie wymaga zmiany kodu): w `10-operator-r1.md`, sekcja BLOKADY, twierdzenie, że dispatch żądał trailera `Co-Authored-By: Claude <noreply@anthropic.com>`, nie ma pokrycia w `00-dispatch.md` (`git show d8fa59015:…/00-dispatch.md | grep -i 'co-authored|trailer|Claude-Session'` → brak trafień). Commit `da194181c` ma trailer `Co-Authored-By: Claude Haiku 5.5` i `Claude-Session`, zgodny z atrybucją systemową. Poprawić opis w raporcie.
3. Kompletność raportu K5 (nit): pełna lista 92 crate'ów o różnych wersjach między lockfile'ami istnieje tylko w scratchpadzie Operatora (`lockdiff-before.txt`), nie w raporcie w `runs/`. Raport podaje przykłady. Dopisać do raportu wersję listy albo jawnie zaznaczyć, że to przykłady.

## TESTY

- `node tools/cargo-locked-check.mjs` (R1): exit 0, naruszeń 0.
- `node tools/cargo-locked-check.mjs` (baza, skrypt skopiowany do worktree): exit 1, 5 naruszeń.
- `node --test tools/cargo-locked-check.test.mjs` (R1): 14/14 pass, exit 0.
- Mutacje testów i strażnika: opisane powyżej, wszystkie czerwienią oczekiwane przypadki.
- `actionlint` (katalog i trzy pliki): exit 0. `git diff --check`: exit 0.

## BLOKADY

- Brak blokad technicznych dla tego etapu.
- Ryzyko resztkowe (nie blokada): składnia `cargo tauri build -- --locked` potwierdzona w źródle tauri-cli 2.11.5, nie uruchomieniowo; potwierdzi ją pierwszy przebieg CI (K6, NIE WYKONANO).
- Ustalenie 1 jest w zakresie tematu i wymaga poprawki przed Final Control, ale nie czerwieni żadnego kryterium K1–K6 dla obecnego stanu repo.

## RUNDY

1/5. Werdykt: PASS-WITH-NOTES. Ustalenia 1–3 do obsługi przez Obronę/Operatora (ustalenie 1 — poprawka strażnika z testami). Bez limitu.

## NASTĘPNY KROK

Obrona (defenseNeeded=true) → poprawka ustaleń 1–3 w tym samym ID i gałęzi, następnie Final Control, potem integracja orkiestratora. Bez push, merge i PR na tym etapie.

## DEPLOY/PUSH

NIE WYKONANO.
