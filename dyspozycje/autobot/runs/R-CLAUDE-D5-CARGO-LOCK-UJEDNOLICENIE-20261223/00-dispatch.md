# 00-dispatch — R-CLAUDE-D5-CARGO-LOCK-UJEDNOLICENIE-20261223

TEMAT: R-CLAUDE-D5-CARGO-LOCK-UJEDNOLICENIE-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: f27c77fe61a72da1825386e12e810f3e84d313ec
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-lock-ujed, gałąź claude-wip/d5-lock-ujed

## WYZWALACZ
Rejestr D5 poz. 32 (PILNE). Raport poz. 14 (gałąź rust-port-wip/claude-d5-ci-windows-odczyt-fc, runs/R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223/RAPORT.md, K4c): `cargo check --locked --target x86_64-pc-windows-msvc --features gpu3d` w src-tauri kończy się EXIT 101, 10 błędów w wgpu-hal (dx12). Hipoteza niepotwierdzona: w src-tauri/Cargo.lock gpu-allocator 0.28.0 jest związany z windows 0.61.3, a wgpu-hal 30.0.2 z windows 0.62.2; rust-port/renderer/Cargo.lock ma tylko windows 0.62.2. Raport poz. 18 (runs/R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223/, lockdiff-before.txt) opisuje też rozjazdy wersji między lockfile'ami.

## NAJPIERW — stan PRZED
1. Odtwórz błąd na BAZIE dokładnie tą komendą (sposób przygotowania targetu i ewentualnych narzędzi jak w raporcie poz. 14, K4b), z logiem i kodem wyjścia. Zrób też wariant bez gpu3d.
2. Potwierdź albo obal hipotezę: `cargo tree --locked --target x86_64-pc-windows-msvc --features gpu3d -i windows@0.61.3` (kto jej wymaga: tylko gpu-allocator, czy także tauri/tao/wry/webview2) oraz zakres wersji `windows` w Cargo.toml gpu-allocator 0.28.0.

## GOAL
src-tauri z cechą gpu3d przechodzi `cargo check` dla Windows na zapisanym lockfile'u, CI pilnuje tego na stałe, a wspólne zależności bezpośrednie crate'ów linkowanych przez src-tauri mają te same wersje we wszystkich lockfile'ach.

## KRYTERIA KOŃCA (binarne)
- K1: przyczyna błędu dowiedziona (próba ze zmianą samego lockfile'a), nie tylko prawdopodobna.
- K2: naprawa wyłącznie przez Cargo.lock (precyzyjne `cargo update -p … --precise …` lub równoważna minimalna edycja). Bez zmian Cargo.toml, bez podnoszenia wersji głównych i bez [patch]. Jeśli bez tego się nie da: STOP i DECISION_REQUIRED z wariantami A, B, C.
- K3: po naprawie `cargo check --locked --target x86_64-pc-windows-msvc` w src-tauri EXIT 0 z cechą gpu3d i bez niej; także natywnie na Linuksie z gpu3d EXIT 0.
- K4: wspólne zależności bezpośrednie src-tauri, engine, renderer, i18n, view-model i client (serde_json, serde, log, png, wgpu/naga i inne wykryte) mają jedną wersję w tych lockfile'ach; tabela PRZED/PO. Wybieraj wersję już obecną w jednym z lockfile'ów. Różnice, których nie da się usunąć (dwie wersje wymagane przez różne zależności), wypisz z powodem. Zależności pośrednie poza przyczyną K1 zostaw.
- K5: kontrola w CI: nowy workflow .github/workflows/tauri-windows-check.yml, windows-latest, `cargo check --locked --features gpu3d` w src-tauri (tylko check, bez bundla), wyzwalacze push i pull_request na src-tauri/src/**, src-tauri/Cargo.toml, src-tauri/Cargo.lock, src-tauri/build.rs, src-tauri/tauri.conf.json, src-tauri/capabilities/**, rust-port/{engine,renderer,view-model,i18n}/src/**, ich Cargo.toml i sam workflow; permissions contents: read, concurrency, timeout. Rozstrzygnij, czy check wymaga katalogu dist frontendu, i zapewnij go minimalnie.
- K6: strażnik rozjazdu wersji: rozszerz tools/cargo-locked-check.mjs albo dodaj osobny skrypt z testem; czerwony na BAZIE, zielony po zmianie; wyjątki jawne z powodem.
- K7: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz pisania „kompiluje się na Windows” bez wklejonej linii `Finished` i kodu wyjścia dla targetu windows-msvc z gpu3d po naprawie. `cargo check` nie linkuje: napisz wprost, czego nie dowodzi (linkowanie, uruchomienie, render dx12).

## ALLOWLISTA
Cargo.lock: src-tauri, rust-port/{engine,renderer,i18n,view-model,client}; .github/workflows/tauri-windows-check.yml (nowy); tools/cargo-locked-check.mjs i .test.mjs albo nowy tools/cargo-lock-wersje.mjs i .test.mjs; raporty w runs/<ID>/. Bez zmian w kodzie Rust i Cargo.toml.

## BRAMKI
`cargo metadata --locked` dla wszystkich lockfile'ów, K3, `cargo test --locked` dla crate'ów, których lockfile zmienił wersję zależności: i18n, view-model i client w całości; renderer: testy bez GPU i z gpu na lavapipe (`--test-threads=1`); engine: parity_suite i bridge_contract, pełny zestaw silnika wykona CI. actionlint, git diff --check. Niezależne rzeczy uruchamiaj równolegle, ale nie więcej niż 2 kompilacje naraz.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
