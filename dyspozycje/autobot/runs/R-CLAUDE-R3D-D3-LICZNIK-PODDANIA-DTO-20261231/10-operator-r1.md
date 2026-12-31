# R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231 (D3-64): raport Operatora, runda 1/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231
GOAL: Most podaje liczbę tur do poddania obleganego miasta (znacznik oblężenia i panel), liczoną przez silnik jak web (pin 07d2fbd72: `gra/src/main.ts` ok. 17539, 17577, 17602; `gra/src/game/siege-surrender-forecast.ts` ok. 96). Tylko dane i komenda, bez UI (D2).

ZMIANY/COMMIT: branch `claude-wip/d3-licznik-poddania`, worktree `/tmp/claude-0/s/895838939024/scratchpad/wt-podd`, baza 8a8d6d0ba0. SHA końcowego commita: pole `commit` wyniku. Allowlista zachowana: `rust-port/engine/src/bridge.rs`, `rust-port/engine/src/domain/` (nowy `siege_forecast.rs`, `mod.rs`, widoczność `defender_indices`/`garrison_of` w `siege_surrender.rs`), `rust-port/view-model/src/` (nowy `siege_forecast.rs`, `lib.rs`), `rust-port/engine/tests/` (nowe `siege_forecast_web_vectors.rs`, `siege_forecast_state.rs`, `bridge_contract.rs`; `tests/suites/g03.rs` i `g12.rs` wygenerowane przez `tests/suites/generate.py`), `src-tauri/frontend-v2/src/controller/` (`bridgeTypes.ts`, `bridgeTypes.typetest.ts`, `commands.ts`, nowe `siegeForecast.ts`, `siegeForecast.test.mjs`), katalog runs tematu. Nie zmieniono `gra/`, `WERSJE.md`, `playbook.json`, `render_frame.rs`, `render_payload.rs`, `siege_starvation.rs` (zachowanie bez zmian). `tools/i18n/kod-en-dopuszczenia.tsv` bez zmian: brak nowych tekstów UI.

## K1: tabela „element prognozy → reguła weba → stan silnika”

Web: `gra/src/game/siege-surrender-forecast.ts` (pin 07d2fbd72), wywołanie `gra/src/main.ts` (`siegeSurrenderBadgeFor`, od linii 17539).

| Element prognozy | Reguła weba (linia) | Co silnik już liczy (plik) | Stan |
|---|---|---|---|
| Miasto oblężone | `turnsUntilSiegeSurrender`: `oblegane !== true` → null (ok. 96) | `PlayableState.oblegane` (`domain/playable.rs`) | JEST |
| Kapitulacja oczekuje (pending) | `siegeCapitulationPending` → 1 (ok. 96) | `PlayableCitySiege.siege_capitulation_pending` (`domain/siege_surrender.rs:253`) | JEST |
| Zapasy `getCityFood` | `main.ts:17540` | `city_food_of` (`siege_surrender.rs:301`) | JEST |
| Ludność | `siegeConsumptionPerTurn` = population + garnizon (87) | `PlayableCity.population` (`playable.rs`, u32) | JEST |
| Liczba garnizonu `city.garnizon` (`syncGarnizonForCity`) | składnik zużycia i `garrisonCount` | stan playable nie trzyma flagi `inGarnizon` (`playable_movement.rs:137`: zawsze `false`); tick ekonomii w porcie czyta `garnizon` z innego wejścia (nie sprawdzono, czy zawsze 0) | BRAK, nazwana luka `garnizonLiczbaMiasta` (`GAP_GARNIZON_LICZBA`) |
| Jednostki garnizonu (`siegeDefenderUnits`, hp, `hpMax ?? getMaxHp`) | `main.ts:17543`, `siege-starvation.ts:66` | `defender_indices` / `garrison_of` (`siege_surrender.rs:389`, `:411`) + `siege_unit_max_hp` (`:363`) | JEST (reguła ta sama co tick oblężenia) |
| `hpFrac` = `glodWojskaHpFrac` wg trudności właściciela | `main.ts:17548` (`buildEmpireFoodParams(..., effectiveGameDifficultyForOwner)`) | `glod_wojska_hp_frac` (`siege_surrender.rs:377`) z trudnością menu dla każdego właściciela (D-KAP-4, to samo uproszczenie co tick); nazwana luka `cityOwnerDifficulty` (`GAP_CITY_OWNER_DIFFICULTY`, view-model i TS) | PORT-UPROSZCZONY |
| Start głodu `siegeStarveStartMaxHp` (`hasStart`) | ok. 96-99 | `PlayableCitySiege.siege_starve_start_max_hp` | JEST |
| Symulacja atrycji do HP < 50% | `hungerTicksSimulated` (`siege-surrender-forecast.ts:64`) | port: `hunger_ticks_simulated` w `domain/siege_forecast.rs` (reguła `applyArmyStarvationHpLoss`) | PORT (nowy kod, wektory weba) |
| Model ułamkowy bez listy | `hungerTicksFractional` (`:58`) | nie portowany: wywołujący silnika zawsze podaje garnizon (świadome) | NIE DOTYCZY |
| Mgła / widoczność | `refreshSiegeHtmlLabels` rysuje plakietkę każdemu oblężonemu miastu (`main.ts:17565`), bez filtra mgły | brak filtra mgły (parytet z webem); zwracana jest tylko liczba tur | JEST (parytet) |
| Tekst plakietki „poddanie za N tur” i odmiana PL | `siegeSurrenderBadgeText` (`:147`), `pluralTurPl` (`:132`), `turnsAccusativePl` (`:141`) | front: `controller/siegeForecast.ts` (test: 35 tekstów (34 liczby i null) z realnej funkcji weba) | JEST w froncie |
| Tooltip `siegeSurrenderTooltip` (`:153`) | tekst UI | nie portowany (D2, bez UI) | POZA ZAKRESEM |

