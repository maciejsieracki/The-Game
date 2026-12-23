# 13-final-control-r1 — R-CLAUDE-D5-CARGO-LOCK-UJEDNOLICENIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CARGO-LOCK-UJEDNOLICENIE-20261223
GOAL: src-tauri z cechą gpu3d przechodzi `cargo check` dla Windows na zapisanym lockfile'u; CI pilnuje tego na stałe; wspólne zależności bezpośrednie crate'ów linkowanych przez src-tauri mają jedną wersję we wszystkich lockfile'ach.
ZMIANY/COMMIT: Badany stan f4280b0620654d25b0b80a9bf6b51aa94b3ced07 (merge-base z bazą f27c77fe61a72da1825386e12e810f3e84d313ec potwierdzone). Zakres względem bazy = 5 plików, wszystkie na allowliście: `.github/workflows/tauri-windows-check.yml` (nowy), `src-tauri/Cargo.lock` (M, +5/-5), `tools/cargo-lock-wersje.mjs` (nowy), `tools/cargo-lock-wersje.test.mjs` (nowy), `runs/R-CLAUDE-D5-CARGO-LOCK-UJEDNOLICENIE-20261223/00-dispatch.md` (nowy). `.github/workflows/cargo-locked.yml` identyczny z bazą. Brak zmian w Cargo.toml, kodzie Rust, `gra/` i brak `[patch]`. FC nie zmieniał kodu ani nie commitował; worktree FC i katalog target usunięte.
TESTY: tabele poniżej (K1-K7 z dispatchu oraz bramki BRAMKI).
BLOKADY: brak blokad FC. Pozycje niezmierzone i ich powody: patrz sekcja „Niezmierzone”.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (Medium) po decyzji właściciela o uwadze U1 (szersze wyzwalacze K5). Push, PR i przebieg CI na gałęzi wyłącznie po osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

