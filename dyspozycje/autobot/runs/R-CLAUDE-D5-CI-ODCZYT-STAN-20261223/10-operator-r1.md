# 10-operator-r1 — R-CLAUDE-D5-CI-ODCZYT-STAN-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ODCZYT-STAN-20261223
GOAL: Istnieje sprawdzony raport stanu każdego z 4 workflow CI dla tipu wip, z listą czerwonych jobów/kroków i dowiedzioną przyczyną każdego.
ZMIANY/COMMIT: tylko ten plik; SHA podaje meldunek Operatora.
TESTY: cargo/npm pominięte (temat odczytowy). Poza repo wykonano sondę `rustc` (niżej). `git diff --check` i allowlista: sprawdzone przed commitem.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

Baza = `5aa0efdb9`. Na samym tipie jest 0 check-runs, więc wyniki niżej pochodzą ze starszych SHA.

## Wynik

- **rust-engine jest czerwony, awaria jest otwarta.** Na Linuksie i Windows pada jeden i ten sam test: `edge_tax_for_work_amount_bitexact`.
- rust-renderer i frontend-v2 są zielone, pliki z ich filtrów nie zmieniły się od przebiegu do bazy.
- tauri-windows: ostatni przebieg był zielony, ale jest **nieaktualny dla tipu** (zmienionych 336 plików).

## K1 + K6. Workflow

| Workflow | Przebieg, SHA, data UTC | Wynik | Joby (czas) | Pliki z filtra `paths` zmienione do bazy |
|---|---|---|---|---|
| rust-engine | 51204577778, `f668ff23a`, 2026-12-23 00:06 | **failure** | linux **failure** (38 min 51 s); windows **failure** (43 min 33 s); i18n success (1 min 9 s) | 0, wynik aktualny |
| rust-renderer | 51257829252, `66d56854c`, 2026-12-23 05:36 | success | linux (11 min 8 s); msrv (8 min 21 s); web-compare (5 min 21 s) | 0, wynik aktualny |
| frontend-v2 | 51129728777, `c2aae11a9`, 2026-12-22 17:58 | success | frontend-v2 (1 min 21 s) | 0, wynik aktualny |
| tauri-windows | 50624195667, `659faae09`, 2026-12-20 12:19, `workflow_dispatch` | success | bundle (23 min 44 s) | 336, **nieaktualny dla tipu** |

Uwagi do tabeli:

- `659faae09` nie ma w płytkim klonie. Porównano pełne drzewa `src-tauri` przez API (`git/trees?recursive=1`, `truncated=false`). Plik workflow ma ten sam blob. Rozkład 336 plików: `frontend-v2/` 319 (w tym `src` 193, `tools` 120), `src/gpu3d` 11, `src/*.rs` 3 (`lib.rs`, `render_payload.rs`, `settings.rs`), `Cargo.toml`, `Cargo.lock`, `capabilities/map3d.json`.
- tauri-windows nie uruchamia się od pushu na wip: `push` dotyczy tylko `autobot/real24-staging` (`tauri-windows.yml`, sekcja `on`).
- Testy engine czytają też pliki spoza swojego filtra: `src-tauri/src/lib.rs` (`bridge_contract.rs:19`), `locales/`, dwa pliki renderera, `dyspozycje/`; engine zależy też od `rust-port/view-model`. Z kodu i zasobów poza filtrem między `f668ff23a` a bazą zmieniły się tylko inne pliki renderera i `src-tauri/src/gpu3d/*`, więc wynik pozostaje miarodajny. Sam filtr ma jednak lukę.
- Zielony job `linux` renderera pomija testy GPU: log ma 53 linie `SKIPPED ... no GPU adapter`. GPU ćwiczy tylko `web-compare` (lavapipe).

## K2–K4. Czerwone w ostatnim miarodajnym przebiegu

| Job | Krok | Test | Stan w bazie | Pozycja D5 |
|---|---|---|---|---|
| linux, 158155870633 | All engine targets | `edge_tax_for_work_amount_bitexact` (`--test p6_repin_d_work_tax_edge`) | **otwarte** | brak, KANDYDAT 1 |
| windows, 158155870167 | All engine targets | ten sam, jedyny | **otwarte** | odczyt: poz. 14; naprawa: KANDYDAT 1 |

Cytat (oba joby, różni się tylko separator ścieżki):

