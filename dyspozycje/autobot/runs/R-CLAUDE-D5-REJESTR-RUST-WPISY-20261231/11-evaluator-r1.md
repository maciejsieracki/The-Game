STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REJESTR-RUST-WPISY-20261231
GOAL: Poz. 149: dopisać do dyspozycje/rust-port/REJESTR-RUST.md wpisy MSRV renderera oraz wyłączenia 3D na macOS, z weryfikowalnymi odniesieniami (plik:linia lub SHA), bez zmian istniejących wpisów, git diff --check czysty.
ZMIANY/COMMIT: ocenia commit 5769fbe306fe36663a8683fb8e1138f0ae72b772 (gałąź claude-wip/d5-rejestr-rust), baza a8c7b35ab4. Diff: 1 plik, dyspozycje/rust-port/REJESTR-RUST.md, 4283 insertions, 0 deletions, status A (nowy plik względem bazy). Allowlista (plik + katalog runu) zachowana. Plik nie istnieje ani w bazie a8c7b35ab4, ani w FETCH_HEAD (origin/rust-port-wip/civ3-claude-20261220). Treść 4269 linii pochodzi z origin/claude/rust-sivvrn @ 92945f2e22 (zgodnie z opisem commita); dopisane 14 linii to dwa nowe wpisy na końcu. Nie zmieniano gra/. Nie commitowano, nie pushowano.
TESTY:
- git diff --check 5769fbe^ 5769fbe: OK (K3).
- Świeży worktree /tmp/claude-0/s/978716030049/scratchpad/eval-ESTR-RUST-WPISY-20261231-r1 @ 5769fbe (usuwany po ocenie). Cytowane linie zweryfikowane:
  - src-tauri/Cargo.toml:21 = `gpu3d = [...]`; `default = ["gpu3d"]` jest w linii 21 TYLKO na gałęzi origin/rust-port-wip/claude-d5-partia2-fc, a w tym commicie `default = []` (linia 18). Patrz ustalenie 1.
  - src-tauri/src/gpu3d/mod.rs:749-752, :312, :950 w tym commicie: brak `supported(macos)`, brak `not offered on macOS`, brak testu `the_3d_view_is_not_offered_on_macos`. Te linie istnieją dopiero w f2684057bc (merge P4; 749-751 `supported`, 312 `#[cfg(not(target_os = "macos"))]`, 950 test). Potwierdzone: f2684057bc NIE jest przodkiem origin/rust-port-wip/civ3-claude-20261220 (zgodne z wpisem), a 050919b90a (FC r1 P4, 13-final-control-r1.md) istnieje na claude-d5-partia2-fc.
  - .github/workflows/rust-renderer.yml (tip 7e42c0460c, SHA zgodne z wpisem, jest przodkiem civ3): job `msrv:` w linii 162, komenda `cargo test --locked --all-targets --features gpu --no-run` w linii 191. Zgodne.
  - SHA 40c687be58, 7e42c0460c, 9d9b58aab, f2684057bc, 050919b90a istnieją (git cat-file -t = commit).
- Nie zweryfikowano ponownie pomiarów CI (119/7/0 z 126 przebiegów, 588-1078 s) ani pomiaru lokalnego 2m38s/128 binarek (brak gh/CI w tej rundzie, brak bramki cargo w tym temacie: nie zmieniono kodu). Oceniono tylko zgodność zapisu z wpisem źródłowym.
- Porównanie z wpisem źródłowym wpis-REJESTR-RUST.md (run R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230 na a8c7b35ab4): wpis MSRV skrócony (usunięto punkt „Strażnik: tools/msrv-spojnosc.test.mjs” i wzmiankę „gh api”); ustalenia liczbowe zgodne. Skrócenie nie łamie K1, ale nie jest opisane w commicie.
BLOKADY: brak blokad środowiskowych. Ustalenia 1-2 blokują PASS.
RUNDY: 1/10
NASTĘPNY KROK: Operator (ta sama gałąź, to samo ID) poprawia ustalenia 1-3; po poprawce Evaluator r2 ponownie mierzy K1-K3 w nowym worktree.
DEPLOY/PUSH: NIE WYKONANO

ZNALEZIONE USTALENIA
1. dyspozycje/rust-port/REJESTR-RUST.md:4281 (wpis „R-CLAUDE-P4-3D-DOMYSLNIE-20261231”, K1). Wszystkie odniesienia kodu (src-tauri/Cargo.toml:21 `default = ["gpu3d"]`, src-tauri/src/gpu3d/mod.rs:749–752, :312, :950) są poprawne tylko dla SHA f2684057bc (merge P4), którego nie ma w gałęzi rejestru ani w tym commicie. Wpis nie podaje SHA, więc czytelnik na civ3/claude-wip zobaczy inną treść pod tymi numerami linii (w tym commicie w mod.rs:749 nie ma żadnej obsługi macOS). Poprawka: w tekście wpisu dodać SHA f2684057bc (i ewentualnie 9d9b58aab dla kodu), np. „src-tauri/src/gpu3d/mod.rs:749–752 @ f2684057bc”, oraz dla Cargo.toml:21 wskazać `default = ["gpu3d"]` @ f2684057bc. Bez tego K1 („plik:linia lub SHA”) nie jest spełnione dla tego wpisu.
2. dyspozycje/rust-port/REJESTR-RUST.md (cały plik, K2 i zakres diffu). Diff względem bazy dispatchu (a8c7b35ab4) to dodanie nowego pliku (4283 insertions, status A), a nie dopisanie do istniejącego. Dispatch zakłada „tylko dopisanie, bez zmian istniejących wpisów”, a baza tego pliku nie ma. Commit wprowadza 4269 linii cudzej gałęzi (origin/claude/rust-sivvrn @ 92945f2e22). Wada w zakresie tematu: rejestr na gałęzi civ3 zaczyna od innego stanu niż reszta gałęzi. Poprawka: (a) albo oprzeć commit na gałęzi, która już zawiera REJESTR-RUST.md (i wtedy diff powinien mieć tylko 14 dopisanych linii), albo (b) jawnie opisać w commicie i raporcie Operatora, że plik jest kopią z 92945f2e22 z dopisanymi 14 liniami, oraz zaktualizować K2 w dispatchu/raporcie. Decyzja, która wariant, należy do orkiestratora; Evaluator nie rozstrzyga jej sam.
3. dyspozycje/rust-port/REJESTR-RUST.md:4273-4279 (wpis „2026-12-30 — D5 CI-MSRV…”, opis zmian względem źródła). Wpis został skrócony względem wpis-REJESTR-RUST.md (usunięto punkt „Strażnik: tools/msrv-spojnosc.test.mjs” i odniesienie do gh api). Poprawka: albo przywrócić punkt strażnika (bo to fakt o testach w repo, którego nie ma w tym commicie), albo odnotować skrót w raporcie Operatora. Nie wpływa na K1, jest to niespójność z plikiem źródłowym.

UWAGI NIEBLOKUJĄCE
- Wpis MSRV ma w pierwszym akapicie frazę „(SHA: 40c687be58 — commit zmiany workflow; przy integracji zastąpić SHA końcowego commita)”. Ta zależność od późniejszego SHA jest poprawnie oznaczona; przy integracji trzeba ją zamknąć.
- Pomiary CI i czasy nie były ponownie mierzone w tej rundzie (poza zakresem kodu tego tematu).