## Kryteria końca K1-K7 (pomiar na f4280b062)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 przyczyna dowiedziona próbą zmiany samego lockfile'a | BAZA `cargo check --locked --target x86_64-pc-windows-msvc --features gpu3d` w src-tauri: EXIT 101, `could not compile wgpu-hal (lib) due to 10 previous errors` (dx12/suballocation.rs; 9x E0277, 1x E0308, w notatce „multiple different versions of crate `windows`”). Próba: na bazie zmieniono WYŁĄCZNIE krawędź `gpu-allocator 0.28.0 -> windows 0.61.3` na `windows 0.62.2` (reszta locka bez zmian): `cargo check --locked --target x86_64-pc-windows-msvc --features gpu3d` EXIT 0, `Finished dev profile in 16.41s`. Lock bazy przywrócony z kopii. | spełnione |
| K2 naprawa wyłącznie przez Cargo.lock | `git diff --name-status f27c77fe6 HEAD`: brak zmian Cargo.toml i kodu. Diff Cargo.lock: `windows 0.61.3 -> 0.62.2` (krawędź gpu-allocator), `log 0.4.34 -> 0.4.35`, `serde_json 1.0.151 -> 1.0.154`. `grep '^\[patch'` w manifestach: pusto. gpu-allocator 0.28.0 deklaruje `windows` jako `>=0.53, <=0.62`, więc 0.62.2 mieści się w zakresie. `cargo metadata --locked` EXIT 0 dla wszystkich sześciu lockfile'ów. | spełnione (interpretacja w U3) |
| K3 `cargo check --locked` dla Windows, z gpu3d i bez, oraz natywnie Linux z gpu3d | FINAL win gpu3d: EXIT 0, `Finished dev profile [unoptimized] target(s) in 2m 07s` (user 2m14.96s). FINAL win default: EXIT 0, `Finished ... in 10.56s` (user 18.6s). FINAL linux gpu3d: EXIT 0, `Finished ... in 1m 19s` (user 2m49s). Dla porównania BAZA win default: EXIT 0, `Finished ... in 40.17s`. Cargo check nie linkuje i nie uruchamia kodu; to nie dowodzi linkowania, uruchomienia ani renderu dx12. | spełnione |
| K4 wspólne zależności bezpośrednie mają jedną wersję; tabela PRZED/PO | Guard `node tools/cargo-lock-wersje.mjs` na f4280b062: `wspolnych=4 rozjazdow=0`, EXIT 0. Zestawienie ręczne z listy zależności bezpośrednich (niepath) sześciu Cargo.toml zgadza się z guardem. Tabela PRZED (baza) -> PO (f4280b062): `log`: src-tauri 0.4.34 / i18n 0.4.35 (ROZJAZD) -> 0.4.35 / 0.4.35 (zgodnie). `serde_json`: src-tauri 1.0.151 / engine, renderer, view-model, client 1.0.154 (ROZJAZD) -> 1.0.154 we wszystkich pięciu (zgodnie). `serde`: 1.0.229 w src-tauri, engine, view-model, client (zgodnie, bez zmian). `pollster`: 0.4.0 w src-tauri i renderer, opcjonalne (zgodnie, bez zmian). `png`: deklarowana tylko w renderer (`=0.18.1`), brak wspólnej. `wgpu`: tylko renderer (`=30.0.1`), brak wspólnej. `naga`: nie jest bezpośrednią zależnością żadnego z sześciu crate'ów. Wyjątki: `EXCEPTIONS = []`. Nierozwiązywalne rozjazdy: brak. | spełnione |
| K5 workflow CI, windows-latest, `cargo check --locked` (default i gpu3d), bez bundla, triggery, permissions, concurrency, timeout, decyzja o dist | Plik `.github/workflows/tauri-windows-check.yml` istnieje. `actionlint` na nim i na `cargo-locked.yml`: EXIT 0. `runs-on: windows-latest`; kroki `cargo check --locked` i `cargo check --locked --features gpu3d` w src-tauri; brak bundla. `permissions: contents: read` (poziom workflow); `concurrency` z `cancel-in-progress`; `timeout-minutes` 60 (check) i 10 (strażnik). Triggery push/pull_request obejmują wszystkie ścieżki z K5, z superset (U1). Dist: w worktree nie istnieje `src-tauri/frontend-v2/dist`, a `cargo check` (win default, win gpu3d, linux gpu3d) przechodzi EXIT 0. Wniosek: check nie wymaga katalogu dist; nic nie dodawano. | spełnione (uwaga U1, U5) |
| K6 strażnik rozjazdu: czerwony na bazie, zielony po zmianie; wyjątki z powodem | Narzędzie `tools/cargo-lock-wersje.mjs` uruchomione na drzewie bazy: `ROZJAZD log` (0.4.34 vs 0.4.35) i `ROZJAZD serde_json` (1.0.151 vs 1.0.154), `rozjazdow=2`, EXIT 1 (czerwony). Na f4280b062: `rozjazdow=0`, EXIT 0 (zielony). `node --test tools/cargo-lock-wersje.test.mjs`: 9 z 9 pass. Wyjątki: pusta lista, bez potrzeby powodów. | spełnione |
| K7 przebieg CI na gałęzi | Wymaga pushu przez dział. FC nie pushuje. | nie mierzone w tym etapie (NIE WYKONANO) |

## Bramki (BRAMKI z dispatchu)

| Bramka | Pomiar | Wynik |
|---|---|---|
| `cargo metadata --locked` dla wszystkich lockfile'ów | src-tauri, engine, renderer, i18n, view-model, client: EXIT 0 każdy | spełnione |
| `cargo test --locked` (i18n, view-model, client, całość) | i18n: 6 passed, EXIT 0; view-model: 127 passed, EXIT 0; client: 104 passed, EXIT 0 | spełnione |
| `cargo test --locked` src-tauri (dodatkowo, bo jej lock się zmienił) | 24 passed w lib, 0 failed, EXIT 0 | spełnione |
| renderer (testy bez GPU i z lavapipe), engine (parity_suite, bridge_contract) | Nie uruchomiono. Lockfile'ów engine i renderer ten temat nie zmienił (brak zmian w `rust-port/*/Cargo.lock`), więc rozwiązanie zależności w tych crate'ach się nie zmieniło. | nie mierzone, z powodem |
| `actionlint` | `tauri-windows-check.yml` i `cargo-locked.yml`: EXIT 0 | spełnione |
| `git diff --check f27c77fe6 HEAD` | EXIT 0 | spełnione |
| Zgodność z regułą `--locked` (`tools/cargo-locked-check.mjs`) | HEAD: `workflow=7 komend-cargo=31 Cargo.lock=7 naruszeń=0`, EXIT 0. Baza: `workflow=6 komend-cargo=26 naruszeń=0`, EXIT 0. Test `cargo-locked-check.test.mjs`: 18/18 pass. | spełnione |

## Zarzuty (numer = numer zarzutu z dispatchu)