```text
thread 'edge_tax_for_work_amount_bitexact' panicked at tests/p6_repin_d_work_tax_edge.rs:40:9:
w={"f":"-0"} r={"f":"-0"} got=-0.0 exp=0.0
error: 1 target failed:
    `--test p6_repin_d_work_tax_edge`
```

### Przyczyna: dowiedziona

`rust-port/engine/src/domain/work_tax.rs:57` i `:61` liczą `x.max(0.0)`. Dla `x = -0.0` web (`Math.max(0, -0)`) daje `+0`, a w Ruście znak zera zależy tu od optymalizacji kompilatora. Test porównuje bity (`to_bits`), więc `-0.0` pada.

1. Ostatni przebieg z zielonym testem: 50989062777 (`d4a2c773c`). Pierwszy czerwony: 51027396739 (`c0cddcbb2`).
2. Oba mają ten sam rustc 1.100.1 oraz te same bloby `work_tax.rs`, testu, wektorów, `Cargo.lock` i workflow. Różni się `Cargo.toml`.
3. `9d9d47ad9` (2026-12-22, SESJA-MAPA-A runda 2) dodał `[profile.dev] opt-level = 1` (`rust-port/engine/Cargo.toml:18-19`).
4. Sonda poza repo z kopią tej funkcji, wejście `(-0.0, -0.0)`:

| rustc | O0 | O1 | O2 | O3 |
|---|---|---|---|---|
| 1.97.0 (toolchain tej sesji) | `0.0` | `0.0` | `0.0` | `0.0` |
| 1.100.1 (CI) | `0.0` | **`-0.0`** | **`-0.0`** | **`-0.0`** |

Awaria wymaga więc obu warunków: rustc z CI i `opt-level >= 1`. Lokalna bramka na 1.97.0 jej nie pokaże.

HIPOTEZA (niesprawdzona): inne `.max(0.0)` w `rust-port/engine/src` (115 linii) mogą mieć ten sam problem tam, gdzie wejściem bywa `-0.0`.

### Czy coś jest zamaskowane

- Kroki po padającym **pobiegły i są zielone** na obu systemach: Clippy, Benchmark profile compile, benchmark smoke (wypisał 5 linii `checksum`).
- `--no-fail-fast` działa: pozostałe binarki testowe pobiegły, padł 1 target.
- Maskowanie zostaje wewnątrz testu: pętla po 484 przypadkach kończy się na pierwszym błędzie. Kolejne przypadki tej funkcji są nieustalone.

## Czerwone historyczne na wip, już naprawione

„W bazie” = commit jest przodkiem bazy (`merge-base --is-ancestor`, a dla SHA spoza płytkiego klonu API `compare`, `behind_by=0`).

| Awaria | Przebiegi i dowód z logu | Naprawa w bazie | Pozycja D5 |
|---|---|---|---|
| engine: `tauri_shell_wires_the_same_command_and_event_contract` | m.in. 50897736154 do 51102995567; `bridge_contract.rs:1522` (wcześniej `:1519`), `left: 6, right: 2` | `cc20afa96`; test `ok` w 51204577778 na obu systemach | 4: warunek odczytu spełniony |
| engine: `skeleton_headers_name_full_owner_ids_from_table` | 50871680208 do 50920586485; `p6_m00_skeleton.rs:143`, brak linii `Temat wlasciciel:` w `mapgen/generate.rs` | `3ca02a488` (jego diff dodaje brakującą linię w `generate.rs`); test `ok` w 51204577778 | brak, zamknięte |
| engine: Clippy | 50778393185; m.in. `cluster_layout.rs:737`, `masks.rs:599` | Clippy zielony w 51204577778; commita nie ustalano | 17 (pokrewna) |
| renderer: błąd kompilacji | 51230284889, 51232625860, 51237238197; `E0063 missing field sort_center`, `src/gpu/territory.rs:51` | `d6216977`; zielono od 51239214930 | brak, zamknięte |
| renderer: `whole_unicode_table_agrees_on_european_scripts` | 51113735049, 51124271187; `text_upper.rs:96`, `U+0277`, `U+027C` | `35de82a27`; zielono w 51257829252 | brak, zamknięte |
| renderer: plik workflow odrzucony | 36 przebiegów, patrz K5 | `d7116a5c7` | 16 (zapobieganie) |

W przebiegach renderera z E0063 kroki `Tests (CPU only)` i `Tests (feature gpu)` miały status `skipped`: czerwony Clippy maskował tam testy. Obecny plik nadal nie ma `if: success() || failure()` przy tych krokach (KANDYDAT 4).

