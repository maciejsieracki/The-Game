# 10-operator-r1 — R-CLAUDE-D5-CI-WINDOWS-GPU3D-KOMPILACJA-TESTOW-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WINDOWS-GPU3D-KOMPILACJA-TESTOW-20261225
GOAL: Kontrola Windows (tauri-windows-check.yml) kompiluje także kod testów src-tauri dla cech domyślnych i gpu3d, tak aby niezgodność testów z Windows czerwieniła kontrolę przed scaleniem. Testów nie uruchamiamy i nie wyłączamy.
ZMIANY/COMMIT: `cf91395c93f6a2b5351f8c560958e1698c6c64c5` na gałęzi `claude-wip/d5-windows-testy` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-windows-testy`), baza f5337bf88d3c351f3cd22cc577733320babde293. Allowlista: `.github/workflows/tauri-windows-check.yml`, `tools/bramki-przed-push.map.json`, nowy `tools/tauri-windows-check.test.mjs`. Kod główny, Cargo.toml i Cargo.lock bez zmian. Poprawek w src-tauri nie wykonano (E4: nic nie znaleziono). Niezcommitowany pozostaje tylko ten plik raportu w katalogu runu.
RUNDY: 1/5

## Zakres i wynik

Pomiar PRZED (E1) i kontrola lokalna baseline są niżej. Najważniejszy wniosek: **lokalna kontrola cross na f5337bf (przed zmianą) nie wykazała błędu w kodzie testów src-tauri dla Windows**. Obie kombinacje cech przechodzą z `--all-targets`. Zmiana jest więc prewencyjna: domyka lukę, przez którą błąd testów mógłby ujawnić się dopiero po scaleniu (historyczne poz. 14 i 32 nie są odtwarzalne na tym baseline). Zielony wynik lokalny NIE jest dowodem, że Windows jest zielony. Rozstrzyga CI po wypchnięciu przez dział.

## E1 — pomiar PRZED (logi CI, tylko odczyt, gh api)

Czas kroków `cargo check` z jobu „cargo check --locked on Windows (default and gpu3d)” (windows-latest, timeout 60 min):

| Run | head | krok default | krok gpu3d | job (start→koniec) |
|---|---|---|---|---|
| 51736651034 | b7825f70 | 165 s (06:06:14→06:08:59) | 50 s (06:08:59→06:09:49) | 06:05:13→06:09:52 (~279 s) |
| 51730479993 | 9acda14d | 128 s (05:20:26→05:22:34) | 39 s (05:22:34→05:23:13) | 05:19:23→05:23:16 (~233 s) |
| 51729646498 | 1b696bfd | 104 s (05:10:28→05:12:12) | 31 s (05:12:12→05:12:43) | 05:09:31→05:12:46 (~195 s) |

Wszystkie trzy przebiegi zielone. Logi CI nie zawierają czasu CPU (user); dla pomiarów lokalnych podano user.

## E2 — kroki i --all-targets

- Decyzja: krok kodu głównego ZOSTAJE osobno, a `--all-targets` dochodzi jako dwa nowe kroki (domyślne cechy oraz `--features gpu3d`), w katalogu `src-tauri`, z `--locked`.
- Uzasadnienie: `src-tauri/Cargo.toml` nie ma `[dev-dependencies]` (sprawdzone grep-em), więc `--all-targets` nie włącza żadnej dodatkowej cechy zależności. Zestaw cech jest identyczny z krokiem głównym, a `--all-targets` obejmuje cel biblioteki i binarki, więc nic nie ginie. Krok bez testów zostaje jako odrębny sygnał i zachowuje wpis `rozbieznosci` mapy („cargo check --locked”). Dev-dependencies pakietów path (`rust-port/*`) nie wpływają na cel `src-tauri`, bo ich testy nie są kompilowane w tym przebiegu.
- Koszt: lokalnie potwierdzono, że jednostka biblioteki z kroku głównego jest ponownie użyta przez krok `--all-targets` (po `cargo check` bez zmian w źródłach linia `Fresh civ-desktop` w `-v`).

## E3 — kontrola przed CI (cross, bez wypychania)

- Toolchain: `cargo +1.100.1` (zgodny z pinem CI). Dodano target `x86_64-pc-windows-msvc` do toolchaina 1.100.1 przez `rustup target add` (pobranie rust-std powiodło się). Efekt uboczny na maszynie: `rustup target list` automatycznie doinstalował toolchain 1.97.0 (stable).
- Komenda 1: `cargo +1.100.1 check --locked --target x86_64-pc-windows-msvc --all-targets` (baseline, bez zmian), exit 0, 1m34s, CARGO_BUILD_JOBS=2. Log: `/tmp/claude-0/s/978716030049/scratchpad/d5logs/base-default-alltargets.log`.
- Komenda 2: to samo z `--features gpu3d`, baseline, exit 0, 31 s. Log: `/tmp/claude-0/s/978716030049/scratchpad/d5logs/base-gpu3d-alltargets.log`.
- Ostrzeżenie `civ-desktop@0.1.0: GNU compiler is not supported for this target` pochodzi z build scriptu crate `cc` przy kompilacji krzyżowej. Nie jest błędem.
- Brak niedostępnych narzędzi: nie było potrzeby linkowania (tylko `check`). Nie piszemy, że Windows jest zielony: to jest lokalna kontrola kompilacji, a nie CI.

## E4 — błędy w kodzie testów pod Windows

- Nie znaleziono żadnego błędu w kodzie testów src-tauri dla x86_64-pc-windows-msvc (obie kombinacje cech, rustc 1.100.1). Nie wprowadzono poprawek, nie wyłączono żadnego testu.

## E5 — ścieżki wyzwalaczy (spis odczytów przy kompilacji)

Metoda: grep po `include_str!`, `include_bytes!`, `#[path]` oraz `env!` w `src-tauri/src` i `src-tauri/build.rs`, potem sprawdzenie, który moduł jest `cfg(test)`, oraz zestawienie z `on.paths` obu zdarzeń.

- `src-tauri/src/gpu3d/**/*.rs` → `testdata/*.json` (23 pliki, `cfg(test)`) i `runtime.rs` (build_ghost.rs:1237): pokryte przez `src-tauri/src/**`.
- `src-tauri/src/lib.rs` `#[path = "../../rust-port/engine/src/bridge.rs"]`: pokryte przez `rust-port/engine/src/**`.
- `include_str!("../../capabilities/battle-panels.json")`: pokryte przez `src-tauri/capabilities/**`.
- `src-tauri/src/gpu3d/camera.rs:967` `include_str!("../../frontend-v2/public/map3d/input.js")` (`cfg(test)`, `mod tests` od linii 639): **NIE było pokryte**. Dodano `src-tauri/frontend-v2/public/map3d/input.js` do `paths` push i pull_request oraz do `wyjatki.sciezki` mapy.
- `env!("CARGO_MANIFEST_DIR")` (siege_tests.rs:1563; render_payload.rs:584): wartość zmiennej, nie odczyt pliku przy kompilacji. Odczyt `frontend-v2/src/rendering/fixtures` w render_payload.rs:584 dzieje się dopiero w czasie uruchamiania testów (nie uruchamiamy ich w tym jobie), więc nie dodano.
- Zależności `rust-port/*` (client, engine, renderer, view-model, i18n): `include_str!` z `data/`, `assets/`, `src/` są pokryte ich globami. Odczyt `../../tests/p6_repin_unit_replace_vectors/...` (engine, `domain/unit_replace_wiring.rs:163`) jest w `cfg(test)` tej zależności, której testy nie są kompilowane w `src-tauri`.
- Dev-dependencies: brak w `src-tauri`; pakiety path nie kompilują swoich dev-deps przy `cargo check` z korzenia.

## E6 — czas joba

- `timeout-minutes: 60` bez zmian. Job z pomiaru E1 to ~3–5 min, więc zapas jest duży.
- Szacunek dodatkowego czasu: lokalnie, przy ciepłych zależnościach i przeliczonej bibliotece (dotknięty `src/lib.rs`, 2 joby), krok `--all-targets` dodał około 0,5 s real dla cech domyślnych i około 2,4 s real (5,4 s user) dla gpu3d względem kroku bez testów. CI ma zimniejszy cache, więc szacuję na CI +30–90 s w sumie (szacunek, nie pomiar). Faktyczny czas poda dział z CI.

## E7 — mapa bramek i strażnik

- `tools/bramki-przed-push.map.json`:
  - nowa bramka `tauri-windows-check-straznik` (`szybka: true`, `node --test tools/tauri-windows-check.test.mjs`),
  - nowa reguła dla `.github/workflows/tauri-windows-check.yml` i `tools/tauri-windows-check*.mjs`,
  - `tauri-windows-check.yml.lokalne` = `["cargo-lock-wersje", "tauri-windows-check-straznik"]`,
  - `wyjatki.sciezki`: dodano `src-tauri/frontend-v2/public/map3d/input.js`; usunięto `.github/workflows/tauri-windows-check.yml` (jest teraz pokryty przez własny strażnik; test K2 wymusza usunięcie nieaktualnego wyjątku).
- `tools/tauri-windows-check.test.mjs` (5 testów): sprawdza cztery kroki `cargo check --locked` (z/bez `--all-targets`, domyślne i gpu3d) w `src-tauri` oraz obecność input.js w obu listach `paths`.
- Mutacja na PRAWDZIWYM pliku (kopia zapasowa, cofnięcie przez `cp`, bez `git checkout`):
  - usunięcie `--all-targets` z kroku domyślnego: guard exit 1 (2 testy czerwone),
  - usunięcie `--all-targets` z kroku gpu3d: guard exit 1 (2 testy czerwone),
  - po przywróceniu: `cmp` OK, guard exit 0 (5/5).
- Pozostałe strażniki: `tools/cargo-locked-check.mjs` exit 0 (77/77 testów), `tools/msrv-spojnosc.mjs` exit 0, `tools/rust-lint-coverage.mjs` exit 0.

## E8 — bramki końcowe (na commicie cf91395c93)

- `actionlint .github/workflows/*.yml`: exit 0.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 364/364 zielone (exit 0).
- `node --test tools/bramki-przed-push.test.mjs tools/tauri-windows-check.test.mjs`: 68/68 (przed ostatnią drobną zmianą literałów testów, potem 63/63 + 5/5).
- KOD-EN: `node tools/i18n/check-new-code-en.mjs --mode error --base f5337bf88d3c351f3cd22cc577733320babde293` → exit 0, 0 hit, 0 warning, 118 in-scope linii w 2 plikach (własne commity: 2). Pierwsza wersja dawała jedno ostrzeżenie (polski literał w komunikacie testu); przepisano na angielski i commit poprawiono (`--amend`, jeszcze niewypchnięty).
- `git diff --check f5337bf88..HEAD`: exit 0.
- `.target` (prywatny CARGO_TARGET_DIR) usunięty po ostatniej bramce cargo; `git status` czysty poza tym raportem.

## Komendy cargo (zużycie zasobów)

CARGO_TARGET_DIR=/tmp/claude-0/s/978716030049/scratchpad/wt-windows-testy/.target, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_BUILD_JOBS=2. Katalog usunięty.

## Zmiany wobec dispatchu

- Trailery commita: dispatch przewidywał `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano atrybucję z wiążącej reguły harnessu: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Dopisek z dispatchu nie został dodany.
- Raport zapisany w worktree i NIE włączony do commita (zawiera SHA commita).

## BLOKADY

- Brak blokad technicznych.
- Dowód Windows wymaga przebiegu CI po wypchnięciu przez dział (poza zakresem tej rundy). Dotyczy to zarówno zielonego statusu, jak i prawdziwego czasu E6.

## NASTĘPNY KROK

Evaluator (runda 1) na commicie `cf91395c93f6a2b5351f8c560958e1698c6c64c5`, potem Final Control. Integracja do wip i push wymagają osobnej autoryzacji po READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
