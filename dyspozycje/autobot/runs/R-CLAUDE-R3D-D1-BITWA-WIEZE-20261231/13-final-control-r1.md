STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-WIEZE-20261231
GOAL: Wieże na murze przy ustawieniu, po zniszczeniu i w salwie wyglądają w porcie jak w webie i pilnuje tego stała kontrola.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO

## ZMIANY/COMMIT

- Stan oceniony: `d8fc4a7f8a67119950daf8690e88fd56a42936b2` (gałąź `claude-wip/d1-bitwa-wieze`).
- `git merge-base 53342442cadf835bf1d433ba403a256e7a8931c9 HEAD` = `53342442ca...` (baza z dispatchu). Commity: `452bab9157` (dispatch), `d8fc4a7f8a` (praca).
- Zakres (9 plików, 588+/31-): `.github/workflows/rust-renderer.yml`, `00-dispatch.md`, `rust-port/renderer/tests/**` (2), `rust-port/renderer/tools/web_compare/**` (5). Wszystko na allowliście. `renderer/src`, `gra/`, engine, view-model, client bez zmian.
- Listy `SCENES`, `BOARDS`, `WEB_COMPARE_SCENES`, `ROI_SCENES`, `SCENE_QUALITY`: nowe pozycje na końcu.
- Nic nie commitowałem ani nie poprawiałem. Mutacje robiłem w osobnym worktree i cofałem z kopii (`git status` pusty). Worktree i `.target` usunięte.

## Zarzuty

Brak zarzutów, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca (zmierzone ponownie na d8fc4a7f8a)

Dopisków rund brak (dispatch: RUNDA 1/10).

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a. Sceny: ustawione wieże, zniszczona, salwa, ROI na każdą; `run.sh` medium i high rc 0, progi bez zmian | `run.sh` dla `battle_towers_stone/_palisade/_destroyed/_volley`: medium rc=0, high rc=0. ROI odpowiednio 5 / 3 / 5 / 11. Kadr MAE/SSIM: medium 0,36-0,37 / 0,9829-0,9831, high 0,17-0,18 / 0,9882-0,9884. Najgorszy ROI SSIM 0,9542 / 0,9492 (`shot@tower:70/tail`). Liczby z README się zgadzają. `compare.mjs` bez zmian w diffie. | spełnione |
| K1b. Każdy ROI czerwienieje po usunięciu mierzonej części | 30 przebiegów (15 medium, 15 high): `WEB_COMPARE_DROP_LABEL=tower@74/78/82`, `shot@tower:70`, `shot@tower:74`, `shot@`, `WEB_COMPARE_BATTLE=tower-kept`. Wszystkie rc=1. Każdy ROI czerwienieje przy usunięciu własnej części: `tower@r` i `shadow:tower@r` przy `tower@r`; `gone@78` i `shadow:gone@78` przy `tower-kept`; po 3 ROI oszczepu przy `shot@tower:r`. | spełnione |
| K1c. `gone@78` mierzy wieżę 78, a nie przywróconą sąsiednią 70 | Mutacja testu (`tower-kept` tylko dla rzędu 78): FAIL `gone@78`, `shadow:gone@78` (oraz nakładające się `tower@74`, `shadow:tower@74`). | spełnione |
| K2. Test danych: położenie wież, pocisków, ukrycie zniszczonej | `towerData` / `compareTowers` (tolerancja 1e-6) w zwykłym przebiegu strony. Mutacje kodu renderera: przesunięcie X wieży 0,5 na 0,45: 39 różnic `towers[i] pos`; brak `visible = false`: `towers[17]`, `towers[19] visible web false rust true`; `TOWER_SHOT_Y` 4,2 na 4,1: różnice `shots[0..1] from/pos`. | spełnione |
| K3. Negatywy czerwone: brak wieży, zniszczona nieukryta, brak pocisków | Obraz: patrz K1b. Dane (`WEB_COMPARE_BATTLE_DATA=1`, medium): brak wieży 74: `towers[18] visible web true rust false`; `tower-kept`: `towers[17]`, `towers[19]`; brak pocisków: `shots[0]`, `shots[1]`. Wszystkie rc=1. | spełnione |
| K4. Różnice naprawione w rendererze z pomiarem przed i po | `git diff 53342442ca HEAD -- rust-port/renderer/src` jest pusty. Pomiary K1/K2 i oględziny klatek web/port/diff nie wykazały różnic na wieżach ani oszczepach, więc nie ma czego naprawiać. | spełnione (brak różnic) |
| K5. Dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą | 104 sceny bazy x medium i high, binarium testu z testami bazy i z testami HEAD: sha256 `rust.png`, `map.json`, `scene.json` identyczne w 208/208 par. Sceny `battle_*` bazy liczone z bazowym `engine_inputs`. Dodatkowo `run.sh` 8 starych scen bitewnych (zmieniony `battle_entry.ts`): medium rc=0, high rc=0. | spełnione |
| Reguła przeciw samooszukiwaniu: obejrzeć klatki | Obejrzane arkusze web/port/diff 4 scen i powiększenia oszczepów. ROI leżą na widocznych częściach. | spełnione |
| Stała kontrola w CI | Krok medium bierze `all`; 4 sceny dopisane do listy high; `node tools/check-web-compare-high.mjs`: 108 w `SCENES`, 108 w kroku high, rc=0; `actionlint` rc=0. | spełnione |

