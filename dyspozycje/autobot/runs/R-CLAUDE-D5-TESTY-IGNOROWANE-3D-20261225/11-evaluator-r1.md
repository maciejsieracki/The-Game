# 11-evaluator-r1 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Reczny przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera; strona przebiegu mowi, ktore dzialaja, ktore nie i jakie wypisaly pomiary.
ZMIANY/COMMIT: ocenianie commit `e893f36b1cdda4f16b496ee8369eef693561ab5d` (gałąź `claude-wip/d5-ignorowane-3d`, rodzic `e5fad4d3f6`). Diff wzgledem `e5fad4d3f6` (7 plikow, bez raportow): `.github/workflows/tauri-gpu3d.yml` (+67), `tools/bramki-przed-push.map.json` (+33/-1), `tools/ignorowane-testy-lista.json` (+230), `tools/ignorowane-testy.mjs` (+406), `tools/ignorowane-testy.test.mjs` (+207). Wszystkie w allowliscie tematu (plus katalog runu). Brak zmian w kodzie Rust, `Cargo.toml`, `Cargo.lock`, `gra/`. Diff wzgledem bazy 38e8e9e9 zawiera scalone wip (poz. 74, D2, D1 i inne) — poza zakresem tematu, nie oceniane.
Oceniany worktree: `/tmp/claude-0/s/978716030049/scratchpad/eval-Y-IGNOROWANE-3D-20261225-r1` (detached, usuniety na koncu).

## Ustalenia

1. [wazne, G3] `.github/workflows/tauri-gpu3d.yml:121-123`: workflow-level `concurrency` ma `group: tauri-gpu3d-${{ github.workflow }}-${{ github.ref }}` i `cancel-in-progress: true`. Reczny przebieg (`workflow_dispatch`, `testy_ignorowane=true`) dzieli grupe z przebiegami push/PR na tej samej galezi. Skutki: (a) kazdy push na `claude-wip/d5-ignorowane-3d` w trakcie recznego przebiegu (job `ignorowane` trwa do 240 min) anuluje ten przebieg, wiec strona przebiegu nie powstaje; (b) reczny dispatch anuluje trwajacy przebieg push tej samej galezi (w tym gate gpu3d). To jest blokowanie push, a G3 wymaga, by job nie blokowal zadnego push. Raport 10-operator-r1.md odnotowuje anulowanie jako ograniczenie, ale go nie usuwa. Oczekiwana poprawka: rozdzielic grupy, np. `group: tauri-gpu3d-${{ github.workflow }}-${{ github.ref }}-${{ inputs.testy_ignorowane && 'reczny' || 'auto' }}` (na push/PR `inputs` jest puste, wiec zachowanie push/PR i zwyklego dispatchu bez flagi pozostaje bez zmian). Dodac do raportu zdanie, ze reczny przebieg nie anuluje ani nie jest anulowany przez push.
2. [drobne, G4/G2] `.github/workflows/tauri-gpu3d.yml`, job `ignorowane`: `timeout-minutes: 240` z komentarzem „14 tests with a 900 s limit each, plus the builds”. Najgorszy przypadek to 14 x 900 s = 210 min samych testow plus budowy, apt, instalacja Rust. Po przekroczeniu limitu job jest zabijany, a Step Summary powstaje dopiero na koncu kroku (`tools/ignorowane-testy.mjs`, `uruchomPrawdziwie` i `main`), wiec raport przepada. Oczekiwana poprawka: podniesc limit joba (maksimum hostowanych runnerow GitHub to 360 min) albo dopisywac sekcje do `GITHUB_STEP_SUMMARY` po kazdym tescie. Poprawic komentarz, zeby liczba byla zgodna z limitem.
3. [drobne, G4] `tools/ignorowane-testy.mjs`, funkcja `uruchomPrawdziwie`, `deps.zbuduj`: `spawnSync` budowy nie ma limitu czasu (limit `limitSekund` dotyczy tylko uruchomienia testu). Zawieszona kompilacja zatrzyma caly job do limitu joba i zgubi wyniki wszystkich pozostalych testow, co kłóci sie z G4 („jeden padniety nie zatrzymuje pozostalych”). Oczekiwana poprawka: dodac `timeout` do `spawnSync` budowy (np. 3600 s) i zamieniac przekroczenie na blad grupy.
4. [drobne, G2] `tools/ignorowane-testy.mjs`, `formatujPodsumowanie`: `.slice(0, 80)` cicho obcina linie pomiarow kazdego testu bez znacznika. W tym przebiegu najdluzszy blok to 42 linie (T03), wiec dzis nic nie ginie. Oczekiwana poprawka: dopisac `(obcieto, N linii)` albo usunac limit.

Ustalenia 2-4 maja charakter drobny. Ustalenie 1 wystarcza do FAIL, poniewaz dotyczy wprost kryterium G3.

## G1 — spis (policzony sam)

