# 10-operator-r1 — R-CLAUDE-D5-CI-ODCZYT-STAN-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ODCZYT-STAN-20261223
GOAL: Istnieje sprawdzony raport stanu każdego z 4 workflow CI dla tipu wip, z listą czerwonych jobów/kroków i dowiedzioną przyczyną każdego.
ZMIANY/COMMIT: Operator r1 (`66353bcc2`) — tylko ten plik. Obrona r2 poprawia ten sam plik (to samo ID); zmiany opisano w `11-obrona-r2.md`.
TESTY: cargo/npm pominięte (temat odczytowy). Poza repo wykonano sondę `rustc` (niżej). `git diff --check` i allowlista: sprawdzone przed commitem. Obrona r2: odtworzenie testu `edge_tax_for_work_amount_bitexact` w `rust-port/engine` na rustc 1.100.1 i sonda wyizolowanej funkcji (niżej, „Przyczyna”).
BLOKADY: brak
RUNDY: 2/5 (runda 1: Operator r1; runda 2: Obrona r2 poprawia ten raport, patrz `11-obrona-r2.md`)
NASTĘPNY KROK: Evaluator (ponowna ocena po Obronie r2), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

Baza = `5aa0efdb9`. Na samym tipie jest 0 check-runs, więc wyniki niżej pochodzą ze starszych SHA.

Tip zdalnej gałęzi `rust-port-wip/civ3-claude-20261220` to w chwili Obrony r3 `2d2388173` (po `git fetch`; w r2 był to `0a2862856`, stan nieaktualny). Ponad bazę `5aa0efdb9` są siedem commitów (od najstarszego):

- `b24e1b1bb`, `aa1ab4500`, `0a2862856`: tylko `dyspozycje/autobot/workflow/DZIALY.md` i `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`;
- `9be465c4c`: `rust-port/client/src/lib.rs`, `rust-port/renderer/src/view.rs`, `rust-port/renderer/src/view/frame.rs`, `rust-port/renderer/src/view/overlays.rs`, `rust-port/renderer/tests/view_frame.rs`, `src-tauri/src/gpu3d/scene.rs`;
- `23908dc5f`: `src-tauri/src/gpu3d/scene.rs`;
- `3c1d8449b`, `2d2388173`: tylko `dyspozycje/autobot/runs/*`.

Filtry `paths` czterech workflow (rust-engine: `rust-port/engine/**`, `rust-port/i18n/**`; rust-renderer: `rust-port/renderer/**`; frontend-v2: `src-tauri/frontend-v2/**`, `locales/**`, `rust-port/engine/data/ui-params.json`; tauri-windows: `src-tauri/**`, ale tylko push na `autobot/real24-staging`) trafiają w cztery pliki renderera zmienione przez `9be465c4c`. `rust-port/client/src/lib.rs` nie jest w żadnym filtrze. `src-tauri/src/gpu3d/scene.rs` jest w globie tauri-windows, ale ten workflow na wip się nie uruchamia.

Skutki dla K1 (sprawdzone w r3): rust-engine i frontend-v2 mają 0 zmian w swoich filtrach między SHA ostatniego przebiegu a tipem, więc ich wyniki dotyczą tipu. rust-renderer: przebieg `66d56854c` nie dotyczy już tipu (4 pliki filtra). Najnowszy przebieg `51273882111` (`3c1d8449b`) ma filtry identyczne z tipem (`git diff --name-only 3c1d8449b 2d2388173 -- <filtry>` puste). tauri-windows: 336 plików względem `659faae09` także do tipu `2d2388173`.

