STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-WIEZE-20261231
GOAL: Wieże na murze przy ustawieniu, po zniszczeniu i w salwie wyglądają w porcie jak w webie i pilnuje tego stała kontrola.

## Zarzuty
Brak. Nie ma orzeczeń per numer.

## ZMIANY/COMMIT
- Oceniany stan: `837ec9ada14052226d000c27665b02cd85bbe900`, gałąź `claude-wip/d1-bitwa-wieze`, świeży worktree. Kod nie był poprawiany i nic nie commitowałem.
- `merge-base` z bazą dispatchu `53342442` to `53342442`. `merge-base` z bieżącym wip (`ebd0956d`) to `fa08948ffe`. `git merge-tree` z `ebd0956d`: bez konfliktów; od `fa08948ffe` wip nie zmienił `rust-port/renderer`.
- Zakres własnych commitów i rozstrzygnięć obu scaleń mieści się w allowliście (`rust-renderer.yml`, `rust-port/renderer/tests/**`, `tools/web_compare/**`, katalog runu). Wobec `fa08948ffe` nie ma zmian w `rust-port/renderer/src`, `gra/`, engine, view-model, client ani `src-tauri`.
- Gałąź zawiera scalony temat D1-67 (`b79993c03e`, machiny), którego nie ma w wip. Razem z nim przychodzi jego katalog runu, spoza allowlisty tego tematu (uwaga 1).
- Dispatch `452bab9` nie ma dopisków rund; kryteria wziąłem z jego jedynej wersji.

## Kryteria końca (pomiar na 837ec9ada1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: sceny z wieżami ustawionymi, zniszczoną i salwą, ROI na każdą; run.sh medium i high rc 0; progi bez zmian | `WEB_COMPARE_SCENES=all run.sh`: medium rc=0, high rc=0, po 121 scen. Sceny `battle_towers_stone / _palisade / _destroyed / _volley` mają 5 / 3 / 5 / 11 ROI, wszystkie PASS. Maska klatki: medium MAE 0.36-0.37, SSIM 0.9829-0.9831; high 0.17-0.18, 0.9882-0.9884; najgorszy ROI 0.9492 (`shot@tower:70/tail`, high). `compare.mjs`: zero zmian. | spełnione |
| K1: każdy ROI czerwienieje po usunięciu mierzonej części | Medium i high, rc=1 w każdym przypadku. `DROP_LABEL=tower@74/78/82` czerwieni `tower@` i `shadow:tower@` tej wieży w każdej scenie, w której ROI istnieje. `tower-kept` czerwieni `gone@78` i `shadow:gone@78`. `DROP_LABEL=shot@tower:70` oraz `:74` czerwienią po 3 swoje ROI, `shot@` wszystkie 6. `WEB_COMPARE_BATTLE=no-shadow` czerwieni każdy ROI `shadow:*`. | spełnione |
| K2: test danych (położenie wież, pocisków salwy, ukrycie zniszczonej) zgodny z webem | `towerData` w `battle_entry.ts`: 39 wież i 2 pociski (salwa), `towerDelta: 0`. Moje mutacje źródła renderera (cofnięte kopią): `TOWER_SHOT_Y` 4.2 na 4.21 daje FAIL `shots[0] from/pos`; przesunięcie wieży 0.5 na 0.49 daje 39 różnic `pos`; brak ukrycia daje FAIL `towers[17], towers[19] visible`. | spełnione |
| K3: negatywy czerwone (brak wieży, zniszczona nieukryta, brak pocisków) | Obraz: wiersz K1. Dane (`WEB_COMPARE_BATTLE_DATA=1`): `towers[19] visible web true rust false`; `towers[17]/[19] visible web false rust true`; `shots[0]/[1] visible web true rust false`. | spełnione |
| K4: różnice naprawione w rendererze z pomiarem przed i po | Nie znalazłem różnicy wymagającej poprawki: delta danych 0, ROI i klatki w progach, klatki web i Rust obejrzane obok siebie (4 sceny, high). `src` bez zmian, więc pomiar "po" nie dotyczy. | spełnione (brak różnic do naprawy) |
| K5: dotychczasowe sceny medium i high bajtowo identyczne z bazą | `cmp` na `rust.png` i `web.png`: 115 scen wobec `fa08948ffe`, medium i high, 0 różnic. `battle_machines_strike` i `_recoil` wobec `b79993c03e`, medium i high, identyczne. | spełnione |
| Reguła przeciw samooszukiwaniu | FAIL per ROI jak wyżej. Na obejrzanych klatkach wieże są widoczne, w `_destroyed` brakuje wieży 78, w `_volley` widać dwa oszczepy; web i Rust zgodne. | spełnione |