## K5. Rodzaje niezielonych przebiegów na wip

| Workflow | Razem | success | failure: joby pobiegły | failure: zły plik | cancelled |
|---|---|---|---|---|---|
| rust-engine | 64 | 1 | 37 | 0 | 26 |
| rust-renderer | 86 | 6 | 36 | 36 | 8 |
| frontend-v2 | 29 | 29 | 0 | 0 | 0 |
| tauri-windows | 1 | 1 | 0 | 0 | 0 |

- **Awaria i anulowanie są rozróżnialne** po `conclusion`. W 3 sprawdzonych anulowanych (51201926534, 51204577789, 51237161591) adnotacja brzmi `Canceling since a higher priority waiting request for ... exists`, czyli `concurrency`. Pozostałych 31 nie sprawdzano.
- **Zły plik workflow ma `conclusion=failure`**, więc sam wynik go nie odróżnia. Rozpoznanie: nazwa przebiegu równa ścieżce pliku i 0 jobów (0 jobów sprawdzono na 51201924031 i 51202005128, resztę policzono po nazwie). Seria: 51134812701 (2026-12-22 18:21) do 51202005128 (23:51).
- Przyczyna z kodu: `${{ runner.temp }}` w `env` na poziomie joba (`rust-renderer.yml:101-102` w `a1c2176f2`, `00da6cc8b`, `e3826e39a`), gdzie kontekst `runner` jest niedostępny. W `6e346e9e2` tych linii nie ma i joby znów powstają. API nie podaje treści błędu parsera.
- Jedyny zielony przebieg rust-engine na wip to 50860350753 (`43e94b86a`, 2026-12-21).

## Poszlaka z innej gałęzi

Przebieg 51215830016, `rust-port-wip/claude-r3d-granice-fc`, `95388d11a`, 2026-12-23 01:11: **to nie jest przebieg wip**. Linux i windows padają na tym samym jednym teście z tym samym wynikiem, i18n zielone. `95388d11a` jest przodkiem bazy, a pliki z filtra rust-engine są w nim identyczne jak w bazie.

## Kandydaci

1. **ENGINE-MAX-ZERO-ZNAK** (pilny, jedyna otwarta czerwień): naprawa znaku zera w `work_tax.rs:57,61` i przegląd pozostałych `.max(0.0)`. Weryfikować na rustc 1.100.1 z `opt-level = 1`. To kod silnika, więc przydział należy do orkiestratora.
2. **TOOLCHAIN-SPOJNOSC**: CI bierze `stable` (dziś 1.100.1), sesja ma 1.97.0. Lokalne bramki nie wykrywają takich awarii.
3. **TAURI-CI-WIP**: push na wip nie uruchamia żadnego workflow kompilującego Rusta z `src-tauri`; `rust-port/client` i `rust-port/view-model` nie mają własnych testów w CI. Najtańszy pierwszy krok: ręczny `workflow_dispatch` tauri-windows na tipie (wymaga zgody, tu nie uruchomiono).
4. **RENDERER-MASKOWANIE**: `if: success() || failure()` i `--no-fail-fast` w krokach testów renderera.
5. **ENGINE-FILTR-PATHS**: dopisać do filtra rust-engine pliki czytane przez testy (`src-tauri/src/lib.rs`, `locales/**`, `rust-port/view-model/**`, pliki renderera).

Dane dla poz. 2: `pick_auto_improvements_matches_pinned_web_vectors` to jedyny test oznaczony w logach jako trwający ponad 60 s (oba systemy).

## Nieustalone

- Wyniki kolejnych z 484 przypadków padającego testu.
- Stan `src-tauri` na tipie (brak przebiegu).
- Przyczyny starszych czerwonych: rust-engine 24 z 37 (przed 50778393185), rust-renderer 31 z 36 z jobami. Logów nie czytano.
- Commit naprawiający Clippy z 50778393185.

## Dowody

- `gh api repos/maciejsieracki/the-game/actions/workflows/<plik>/runs?branch=rust-port-wip/civ3-claude-20261220&per_page=100&page=N`, `actions/runs/<id>/jobs`, `actions/jobs/<id>/logs`, `check-runs/<id>/annotations`.
- K1: `git diff --name-only <SHA> 5aa0efdb9 -- <ścieżki filtra>`.