Tip w obronie r5 (poprawka K1, ustalenie 1). Po `git fetch` tip wip to `0ca5ba309` (2026-12-23T07:43:11Z, `ZADANIA-DZIALOW: D2-1 FOCUSHEX-UI zrobione (98b619ace)`). `2d2388173` jest jego przodkiem. `2d2388173..0ca5ba309` zmienia 6 plików w `src-tauri/`: `frontend-v2/src/controller/cameraFocus.ts`, `frontend-v2/src/controller/cameraFocus.test.mjs`, `src/gpu3d/battle.rs`, `src/gpu3d/camera.rs`, `src/gpu3d/mod.rs`, `src/gpu3d/testdata/ui-focus.json`. Ostatni commit `98b619ace..0ca5ba309` zmienia tylko `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`. Wyniki K1 względem `0ca5ba309`: rust-engine 0 (od `f668ff23a`), rust-renderer 0 (od `3c1d8449b`), frontend-v2 0 (od `98b619ace`, przebieg `51278750001`), tauri-windows 339 (od `659faae09`). Dla `2d2388173` frontend-v2 nadal wynosi 0 od `c2aae11a9`, więc „wynik aktualny” w tabeli dotyczy wyłącznie `2d2388173`, nie `0ca5ba309`.

## Wynik

- **rust-engine jest czerwony, awaria jest otwarta.** Na Linuksie i Windows pada jeden i ten sam test: `edge_tax_for_work_amount_bitexact`.
- rust-renderer: ostatni przebieg na wip `51273882111` (`3c1d8449b`, 2026-12-23 07:14 UTC) jest zielony we wszystkich trzech jobach. Przebieg `66d56854c` (success) jest **nieaktualny dla tipu**: od bazy zmieniły się cztery pliki filtra renderera. W r2 ten przebieg `51273882111` był w toku i nie został wymieniony; w r3 jego stan to ukończony success.
- frontend-v2: ostatni przebieg `51129728777` (`c2aae11a9`) zielony. Wynik aktualny tylko dla tipu `2d2388173` (0 zmian filtra). Dla tipu `0ca5ba309` filtr się zmienił (2 pliki `cameraFocus.ts`, `cameraFocus.test.mjs`). Wynik dla `0ca5ba309` daje przebieg `51278750001` (`98b619ace`), który w obronie r5 jest zakończony i zielony (0 zmian filtra między `98b619ace` a `0ca5ba309`).
- tauri-windows: ostatni przebieg był zielony, ale jest **nieaktualny dla tipu** (336 plików względem `659faae09`; ta sama liczba do tipu `2d2388173`; do tipu `0ca5ba309`: 339 plików). Pełne listy plików (poprawka K1, ustalenie 2): `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-ODCZYT-STAN-20261223/10a-zalacznik-K1-tauri-windows.txt`, sekcje A (336) i B (339) z dokładnymi poleceniami `git diff --name-only`.

## K1 + K6. Workflow

| Workflow | Przebieg, SHA, data UTC | Wynik | Joby (czas) | Pliki z filtra `paths` zmienione do bazy |
|---|---|---|---|---|
| rust-engine | 51204577778, `f668ff23a`, 2026-12-23 00:06 | **failure** | „Public parity, tests, clippy and benchmarks” **failure** (38 min 51 s); „Native Windows parity, tests, clippy and benchmarks” **failure** (43 min 33 s); „civ-i18n (fmt, test, clippy)” success (1 min 9 s) | 0 do `2d2388173` i do `0ca5ba309` (wynik aktualny dla tych tipów); do `5f44dc5ba`: 4 pliki, patrz Uwagi |
| rust-renderer | 51273882111, `3c1d8449b`, 2026-12-23 07:14 UTC | success | „Format, clippy and tests (no GPU)” (13 min 34 s); „MSRV 1.87 build and tests (feature gpu)” (8 min 24 s); „Web vs Rust screenshot comparison (lavapipe + Chromium)” (5 min 8 s) | 4 do bazy (`view.rs`, `view/frame.rs`, `view/overlays.rs`, `tests/view_frame.rs`); **0 między SHA przebiegu a tipem** (aktualny dla tipu; r5: także 0 do `0ca5ba309` i do `5f44dc5ba`; K1 liczono względem tipu `2d2388173` zgodnie z GOAL, nie względem bazy: `9be465c4c` jest przodkiem `3c1d8449b` i dlatego względem bazy wychodzą 4 pliki; korekta r4) |
| rust-renderer | 51257829252, `66d56854c`, 2026-12-23 05:36 | success | „Format, clippy and tests (no GPU)” (11 min 8 s); „MSRV 1.87 build and tests (feature gpu)” (8 min 21 s); „Web vs Rust screenshot comparison (lavapipe + Chromium)” (5 min 21 s) | 0 do bazy; **nieaktualny dla tipu** (4 pliki filtra zmienione przez `9be465c4c`) |
| frontend-v2 | 51129728777, `c2aae11a9`, 2026-12-22 17:58 | success | „Typecheck i harness:mapa-duza” (1 min 21 s) | 0 do `2d2388173` (wynik aktualny dla tego tipu); do `0ca5ba309`: 2 pliki (`src-tauri/frontend-v2/src/controller/cameraFocus.ts`, `cameraFocus.test.mjs`), wynik nieaktualny dla `0ca5ba309`, patrz `51278750001` |
| frontend-v2 | 51278750001, `98b619ace`, 2026-12-23 07:43:13 (push); w chwili oceny Evaluatora `conclusion` null (w toku), w obronie r5 odczyt: zakończony | success | „Typecheck i harness:mapa-duza” success (1 min 15 s; 07:43:19–07:44:34) | 0 między `98b619ace` a `0ca5ba309` (zmienia się tylko `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`); wynik dotyczy `0ca5ba309` |
| tauri-windows | 50624195667, `659faae09`, 2026-12-20 12:19, `workflow_dispatch` | success | „Unsigned MSI and NSIS installers” (23 min 44 s) | 336 (do bazy `5aa0efdb9` i do `2d2388173`; lista w `10a-zalacznik-K1-tauri-windows.txt`, sekcja A); do `0ca5ba309`: 339 (sekcja B; 3 pliki więcej: `frontend-v2/src/controller/cameraFocus.ts`, `cameraFocus.test.mjs`, `src/gpu3d/testdata/ui-focus.json`), **nieaktualny dla tipu** |

