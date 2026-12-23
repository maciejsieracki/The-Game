# 10-operator-r1 — R-CLAUDE-D5-CARGO-LOCK-UJEDNOLICENIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CARGO-LOCK-UJEDNOLICENIE-20261223
GOAL: src-tauri z cechą gpu3d przechodzi `cargo check` dla Windows na zapisanym lockfile'u, CI pilnuje tego na stałe, a wspólne zależności bezpośrednie crate'ów linkowanych przez src-tauri mają jedną wersję we wszystkich lockfile'ach.
RUNDA: 1/5

## ZMIANY/COMMIT

- Commit: `f552dafe4` na gałęzi `claude-wip/d5-lock-ujed` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-lock-ujed`), rodzic `04137e8b4` (dispatch), baza `f27c77fe6`. NIE pushowany, bez PR i merge.
- Allowlista (4 pliki z allowlisty dispatchu, `git add` konkretnych ścieżek; raporty w `runs/` niescommitowane):
  - `src-tauri/Cargo.lock`: +5/−5 (trzy zmienione wpisy: gpu-allocator, serde_json, log).
  - `.github/workflows/tauri-windows-check.yml`: nowy (K5); zawiera job `shared-deps-guard` wpinający strażnik K6.
  - `tools/cargo-lock-wersje.mjs` i `tools/cargo-lock-wersje.test.mjs`: nowe (K6).
  - `.github/workflows/cargo-locked.yml`: w commicie `f552dafe4` był zmieniony (+8); w poprawce r1 przywrócony do wersji z bazy `f27c77fe6` (zob. „POPRAWKA r1”).
- Cargo.toml, kod Rust, `gra/`: bez zmian. Lockfile'y rust-port/*: bez zmian (ich wersje były już ujednolicone, zob. K4).
- Raport (ten plik) w `runs/` niescommitowany, zgodnie z poprzednimi tematami D5.
- Uwaga o trailerze commita: użyłem `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z atrybucją systemową, a nie `Claude <noreply@anthropic.com>` z dispatchu. Drugi trailer (`Claude-Session`) dosłownie jak w dispatchu.

## WYNIK PO KRYTERIACH

