# 10 — Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-WIEZE-20261231
GOAL: Wieże na murze przy ustawieniu, po zniszczeniu i w salwie wyglądają w porcie jak w webie i pilnuje tego stała kontrola.

## Tabela „najpierw” (web = pin 07d2fbd72, `gra/src/battle/battleScene.ts`)

| zdarzenie | web | port ma | okno gry wywołuje |
|---|---|---|---|
| ustawienie | `_placeSiegeTowers` :4158-4191, wołane :4136; `game/city-towers.ts` `towerRows` | `place_siege_towers` (`renderer/src/battle/siege_towers.rs`), wołane w `build_battle_scene_with_units_fort` (`units.rs:828`) | tak: `src-tauri/src/gpu3d/battle.rs:167`, z `open_siege` :193 (`siege_lead.rs:403`) |
| zniszczenie | `_destroyTowerAtRow` :4194-4200, z wyłomu :7648 i z salwy :4216 | `destroy_tower_at_row`; akcja `TowerDestroyed` w `playback.rs:1068` | tak: `BattleOverlay::feed` -> `push_actions` |
| salwa | `_fireSiegeTowers` :4208-4219, wołane z `_beginTurn` :5643; `_fireOneTower` :4223-4268 | plan i cel w silniku (`siege_tactics_loop.rs`), pocisk `TowerShot` -> `fire_one_tower` (`playback.rs:843`) | tak: `feed`; rodzaj pocisku z `playback_opts_of` (`client/src/lib.rs:1337`) |

`fire_siege_towers` renderera okno nie woła. Plan salwy jest logiką gry i liczy go silnik.

## ZMIANY/COMMIT

Commit `d8fc4a7f8a67119950daf8690e88fd56a42936b2` (gałąź `claude-wip/d1-bitwa-wieze`, na dispatchu `452bab915`). Raport nie jest zacommitowany.

`rust-port/renderer/src` bez zmian: pomiar nie pokazał różnic względem weba, więc kryterium 4 nie ma czego naprawiać. Pomiar PRZED (kod renderera z bazy) i PO to ten sam kod.

- Cztery sceny na końcu list (`SCENES`, `BOARDS`, `ROI_SCENES`, `reference.mjs`, krok high w CI):
  - `battle_towers_stone`: kamienne wieże na murze,
  - `battle_towers_palisade`: drewniane wieże na palisadzie,
  - `battle_towers_destroyed`: zburzone wieże rzędów 70 i 78, mur stoi,
  - `battle_towers_volley`: salwa, wieża 66 zburzona przed nią, w chwili 3200 ms lecą pociski wież 70 i 74.
- Po stronie weba strona woła `_destroyTowerAtRow` oraz `_fireSiegeTowers` + `_drainTimers`. Po stronie portu idą `TowerDestroyed` i `TowerShot` przez `BattlePlayback`.
- Cele i sloty salwy w porcie liczy `engine_inputs` funkcjami silnika (`pick_tower_target`, `tower_range_for`, `TOWER_STAGGER_MS`).
- Rozkaz `Tower(row, target)` ma tę samą nazwę co na gałęzi wyłomu. Doszły `TowerDown(row)` i `Volley`.
- README, komentarz i nagłówek kroku w CI (104 -> 108 scen), opis w `run.sh`.

## TESTY

### Test danych (kryterium 2)
`towerData`: strona porównuje z webem wszystkie 39 wież (`row`, `destroyed`, `visible`, `pos`) i pociski salwy (`t0`, `from`, `to`, `pos`, `visible`) z tolerancją 1e-6. Wynik: `towerDelta 0`. Do tego dochodzi dotychczasowe porównanie wszystkich rysowanych obiektów. Osobnego testu bez GPU nie dodałem; wektory bez GPU dla wież są w `repin3d_a2` i `repin3d_a3`.

Mutacje `src/battle/siege_towers.rs` (cofnięte kopią pliku), każda czerwona:

| mutacja | komunikat |
|---|---|
| wieża na `x - 0.4` | 39 różnic, `towers[0] pos web 39.5,0,2 rust 39.6,0,2` |
| start pocisku na wysokości 4.4 | 4 różnice, `shots[0] from web 39.5,4.2,70 rust 39.5,4.4,70` |
| zburzona wieża nieukryta | 2 różnice, `towers[17] visible web false rust true` |