Pełne nazwy jobów są z pola `name` w API (`actions/runs/<id>/jobs`); wcześniejsze skróty (`linux`, `windows`, `msrv`, `web-compare`, `frontend-v2`, `bundle`, `i18n`) były czytelne tylko z kontekstu. Czasy i wyniki sprawdzono ponownie z plików jobów.

Uwagi do tabeli:

- `659faae09` nie ma w płytkim klonie. Porównano pełne drzewa `src-tauri` przez API (`git/trees?recursive=1`, `truncated=false`). Plik workflow ma ten sam blob. Rozkład 336 plików: `frontend-v2/` 319 (w tym `src` 193, `tools` 120), `src/gpu3d` 11, `src/*.rs` 3 (`lib.rs`, `render_payload.rs`, `settings.rs`), `Cargo.toml`, `Cargo.lock`, `capabilities/map3d.json`.
- tauri-windows nie uruchamia się od pushu na wip: `push` dotyczy tylko `autobot/real24-staging` (`tauri-windows.yml`, sekcja `on`).
- Testy engine czytają też pliki spoza swojego filtra: `src-tauri/src/lib.rs` (`bridge_contract.rs:19`), `locales/`, dwa pliki renderera, `dyspozycje/`; engine zależy też od `rust-port/view-model`. Z kodu i zasobów poza filtrem między `f668ff23a` a bazą zmieniły się tylko inne pliki renderera i `src-tauri/src/gpu3d/*`, więc wynik pozostaje miarodajny. Sam filtr ma jednak lukę.
- Zielony job renderera „Format, clippy and tests (no GPU)” pomija testy GPU: log ma 53 linie `SKIPPED ... no GPU adapter`. GPU ćwiczy tylko „Web vs Rust screenshot comparison (lavapipe + Chromium)”.
- Tip zdalny przesunął się po `0ca5ba309` już w czasie obrony r5: `5f44dc5ba` (2026-12-23T07:47:03Z; commity `c634a196f`, `bc70b3349`, `5f44dc5ba`). Ten raport nie ustala wyniku K1 dla `5f44dc5ba`. Zmiany filtrów względem `0ca5ba309`: rust-engine 4 pliki (`rust-port/engine/src/bridge.rs`, `rust-port/engine/src/domain/playable.rs`, `rust-port/engine/src/domain/playable_movement.rs`, `rust-port/engine/tests/p4_1h_move_q6.rs`), czyli 4 względem `f668ff23a`; rust-renderer 0 (od `3c1d8449b`); frontend-v2 0 (od `98b619ace`); tauri-windows 339, ta sama lista co dla `0ca5ba309`. Przebieg rust-engine na `5f44dc5ba`: `51279417140` (created 2026-12-23T07:47:08Z), w chwili odczytu `in_progress`, wynik nieustalony.

