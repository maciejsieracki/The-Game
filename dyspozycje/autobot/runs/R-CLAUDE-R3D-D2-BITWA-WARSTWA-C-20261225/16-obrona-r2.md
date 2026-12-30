# OBRONA R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225, runda 2

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225
GOAL: W trakcie szturmu gracz widzi nad oknem 3D znacznik pauzy, liczby obrażeń przy trafionych oddziałach i kartę oddziału pod kursorem, takie jak w web.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — wykonane w całości według dopisku „RUNDA 2/5”: scalenie `eef308016d` (`git merge --no-ff`, rodzice `16d92745c0` i `8806a6b28f`, bez konfliktu i bez ręcznych poprawek), wpis w rejestrze w `22d3d49c9f` (`src-tauri/frontend-v2/tools/testdata-gen.registry.json`, +15 linii), bramki na scalonym drzewie zielone (TESTY).

## Wpis w rejestrze

- `gen-battle-layer.mjs` → `battle-layer.json`, tryb `excluded`, `webPin` `repin-r4-07d2fbd7`, `writer` `CIV_BATTLE_LAYER_WRITE`, wejścia i pełne polecenie odtworzenia.
- Powód trybu: wejście generatora zapisuje test Rust, więc w samym node pliku nie da się odtworzyć. Z tym wejściem generator daje plik bajt w bajt (`cmp` kod 0, sha256 obu `fd1de318029d718ae283c6886013bedee652205d9388e43cb925151d376e61e6`).
- Powód we wpisie mówi też, czego test Rust nie porównuje z plikiem: etykiet, widoku i zegara momentów (`siege_tests.rs`, `the_unit_under_the_cursor_is_the_one_of_the_web`: porównuje `cursors`, `found`, `card.port` i stronę portu w `sweep`).
- Rozszerzenie `.mjs` zostaje: `chromium-warstwa.mjs:17` importuje z generatora `bundlePin` i `driver`. Test rejestru sprawdza listę tylko dla `gen-*.cjs`, ale brak tego wpisu i tak czerwieni kontrolę plików JSON (dowód niżej). Testu rejestru nie zmieniano.

## ZMIANY/COMMIT

`eef308016d` (scalenie), `22d3d49c9f` (rejestr), potem commit z tym raportem. Własna zmiana rundy poza scaleniem: rejestr (dopisany do allowlisty w dopisku) i raport. Kodu gry nie zmieniano. Żaden test nie usunięty ani nie osłabiony. Commitów nie przepisywano.

## TESTY

Rust 1.100.1, drzewo scalone.

| Bramka | Wynik |
|---|---|
| `testdata-gen.test.mjs` przed wpisem | kod 1: 9 przeszło, 1 nie (`battle-layer.json: … (0 found)`), 4 pominięte |
| `testdata-gen.test.mjs` z wpisem | kod 0: 10 przeszło, 0 nie, 5 pominiętych |
| `testdata-gen.test.mjs` po usunięciu samego wpisu | kod 1: ten sam błąd; wpis przywrócony z kopii |
| `cargo test --features gpu3d --lib` | kod 0: 373 przeszło, 0 nie, 12 pominiętych |
| generator na świeżym wejściu z testu Rust | `cmp` z plikiem w repo: kod 0 |
| `cargo clippy --all-targets -- -D warnings`, z `gpu3d` i bez | kod 0, kod 0 |
| `cargo fmt --check` | kod 0 |
| `node --test` (cały front) | kod 0: 831 testów, 825 przeszło, 0 nie, 6 pominiętych |
| `npx tsc --noEmit`, `npm run check`, `npm run build` (poza repo) | kod 0 |
| `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | kod 0 |
| `node tools/bramki-przed-push.mjs` | kod 0, w tym `testdata-gen-testy` ZIELONA; długie i tylko-CI bramki zostają dla CI |
| `check-new-code-en.mjs`, baza `a9afba44e2` i baza `8806a6b28f` | kod 0 i kod 0; 0 trafień, po 7 ostrzeżeń nieblokujących |
| `git diff --check` | kod 0 |
| `git merge-tree` z `origin/rust-port-wip/civ3-claude-20261220` | kod 0, bez konfliktu |

Wip przesunął się w trakcie rundy z `8806a6b28f` na `ed6a27a963`. Nowe commity zmieniają tylko `dyspozycje/`; próbne scalenie z nowym czubkiem jest bez konfliktu, więc drugi raz nie scalano.

NIESPRAWDZONE: kompilacja Windows (krok CI `tauri-windows-check.yml`); generatory z `CIV_TESTDATA_EXTERNAL=1` (three, Chromium) nie były uruchamiane, nowy wpis w tym kroku nie działa (tryb `excluded`).

BLOKADY: brak. Uwaga dla integracji: próbne scalenie z `claude-wip/d2-pixelratio` (`2ab80ef44b`) ma konflikty w `runtime.rs` i `siege_tests.rs`; ten temat nie zmienia `runtime.rs`.
RUNDY: 2/5
NASTĘPNY KROK: Final Control rundy 2, potem push na `rust-port-wip/claude-d2-warstwa-c-fc` i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
