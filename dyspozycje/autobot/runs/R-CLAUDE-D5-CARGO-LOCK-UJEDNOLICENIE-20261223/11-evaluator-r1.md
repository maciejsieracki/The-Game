# 11-evaluator-r1 — R-CLAUDE-D5-CARGO-LOCK-UJEDNOLICENIE-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CARGO-LOCK-UJEDNOLICENIE-20261223
GOAL: src-tauri z cechą gpu3d przechodzi `cargo check` dla Windows na zapisanym lockfile'u, CI pilnuje tego na stałe, a wspólne zależności bezpośrednie crate'ów linkowanych przez src-tauri mają jedną wersję we wszystkich lockfile'ach.
RUNDA: 1/5

## ZAKRES OCENY

- Oceniany commit: `f552dafe4` (gałąź `claude-wip/d5-lock-ujed`), rodzic `04137e8b4` (dispatch), baza z dispatchu `f27c77fe6`.
- Wykonane przeze mnie w świeżym worktree `eval-K-UJEDNOLICENIE-20261223-r1` (detach na `f552dafe4`, usunięty na końcu wraz z `.target`). Wykonano też kopię bazy `git archive f27c77fe6` (usunięta).
- Operator nie był źródłem żadnego z poniższych wyników poza porównaniem z jego raportem `10-operator-r1.md`.

## ZMIANY/COMMIT (diff względem bazy f27c77fe6, 6 plików)

| Plik | Zmiana | Allowlista dispatchu |
|---|---|---|
| src-tauri/Cargo.lock | +5/−5: gpu-allocator 0.28.0 edge windows 0.61.3→0.62.2; log 0.4.34→0.4.35; serde_json 1.0.151→1.0.154 (z checksumami) | TAK |
| .github/workflows/tauri-windows-check.yml | nowy | TAK |
| tools/cargo-lock-wersje.mjs | nowy (240 linii) | TAK |
| tools/cargo-lock-wersje.test.mjs | nowy (154 linie) | TAK |
| runs/.../00-dispatch.md | z commitu dispatchu 04137e8b4 | TAK (raporty w runs/) |
| .github/workflows/cargo-locked.yml | +8: wyzwalacz `tools/cargo-lock-wersje*.mjs` (linie 15, 23) i dwa kroki (linie 52–56) | NIE — patrz ustalenie 1 |

Brak zmian w `rust-port/*/Cargo.lock`, w kodzie Rust, w `Cargo.toml` i w `gra/`.

## TESTY (własne pomiary)

| Bramka | Wynik |
|---|---|
| BAZA `f27c77fe6`: `cargo check --locked --target x86_64-pc-windows-msvc --features gpu3d` (src-tauri) | EXIT 101, `could not compile wgpu-hal (lib) due to 10 previous errors` (E0277 ID3D12Heap, E0308), „multiple different versions of crate `windows`”. Log: `scratchpad/eval-base-win-gpu3d.log` |
| HEAD `f552dafe4`: to samo polecenie | EXIT 0, `Finished dev profile ... in 2m 13s`. Log: `scratchpad/eval-win-gpu3d.log` |
| HEAD: `cargo check --locked --target x86_64-pc-windows-msvc` (bez gpu3d) | EXIT 0, `Finished ... in 12.71s` (ponowne użycie cache po buildzie gpu3d w tym samym CARGO_TARGET_DIR). Log: `scratchpad/eval-win-default.log` |
| HEAD: `cargo check --locked --features gpu3d` (Linux) | EXIT 0, `Finished ... in 2m 18s`. Log: `scratchpad/eval-linux-gpu3d.log` |
| HEAD: `cargo metadata --locked` dla 7 lockfile'ów (src-tauri, engine, renderer, i18n, view-model, client, spike-gpu-embed) | 7/7 EXIT 0 |
| HEAD: `node tools/cargo-lock-wersje.mjs` | EXIT 0, `wspolnych=4 rozjazdow=0` (zgodnie: log, pollster, serde, serde_json) |
| BAZA (archiwum f27c77fe6 + guard z HEAD): `node tools/cargo-lock-wersje.mjs` | EXIT 1, `ROZJAZD log: src-tauri=0.4.34 i18n=0.4.35`, `ROZJAZD serde_json: src-tauri=1.0.151 engine/renderer/view-model/client=1.0.154`, `rozjazdow=2` |
| HEAD: `node --test tools/cargo-lock-wersje.test.mjs` | 9/9 pass |
| HEAD: `node --test tools/cargo-locked-check.test.mjs` | 18/18 pass |
| HEAD: `node tools/cargo-locked-check.mjs` | EXIT 0, `workflow=7 komend-cargo=31 Cargo.lock=7 naruszeń=0` |
| HEAD: `actionlint` na tauri-windows-check.yml i cargo-locked.yml | EXIT 0 |
| `git diff --check f27c77fe6 f552dafe4` | EXIT 0 |
| HEAD: `cargo tree --locked --target x86_64-pc-windows-msvc --features gpu3d -i windows@0.61.3` | dependentami są: tao 0.35.3, tauri 2.11.5, tauri-runtime 2.11.3, tauri-runtime-wry 2.11.4, webview2-com 0.38.2 (i sys), wry 0.55.1. gpu-allocator już NIE wiąże 0.61.3 |