## K2–K4. Czerwone w ostatnim miarodajnym przebiegu

| Job | Krok | Test | Stan w bazie | Pozycja D5 |
|---|---|---|---|---|
| „Public parity, tests, clippy and benchmarks”, 158155870633 | All engine targets | `edge_tax_for_work_amount_bitexact` (`--test p6_repin_d_work_tax_edge`) | **otwarte** | brak, KANDYDAT 1 |
| „Native Windows parity, tests, clippy and benchmarks”, 158155870167 | All engine targets | ten sam, jedyny | **otwarte** | odczyt: poz. 14; naprawa: KANDYDAT 1 |

Cytat (oba joby, różni się tylko separator ścieżki):

```text
thread 'edge_tax_for_work_amount_bitexact' panicked at tests/p6_repin_d_work_tax_edge.rs:40:9:
w={"f":"-0"} r={"f":"-0"} got=-0.0 exp=0.0
error: 1 target failed:
    `--test p6_repin_d_work_tax_edge`
```

### Przyczyna: dowiedziona co do awarii w teście; warunki sprzętowo-kompilatorowe są hipotezą

Dowiedzione (log i kod):

- Log CI, joby 158155870633 (Public parity) i 158155870167 (Native Windows parity): panika w `tests/p6_repin_d_work_tax_edge.rs:40:9`, `w={"f":"-0"} r={"f":"-0"} got=-0.0 exp=0.0`.
- Kod: `rust-port/engine/src/domain/work_tax.rs:57` (`work.floor().max(0.0)`) i `:61` (`rate.max(0.0)`). Test porównuje bity (`to_bits`), więc `-0.0` ≠ `0.0`. Web: `Math.max(0, -0)` daje `+0` (zgodnie z definicją JS).
- Ostatni przebieg z zielonym testem: 50989062777 (`d4a2c773c`). Pierwszy czerwony: 51027396739 (`c0cddcbb2`). Oba z rustc 1.100.1 (`20ddd0171 2026-11-25`).
- Porównanie blobów (r3): identyczne są `work_tax.rs` (`65294cc56`), `tests/p6_repin_d_work_tax_edge.rs` (`3ff0799b9`), `Cargo.lock` (`e29467f96`) i `.github/workflows/rust-engine.yml` (`bc6b822ed`). Wektorów `web-vectors-edge.json` nie sprawdzono w tej rundzie (ścieżki nie ustalono).
- Różnice w `rust-port/engine` między `d4a2c773c` a `c0cddcbb2` (`git diff --name-only`): 13 plików: `Cargo.toml`; `src/domain/mapgen/rivers_a/{grow,walk}.rs`; `src/domain/mapgen/rivers_b/{coast_grow,trace}.rs`; `src/domain/mapgen/rivers_e2/{generate,topup}.rs`; `src/domain/playable.rs`; `src/domain/playable/first_city.rs`; `src/domain/playable_map_gen.rs`; `tests/p6_sesja_ai_a.rs`; `tests/playable_map_generation.rs`; `tests/playable_mapgen_d1b.rs`. Zmiana w `Cargo.toml` to wyłącznie dopisany blok profilu (komentarz i dwie sekcje): `[profile.dev] opt-level = 1` (linie 18-19 w `5aa0efdb9`) oraz `[profile.dev.package."*"] opt-level = 2` (linie 21-22). W `d4a2c773c` żadnej z tych sekcji nie ma (0 trafień `[profile.dev]`), w `c0cddcbb2` i w bazie są. Zmiany w pozostałych 12 plikach nie zostały zbadane pod kątem wpływu na test. Przyczynowość profilu potwierdza dopiero reprodukcja w sekcji „Odtworzenie w realnym kodzie” (poniżej).
- Blok `[profile.dev]` weszedł do bazy przez `9d9d47ad9` (2026-12-22 07:19 UTC, SESJA-MAPA-A runda 2): `Cargo.toml` +9 / −0 (GitHub API, `commits/9d9d47ad9`); `1e24318c9` nie ma `[profile.dev]`, `9d9d47ad9` ma; ostatnia zmiana `Cargo.toml` przed bazą. `9d9d47ad9` JEST przodkiem bazy (API `compare/9d9d47ad9...5aa0efdb9`: `ahead`, `ahead_by` 270, `behind_by` 0). Wcześniejszy zapis „NIE jest przodkiem” i „merge 33de3426a” były błędne: lokalny `merge-base` w płytkim klonie daje fałszywe „nie”, a `33de3426a` (granica płytkiego klonu, rodzice `263e451e7`, `d25bf76ec`) nie dotyka `Cargo.toml`. Korekta r4 (`15-obrona-r4.md`).