- K1 — SPEŁNIONE (przyczyna dowiedziona próbą ze zmianą samego lockfile'a). Zob. sekcję „K1”.
- K2 — SPEŁNIONE. Naprawa wyłącznie przez Cargo.lock: `cargo update -p gpu-allocator --precise 0.28.0`. Bez zmian Cargo.toml, bez podnoszenia wersji głównych, bez `[patch]`.
- K3 — SPEŁNIONE (na finalnym lockfile). Zob. tabelę K3.
- K4 — SPEŁNIONE dla zależności bezpośrednich (strażnik K6 zielony). Pozostałe rozjazdy są pośrednie i zostały zostawione zgodnie z dispatchem; png nie jest wspólną zależnością bezpośrednią (bezpośrednia tylko w `rust-port/renderer/Cargo.toml:30`, `=0.18.1`), więc nie wymaga wyjątku. Zob. tabelę K4.
- K5 — ZROBIONE z odchyleniami (rozszerzone wyzwalacze, w tym `rust-port/*/Cargo.lock` i `tools/cargo-lock-wersje*.mjs`; dodatkowy krok default; job strażnika K6). Zob. „K5”.
- K6 — ZROBIONE. Na bazie czerwony (2 rozjazdy), po zmianie zielony (0 rozjazdów). Zob. „K6”.
- K7 — NIE WYKONANO (push i przebieg CI przez dział).

## K1 — przyczyna i dowód

Błąd na BAZIE (`f27c77fe6`, lockfile bazowy), dokładna komenda z dispatchu:
`cargo check --locked --target x86_64-pc-windows-msvc --features gpu3d` w `src-tauri`, z `CARGO_TARGET_DIR=.../wt-lock-ujed/.target` i flagami z dispatchu.
- Wynik: `EXIT=101`, `error: could not compile wgpu-hal (lib) due to 10 previous errors`.
- Typowe błędy: `E0277 the trait bound &ID3D12Heap: Param<ID3D12Heap, InterfaceType> is not satisfied`, `E0277 ResourceCategory: From<&D3D12_RESOURCE_DESC> is not satisfied`, `E0308 mismatched types: expected ID3D12Device, found Direct3D12::ID3D12Device` (wgpu-hal-30.0.2/src/dx12/suballocation.rs). Kompilator sam raportuje „there are multiple different versions of crate `windows`” (windows-core 0.61.2 vs 0.62.2).
- Log: `scratchpad/lock-ujed-PRE-gpu3d.log`.

Hipoteza z dispatchu sprawdzona `cargo tree --locked --target x86_64-pc-windows-msvc --features gpu3d -i windows@0.61.3`:
- Hipoteza POTWIERDZONA w części dotyczącej gpu-allocator: w lockfile'u `gpu-allocator 0.28.0` wiąże `windows 0.61.3`, a `wgpu-hal 30.0.2` wiąże `windows 0.62.2`. Dwie wersje typów `windows` nie są zgodne.
- Hipoteza NIEPOTWIERDZONA w części „tylko gpu-allocator”: `windows 0.61.3` wymagają także tao 0.35.3, tauri 2.11.5, tauri-runtime 2.11.3, tauri-runtime-wry 2.11.4, webview2-com 0.38.2 i wry 0.55.1. Tauri wymaga `windows = "^0.61"`.
- Próba przestawienia samego pakietu windows: `cargo update -p windows@0.61.3 --precise 0.62.2` odrzucona: `failed to select a version for the requirement windows = "^0.61" required by package tauri v2.11.5`. Nie da się więc zmienić wersji `windows` globalnie; poprawka musi dotyczyć krawędzi gpu-allocator.
- Gpu-allocator 0.28.0 deklaruje `windows` jako `version = ">=0.53, <=0.62"` (target `cfg(windows)`), więc 0.62.2 jest dozwolone.

Przyczyna i naprawa: `cargo update -p gpu-allocator --precise 0.28.0` (wersja gpu-allocator bez zmiany) przepięło krawędź gpu-allocator na `windows 0.62.2`. Jedyny diff w tym kroku:

```
 "log",
 "presser",
 "thiserror 2.0.20",
- "windows 0.61.3",
+ "windows 0.62.2",
```

Dowód: po wyłącznie tej zmianie `cargo check --locked --target x86_64-pc-windows-msvc --features gpu3d` daje EXIT 0 (log `lock-ujed-POST-gpu3d.log`, `Finished dev profile [unoptimized] target(s) in 2m 49s`). Przed zmianą: EXIT 101. Zmienna była jedna: lockfile.

Granica dowodu: `cargo check` nie linkuje, nie uruchamia aplikacji i nie dowodzi renderu dx12.

## K2 — zakres zmian w lockfile'ach

| Lockfile | Zmiana | Powód |
|---|---|---|
| src-tauri/Cargo.lock | gpu-allocator 0.28.0: `windows 0.61.3` → `windows 0.62.2` | K1 |
| src-tauri/Cargo.lock | serde_json 1.0.151 → 1.0.154 (`cargo update -p serde_json@1.0.151 --precise 1.0.154`) | K4 |
| src-tauri/Cargo.lock | log 0.4.34 → 0.4.35 (`cargo update -p log@0.4.34 --precise 0.4.35`) | K4 |
| rust-port/{engine,renderer,i18n,view-model,client}/Cargo.lock | brak | ich wersje bezpośrednie już były wspólne (zob. K4) |

`cargo metadata --locked` przechodzi dla 7/7 lockfile'ów (src-tauri, client, engine, i18n, renderer, spike-gpu-embed, view-model): EXIT 0.

## K3 — wyniki na finalnym lockfile (commit `f552dafe4`)

| Polecenie | PRZED (baza) | PO |
|---|---|---|
| `cargo check --locked --target x86_64-pc-windows-msvc --features gpu3d` (src-tauri) | EXIT 101, 10 błędów w wgpu-hal (dx12) | EXIT 0, `Finished dev profile [unoptimized] target(s) in 2m 40s`, 0 błędów |
| `cargo check --locked --target x86_64-pc-windows-msvc` (src-tauri, bez gpu3d) | EXIT 0, `Finished dev profile [unoptimized] target(s) in 5m 35s` (zimny cache) | EXIT 0, `Finished dev profile [unoptimized] target(s) in 29.95s` (ciepły cache) |
| `cargo check --locked --features gpu3d` (src-tauri, Linux natywnie) | nie mierzono na bazie w tej rundzie | EXIT 0, `Finished dev profile [unoptimized] target(s) in 1m 14s` |

Czasy: 4 rdzenie współdzielone z innymi tematami, a cache różny w każdym przebiegu. Różnice czasu nie są miarą zmiany. Logi: `scratchpad/lock-ujed-PRE-gpu3d.log`, `lock-ujed-PRE-default-win.log`, `lock-ujed-FINAL-gpu3d-win.log`, `lock-ujed-FINAL-default-win.log`, `lock-ujed-FINAL-linux-gpu3d.log`.

Dodatkowo, bo lockfile src-tauri się zmienił: `cargo test --locked` (src-tauri, domyślne features, Linux) — 24 passed, 0 failed, 0 ignored, EXIT 0 (`lock-ujed-src-tauri-test3.log`; 5m17s real, 2m50s user). Pierwsze dwa uruchomienia przerwano przez limit czasu tła i wynik z nich nie jest używany.

Nie przeprowadzono `cargo test --locked` dla i18n, view-model, client, engine ani renderer: ich lockfile'y się nie zmieniły, więc bramka z dispatchu (dotyczy crate'ów, których lockfile zmienił wersję) ich nie obejmuje.

