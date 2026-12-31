STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (pozycje 53 i 54 D6)
GOAL: (53) szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (`gra/src/main.ts:36826-36834`, `captureCityWithoutBattle` `main.ts:36368`, zużycie machin), pin 07d2fbd72; przy nienaruszonym murze i braku machin odmowa zostaje. (54) „Miasto bez muru" ma własny kod odmowy w `SiegeBattleErrorDto` zamiast ogólnego błędu adaptera (`main.ts:36814-36817`).

ZMIANY/COMMIT:
- Commit: HEAD gałęzi `claude-wip/d6-zajecie-miasta` w worktree `/tmp/claude-0/s/681008379446/scratchpad/d6-zajecie` (SHA w polu strukturalnym odpowiedzi). Baza 3b5257c767 (dispatch 2f506f9a9f).
- Allowlista: `rust-port/engine/src/domain/siege_battle_apply.rs` (nowa ścieżka startu: `StormStart`, `CaptureWithoutBattlePlan`, `prepare_storm_start`, kod `CityWithoutWall`, pole `no_battle_capture` w `SiegeBattlePayload`, `captured_without_battle`), `rust-port/engine/src/domain/city_capture_apply.rs` (`apply_capture_without_battle` — ten sam konsument co bitwa, D-ZMA-2), `rust-port/engine/src/domain/playable.rs` (`start_siege_storm` dla gałęzi bez bitwy; kopia stanu, zapis tylko po sukcesie), `rust-port/engine/tests/p6_k5loop_wiring_b.rs` i `rust-port/engine/tests/p4_1i6_dlugi.rs` (istniejące testy szturmu, zmienione zachowanie — uzasadnienie niżej), `src-tauri/frontend-v2/src/controller/bridgeTypes.ts` i `bridgeTypes.typetest.ts` (nowy wariant błędu i pole odpowiedzi — dozwolone przez `bridgeTypes*`).
- Nie zmieniano: `gra/`, `src-tauri/src/gpu3d`, `render_frame`, DTO klatki, mapgen, renderer, `tests/suites/**`, `Cargo.toml`, `bridge.rs`, `cityAttack.ts` (zmiana próbna wycofana: poza allowlistą, patrz BLOKADY).
- Zachowanie: `prepare_storm` / `prepare_storm_with_eras` (API testowe) nadal zwraca `NoDefendersCaptureRequested` w gałęzi zdobycia bez bitwy; most (`StartSiegeStorm`) wykonuje zdobycie. Odmowa „mur nienaruszony" (`NoDefendersWallIntact`) bez zmian. Właściciel miasta spoza `players` nadal daje odmowę (strażnik testu `def_civ_none_nieosiagalne_przez_most`).
- Uzasadnienie zmian w testach: `puste_miasto_kwalifikuje_machiny_z_faktycznego_rosteru_przez_most` oczekiwał odmowy przez most; po zmianie zdobycie się wykonuje (oczekiwania przepisane: faza `applied`, właściciel, zużyte machiny, zapis/odczyt). `bez_obwarowan_blad_adaptera_bez_bitwy` i asercja `Adapter` w `no_wall` → kod `CityWithoutWall` (pin `main.ts:36814-36817`). Nowy test `capture_without_defenders_consumes_ready_machines` dodano do pliku `p6_k5loop_wiring_b.rs` (istniejący plik testów szturmu, tej samej przestrzeni nazw helperów), nie do nowego pliku `p6_zajecie_miasta*.rs`.