Odtworzenie w realnym kodzie (Obrona r2): `cd rust-port/engine`, `cargo test --locked --test p6_repin_d_work_tax_edge edge_tax_for_work`, rustc 1.100.1 lub 1.97.0, `CARGO_PROFILE_DEV_OPT_LEVEL` zmieniany tylko tam, gdzie tabela to podaje (zmienna dotyczy tylko `[profile.dev]`; blok `[profile.dev.package."*"]` z `Cargo.toml` zostaje bez zmian w każdym wierszu):

| rustc | `opt-level` profilu dev | wynik `edge_tax_for_work_amount_bitexact` |
|---|---|---|
| 1.100.1 | 1 (wartość z `Cargo.toml`, jak w CI) | **FAILED**: `w={"f":"-0"} r={"f":"-0"} got=-0.0 exp=0.0` (2 uruchomienia, ten sam komunikat co w logu CI) |
| 1.100.1 | 0 | ok |
| 1.100.1 | 2 | ok |
| 1.100.1 | 3 | ok (`-v` potwierdza `opt-level=3` dla `civ_engine`) |
| 1.97.0 (lokalny) | 1 | ok |

Sonda wyizolowana (Obrona r2): kopia ciała `tax_for_work_amount` (`work_tax.rs:55-63`) w osobnym pliku poza repo, wejście `black_box(-0.0)`, `black_box(-0.0)`, `rustc -C opt-level=N`:

| rustc | O0 | O1 | O2 | O3 |
|---|---|---|---|---|
| 1.97.0 | `0.0` | `0.0` | `0.0` | `0.0` |
| 1.100.1 | `0.0` | **`-0.0`** | **`-0.0`** | **`-0.0`** |

Ta tabela zgadza się z tabelą Operatora, ale tylko dla wyizolowanej funkcji.

Wnioski i korekty:

- Operator twierdził, że awaria wymaga „rustc z CI i `opt-level >= 1`”. W realnym teście to NIE jest prawda: na 1.100.1 test pada tylko przy `opt-level = 1`, a przy 0, 2 i 3 przechodzi. Sonda wyizolowana daje `-0.0` dla O1–O3, więc nie przenosi się wprost na test. Dlaczego kodegen przy O2/O3 w teście zachowuje `+0` (inlining, kontekst pętli po 484 wektorach), jest NIEUSTALONE.
- Dowiedzione: wynik wyizolowanej funkcji dla `(-0.0, -0.0)` na 1.100.1 zależy od `opt-level` (tabela sondy). HIPOTEZA: źródłem jest zależność `max` od kodegenu dla `±0`, a nie błąd w kodzie silnika. Nie sprawdzono dokumentacji `f64::max` ani assemblera.
- Lokalna bramka na 1.97.0 nie pokazała awarii: test w realnym kodzie przechodzi (opt-level 1), a sonda wyizolowana daje `0.0` dla O0–O3. Dlatego sama bramka lokalna nie wykrywa tej awarii.

HIPOTEZA (niesprawdzona): inne `.max(0.0)` w `rust-port/engine/src` (115 linii, `git grep -F -c '.max(0.0)' 5aa0efdb9 -- rust-port/engine/src`) mogą mieć ten sam problem tam, gdzie wejściem bywa `-0.0`.

### Czy coś jest zamaskowane