- `grep -rn '#\[ignore' src-tauri/src rust-port/renderer` w `e893f36b1c`: src-tauri/src/gpu3d 11 atrybutow (runtime.rs x2, resize_leak_tests.rs, map_ui_tests.rs, scene.rs x3, siege_tests.rs x3, state_event.rs), rust-port/renderer/tests 3 (pick_terrain_accel.rs, view_frame_objects.rs x2). Razem 14. Rejestr (poz. 84) podaje 9 + 3 = 12 i cytuje `runtime.rs:2498` (faktycznie 2577 atrybut / 2579 fn). Wpisy w `rust-port/renderer/tests/gpu_offscreen.rs:8` to tekst komentarza, nie atrybut.
- Lista `tools/ignorowane-testy-lista.json`: 14 wpisow (T01–T14), zgodne z zrodlem: `node tools/ignorowane-testy.mjs --straznik` = OK, 14 z 14.
- Pola (plik, funkcja, powod, dzial, gpu, zapisuje, profil, feature) zgodne z raportem Operatora. Dzialy: gpu3d = D2 OKNO (ZADANIA-DZIALOW.md:88), renderer = D1 (ZADANIA-DZIALOW.md:7). Zgodne z dispatchem.

## G2 — przebieg wlasny na lavapipe

Warunki: worktree `eval-Y-…-r1` na `e893f36b1c`, `node tools/ignorowane-testy.mjs --uruchom` (ten sam runner co CI), toolchain 1.100.1, `CARGO_BUILD_JOBS=2`, `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_{DEV,TEST}_DEBUG=0`, `CARGO_PROFILE_TEST_OPT_LEVEL=1` (jak w CI), `REQUIRE_GPU=1`, limit 900 s na test, kazdy test osobno. Dla potrzeb lokalnych podstawiono pusty `src-tauri/frontend-v2/dist/index.html` (tylko w worktree, wymagany przez tauri-build; nie w commicie).

Wynik: **14 z 14 OK, niedzialajacych 0**, zadnego SKIPPED, zadnego „running 0 tests”.

| id | test | wynik | real s | user s |
|---|---|---|---|---|
| T01 | perf_large_map_frame_times | OK | 107.6 | 135.3 |
| T02 | perf_window_frame_handoff | OK | 114.4 | 122.9 |
| T03 | battle_over_a_drawn_map_changes_free_gpu_resources | OK | 70.8 | 72.8 |
| T04 | map_ui_cost_168x120 | OK | 28.4 | 28.2 |
| T05 | window_decor_cost_168x120 | OK | 37.2 | 36.9 |
| T06 | window_overlay_cost_168x120 | OK | 38.3 | 38.1 |
| T07 | window_unit_owner_cost_168x120 | OK | 45.8 | 45.2 |
| T08 | perf_bars_to_the_camera | OK | 25.5 | 25.3 |
| T09 | perf_siege_step_and_frame | OK | 48.4 | 48.3 |
| T10 | perf_battle_panels | OK | 29.4 | 29.1 |
| T11 | perf_refresh_reads_on_the_largest_map | OK | 504.9 | 500.8 |
| T12 | pick_timing_168x120 (release) | OK | 0.3 | 0.2 |
| T13 | cost_168x120 | OK | 9.4 | 9.2 |
| T14 | cost_168x120_batches | OK | 1.0 | 0.8 |

Uwagi do czasow: przebieg byl na 4 rdzeniach dzielonych z innymi tematami (w pewnym momencie OOM zabil jeden proces node spoza tego runu), wiec czasy nie sa porownywalne z PRZED/PO Operatora (inny poziom optymalizacji, inne obciazenie). User ~ real, testy sa jednowatkowe.
Dowod adaptera (nie tylko zielony wynik): osobny przebieg T03 z `--nocapture` pokazal `llvmpipe (LLVM 20.1.2, 256 bits)` i `test result: ok. 1 passed; 0 failed`.
Obserwacja (nie zmieniam, G6): log T03 wypisuje „hal counters UNAVAILABLE (all 0 …)”, czyli licznik zasobow GPU w tym tescie nie mierzy wycieku na tym backendzie. Zielony wynik T03 jest slabszy, niz sugeruje nazwa testu. Do wlasciciela D2.

## G3 — uruchamianie na zadanie

- Job `ignorowane` w istniejacym pliku z `workflow_dispatch` i wejsciem `testy_ignorowane` (boolean, domyslnie false). Job ma `if: github.event_name == 'workflow_dispatch' && inputs.testy_ignorowane`, wiec push/PR go nie uruchamiaja. Uzasadnienie wyboru (plik juz jest znany GitHubowi) przyjmuje sie.
- Polecenie z raportu Operatora (`gh api -X POST repos/.../actions/workflows/tauri-gpu3d.yml/dispatches -f ref=… -F inputs[testy_ignorowane]=true`) jest poprawnej postaci, NIE uruchamiane (bez push i bez dispatchu).
- Blokada push: patrz ustalenie 1 (FAIL).

## G4 — czerwien