Zapis wyniku: `null` (web „poddanie: —”) to realna odpowiedź, nie brak danych. Miasto nieznane daje błąd `engine_rejected`, nigdy zero.

## Co zostało zrobione

1. Silnik, `rust-port/engine/src/domain/siege_forecast.rs`: `turns_until_siege_surrender` (port `turnsUntilSiegeSurrender`), `hunger_ticks_simulated`, `siege_surrender_turns_for_city` (odczyt ze stanu: oblężenie, zapasy, pending, start głodu, garnizon, `hpFrac`). Nieoblężone miasto → `Ok(None)` bez czytania trudności.
2. Most, `rust-port/engine/src/bridge.rs`: komenda `GetSiegeForecast { city_id }` (kind `get_siege_forecast`, pole `city_id`), odpowiedź `siegeForecast` obok `result` (`State`), bez `StateChanged`, bez wymogu generacji sesji. Rozszerzone: trait `siege_forecast`, adapter silnika i mock, literały `BridgeResponse`. `CONTRACT_VERSION` bez zmian (addytywne).
3. DTO, `rust-port/view-model/src/siege_forecast.rs`: `SiegeForecastDto { city_id, turns (null lub >= 1), gaps }`, `validate_siege_forecast`, `KNOWN_SIEGE_FORECAST_GAPS = [garnizonLiczbaMiasta]`.
4. Kontrakt: `tests/bridge_contract.rs` (lista 40 komend, wariant `GetSiegeForecast`), `tests/suites/generate.py` (grupy g03/g12 wygenerowane, `--check` zielony).
5. Front: `controller/siegeForecast.ts` (dekoder z walidacją, tekst plakietki, odmiana PL), `bridgeTypes.ts` / `bridgeTypes.typetest.ts` / `commands.ts` (typy, `getSiegeForecast`, liczba komend 26 → 27 w typetest).

## TESTY

Wektory weba (K3): pin `07d2fbd72` `siege-surrender-forecast.ts` zbundlowany esbuild i uruchomiony w Node 22 (skrypt w scratchpadzie, nie w repo). Tabela 656 wierszy w `tests/siege_forecast_web_vectors.rs`: oblężone i nieoblężone, pending, ludność 0/1/4, zapasy 0/0,5/3/12, start głodu brak/0/25, sześć garnizonów (pusty, jeden, trzy pełne, częściowe z `hp` i bez, zerowe `hpMax`, cztery duże), `hpFrac` 0,06/0,08/0,10. Stan silnika: `tests/siege_forecast_state.rs` (7 testów: brak oblężenia, nieznane miasto = błąd, pusty garnizon i zapasy 0 → 2, pending → 1, zapasy 10 / ludność 4 → 4, garnizon wroga i martwy poza zliczeniem, zapisany start głodu).

