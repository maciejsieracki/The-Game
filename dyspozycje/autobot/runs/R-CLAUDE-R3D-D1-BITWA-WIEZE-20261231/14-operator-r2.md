# 14 — Operator, runda 2 (scalenie)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-WIEZE-20261231
GOAL: Wieże na murze przy ustawieniu, po zniszczeniu i w salwie wyglądają w porcie jak w webie i pilnuje tego stała kontrola.

## ZMIANY/COMMIT

HEAD `837ec9ada14052226d000c27665b02cd85bbe900` (gałąź `claude-wip/d1-bitwa-wieze`), dwa scalenia `git merge`, bez rebase:

| commit | co |
|---|---|
| `916206374c` | `b281fc03a9` + `origin/rust-port-wip/civ3-claude-20261220` @ `fa08948ffe` (to `7605f5f776` plus jeden commit rejestru; zawiera `ef533a497`) |
| `837ec9ada1` | + `claude-wip/d1-bitwa-machiny` @ `b79993c03e` |

Rozwiązanie konfliktów (obie strony zachowane):

- `Flight` (jedna struktura: `name`, `node`, `stone`, `arc`, `path` dla `towerData`), `flights`, `flight_nodes`, `tower_roots` (`(row, root)`) po jednej kopii. ROI oszczepów w scenach wież liczy teraz `flight_rois`; `scene.json` tych scen jest bajtowo taki sam.
- `Order`: jedno `Stone` i jedno `Tower`; `Ram`, `TowerDown`, `Volley`, `Shot` obok siebie. W `engine_inputs` jeden warunek „nikogo nie obraca” i jedno `towerShooter`.
- `tower-kept`: na planszy z wyłomem `spoil_breach`, na pozostałych zburzona wieża zostaje widoczna.
- `Machines::of` działa tylko na planszach `battle_machines_*`, a `flights` tam nie powstają. Bez tego `battle_shots_siege` dostałoby dodatkowe ROI `arm@12` / `stone@12`.
- Listy scen: wip, potem cztery `battle_towers_*`, potem dwie `battle_machines_*`. Razem 121 scen w `SCENES` i w kroku high, 118 w `ROI_SCENES`. Liczniki w README i w CI poprawione, `BOARDS: [Board; 17]`.
- `rust-renderer.yml`: komentarz scen machin ma zmierzone liczby: high 0.14 / 0.9945, medium 0.30 / 0.9909 i 0.9908.

`git diff fa08948ffe HEAD`: `rust-port/renderer/tests/**`, `tools/web_compare/**`, `rust-renderer.yml` i raporty machin. `renderer/src`, `gra/`, engine, view-model, client i `src-tauri` są identyczne z wip.

## TESTY

### Klatki i dane scen (medium i high, `rust.png`, `map.json`, `scene.json`, porównanie bajtowe)

| zestaw | baza | wynik |
|---|---|---|
| 115 scen wip | `7605f5f776` | 115/115 identyczne w obu jakościach |
| 4 sceny wież | `b281fc03a9` | 4/4 identyczne |
| 2 sceny machin | `b79993c03e` | 2/2 identyczne |

`run.sh` all: medium rc 0, high rc 0, po 121 scen (high z osobnym `CARGO_TARGET_DIR`, toolchain domyślny 1.97.0). Progi bez zmian.

| scena (MAE / SSIM klatki) | medium | high | najgorszy ROI (medium / high) |
|---|---|---|---|
| wieże (4) | 0.36-0.37 / 0.9829-0.9831 | 0.17-0.18 / 0.9882-0.9884 | 0.9542 / 0.9492 `shot@tower:70/tail` |
| machiny (2) | 0.30 / 0.9908-0.9909 | 0.14 / 0.9945 | 0.9026 / 0.9158 `bars@21` |

### Negatywy na scalonym kodzie (medium, wszystkie rc 1)

| scena | negatyw |
|---|---|
| `battle_towers_destroyed` | `tower-kept` (obraz); `tower-kept` z `WEB_COMPARE_BATTLE_DATA=1` (`towers[17]`, `towers[19]`) |
| `battle_towers_volley` | `DROP_LABEL=shot@` |
| `battle_towers_stone` | `DROP_LABEL=tower@78` |
| `battle_breach_wall` | `tower-kept` |
| `battle_shots` | `shot-flat` |
| `battle_shots_siege` | `DROP_LABEL=shot@stone` |
| `battle_machines_strike` | `stone-still`, `DROP_LABEL=stone@12` |
| `battle_machines_recoil` | `ram-still` |

### Bramki

| bramka | wynik |
|---|---|
| `cargo +1.100.1 test --locked` | 877 ok, 0 fail, 2 ignored |
| `cargo +1.100.1 test --locked --all-targets --features gpu -- --test-threads=1` | 1031 ok, 0 fail, 3 ignored |
| clippy 1.100.1 `-D warnings` (bez cech, gpu, `engine_inputs`) | rc 0 |
| `cargo fmt --check` (renderer, `engine_inputs`) | rc 0 |
| `cargo +1.88 check` (renderer bez cech i gpu, `engine_inputs`) | rc 0 |
| `check-web-compare-high.mjs` | rc 0, 121/121 |
| actionlint 1.7.12 `rust-renderer.yml` | rc 0 (bez shellcheck) |
| `rust-testy-po-lint.mjs` / `git diff --check` | 0 naruszeń / czysto |
| `check-new-code-en.mjs --mode error` (wip..HEAD, osobno strona wież i strona machin) | 0 trafień; ostrzeżenia tylko na „BITW” w ID tematów |
| `bramki-przed-push.mjs --base fa08948ffe` (szybkie) | rc 1: jedna czerwona, niżej |

Szybkie bramki:

- CZERWONA `frontend-v2-testy-node`: 1 z 1011, `src/i18n/perf-report-pl-en.test.mjs:68`. Na samym wip (`7605f5f776`, frontend identyczny) ten plik czerwieni się tak samo. Test oczekuje `Data: \d{2}\.\d{2}\.\d{4}`, a 2027-01-01 `pl-PL` daje `1.01.2027`.
- NIE SPRAWDZONO `i18n-kod-en`: `--check-merged-side` nie ustala strony wip drugiego scalenia (żaden rodzic nie leży na linii wip). Kontrolę uruchomiłem ręcznie, wyniki w tabeli wyżej.
- NIE SPRAWDZONO `shellcheck-sledzone` i część `actionlint`: brak `shellcheck`.
- Pozostałe szybkie zielone. Długich (`--pelne`) nie uruchamiałem. Bramek `src-tauri` i `client` nie uruchamiałem, bo `renderer/src` jest identyczny z wip.

## Uwagi

1. Test z datą w `perf-report-pl-en.test.mjs` jest poza allowlistą. Będzie czerwony w dniach 1-9 każdego miesiąca, także w CI na wip; potrzebuje osobnego tematu.
2. Podczas pracy na wip doszły commity `6ed99fdee8` i `9e87a4db47` (rejestr zadań); nie zmieniają `rust-port`, `.github`, `tools` ani `src-tauri` i nie są wscalone.
3. `bars@21` w scenach machin ma w medium SSIM 0.9026 przy progu 0.9 (klatki takie same jak na gałęzi D1-67), więc zapas jest mały.
4. Czasu CI dla 121 scen nie mierzyłem.

Katalogi `.target*`, `tmp-wieze`, `node_modules` frontendu i pomocnicze worktree usunięte. Raport nie jest zacommitowany.

## BLOKADY

Brak blokad tematu.

RUNDY: 2/10
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