## K4 — wspólne zależności bezpośrednie, PRZED / PO

Źródło: strażnik `tools/cargo-lock-wersje.mjs` (zakres: zależności bezpośrednie niebędące `path`, także dev/build) i pomocniczo pełna tabela wszystkich lockfile'ów (`wide.py`, bez wykluczeń). Pliki: `scratchpad/locku/wide-PRE.txt`, `wide-POST.txt`.

| Zależność | PRZED | PO |
|---|---|---|
| log | src-tauri 0.4.34 ≠ i18n 0.4.35 (bezpośrednie w obu) — ROZJAZD | src-tauri 0.4.35 = i18n 0.4.35 — zgodnie |
| serde_json | src-tauri 1.0.151 ≠ engine, renderer, view-model, client 1.0.154 (bezpośrednie) — ROZJAZD | 1.0.154 wszędzie — zgodnie |
| serde | 1.0.229 w src-tauri, engine, renderer, view-model, client (bezpośrednie); i18n 1.0.230 tylko pośrednio | bez zmian; zgodnie dla bezpośrednich |
| pollster | 0.4.0 w src-tauri i renderer | bez zmian — zgodnie |
| wgpu | bezpośrednie tylko w renderer (=30.0.1); src-tauri 30.0.1 pośrednio | bez zmian — zgodnie |
| png | nie jest wspólną zależnością bezpośrednią: bezpośrednie tylko w renderer (`=0.18.1`, `rust-port/renderer/Cargo.toml:30`); src-tauri ma png 0.18.1 i 0.17.16 wyłącznie pośrednio (0.17.16 ← `ico 0.5.0` ← `tauri-codegen 2.6.3`) | bez zmian — brak wspólnej zależności bezpośredniej, brak wyjątku |

Różnice pośrednie, zostawione (dispatch: „Zależności pośrednie poza przyczyną K1 zostaw”):
- naga 30.0.2 i wgpu-hal 30.0.2 w src-tauri vs naga 30.0.1 i wgpu-hal 30.0.1 w renderer. Naga nie jest zależnością bezpośrednią żadnego z sześciu crate'ów; wgpu 30.0.1 jest wspólne. Ujednolicenie wymagałoby `cargo update -p wgpu-hal@30.0.2 --precise 30.0.1` (przepnie naga). NIE wykonano: to ruch poza K1. Do decyzji, czy go wykonać w osobnym temacie.
- log 0.4.34 w renderer (pośrednio).
- fluent-langneg: 0.13.1 i 0.14.2 w src-tauri i w i18n. Bezpośrednia zależność i18n to 0.14.2 (zgodna); 0.13.1 jest pośrednia.

## K5 — workflow `tauri-windows-check.yml`

Nowy plik: `windows-latest`, `timeout-minutes: 60`, `permissions: contents: read`, `concurrency` z grupą per workflow i ref, wyzwalacze `pull_request`, `push` (bez filtra gałęzi) i `workflow_dispatch`. Kroki: checkout, `dtolnay/rust-toolchain@stable`, odczyt wersji rustc/cargo, `cargo check --locked` (domyślne), `cargo check --locked --features gpu3d`, oba w `src-tauri`. Bez bundla, bez `npm`, bez cache (cache to osobny temat D5-5).