Kryteriów niemożliwych do zmierzenia brak.

## NAJPIERW: web a port (sprawdzone samodzielnie)

| funkcja | web (pin 07d2fbd72, `battleScene.ts`) | port | okno gry |
|---|---|---|---|
| ustawienie | `_placeSiegeTowers` 4158, wołane 4136 | `place_siege_towers` (`renderer/src/battle/siege_towers.rs`) | `open_siege` -> `build_battle_scene_with_units_fort` |
| zniszczenie | `_destroyTowerAtRow` 4194, wołane 4216 i 7648 | `destroy_tower_at_row`; `TowerDestroyed` w `playback.rs` | akcja z pętli silnika |
| salwa | `_fireSiegeTowers` 4208, wołane 5643; `_fireOneTower` 4223 | `TowerShot` -> `fire_one_tower` | `playback_opts_of` przekazuje `tower_projectile` |

## TESTY (bramki)

- `cargo test --locked` (renderer, bez cech): 871 passed, 0 failed, 2 ignored.
- `cargo test --locked --features gpu -- --test-threads=1`: 1023 passed, 0 failed, 3 ignored.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` z `gpu` i bez: rc=0 (bez `allow chunks_exact_to_as_chunks`).
- `cargo +1.100.1 fmt --check` (renderer i `engine_inputs`): czyste.
- `cargo +1.88 check --locked --all-targets` z `gpu` i bez: rc=0.
- `actionlint rust-renderer.yml` rc=0; `check-web-compare-high.mjs` rc=0; `rust-testy-po-lint.mjs` 0 naruszeń; `git diff --check` rc=0.
- `node tools/bramki-przed-push.mjs --base 53342442ca`: czerwonych brak (zielone m.in. `i18n-kod-en`, `engine-inputs-clippy`). Wynik NIEPEŁNY: brak `shellcheck` i `node_modules` frontendu (frontendu temat nie zmienia).

Pominięte:
- `run.sh all` dla wszystkich 108 scen: puściłem 12 scen bitewnych. Dla pozostałych 96 klatki Rust są bajtowo identyczne z bazą, a ich wejścia po stronie weba się nie zmieniły.
- Bramki `src-tauri` i `client`: dispatch wymaga ich po zmianie `src`, a `src` bez zmian.

## Uwagi (nie wymagają poprawki przed integracją)

1. Scalenie z `claude-wip/d1-bitwa-wylom` da konflikty w 8 plikach (`git merge-tree`). Obie gałęzie mają własne `struct Flight`, `fn flights`, `fn flight_nodes`, `fn tower_roots` w `tests/gpu_web_compare/battle.rs`; integrujący musi je złączyć i powtórzyć sceny obu tematów. Z bieżącym lokalnym wip (`017eafde09`) i `origin` wip (`5f89c7183d`) konfliktów nie ma.
2. Cele i odstępy salwy liczy `engine_inputs` (`pick_tower_target`, `TOWER_STAGGER_MS`, własna pętla po rzędach), a nie pętla `siege_tactics_loop`. Scena pilnuje renderera i `BattlePlayback`, nie planowania salwy w silniku.
3. ROI mają tylko wieże w całości w kadrze (rzędy 74, 78, 82; cień 82 poza kadrem). Zburzony rząd 70 (`_destroyed`) i 66 (`_volley`) pilnują wyłącznie dane. Zdanie z opisu commita „ROI na każdą wieżę” trzeba czytać jako „każdą widoczną w całości” (README pisze to poprawnie).
4. Salwa jest mierzona w jednej chwili (3200 ms, dwa oszczepy w locie). Trafienie i obrażenia nie należą do tych scen.
5. W `battle_towers_volley` widać drobną różnicę próbkowania pasków HP obrońcy, poza wieżami i pociskami; progi spełnione.

## BLOKADY

Brak.

## NASTĘPNY KROK

Integracja przez orkiestratora (z uwagą 1 o scaleniu z gałęzią wyłomu). `defenseNeeded=false`.
