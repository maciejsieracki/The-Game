STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REJESTR-RUST-WPISY-20261231
GOAL: Poz. 149: wpisy do dyspozycje/rust-port/REJESTR-RUST.md dla MSRV renderera oraz wyłączenia 3D na macOS, z weryfikowalnymi odniesieniami (plik:linia lub SHA), bez zmian istniejących wpisów, git diff --check czysty.
ZMIANY/COMMIT: nowy commit fad1eccbdc183cb924d54dda5c913ef52f8c1e5a na gałęzi claude-wip/d5-rejestr-rust (nad 5769fbe306). Allowlista zachowana: tylko dyspozycje/rust-port/REJESTR-RUST.md (3 linie dodane, 3 zmienione, wszystkie w dwóch wpisach z 5769fbe; 0 linii istniejących względem bazy origin/claude/rust-sivvrn @ 92945f2e22). Dodano dopiero git add konkretnego pliku. Nie dotykano gra/, src-tauri/, kodu Rust, WERSJE.md. Pliki raportów runu 10/11 pozostają untracked, nie są w commicie.

ODPOWIEDZI NA ZARZUTY EVALUATORA (runda 1):

1. PRZYJMUJĘ — odniesienia 3D w wpisie R-CLAUDE-P4-3D-DOMYSLNIE-20261231 (REJESTR-RUST.md:4281) naprawione: każde odniesienie kodu ma teraz SHA f2684057bc (`src-tauri/Cargo.toml:21 @ f2684057bc`, `mod.rs:749–752 @ f2684057bc`, `mod.rs:312 @ f2684057bc`, `mod.rs:950 @ f2684057bc`) oraz zdanie wyjaśniające, że są to numery z drzewa scalenia P4.
   Dowód, że w 5769fbe numery wskazują inny kod:
   - `git show 5769fbe:src-tauri/Cargo.toml | sed -n 18p` → `default = []` (w f2684057bc linia 21 to `default = ["gpu3d"]`).
   - `git show 5769fbe:src-tauri/src/gpu3d/mod.rs` linie 749–752 → `);` / `let window = window_for(...)` / `let instance = make_instance(...)` / `let (tx, rx) = mpsc::channel();` (nie ma `supported(macos)`).
   - w f2684057bc: Cargo.toml:21 = `default = ["gpu3d"]`; mod.rs:312 = `#[cfg(not(target_os = "macos"))]`; mod.rs:749–752 = `fn supported(macos: bool)` z błędem „the 3D window is not offered on macOS”; mod.rs:950 = `fn the_3d_view_is_not_offered_on_macos`.
   - f2684057bc jest w origin/rust-port-wip/claude-d5-partia2-fc (`git merge-base --is-ancestor` = tak), nie jest przodkiem HEAD (nie ma w origin/rust-port-wip/civ3-claude-20261220).

2. PRZYJMUJĘ — fakt trafny: REJESTR-RUST.md nie istnieje w bazie 7b50640f55 (FETCH_HEAD civ3) ani w a8c7b35ab4; diff względem a8c7b35ab4 to dodanie pliku (+4283). Wybrano wariant (b) z zarzutu: plik jest kopią origin/claude/rust-sivvrn @ 92945f2e22 z dopisanymi dwoma sekcjami; opisano to w komunikacie commita 5769fbe i w raporcie Operatora 10-operator-r1.md. Dla K2 doprecyzowanie: „tylko dopisanie” oznacza dopisanie względem 92945f2e22 (sprawdzone: `diff` tego pliku z wersją sivvrn → 0 linii usuniętych, 14 dopisanych). Dla zawartości względem bazy dispatchu (a8c7b35ab4) K2 jest niespełnialne, bo pliku tam nie ma. Wybór wariantu (a) (oparcie na gałęzi zawierającej plik) pozostaje decyzją orkiestratora; ta runda go nie realizuje.
   Dowód: `git diff --check` czysty (`git diff --check 5769fbe HEAD` → exit 0); diff względem 92945f2e22: 0 linii `<`.

3. PRZYJMUJĘ — wpis 2026-12-30 (REJESTR-RUST.md:4273–4274) przywrócony do pełnej treści źródła wpis-REJESTR-RUST.md (run R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230, plik obecny w worktree i w commicie, linie 6 i 9):
   - punkt „**Strażnik:** `tools/msrv-spojnosc.test.mjs` … czerwieni, gdy ktoś usunie kompilację testów na 1.88 albo przywróci uruchamianie testów lub Mesa w tym jobie” (poprzednio skrócony do samej nazwy testu);
   - „Historia CI (gh api, odczyt 2026-12-30)” oraz pełne zdanie „wszystkie 79 czerwonych przebiegów poprzednika 1.87 miały przyczynę wykrywaną przez kompilację 1.88 albo przez job linux 1.100.1”.
   Dowód: `grep -n 'Strażnik\|gh api' REJESTR-RUST.md` w zakresie wpisu pokazuje oba fragmenty; źródło w wpis-REJESTR-RUST.md linie 6 i 9.
   Uwaga: plik tools/msrv-spojnosc.test.mjs nie istnieje w tym commicie; wpis opisuje go jako strażnika w repo (to odnotowano; nie dodawano pliku testu, bo poza allowlistą).

BLOKADY: brak blokad wykonania. Otwarte w tej rundzie: (a) wybór wariantu K2 (a)/(b) należy do orkiestratora; (b) SHA 40c687be58 w wpisie MSRV do zamiany przy integracji (wpis sam to mówi); (c) kompilacja domyślna na macOS NIE_ZMIERZONO (bez zmian w tym temacie).

TESTY:
- `git diff --check 5769fbe HEAD` → exit 0 (K3).
- Weryfikacja cytowań: patrz punkt 1 (komendy `git show f2684057bc:...` i `git show 5769fbe:...`).
- Pomiar K2: `diff` pliku z origin/claude/rust-sivvrn @ 92945f2e22 → 0 linii `<`, 14 linii `>` (sekcje z 5769fbe; zmiany z fad1eccbdc są w tych sekcjach).
- Bramki cargo/npm: nie uruchamiano (zmiana wyłącznie dokumentacyjna, bez kodu i bez gra/). Katalog CARGO_TARGET_DIR nie został utworzony, więc nie było czego usuwać. Frontend node_modules: nie instalowano.
- Nie uruchamiano natywnej aplikacji Tauri.

RUNDY: 1/10 (obrona r1; ponowna ocena Evaluator r2 wymagana dla K1–K3)

NASTĘPNY KROK: Evaluator r2 w nowym worktree na fad1eccbdc: ponowna weryfikacja K1 (SHA przy odniesieniach 3D i MSRV), K2 względem 92945f2e22, K3 (git diff --check); potem Final Control. Orkiestrator decyduje o wariancie K2 (a)/(b).

UWAGA O STOPCE COMMITA: dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano obowiązującą instrukcję atrybucji sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`), zgodnie z poprzednim commitem 5769fbe; drugi wiersz `Claude-Session:` jak w dispatchu. Orkiestrator może to zweryfikować.

DEPLOY/PUSH: NIE WYKONANO (bez push, merge, PR; worktree tematu nie usunięto).