Logi operatora (`scratchpad/lock-ujed-PRE-gpu3d.log` EXIT 101, `lock-ujed-POST-gpu3d.log` EXIT 0, `lock-ujed-src-tauri-test3.log` EXIT 0) są zgodne z moimi wynikami.

## OCENA KRYTERIÓW

- K1 — SPEŁNIONE. Błąd odtworzony na bazie (EXIT 101, 10 błędów w wgpu-hal). Przyczyna: gpu-allocator 0.28.0 wiązał `windows 0.61.3`, a wgpu-hal 30.0.2 wiąże `windows 0.62.2`. Hipoteza „tylko gpu-allocator” jest obalona w części o zależnych od 0.61.3 (tauri stack wymaga `windows ^0.61`), ale poprawka wymagana przez K1 jest na krawędzi gpu-allocator, co potwierdza zmiana samego lockfile'a (raport operatora, sekcja K1).
- K2 — SPEŁNIONE. Diff lockfile'a to wyłącznie trzy wpisy; brak zmian w Cargo.toml i [patch].
- K3 — SPEŁNIONE (zmierzone). Windows gpu3d EXIT 0, Windows default EXIT 0, Linux gpu3d EXIT 0. Granica dowodu bez zmian: `cargo check` nie linkuje, nie uruchamia aplikacji i nie dowodzi renderu dx12. Dispatch wymaga linii `Finished` i kodu wyjścia dla windows-msvc z gpu3d po naprawie — mam je w logach.
- K4 — SPEŁNIONE wg definicji „zależności bezpośrednie”. Sprawdzone w Cargo.toml: wspólne bezpośrednie to log (src-tauri, i18n), serde (src-tauri, engine, view-model, client), serde_json (src-tauri, engine, renderer, view-model, client), pollster (src-tauri opcjonalnie, renderer opcjonalnie i dev). Wszystkie mają jedną wersję. `png` jest bezpośrednia tylko w renderer (=0.18.1), `wgpu` tylko w renderer, `naga` nie jest bezpośrednia w żadnym z sześciu crate'ów, `tracing` tylko w engine. Różnice naga/wgpu-hal 30.0.2 (src-tauri) vs 30.0.1 (renderer) są pośrednie i zostawione zgodnie z dispatchem (ustalenie 2 dotyczy tylko opisu raportu).
- K5 — SPEŁNIONE z odchyleniami uzasadnionymi przez `include_str!`/`include_bytes!` (zweryfikowane: engine/src/bridge.rs `../data/*.json`, renderer `../../../assets/**`, i18n `../../../locales/**`, client/src). Uprawnienia `contents: read`, `concurrency`, `timeout-minutes: 60`, `windows-latest`, `cargo check --locked` w src-tauri bez bundla i bez npm: obecne. Wyzwalacze push i pull_request zawierają wszystkie ścieżki z dispatchu. Katalog `src-tauri/frontend-v2/dist` nie istnieje w moim worktree i check przechodzi (potwierdzone).
- K6 — SPEŁNIONE w zakresie samego skryptu i testu (czerwony na bazie, zielony na HEAD, wyjątki puste z wymaganym powodem). NIESPEŁNIONE w zakresie allowlisty: wpięcie strażnika do CI wykonano w pliku spoza allowlisty (ustalenie 1).
- K7 — NIE WYKONANO (push i przebieg CI należą do działu). Zgodnie z dispatchem.