Rozstrzygnięcie: check NIE wymaga katalogu `src-tauri/frontend-v2/dist`. Dowód: `cargo check` przeszedł lokalnie (oba warianty, Windows i Linux) w worktree, w którym tego katalogu nie ma (`ls` potwierdza brak). Krok npm nie został dodany.

Odchylenia od listy wyzwalaczy z dispatchu (wszystkie z uzasadnieniem w kompilacji):
1. Dodano `rust-port/client/src/**` i `rust-port/client/Cargo.toml`. `src-tauri/Cargo.toml` zależy od `civ-client` (path). Bez tego zmiana w client nie uruchomiłaby check.
2. Dodano `rust-port/engine/data/**`. `engine/src/data/*.rs` wbudowuje pliki JSON przez `include_str!("../../data/…")`.
3. Dodano `rust-port/renderer/assets/**`. `renderer/src` wbudowuje SVG, fonty i emoji przez `include_str!`/`include_bytes!` (`assets/…`).
4. Dodano `locales/**`. `rust-port/i18n/src/lib.rs:20–25` wbudowuje `../../../locales/{pl,en}/*.ftl`. To ścieżka spoza `rust-port/`.
5. Dodatkowy krok `cargo check --locked` (domyślne features), obok `--features gpu3d`. K3 wymaga obu wariantów, a bundle Windows używa wariantu domyślnego.
6. Dodano `rust-port/{client,engine,renderer,view-model,i18n}/Cargo.lock` i `tools/cargo-lock-wersje*.mjs`. Job strażnika K6 (`shared-deps-guard`) czyta te pliki; bez nich zmiana lockfile'a z rozjazdem nie uruchomiłaby strażnika. Skutek uboczny: wyzwalacze są na poziomie workflow, więc sama zmiana `rust-port/*/Cargo.lock` uruchomi też job Windows (koszt CI, bez błędu funkcjonalnego).
7. Job `shared-deps-guard` (ubuntu-latest, bez Rusta) jest w `tauri-windows-check.yml`, a nie w `cargo-locked.yml`, bo ten ostatni nie jest na allowliście. Plik `cargo-locked.yml` zostaje bez zmian względem bazy.

Zgodność z regułą `--locked`: `node tools/cargo-locked-check.mjs` skanuje wszystkie workflow. Wynik po poprawce r1 (HEAD z poprawką): `cargo-locked-check: workflow=7 komend-cargo=31 Cargo.lock=7 naruszeń=0`, EXIT 0. Wcześniejsze liczby `workflow=6 komend-cargo=28` w tym raporcie były błędne (potwierdzone przez Evaluatora jako `7/31` na `f552dafe4`). Baza `f27c77fe6`, ten sam skrypt: `workflow=6 komend-cargo=26 Cargo.lock=7 naruszeń=0`, EXIT 0. Różnica +5 w `komend-cargo`: 3 segmenty to realne komendy cargo (`cargo --version`, `cargo check --locked`, `cargo check --locked --features gpu3d`), a 2 segmenty (`node --test tools/cargo-lock-wersje.test.mjs`, `node tools/cargo-lock-wersje.mjs`) licznik zalicza, bo `\bcargo\b` pasuje do `cargo-lock-wersje` w nazwie skryptu. To ograniczenie licznika, nie naruszenie reguły. `actionlint` na `tauri-windows-check.yml` i `cargo-locked.yml`: EXIT 0.

## K6 — strażnik rozjazdu wersji

Nowy `tools/cargo-lock-wersje.mjs` (bez zależności spoza Node, `EXCEPTIONS` puste, każdy wyjątek wymaga powodu). Porównuje zależności bezpośrednie niebędące `path` sześciu crate'ów przez rozwiązane wersje w ich lockfile'ach. Test `tools/cargo-lock-wersje.test.mjs`: 9/9 pass (parsowanie Cargo.toml z `package=`, tabelami i `target`; parsowanie Cargo.lock; rozjazd; zgodność; wersje transitywne poza zakresem; wyjątek z powodem; błąd wejścia; integracja na katalogu tymczasowym).