- Kroki po padającym **pobiegły i są zielone** na obu systemach: Clippy, Benchmark profile compile, benchmark smoke (wypisał 5 linii `checksum`).
- `--no-fail-fast` działa: pozostałe binarki testowe pobiegły, padł 1 target.
- Maskowanie zostaje wewnątrz testu: pętla po 484 przypadkach kończy się na pierwszym błędzie. Kolejne przypadki tej funkcji są nieustalone.

## Czerwone historyczne na wip, już naprawione

„W bazie” = commit jest przodkiem bazy. Klon jest płytki (`.git/shallow`; z bazy osiągalne lokalnie 182 commity). Lokalny `git merge-base --is-ancestor` daje wynik wiarygodny tylko dodatni; wynik ujemny dla SHA spoza tej historii jest fałszywy. Dlatego przynależność sprawdzono przez API `compare` (`compare/<SHA>...5aa0efdb9` ze statusem `ahead` i `behind_by=0` = przodek bazy). Korekta r4, `15-obrona-r4.md`.

| Awaria | Przebiegi i dowód z logu | Naprawa w bazie | Pozycja D5 |
|---|---|---|---|
| engine: `tauri_shell_wires_the_same_command_and_event_contract` | m.in. 50897736154 do 51102995567; `bridge_contract.rs:1522` (wcześniej `:1519`), `left: 6, right: 2` | `cc20afa96`; test `ok` w 51204577778 na obu systemach | 4: warunek odczytu spełniony |
| engine: `skeleton_headers_name_full_owner_ids_from_table` | 50871680208 do 50920586485; `p6_m00_skeleton.rs:143`, brak linii `Temat wlasciciel:` w `mapgen/generate.rs` | `3ca02a488` (zmienia linię 2 `rust-port/engine/src/domain/mapgen/generate.rs` z `//! Owner topic:` na `//! Temat wlasciciel:`; przodek bazy wg API `compare`, korekta r4); test `ok` w 51204577778 | brak, zamknięte |
| engine: Clippy | 50778393185; m.in. `cluster_layout.rs:737`, `masks.rs:599` | Clippy zielony w 51204577778; commita nie ustalano | 17 (pokrewna) |
| renderer: błąd kompilacji | 51230284889, 51232625860, 51237238197; `E0063 missing field sort_center`, `src/gpu/territory.rs:51` | `d6216977`; zielono od 51239214930 | brak, zamknięte |
| renderer: `whole_unicode_table_agrees_on_european_scripts` | 51113735049, 51124271187; `text_upper.rs:96`, `U+0277`, `U+027C` | `35de82a27`; zielono w 51257829252 | brak, zamknięte |
| renderer: plik workflow odrzucony | 36 przebiegów, patrz K5 | `d7116a5c7` | 16 (zapobieganie) |

W przebiegach renderera z E0063 kroki `Tests (CPU only)` i `Tests (feature gpu)` miały status `skipped`: czerwony Clippy maskował tam testy. Obecny plik nadal nie ma `if: success() || failure()` przy tych krokach (KANDYDAT 4).

## K5. Rodzaje niezielonych przebiegów na wip

| Workflow | Razem | success | failure: joby pobiegły | failure: zły plik | cancelled |
|---|---|---|---|---|---|
| rust-engine | 64 | 1 | 37 | 0 | 26 |
| rust-renderer | 87 | 7 | 36 | 36 | 8 |
| frontend-v2 | 29 | 29 | 0 | 0 | 0 |
| tauri-windows | 1 | 1 | 0 | 0 | 0 |

