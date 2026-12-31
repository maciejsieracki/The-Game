# 37 — Final Control, runda 7 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary.

## ZMIANY/COMMIT

- Oceniany stan: `00e17c4b64ed084309b0e9d38070fe3d918e9278` (świeży worktree, usunięty po pracy).
- Merge-base z `origin/rust-port-wip/civ3-claude-20261220` (`ede04721a5`): `62a2ddbdfd1ae9d53909383af6607dfab17ebea6`.
- Zakres względem merge-base: `.github/workflows/tauri-gpu3d.yml`, `tools/ignorowane-testy{.mjs,.test.mjs,-lista.json}`, `tools/bramki-przed-push.map.json`, katalog runu. Zgodny z allowlistą. Zero zmian w kodzie Rust, `Cargo.toml`, `Cargo.lock` i `gra/`.
- Zakres rundy 7 (od `ec1b6dbb11`): wpis T17, liczby w komentarzu joba i w liście (17 testów, 255 min, 555 min), pliki runu.
- Nic nie poprawiałem ani nie commitowałem. Ten raport jest zapisany w worktree tematu, niezacommitowany.

## Zarzuty

Brak zarzutów, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| G1: spis wszystkich `#[ignore]` z polami | `grep -rnE '^\s*#\[\s*(ignore\|cfg_attr...)'` po `src-tauri` i `rust-port/renderer`: 17 trafień (14 + 3). Lista ma 17 wpisów z polami plik, funkcja, powód, gpu, profil, środowisko, zapis. Numery linii nie są w liście (R2). | spełnione |
| G2: każdy test uruchomiony na lavapipe, osobno, z limitem, czasem i pomiarem | `node tools/ignorowane-testy.mjs --uruchom` (Rust 1.100.1, środowisko jak w jobie): rc=0, 17 z 17 zielone, każdy z `running 1 test` i `1 passed`; tabela niżej | spełnione |
| G3: job tylko na żądanie, nie blokuje push | `tauri-gpu3d.yml`: input `testy_ignorowane` (domyślnie false); job `ignorowane` z `if: github.event_name == 'workflow_dispatch' && inputs.testy_ignorowane`; osobna grupa concurrency `reczny`. Uzasadnienie wyboru: dopisek rundy 2. `actionlint` rc=0. Część w raportach Operatora: patrz niżej | spełnione (z pliku) |
| G4: brak adaptera, pominięcie, zero testów czerwienią; padnięty nie zatrzymuje reszty; Step Summary bez progów | `node --test tools/ignorowane-testy.test.mjs`: 41/41, w tym "empty filter (running 0 tests) is red", "SKIPPED without an adapter is red", nieznane `--tylko` jest błędem. `--tylko T99` i samo `--tylko`: rc=2. Przebieg zapisał Step Summary z sekcją każdego testu. Rzeczywistego przebiegu bez adaptera nie powtarzałem | spełnione |
| G5: strażnik w jobie i w bramkach lokalnych, powód wymagany | `--straznik`: rc=0, "17 w zrodle, 17 wpisow". Krok strażnika jest w jobach `gpu3d` i `ignorowane`; bramka `ignorowane-testy` w mapie. `#[ignore]` bez powodu: rc=1 | spełnione |
| G6: niedziałające nazwane, nie naprawiane | Przebieg: "Niedzialajacych testow: 0". Kod Rust bez zmian. Każdy wpis ma `dzial` | spełnione |
| G7: trzy mutacje czerwienią | Na kopii: nowy `#[ignore]` rc=1 (wskazany `brand_new_probe` i pola wpisu); test z listy usunięty z kodu rc=1 ("wpis z listy bez #[ignore]"); pusty filtr: test jednostkowy "running 0 tests is red" zielony. Dodatkowo usunięty wpis T17 rc=1 | spełnione |
| G8: bramki | `actionlint .github/workflows/*.yml` rc=0; `node --test tools/*.test.mjs tools/i18n/*.test.mjs` 756/756; `rust-testy-po-lint` (violations=0, testy 32/32); `rust-lint-coverage` rc=0 (missing=0, stale=0); `cargo-locked-check` 0 naruszeń; mapa bramek z K2 66/66; `check-new-code-en --base 38e8e9e9` rc=0 (0 trafień, 42 ostrzeżenia); `git diff --check 62a2ddbdf 00e17c4b` i `ec1b6dbb11 00e17c4b` rc=0 | spełnione |
| Dodatkowe (dispatch): `git merge-tree` z poz. 74 / bieżącym wip | Poz. 74 jest już na wip. `git merge-tree --write-tree 00e17c4b origin/...` rc=0, bez konfliktów; wip od `62a2ddbdf` nie zmienia `src-tauri`, `rust-port`, `tools`, `.github` | spełnione |
| R1/R3: wstawienie linii nad testem zostawia strażnika zielonym, mutacje nadal czerwone | 3 puste linie nad testem: rc=0; mutacje G7 rc=1 | spełnione |
| R2: `linia` nieobecna albo informacyjna, czytelnicy zgodni | Brak pola w liście; strażnik, runner i 41 testów zielone | spełnione |
| R4: bramki na bieżącym wip | jak G8; merge z bieżącym wip czysty | spełnione |
| U1: każdy nowy `#[ignore]` na liście | 17/17 | spełnione |
| U2: dopisane testy uruchomione, wynik i czas | T15, T16, T17 OK (tabela niżej) | spełnione |
| U3: bramki | jak G8 | spełnione |
| U4: komunikat strażnika mówi, co dopisać | Komunikat z mutacji podaje plik `tools/ignorowane-testy-lista.json`, tablicę `testy` i 15 pól | spełnione |
| R7: wpis T17, test uruchomiony, liczby poprawione, 360 min sprawdzone | T17 OK 68,9 s; liczby 17 / 255 / 555 zgodne z kodem (17 x 900 s = 255 min; 5 x 3600 s = 300 min). Lokalnie cały przebieg z budowami trwał 36 min (00:30:53 do 01:06:55, 4 rdzenie), więc 360 min wystarcza z zapasem; teoretyczny najgorszy przypadek przekracza limit i komentarz mówi o tym wprost | spełnione |