- BAZA (`git archive f27c77fe6` do katalogu tymczasowego): `ROZJAZD log: src-tauri=0.4.34  rust-port/i18n=0.4.35`, `ROZJAZD serde_json: src-tauri=1.0.151 …`, `cargo-lock-wersje: wspolnych=4 rozjazdow=2`, EXIT 1. CZERWONY.
- PO (`f552dafe4`): `zgodnie log: src-tauri=0.4.35  rust-port/i18n=0.4.35`, `zgodnie serde_json: … 1.0.154`, `cargo-lock-wersje: wspolnych=4 rozjazdow=0`, EXIT 0. ZIELONY.
- `node --test tools/cargo-locked-check.test.mjs`: 18 pass, 0 fail (stary strażnik niezmieniony).
- Wpięcie w CI: job `shared-deps-guard` w `.github/workflows/tauri-windows-check.yml` (ubuntu-latest, checkout, `node --test tools/cargo-lock-wersje.test.mjs`, `node tools/cargo-lock-wersje.mjs`). Lokalnie po poprawce: self-test 9/9 pass, strażnik `cargo-lock-wersje: wspolnych=4 rozjazdow=0`, EXIT 0.

## K7 — CI (NIE WYKONANO)

Push i przebieg `tauri-windows-check.yml` na gałęzi należą do działu. Przed uruchomieniem trzeba wypchnąć `claude-wip/d5-lock-ujed`. Po przebiegu: potwierdzić zielony job, a także czas (cold cache, `timeout-minutes: 60`).

## TESTY (zbiorczo)

- Windows gpu3d: EXIT 101 → EXIT 0 (przed/po).
- Windows default: EXIT 0 → EXIT 0 (przed/po).
- Linux gpu3d: EXIT 0.
- `cargo metadata --locked`: 7/7 EXIT 0.
- `cargo test --locked` src-tauri: 24 passed, 0 failed, 0 ignored, EXIT 0.
- `node --test tools/cargo-lock-wersje.test.mjs`: 9 pass, 0 fail.
- `node --test tools/cargo-locked-check.test.mjs`: 18 pass, 0 fail.
- `node tools/cargo-lock-wersje.mjs`: base EXIT 1 (2 rozjazdy), po zmianie EXIT 0 (0 rozjazdów).
- `node tools/cargo-locked-check.mjs`: EXIT 0, naruszeń 0.
- `actionlint .github/workflows/*.yml`: EXIT 0.
- `git diff --cached --check` i `git diff --check`: EXIT 0. `node --check` obu plików .mjs: OK.
- Worktree po zakończeniu: czysty (`git status` pusty), `.target` usunięty. Lockfile przywrócony po teście bazowym (cmp OK).

## BLOKADY

- K7: push i przebieg CI w GitHub należą do działu. Nie wykonano.
- Granica dowodu: `cargo check` nie linkuje, nie uruchamia aplikacji i nie dowodzi renderowania dx12. Nie dowodzi też przejścia bundla `tauri-windows.yml` (ten workflow nie został zmieniony w tym temacie, a jego build nie włącza gpu3d).
- Rozjazdy pośrednie naga/wgpu-hal 30.0.2 vs 30.0.1 zostały świadomie zostawione (zob. K4). Ujednolicenie to osobna decyzja.

## RUNDY

1/5. Brak powrotów do Operatora: wszystkie bramki dispatchu przeszły w pierwszej rundzie.

## NASTĘPNY KROK

Evaluator r1 (ten sam TEMAT, gałąź `claude-wip/d5-lock-ujed`, commit `f552dafe4`). Po integracji i pushu przez dział: uruchomić `tauri-windows-check.yml` i potwierdzić K7.

DEPLOY/PUSH: NIE WYKONANO

## POPRAWKA r1 (odpowiedź na zarzuty Evaluatora)

- Zarzut 1 (allowlista `cargo-locked.yml`): wariant (a). `cargo-locked.yml` przywrócony do wersji z `f27c77fe6`; strażnik działa jako job `shared-deps-guard` w `tauri-windows-check.yml`. Szczegóły: sekcje K5 i K6 wyżej.
- Zarzut 2 (png): poprawiono wiersz tabeli K4 i zdanie w sekcji K4.
- Zarzut 3 (liczby `--locked`): poprawiono na `workflow=7 komend-cargo=31` (HEAD z poprawką) oraz bazę `workflow=6 komend-cargo=26`.
- Lockfile `src-tauri/Cargo.lock` nie zmienił się względem `f552dafe4` (ten sam blob `9f01ac5ca9364da49d11b68343e5c8eb81245420`), więc wyniki K1 i K3 z tabeli wyżej dotyczą także commita poprawki.