- **Awaria i anulowanie są rozróżnialne** po `conclusion`. W 3 sprawdzonych anulowanych (51201926534, 51204577789, 51237161591) adnotacja brzmi `Canceling since a higher priority waiting request for ... exists`, czyli `concurrency`. Pozostałych 31 nie sprawdzano.
- **Zły plik workflow ma `conclusion=failure`**, więc sam wynik go nie odróżnia. Rozpoznanie: nazwa przebiegu równa ścieżce pliku i 0 jobów (0 jobów sprawdzono na 51201924031 i 51202005128, resztę policzono po nazwie). Seria: 51134812701 (2026-12-22 18:21) do 51202005128 (23:51).
- Przyczyna z kodu: `${{ runner.temp }}` w `env` na poziomie joba (`rust-renderer.yml:101-102` w `a1c2176f2`, `00da6cc8b`, `e3826e39a`), gdzie kontekst `runner` jest niedostępny. W `6e346e9e2` tych linii nie ma i joby znów powstają. API nie podaje treści błędu parsera.
- Renderer (r3, GitHub API `workflows/rust-renderer.yml/runs?branch=…`, wszystkie strony): 87 przebiegów = 7 success + 72 failure + 8 cancelled. Wiersz K5 wyżej w r2 miał 86 i 6 success, bo przebieg `51273882111` był wtedy w toku (`conclusion` null); po zakończeniu jest success.
- Jedyny zielony przebieg rust-engine na wip to 50860350753 (`43e94b86a`, 2026-12-21).

## Poszlaka z innej gałęzi

Przebieg 51215830016, `rust-port-wip/claude-r3d-granice-fc`, `95388d11a`, 2026-12-23 01:11: **to nie jest przebieg wip**. Joby „Public parity, tests, clippy and benchmarks” i „Native Windows parity, tests, clippy and benchmarks” padają na tym samym jednym teście z tym samym wynikiem; „civ-i18n (fmt, test, clippy)” zielone. `95388d11a` jest przodkiem bazy, a pliki z filtra rust-engine są w nim identyczne jak w bazie.

## Kandydaci

1. **ENGINE-MAX-ZERO-ZNAK** (pilny, jedyna otwarta czerwień): naprawa znaku zera w `work_tax.rs:57,61` i przegląd pozostałych `.max(0.0)`. Weryfikować na rustc 1.100.1 w realnym teście z profilem dev z `Cargo.toml` (`opt-level = 1`, jedyna zaobserwowana konfiguracja z awarią); zmiana profilu sama w sobie nie jest poprawką: pokazuje tylko, że przy innym `opt-level` test przechodzi, nie usuwa przyczyny w `work_tax.rs`. To kod silnika, więc przydział należy do orkiestratora.
2. **TOOLCHAIN-SPOJNOSC**: CI bierze `stable` (dziś 1.100.1), sesja ma 1.97.0. Lokalne bramki nie wykrywają takich awarii.
3. **TAURI-CI-WIP**: push na wip nie uruchamia żadnego workflow kompilującego Rusta z `src-tauri`; `rust-port/client` i `rust-port/view-model` nie mają własnych testów w CI. Najtańszy pierwszy krok: ręczny `workflow_dispatch` tauri-windows na tipie (wymaga zgody, tu nie uruchomiono).
4. **RENDERER-MASKOWANIE**: `if: success() || failure()` i `--no-fail-fast` w krokach testów renderera.
5. **ENGINE-FILTR-PATHS**: dopisać do filtra rust-engine pliki czytane przez testy (`src-tauri/src/lib.rs`, `locales/**`, `rust-port/view-model/**`, pliki renderera).

Dane dla poz. 2: `pick_auto_improvements_matches_pinned_web_vectors` to jedyny test oznaczony w logach jako trwający ponad 60 s (oba systemy).

## Nieustalone

- Wyniki kolejnych z 484 przypadków padającego testu (test zatrzymuje się na pierwszym błędzie).
- Dlaczego w realnym teście na 1.100.1 przechodzą `opt-level` 0, 2 i 3, a wyizolowana funkcja daje `-0.0` dla O1–O3 (kontekst inliningu / kodegenu).
- Stan `src-tauri` na tipie (brak przebiegu).
- Przyczyny starszych czerwonych: rust-engine 24 z 37 (przed 50778393185), rust-renderer 31 z 36 z jobami. Logów nie czytano.
- Commit naprawiający Clippy z 50778393185.

## Dowody