K1 (tabela skutków `captureCityWithoutBattle` → `applyCityCaptureToMap`, pin 07d2fbd72, `gra/src/main.ts:36034-36264`, `post-battle-map.ts:493-596`). Port używa wspólnego konsumenta `apply_storm_capture` (P1+P9), nie drugiego zapisu. Luki = wpisy `not_applied` wyniku (`NOT_APPLIED_ALWAYS`, `city_capture_apply.rs:238`), widoczne w odpowiedzi mostu. Numery pozycji rejestru D6 poniżej to PROPOZYCJE do potwierdzenia przez orkiestratora (nie odczytano rejestru w tej rundzie).
| Skutek webu (linia pinu) | Port | Status |
|---|---|---|
| `consumeReadyMachines(city)` przed zdobyciem (`main.ts:36831`) | `apply_capture_without_battle` (`remove` z `siege_machines_ready`) | zrobione, test K2 |
| `noteCityCapture` (`main.ts:36047`) | `apply_note_city_capture` (krok 3) | zrobione |
| `applyCityCaptureAfterBattle` P9: ludność/strata (`post-battle-map.ts:493-596`) | `apply_capture_population_loss` | zrobione |
| wejście jednostki na heks miasta (`live.q = city.q`, P9) | `enter_city_hex_after_atk_win` (krok 1; bez obrońców = tylko ruch) | zrobione, różnica do sprawdzenia: web nie woła `applyPostBattleMap`, port woła jego krok ruchu (patrz NOTATKI) |
| właściciel, produkcja/kolejka, praca, „forfeit" stolicy (`main.ts:36059-36160`) | `filter_queue`, `add_praca` | zrobione |
| religia `onCityCapturedReligion` (`main.ts:~36200`) | `order_effects_culture` (`civ_religion_for_key`, `total_adherents`) | zrobione częściowo, nie porównano linia po linii |
| wojna: `recordWarCityLossForPair` (`main.ts:36060`) | `record_war_city_loss` | zrobione |
| `maybeResolveRegularWarOnCityCapture` (AI↔AI) | błąd D-ZMA-7 (nieportowane, poza zakresem) | luka (istniejąca) |
| `runCapitalCapturePlunder` (łup stolicy) | `run_capital_capture_plunder` | zrobione |
| `endMapSiege(city.id)` | `end_map_siege` | zrobione |
| raport zdobycia + zdarzenie (`recordCityCaptureEvent`, raport wierszy) | `siege_capture_events` / `CaptureEventStore` | zrobione |
| `inGarnizon/oblegaCityId`, `syncCityGarnizon` | `not_applied` | luka; propozycja D6-74 FLAGI-FORTYFIKACJA-GARNIZON |
| `rebelState`, `triggerRebelProtectionWarConsequence` | `not_applied` | luka; propozycja D6-30 BUNT-MIASTA |
| `foundedByOwner`, `seedCityOwnerDefaults`, `applyLiveSafeRationForCity`, `clearCityStateFlagOnCapture` | `not_applied` | luka; numer do ustalenia (kandydaci: D6-83, D6-93) |
| `onCityCapturedCulture` | `not_applied` | luka; propozycja D6-48 |
| `naukaPool`, `spichlerz` (warunkowe wpisy `not_applied`) | `not_applied` | luka; propozycja D6-47 (spichlerz), naukaPool do ustalenia |
| `playerEverOwnedCityByOwner.add` (`main.ts:36185`) | nie zweryfikowano w tej rundzie | do sprawdzenia |
| kronika `civChronicleByOwner` (`noteCityCapture`) | jak w `noteCityCapture` | zrobione; luka „WPISY-KRONIKI" propozycja D6-50 |
| cuda (`settleWonderTransfer`) | `wonders_transferred` | zrobione |

K2 (most, miasto bez obrońców + gotowe machiny): `zdobycie` przez `StartSiegeStorm` zmienia właściciela na gracza i zużywa `siege_machines_ready` (test `capture_without_defenders_consumes_ready_machines`, `Wieza`). Wariant z Taranem w rosterze (`puste_miasto_kwalifikuje...`) — zmiana właściciela, bez bitwy. Wariant z murem i bez machin = `NoDefendersWallIntact`, stan bez zmian, zero sesji (istniejący test, bez zmian oczekiwań).