1. NAPRAW. Operator zastosował wariant (a). Potwierdzone na stanie: `cargo-locked.yml` identyczny z f27c77fe6 (`git diff --quiet` bez różnic). Strażnik to job `shared-deps-guard` w `tauri-windows-check.yml:111-123`. Wyzwalacze `tools/cargo-lock-wersje*.mjs` są w `:39` i `:67`. Zakres `:33-38` i `:61-66` obejmuje też linię `locales/**`, czyli numery są przybliżone. Odchylenie wyzwalaczy od K5 opisano w U1.
2. NAPRAW. Tezę potwierdzono na faktach repo. `png` jest deklarowana tylko w `rust-port/renderer/Cargo.toml:30` (`=0.18.1`, optional). Nie ma jej w `src-tauri/Cargo.toml`, ani w żadnym z sześciu manifestów jako wspólnej. Wiersz png w K4 nie jest rozjazdem i nie wymaga wyjątku. Zmiany w tekście `10-operator-r1.md` nie czytałem, bo katalog raportów jest poza zakresem odczytu FC. Ich zgodność z tą tezą jest do potwierdzenia przy następnym przeglądzie raportów.
3. NAPRAW. Liczby na HEAD potwierdzone: `workflow=7 komend-cargo=31 naruszeń=0`, EXIT 0. Baza: 6/26. Różnica +5 to 3 realne wywołania cargo w nowym workflow (`cargo --version`, dwa `cargo check --locked`) i 2 trafienia `\bcargo\b` w nazwach skryptów `tools/cargo-lock-wersje` w blokach `run:`. Wyjaśnienie zgodne z licznikiem. Tekst raportu: jak wyżej w zarzucie 2.

## Uwagi (nie blokują integracji)

- U1. Wyzwalacze `tauri-windows-check.yml` są szersze niż lista K5: dodatkowo `rust-port/client/**`, `rust-port/engine/data/**`, `rust-port/renderer/assets/**`, `locales/**`, `rust-port/*/Cargo.lock` i `tools/cargo-lock-wersje*.mjs`. Uzasadnienie: `include_bytes!` z `renderer/assets/badge` i `include_str!` z `locales/` potwierdzone grepem. Superset nie osłabia kontroli, ale zwiększa liczbę uruchomień drogiego runnera Windows. Wymaga zwykłej akceptacji właściciela; nie zmienia werdyktu.
- U2. Hipoteza K1 „windows 0.61.3 wymagane tylko przez gpu-allocator” jest obalona częściowo. Na bazie `cargo tree --locked --target x86_64-pc-windows-msvc --features gpu3d -i windows@0.61.3` pokazuje też tao 0.35.3, tauri-runtime-wry, webview2-com 0.38.2 i wry 0.55.1. Po naprawie 0.61.3 zostaje w locku dla stosu tauri, co jest zgodne z K2 (zależności pośrednie zostają). Przyczyna K1 jest potwierdzona dla krawędzi gpu-allocator, którą wgpu-hal łączy z windows 0.62.2.
- U3. Interpretacja K2 „bez podnoszenia wersji głównych”: zmiany to `log` 0.4.34 -> 0.4.35 i `serde_json` 1.0.151 -> 1.0.154 (bezpośrednie wspólne zależności wymagane przez K4) oraz `windows` 0.61.3 -> 0.62.2 (pośrednia zależność gpu-allocator, zmiana minor w wersji 0.x, nie wersja główna). Uznane za zgodne z K2.
- U4. Dowód K3 to cross-check `cargo check` na Linuksie, bez linkowania i bez uruchomienia. Natywny runner `windows-latest` nie został uruchomiony (K7). Nie wolno pisać „kompiluje się natywnie na Windows” bez przebiegu CI.
- U5. `tauri-windows-check.yml` ma `workflow_dispatch`, którego nie ma w liście K5. To ręczny wyzwalacz, bez wpływu na kontrolę.

## Niezmierzone (osobno, z powodem)

- K7 (przebieg CI na gałęzi): wymaga pushu przez dział; FC nie pushuje.
- Natywny Windows (link, uruchomienie, render dx12): poza zakresem `cargo check` (patrz U4).
- Testy renderer i engine: lockfile'y tych crate'ów nie zmieniły się w tym temacie (patrz bramki).
- Treść `runs/` (w tym `10-operator-r1.md`): poza zakresem odczytu FC; zarzuty 2 i 3 sprawdzone na stanie repo.

Werdykt: PASS-WITH-NOTES. defenseNeeded=false. Brak ustaleń do naprawy przed integracją; U1 wymaga akceptacji właściciela.