- Kod: `REQUIRE_GPU=1` ustawiany dla kazdego testu; SKIPPED w wyjsciu = FAIL; zero testow = FAIL; brak linii `running 1 test` lub `ok. 1 passed; 0 failed` = FAIL; kazdy czerwony nazwany w logu (`CZERWONY …`) i w tabeli; jeden czerwony nie przerywa reszty (test jednostkowy `uruchomWszystkie`).
- Brak adaptera nie sprawdzilem ponownie (Operator ma przebieg bez adaptera: 4 czerwone z nazwami); moj przebieg z adapterem dal 14 zielonych. Pozostale zastrzezenia: ustalenia 2 i 3.

## G5 — straznik

- `node tools/ignorowane-testy.mjs --straznik` = exit 0 (`OK: 14 #[ignore] w zrodle, 14 wpisow na liscie`).
- Wpiety w job `gpu3d` (krok po Checkout) i w job `ignorowane`; sciezki `pull_request`/`push` obejmuja `src-tauri/**`, `rust-port/renderer/**` i pliki straznika; lokalnie: bramka `ignorowane-testy` w `tools/bramki-przed-push.map.json` z regula dla sciezek zrodel Rust.
- Mutacje (na kopii zrodel w osobnym katalogu, bez przebudowy):
  - M2 (atrybut zdjety z T04 `map_ui_cost_168x120`): exit 1, „wpis z listy bez #[ignore] w kodzie”.
  - M3 (`#[ignore]` bez powodu): exit 1, „brak powodu”.
  - M4 (zmiana nazwy T14): exit 1, „#[ignore] spoza listy” i „wpis z listy bez #[ignore]”.
  - M1 (nowy `#[ignore]` poza lista): moja proba byla nieczysta (dolozylem atrybut obok istniejacego, wiec wykryto „nie stoi przed funkcja”, nie galaz „spoza listy”). Galaz „spoza listy” pokryta testem jednostkowym `porownaj: a new #[ignore] outside the list is red`, ktory przechodzi.
  - Po przywroceniu kopii straznik zielony (exit 0).

## G6 — lista niedzialajacych

Zero niedzialajacych testow w tym przebiegu. Zgodnie z G6 niczego nie naprawiam. Dzialy wlascicieli: D2 (T01–T11), D1 (T12–T14). Notatki z raportu Operatora o progach (`pick_timing_168x120` asertuje avg/p99 < 1 ms; `view_frame_objects.rs` asertuje liczby; `scene.rs:4360` asertuje liczbe dekoracji) potwierdzam jako prawdziwe, sa poza zakresem tematu.

## G7 i G8 — mutacje i bramki (wlasny przebieg, `e893f36b1c`)

- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 500/500 zielone.
- `node --test tools/ignorowane-testy.test.mjs`: 17/17.
- `node --test tools/gpu3d-czasy.test.mjs`: 22/22.
- `node --test tools/bramki-przed-push.test.mjs`: 65/65 (w tym K2: sciezki workflow, bramki, rozbieznosc `cargo test --locked --features gpu3d`).
- `actionlint .github/workflows/tauri-gpu3d.yml`: exit 0.
- `tools/rust-testy-po-lint.mjs`, `tools/rust-lint-coverage.mjs`, `tools/cargo-locked-check.mjs`, `tools/cargo-lock-wersje.mjs`, `tools/msrv-spojnosc.mjs`: exit 0.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9`: 0 trafien, 24 ostrzezen (nie blokuja).
- `git diff --check e5fad4d3f6 HEAD` (bez katalogu runow): exit 0.
- Poz. 74: `a0912113f7` (`rust-port-wip/claude-d5-gpu3d-wolne-fc`) jest przodkiem `e893f36b1c` (scalone w wip). `git merge-tree --write-tree HEAD a0912113f7`: exit 0, bez konfliktu (drzewo `36dfe08759`). Zmiany w `tauri-gpu3d.yml` wzgledem `a0912113f7` to same dodania (+67), bez usuniec z poz. 74. Raport Operatora o konflikcie jest nieaktualny, zgodnie z dopiskiem dzialu.
- Rejestr: poz. 84 w ZADANIA-DZIALOW.md nadal podaje 9 + 3 i zla linie (2498). Nie jest to w allowliscie tematu. Do aktualizacji przy integracji.

## BLOKADY

Brak blokad technicznych. Przebieg zrobiony na lavapipe, bez push, merge, PR, zmian w `gra/` i bez natywnej aplikacji Tauri. Worktree Evaluatora i `.target` usuniete po bramkach.

## RUNDY

1/5 (ocena rundy 1, wynik FAIL: jedno ustalenie wazne, trzy drobne).

## NASTĘPNY KROK

Operator r2 (ta sama gałąź, to samo ID): ustalenie 1 (rozdzielenie grupy `concurrency` dla przebiegu recznego) i, jesli Operator uzna za zasadne, ustalenia 2–4. Potem Evaluator r2 i Final Control. Po integracji: przebieg recznego joba dopiero po push przez wlasciciela.

DEPLOY/PUSH: NIE WYKONANO