K3 (kod odmowy „miasto bez muru"): `SiegeBattleError::CityWithoutWall` → `SiegeBattleErrorDto::CityWithoutWall` (`code: city_without_wall`, `cityId`). Test JSON w tabeli `p4_1i6_dlugi.rs` i asercja mostu w `bez_obwarowan_blad_adaptera_bez_bitwy`. Istniejące kody bez zmian.

K4 (zapis i odczyt po zajęciu): zapis po zdobyciu → `load_json` → ponowny zapis daje TEN SAM tekst zapisu; właściciel miasta po odczycie = gracz; `siege_battles_started` = 0 (zdobycie nie zużywa indeksu bitwy). Równość struktur `PlayableState` nie jest kryterium: `load_json` normalizuje pola niezapisywane (mgła, dziennik, migracje), co dotyczy też istniejących ścieżek.

K5 (bridge_contract i typy frontu): `bridge_contract` 66/66; `bridgeTypes.ts` ma `city_without_wall` i `noBattleCapture?`; `bridgeTypes.typetest.ts` (union, fixture, typ `SiegeBattlePayload`) zgodny; `npm run typecheck` zielony.

TESTY:
- PRZED (baza 3b5257c767, bez zmian): `cargo +1.100.1 test --locked --test suite_g02 --test suite_g05 --test suite_g06 --test bridge_contract` → bridge_contract 66/0, suite_g02 508/0, suite_g05 384/0, suite_g06 388/0. Pełny silnik PRZED nie mierzony (dispatch wymaga pomiaru PRZED; mierzono zestaw celowany).
- PO, końcowy stan: targeted: bridge_contract 66/0, suite_g02 508/0, suite_g05 384/0, suite_g06 389/0 (+1 nowy test).
- PO pełny silnik: `cargo +1.100.1 test --locked --no-fail-fast` w `rust-port/engine` → 5918 passed, 0 failed, 8 ignored, 53 binarki (EXIT 0).
- Klient: `cargo +1.100.1 test --locked` w `rust-port/client` → 293 passed, 0 failed, 10 binarek (EXIT 0).
- clippy: `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` w `rust-port/engine` → EXIT 0; w `rust-port/renderer/tools/web_compare/engine_inputs` → EXIT 0.
- fmt: `cargo fmt --check` (engine i engine_inputs) → EXIT 0.
- `git diff --check` (rust-port, src-tauri) → EXIT 0.
- Frontend (`src-tauri/frontend-v2`, po `npm ci`): `typecheck`, `typecheck:harness`, `check`, `harness:i18n`, `harness:i18n:mutate`, `node --test tools/check-frontend-ci-paths.test.mjs` (11/11) → EXIT 0; `harness:newgame-rust-path` z pinem edb8fb56 → exit 0, 24 przypadków, 0 niespełnionych.
- i18n-kod-en: w nowych liniach nie ma polskich liter ani polskich słów komentarzy (sprawdzone grepem diffu); oficjalne sprawdzenie `check-new-code-en.mjs` działa na commitach i uruchomione przed commitem nie zlicza linii (0 in-scope) — do potwierdzenia po commicie.
- Nie uruchomiono (dłuższe lub tylko CI, zgodnie z `tools/bramki-przed-push.mjs --plan`): `gpu3d-lokalnie`, `frontend-v2-testy-node` (tylko z `--pelne`), `bridge-contract-cjs` (CI), `src-tauri-clippy` (budowa Tauri, długa; `src-tauri` nie ma wyczerpujących dopasowań do zmienionych enumów — sprawdzone grepem, nieskompilowane).

BLOKADY / OTWARTE:
1. UI nie obsługuje zdobycia bez bitwy: `src-tauri/frontend-v2/src/controller/cityAttack.ts` po `startSiegeStorm` zakłada scenę bitwy (`focus3d`, `runsBattles` → `return`). Przy zdobyciu bez bitwy nie ma komunikatu o zajęciu ani brakującej sceny, a tekst `storm-no-defenders` (`locales/*/city-attack.ftl`) mówi „zajęcia bez bitwy jeszcze nie ma" (teraz nieprawdziwe). Pliku `cityAttack.ts` ani locales NIE MA w allowliście tej rundy — zmianę próbną wycofano. Wymagana decyzja orkiestratora: dopisać `cityAttack.ts`, `locales/pl|en/city-attack.ftl` i `cityAttack.test.mjs` do allowlisty następnej rundy (lub osobny temat UI).
2. Numery pozycji rejestru D6 w tabeli K1 są propozycjami (nie odczytano `REJESTR`).
3. Gałąź „właściciel spoza `players`" zostaje odmową (web by zdobył); to świadome zawężenie, strażnik testu `def_civ_none_nieosiagalne_przez_most`.

NOTATKI:
- Różnica do web: web `captureCityWithoutBattle` nie woła `applyPostBattleMap`; port reużywa `apply_storm_capture`, który przed zdobyciem wykonuje krok ruchu `enter_city_hex_after_atk_win` (bez obrońców = tylko przesunięcie jednostek na heks miasta). Dla kotwicy to zgodne z `live.q = city.q` (P9); dla pozostałych jednostek rosteru ruch do potwierdzenia linia po linii w następnej rundzie.
- Warunek „mur nienaruszony" jest uproszczony do `brak machin i brak jednostki oblężniczej` (pin: `fortifiedCityCaptureBlocked`); równoważne, bo szturm wymaga `maMur` (gate `CityWithoutWall` przed nim).
- Zdobycie bez bitwy nie zwiększa indeksu bitew (brak sceny).
- Kod: polskie teksty w testach zamieniono na angielskie (nazwy, komunikaty `expect`, komentarze), bo reguła i18n-kod-en obejmuje nowe linie.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (ta sama rola/ID) — weryfikacja K1 (tabela z liniami pinu, numery pozycji rejestru), decyzja w sprawie allowlisty `cityAttack.ts`/locales (BLOKADA 1), po commicie: `node tools/bramki-przed-push.mjs --base 3b5257c767` (i18n-kod-en na commicie).
DEPLOY/PUSH: NIE WYKONANO