Mutacja (K3): w kopii portu `(food / cons).ceil()` zmienione na `.floor()` → `web_vectors_match_turns_until_siege_surrender` czerwony na wierszu 273. Plik przywrócony z kopii (`cmp` zgodny), test zielony. Pierwsza próba mutacji była uruchomiona na złym targetcie (`suite_g03`, gdzie nie ma testu wektorów); powtórzona na `suite_g12` (wynik powyżej). Kopia mutanta nie trafiła do commita.

Wyniki bramek (K4), wszystkie na tym samym stanie drzewa:
- `cargo test --lib` (civ-engine): 277 passed.
- `cargo test --test bridge_contract`: 68 passed (w tym `get_siege_forecast_wire_shape`, `handle_answers_the_siege_forecast_read_only`).
- `cargo test --test suite_g03`: 459 passed; `--test suite_g12`: 393 passed.
- `cargo test` view-model: wszystkie cele zielone, 0 failed (w tym 4 testy `siege_forecast`).
- `src-tauri`: `cargo test --lib`: 428 passed, 14 ignored, 0 failed (ignorowane istniały wcześniej; nie zmieniano).
- `cargo +1.100.1 fmt -- --check`: zielone (engine i view-model).
- `cargo +1.100.1 clippy -j2 --all-targets -- -D warnings`: zielone (engine); view-model zielone.
- `cargo +1.88.0 check --locked -j2 --all-targets` (engine): zielone.
- Front: `npx tsc --noEmit` (frontend-v2): zielone (również `tsc -p tools/dom-harness/tsconfig.json`). `node --test src/controller/siegeForecast.test.mjs`: 8/8. `diploList.test.mjs` + `turnEvents.test.mjs`: 39/39.
- `git diff --check`: zielone.
- `node tools/bramki-przed-push.mjs --base 8a8d6d0ba0`: exit 0; zielone: git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-grupy-testy, view-model-testy, engine-inputs-clippy. Czerwone: brak. Uwaga skryptu: długie bramki nie były uruchomione (listy w BLOKADY).

Dla usunięcia lokalnego cache: katalog `.target` (CARGO_TARGET_DIR tematu) usunięty po bramkach; `node_modules` frontendu zainstalowane przez `npm ci` w worktree (ignorowane przez git).

## BLOKADY

1. Garnizon jako liczba `city.garnizon` (`garnizonLiczbaMiasta`): stan playable nie trzyma flagi `inGarnizon`. Składnik zużycia = ludność. Prognoza może więc rozjechać się z webem, gdy w garnizonie stoją jednostki (i z tickiem, jeśli tick liczy garnizon inaczej; nie sprawdzono). Wymaga zmiany stanu (D6), nie D3.
2. Nie uruchomiono (długie bramki, zgodnie z listą skryptu; CI je zrobi): `frontend-v2-testy-node` (pełny zestaw), `engine-testy` (pełny zestaw poza `--test suite_g03`/`suite_g12`/`bridge_contract`/`--lib`), `bridge-contract-cjs`, `src-tauri-clippy`, `client-testy`, `client-clippy`, `renderer-*`, `gpu3d-lokalnie`, `msrv.yml` (Rust 1.88 check wykonany ręcznie tylko dla silnika, `view-model` i `src-tauri` pod 1.88 nie).
3. Atrybucja commita: polecenie zadania żądało trailera `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu. Nagłówek atrybucji sesji wymaga trailera z nazwą modelu. Zastosowano nagłówek sesji (wyższy priorytet). Do decyzji orkiestratora, czy poprawić.
4. Nie zrobiono UI (plakietka, tooltip, podpięcie do mapy): to D2, poza zakresem.

## RUNDY

1/10. Bez rund korekcyjnych. Zakres z dispatchu wykonany w jednej rundzie.

NASTĘPNY KROK: Evaluator, potem Final Control na tym samym ID (`R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231`). Integracja tylko po `READY_FOR_DEPLOY`.

DEPLOY/PUSH: NIE WYKONANO