### Sceny nowe (progi bez zmian)

| jakość | MAE / SSIM klatki (masked) | najgorszy ROI |
|---|---|---|
| medium | 0.36-0.37 / 0.9829-0.9831 | 0.9542 `shot@tower:70/tail` |
| high | 0.17-0.18 / 0.9882-0.9884 | 0.9492 `shot@tower:70/tail` |

### Negatywy (kryteria 1 i 3), medium i high, wszystkie czerwone

| negatyw (tylko klatka Rust) | czerwienieją |
|---|---|
| stone `DROP_LABEL=tower@74` / `78` / `82` | `tower@` i `shadow:tower@` usuniętej wieży (82 nie ma ROI cienia, bo jest poza kadrem) |
| palisade `DROP_LABEL=tower@78` / `82` | `tower@78` + `shadow:tower@78` / `tower@82` |
| destroyed `DROP_LABEL=tower@74` / `82` | ROI usuniętej wieży |
| destroyed `WEB_COMPARE_BATTLE=tower-kept` | `gone@78`, `shadow:gone@78` |
| volley `DROP_LABEL=shot@` | 6 ROI pocisków |
| volley `DROP_LABEL=shot@tower:70` / `74` | po 3 ROI tego pocisku |
| volley `DROP_LABEL=tower@74` / `78` / `82` | ROI tej wieży |

Z `WEB_COMPARE_BATTLE_DATA=1` brak wieży, nieukryta zburzona i brak pocisków padają też na danych.

Klatki obejrzane: web i Rust dla salwy i zburzonej wieży wyglądają tak samo na wycinkach, a w negatywie pociski znikają i wraca wieża.

### Kryterium 5
208 klatek dotychczasowych scen (104 medium + 104 high) porównanych bajtowo z bazą: 0 różnic.

### Bramki

| bramka | wynik |
|---|---|
| `cargo +1.100.1 test --locked` (bez cech) | 871 ok, 0 fail, 2 ignored |
| `cargo +1.100.1 test --locked --all-targets --features gpu -- --test-threads=1` | 1023 ok, 0 fail, 3 ignored |
| clippy 1.100.1 `-D warnings` (bez cech, gpu, `engine_inputs`) | rc 0 |
| `cargo fmt --check` | rc 0 |
| `run.sh` all medium / high | rc 0 / rc 0, po 108 scen |
| `cargo +1.88 check` (renderer gpu, `engine_inputs`) | rc 0 |
| actionlint | rc 0 (bez shellcheck, brak narzędzia) |
| `node tools/check-web-compare-high.mjs` | rc 0, 108/108 |
| `git diff --check` | czysto |
| `node tools/bramki-przed-push.mjs` (szybkie) | rc 1: dwie czerwone, niżej; reszta zielona, w tym `i18n-kod-en` |

Bramek `src-tauri --features gpu3d` i `rust-port/client` nie uruchamiałem: dispatch wymaga ich po zmianie `src`, a `src` się nie zmienił.

## BLOKADY

Brak blokad tematu. Uwagi:

1. `frontend-v2-szybkie` czerwona na bazie `53342442c`: podwójny import `showHintMessage` w `src-tauri/frontend-v2/src/main.ts` (linie 20 i 32). Na nowszym wip (`36f4f1b09d`) import jest już jeden.
2. `clean-test-binaries-testy` czerwona (77 ok, 8 FAIL, przypadki „nieczytelne exe / proces”). Tych plików nie zmieniałem; prawdopodobnie dlatego, że sesja działa jako root.
3. `shellcheck-sledzone` nie sprawdzone (brak `shellcheck`); w `run.sh` zmieniłem tylko listę scen i komentarz.
4. Scalenie z `claude-wip/d1-bitwa-wylom` da konflikty w `battle.rs` (`Order`, `build`/`play`, `BOARDS`), `battle_entry.ts`, `engine_inputs`, listach scen i liczbie scen. `tower_shooter` i fragment `tile` w `engine_inputs` oraz ramię `Order::Tower` przepisałem z tamtej gałęzi.
5. ROI mają tylko wieże w całości w kadrze (kamień: 74, 78, 82; palisada: 78, 82). Pozostałe wieże sprawdza test danych.
6. Czasu CI dla czterech nowych scen nie mierzyłem.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