Kryteriów niemierzalnych brak.

## NAJPIERW (sprawdzone samodzielnie)

| Element | Web (pin 07d2fbd72, `battle/battleScene.ts`) | Port | Okno gry |
|---|---|---|---|
| Ustawienie | `_placeSiegeTowers` :4158, wywołanie :4136 | `place_siege_towers` (`units.rs`) | `build_battle_scene_with_units_fort` |
| Zniszczenie | `_destroyTowerAtRow` :4194, wywołania :4216 i :7648 | `destroy_tower_at_row`, akcja `TowerDestroyed` w `playback.rs` | `BattleOverlay::feed` |
| Salwa | `_fireSiegeTowers` :4208 (z `_beginTurn` :5643), `_fireOneTower` :4223 | akcja `TowerShot` w `playback.rs`, `fire_one_tower` | `open_siege` z `playback_opts_of` (rodzaj pocisku), potem `feed` |

## TESTY
- `cargo test` bez cech, `--test-threads=1`: 877 passed, 0 failed, 2 ignored.
- `cargo test --features gpu`, `--test-threads=1`: 1031 passed, 0 failed, 3 ignored.
- `cargo +1.100.1 clippy --all-targets -D warnings`: bez cech, z `gpu` i `engine_inputs`, rc=0. Brak `allow chunks_exact_to_as_chunks`.
- `cargo fmt --check` (renderer, `engine_inputs`): rc=0. `cargo +1.88 check --locked --all-targets` (renderer z `gpu`, `engine_inputs`): rc=0.
- `actionlint` na `rust-renderer.yml` z shellcheck: rc=0. `shellcheck-sledzone.sh`: rc=0. `shellcheck run.sh`: rc=0.
- `check-web-compare-high.mjs`: rc=0 (121 w SCENES, 121 w kroku high).
- `check-new-code-en.mjs --mode error --base fa08948ffe`: 0 trafień, 5 ostrzeżeń.
- `git diff --check`: rc=0.
- Starsze negatywy po scaleniach nadal czerwone: `breach_wall tower-kept`, `ram-still`, `stone-still`, `DROP_LABEL=stone@12`, `shot-turned`, `shot-flat`, `DROP_LABEL=shot@`.
- `bramki-przed-push.mjs --base fa08948ffe` (bramki szybkie): rc=1. Czerwona tylko `frontend-v2-testy-node` (1003 pass, 1 fail, uwaga 2). W bramce NIE SPRAWDZONO: `i18n-kod-en`, `actionlint`, `shellcheck-sledzone`; wszystkie trzy uruchomiłem osobno (wyżej).
- Pominięte: clippy i testy `src-tauri` oraz testy `rust-port/client` (dispatch wymaga ich po zmianie `src`, a tej brak). `fixtures-generatory.mjs` skończył z rc=2 (pozycje otwarte i niesprawdzone); temat nie zmienia fixtures.
- `actionlint` poza `rust-renderer.yml` nie był uruchamiany.

## Uwagi (nie wymagają poprawki w tej gałęzi)
1. Integracja tej gałęzi wnosi D1-67 (machiny), którego nie ma w wip. Integrator integruje D1-67 wcześniej albo razem, i tylko jeśli tamten temat przeszedł swoje bramki; inaczej gałąź trzeba zbudować bez niego.
2. `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:68` wymaga daty `\d{2}\.\d{2}\.\d{4}`, a `pl-PL` daje `1.01.2027`. Test pada z powodu daty uruchomienia (2027-01-01 UTC). Wada istniała przed tematem (`src-tauri` bez zmian wobec wip) i leży poza allowlistą. Warto zgłosić osobny temat, bo prawdopodobnie czerwieni też CI w dniach 1-9 miesiąca.
3. ROI sąsiednich wież zachodzą na siebie (np. usunięcie `tower@78` czerwieni też `tower@74`). Nie osłabia to kontroli, bo każdy ROI pada także po usunięciu swojej części, a cienie osobno po `no-shadow`.

## BLOKADY
Brak.

## RUNDY
2/10.

## NASTĘPNY KROK
Integracja przez orkiestratora, z uwzględnieniem uwagi 1.

## DEPLOY/PUSH
NIE WYKONANO.