- `gh api repos/maciejsieracki/the-game/actions/workflows/<plik>/runs?branch=rust-port-wip/civ3-claude-20261220&per_page=100&page=N`, `actions/runs/<id>/jobs`, `actions/jobs/<id>/logs`, `check-runs/<id>/annotations`.
- K1: `git diff --name-only <SHA> 5aa0efdb9 -- <ścieżki filtra>`.
- Obrona r2, tip i filtry: `git fetch origin rust-port-wip/civ3-claude-20261220` (tip w r2 `0a2862856`; w r3 `2d2388173`); `git log --oneline 5aa0efdb9..origin/rust-port-wip/civ3-claude-20261220`; `git diff --name-only 5aa0efdb9 origin/rust-port-wip/civ3-claude-20261220`; filtry `paths` z `git show 5aa0efdb9:.github/workflows/*.yml`.
- Obrona r3, stan tipu: `git log --oneline 5aa0efdb9..origin/rust-port-wip/civ3-claude-20261220` (7 commitów); `git show --name-only --format= <SHA>` dla każdego; `git diff --name-only <SHA> <tip> -- <filtry>`; `gh api repos/maciejsieracki/The-Game/actions/runs/51273882111` i `.../jobs`; `gh api repos/maciejsieracki/The-Game/commits/2d2388173/check-runs` (total 0).
- Obrona r2, nazwy i czasy jobów: `jobs-<id>.json` (pole `name`, `started_at`, `completed_at`) dla 51204577778, 51257829252, 51129728777, 50624195667; czasy zgodne z tabelą.
- Obrona r2, ancestry: `git merge-base --is-ancestor 9d9d47ad9 5aa0efdb9` → rc=1 i `git log -S'[profile.dev]' ...` → `33de3426a` to wyniki płytkiego klonu i są BŁĘDNE (korekta r4: `9d9d47ad9` jest przodkiem bazy wg API; źródłem `[profile.dev]` jest `9d9d47ad9`, nie `33de3426a`).
- Korekta r4, ancestry i historia pliku: `gh api repos/maciejsieracki/The-Game/compare/<SHA>...5aa0efdb9`; `gh api .../commits?sha=5aa0efdb9&path=<plik>`; `gh api -H "Accept: application/vnd.github.raw" .../contents/<plik>?ref=<SHA>`; `gh api .../commits/<SHA>` (pole `files`).
- Obrona r2, reprodukcja w realnym kodzie: w `rust-port/engine` (`--locked`, `CARGO_TARGET_DIR` = katalog `.target` w worktree tematu, usunięty po bramce; `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`) `cargo test --test p6_repin_d_work_tax_edge edge_tax_for_work` z rustc 1.100.1 (`/tmp/claude-0/s/978716030049/scratchpad/ev-rustup/toolchains/1.100.1-x86_64-unknown-linux-gnu/bin/rustc`, `rustc 1.100.1 (20ddd0171 2026-11-25)`) i z lokalnym 1.97.0; wyniki w tabeli „Odtworzenie”. Katalog wynikowy usunięty po bramce.
- Obrona r2, sonda wyizolowana: `rustc -C opt-level=N p.rs` dla kopii `tax_for_work_amount` z `work_tax.rs:55-63`, `black_box(-0.0)` dla obu argumentów. Kod sondy: `/tmp/claude-0/s/978716030049/scratchpad/obrona-r2-probe/p.rs`; wyniki: `/tmp/claude-0/s/978716030049/scratchpad/obrona-r2-probe/probe-results.txt`. Logi testów realnego kodu: `/tmp/claude-0/s/978716030049/scratchpad/obrona-r2-test-o1.log`, `obrona-r2-test-o.log`, `obrona-r2-test-rerun.log`.
- Obrona r5, K1 (tip, filtry, listy): `git fetch origin rust-port-wip/civ3-claude-20261220`; `git log --oneline 98b619ace..origin/…`; `git diff --name-only <SHA> <tip> -- <filtry>` dla SHA przebiegów z tabeli i tipów `0ca5ba309`, `5f44dc5ba`; `git diff --name-only 659faae09 5aa0efdb9 -- src-tauri` (336) i `… 659faae09 0ca5ba309 -- src-tauri` (339), pełne listy w `10a-zalacznik-K1-tauri-windows.txt`; filtry `paths` z `git show 5aa0efdb9:.github/workflows/<plik>.yml`; `gh api repos/maciejsieracki/The-Game/actions/runs/51278750001` i `…/jobs` (conclusion success, job „Typecheck i harness:mapa-duza” success); `gh api …/actions/runs/51279417140` (in_progress).