## USTALENIA

1. `.github/workflows/cargo-locked.yml:15` i `:23` (wyzwalacz `tools/cargo-lock-wersje*.mjs`) oraz `:52–56` (kroki `node --test tools/cargo-lock-wersje.test.mjs` i `node tools/cargo-lock-wersje.mjs`) — plik spoza allowlisty dispatchu (allowlista: Cargo.lock, nowy tauri-windows-check.yml, tools/cargo-lock-wersje*.mjs i test, runs/). Raport operatora mówi „Allowlista (5 plików)”, a w listach odchyleń K5 nie wymienia cargo-locked.yml, więc zmiana nie jest zgłoszona jako odchylenie. Wada w zakresie tematu, bo dispatch wymaga, by zakres diffu był równy allowlistę. Oczekiwana poprawka (wybierz jedną): (a) przywrócić `cargo-locked.yml` do wersji z bazy (`git show f27c77fe6:.github/workflows/cargo-locked.yml`) i przenieść strażnika do nowego `tauri-windows-check.yml` jako osobny job na `ubuntu-latest` (checkout, `node --test tools/cargo-lock-wersje.test.mjs`, `node tools/cargo-lock-wersje.mjs`, uprawnienia `contents: read`, timeout), a do jego `on.push.paths` i `on.pull_request.paths` dopisać `tools/cargo-lock-wersje*.mjs`; albo (b) jeśli właściciel chce zmiany w cargo-locked.yml, rozszerzyć allowlistę w dispatchu i w raporcie wpisać to jako odchylenie. Bez jednej z tych dwóch decyzji temat nie przechodzi.
2. `10-operator-r1.md`, sekcja K4, wiersz `png` i zdanie „jeden rozjazd bezpośredni nie do usunięcia (png)”: w Cargo.toml png jest bezpośrednia tylko w `rust-port/renderer/Cargo.toml:30`. src-tauri ma png wyłącznie przez zależności pośrednie (0.17.16 i 0.18.1), więc nie jest to rozjazd bezpośredni. Poprawka: w raporcie napisać, że png nie jest wspólną zależnością bezpośrednią i nie wymaga wyjątku; zdanie o „nie do usunięcia” usunąć.
3. `10-operator-r1.md`, sekcja „Zgodność z regułą --locked”: raport podaje `workflow=6 komend-cargo=28`. Na HEAD `node tools/cargo-locked-check.mjs` zwraca `workflow=7 komend-cargo=31 naruszeń=0` (nowy workflow tauri-windows-check.yml został doliczony). Poprawka: zaktualizować liczby w raporcie na wynik z HEAD.

Obserwacje bez statusu wady (nie wymagają poprawki w tym temacie):
- Bramka `cargo test --locked` dla i18n, view-model i client nie została wykonana. Operator uzasadnił to tym, że ich lockfile'y się nie zmieniły, a dispatch uzależnia tę bramkę od zmiany wersji w lockfile'u danego crate'a. Przyjmuję to jako dopuszczalne, ale to odczytanie dispatchu, a nie jego wprost brzmiące słowa.
- src-tauri `cargo test --locked` (Linux, 24 passed) pochodzi z logu operatora; nie powtarzałem go.
- Po poprawce dispatchu (ustalenie 1 w wariancie a) warto ponownie uruchomić `node tools/cargo-locked-check.mjs` i `actionlint`.

## BLOKADY

- Ustalenie 1 (allowlista) blokuje PASS.
- K7 — push i przebieg CI przez dział.
- Granica dowodu: `cargo check` nie dowodzi linkowania, uruchomienia ani renderu dx12.

## RUNDY

1/5. Wynik FAIL za zakres (ustalenie 1). Ustalenia 2 i 3 to poprawki raportu. Po poprawkach: operator r2 (ten sam ID, ta sama gałąź), potem Evaluator r2.

## NASTĘPNY KROK

Operator r2 w tym samym temacie: usunąć odchylenie od allowlisty (ustalenie 1, wariant a albo b), poprawić raport (ustalenia 2–3), zrobić commit tylko na `claude-wip/d5-lock-ujed`. Następnie Evaluator r2 na nowym commicie (cargo check windows gpu3d i default oraz strażnik ponownie).

DEPLOY/PUSH: NIE WYKONANO