### Czego nie zmierzyłem

- G3, gotowe polecenie `gh api … dispatches` w raporcie Operatora, oraz tabele G1/G2 w raportach wcześniejszych rund: katalogu raportów nie czytam. Polecenie o wymaganej treści:
  `gh api -X POST repos/maciejsieracki/The-Game/actions/workflows/tauri-gpu3d.yml/dispatches -f ref=<gałąź> -F 'inputs[testy_ignorowane]=true'` (nie wykonane).
- Rzeczywisty przebieg joba na GitHubie: wg dopisku rundy 2 wykona go dział po wypchnięciu gałęzi `-fc`.

## TESTY — G2 (lavapipe, llvmpipe Mesa 25.2.8, limit 900 s na test)

| test | wynik | real s | user s |
|---|---|---|---|
| T01 perf_large_map_frame_times | OK | 30,3 | 30,6 |
| T02 perf_window_frame_handoff | OK | 76,8 | 89,6 |
| T03 battle_over_a_drawn_map_changes_free_gpu_resources | OK | 49,9 | 51,3 |
| T04 map_ui_cost_168x120 | OK | 19,0 | 19,0 |
| T05 window_decor_cost_168x120 | OK | 21,4 | 20,6 |
| T06 window_overlay_cost_168x120 | OK | 20,1 | 19,5 |
| T07 window_unit_owner_cost_168x120 | OK | 20,2 | 19,9 |
| T08 perf_bars_to_the_camera | OK | 23,7 | 23,4 |
| T09 perf_siege_step_and_frame | OK | 34,4 | 34,9 |
| T10 perf_battle_panels | OK | 22,8 | 22,7 |
| T11 perf_refresh_reads_on_the_largest_map | OK | 353,2 | 346,2 |
| T12 pick_timing_168x120 | OK | 0,3 | 0,2 |
| T13 cost_168x120 | OK | 4,9 | 4,7 |
| T14 cost_168x120_batches | OK | 0,8 | 0,8 |
| T15 window_list_cost_168x120 | OK | 21,3 | 21,2 |
| T16 perf_battle_layer | OK | 24,5 | 24,4 |
| T17 perf_battle_frame_over_a_distant_map | OK | 68,9 | 87,1 |

Pomiar T17 (mediana, ms, mapa / bitwa): skala 1: 648,8 / 639,2; skala 1,5: 816,0 / 853,3; skala 2: 840,2 / 774,7. Maszyna była współdzielona.

## Uwagi (nie wymagają poprawki przed integracją)

1. Przebieg `workflow_dispatch` na GitHubie pozostaje do wykonania przez dział przed zgłoszeniem do integracji.
2. `check-new-code-en` daje 42 ostrzeżenia o polskich słowach w `tools/` (nieblokujące, 0 trafień).
3. Wip przesunął się do `ede04721a5` (tylko dokumentacja w badanych ścieżkach); po kolejnym scaleniu strażnik trzeba uruchomić ponownie, bo nowy `#[ignore]` z innego działu go zaczerwieni (zgodnie z zamierzeniem).

BLOKADY: brak
RUNDY: 7/10
NASTĘPNY KROK: dział wypycha gałąź `-fc`, uruchamia przebieg z `testy_ignorowane=true`, potem integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
