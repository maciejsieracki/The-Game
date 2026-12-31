# 21 · FINAL CONTROL r3 · R-CLAUDE-D6-BADANIA-GRACZA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-BADANIA-GRACZA-20261224 (pozycja 75 D6)
GOAL: Gracz przez komendy silnika wybiera cel badań i układa plan; koniec tury prowadzi jego badania jak web (pin 07d2fbd72); sejw zachowuje stan. Runda 3/5, stan audytowany: 7b2df80fb0ece65c73b3837c30df564003cb8391 (gałąź claude-wip/d6-badania-gracza).
ZMIANY/COMMIT: FC nie commitował i nie zmieniał kodu. Audytowany zakres: `git diff e5fad4d3f HEAD`, 31 plików, +7018/−70. Allowlista: wszystkie pliki w allowliście (w tym F1: `rust-port/engine/src/domain/ai_turn_exec.rs`, zakres ograniczony do podziału fazy AI wokół kroku badań człowieka). `gra/`: 0 zmian. Poza `dyspozycje/.../runs/R-CLAUDE-D6-BADANIA-GRACZA-20261224/`: 0 plików. `git diff --check e5fad4d3f HEAD`: exit 0. Odpowiedzi na zarzuty weryfikowane na tym samym stanie (worktree `fc--BADANIA-GRACZA-20261224-r3`, usunięty po pomiarach).
TESTY: (zmierzone przez FC na 7b2df80fb, polecenia i wyniki w tabeli K1 poniżej)
BLOKADY: brak. Nie zmierzono (z powodem): pełny `node tools/bramki-przed-push.mjs --base e5fad4d3f` (zob. NOTA N6), `cargo clippy` dla klienta i src-tauri (nie wymagane zarzutami r3 ani kryteriami K1-K9; patrz N6).
RUNDY: 3/5
NASTĘPNY KROK: Orkiestrator decyduje o integracji. Przed integracją zalecany pełny `node tools/bramki-przed-push.mjs --base e5fad4d3f` na 7b2df80fb (N6). FC nie integruje.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Orzeczenie per zarzut

**Zarzut 1 (dokumentacja P6-WIRE-WAR-R7K7-C): NAPRAW (wykonane).**
Sprawdzone: `rust-port/engine/src/domain/playable.rs:2634-2636` to blok R-CLAUDE-D6 nad `set_research_target` bez linii P6; linie 2683-2684 to dwie linie `P6-WIRE-WAR-R7K7-C` nad `pub fn set_owner_praca_pool` (2685). Commit `eab6fdd74`: 1 plik, 2 wstawienia, 2 usunięcia, bez zmiany kodu. Teza odpowiedzi prawdziwa.

**Zarzut 2 (checker `check-new-code-en`, nit): ODDAL (odpowiedź częściowo przyjęta; nit nieblokujący).**
Pomiar: `node tools/i18n/check-new-code-en.mjs --base e5fad4d3f --head HEAD --push`: `new-code-en: 0 hit(s); 38 warning(s)`, exit 0 (tryb error i warn). Checker nie blokuje warningów. Rozbicie 38 trafień zgadza się z odpowiedzią:
- 28: pełne ID tematu `R-CLAUDE-D6-BADANIA-GRACZA-20261224` w komentarzach (w backtickach = ostrzeżenie; pełne ID wymagane przez CLAUDE.md, „każdy temat ma pełne ID”);
- 6: `tests/suites/g04.rs:40-45`, wygenerowany przez `generate.py` (nie edytowalny ręcznie); nazwy zgodne z konwencją istniejących `p6_dyplomacja_*` (potwierdzone w drzewie);
- 2: `p6_badania_gracza_replay.rs:2` i `:15` (ścieżka pliku/`include_str!`);
- 1: `playable.rs:2988` `gracz_kiedys_mial_miasto` — istniejące pole bazy (`e5fad4d3f`, `overlays_view.rs:1047`, `playable.rs:1013`), użyte w nowej linii. Uwaga: dla linii kodu (nie komentarza) checker dopuszcza dopisek `i18n-allow`; można go dopisać, ale to nie jest wymagane (warning);
- 1: `player_research.rs:17` cytat webowej nazwy `graczeSave` w tabeli dokumentacji.
Poza tymi wyjątkami `git diff e5fad4d3f HEAD` nie zawiera słowa „gracz” w dodanych liniach (sprawdzone grepem). Mirror-nazwy `zbadane`, `badana`, `nauka`, `pula` nie są dodane przez ten temat: są w bazie w `rust-port/engine/src/domain/player.rs:287-289, 336` i są ponownie użyte przez nowy moduł (podłączenie, nie drugi zapis). Checker ich nie zgłasza. Decyzja, czy konwencja mirror-nazw wymaga przeniesienia, dotyczy całej bazy, nie tego tematu (nota, nie blokada).

**Zarzut 3 (bramki r3, brak cargo check src-tauri): NAPRAW (wykonane; wynik zweryfikowany).**
- Log Operatora (`d6-badania-check-tauri-r3.log`): `EXIT=0`, `Finished ... in 3m 01s`, 0 warning/error, `Checking civ-engine` i `civ-client` w tym samym przebiegu.
- Pomiar FC na 7b2df80fb: `cargo +1.88.0 check --locked --lib` w katalogu `src-tauri/` (crate jest w korzeniu repo, nie w `rust-port/src-tauri`): EXIT=0, `Finished ... in 3m 30s`, 0 warning, 0 error (log: `/tmp/claude-0/s/681008379446/scratchpad/fc-tauri-188-r3.log`).
- Dodatkowo pomiar FC: `cargo +1.100.1 fmt --check` (engine) EXIT=0; `python3 tests/suites/generate.py --check` EXIT=0 („grupy i Cargo.toml zgodne z generatorem”); `python3 -m unittest test_generate` 7 testów OK.
- Nit w odpowiedzi: ścieżka „rust-port/src-tauri” jest błędna; poprawna to `src-tauri/`. Nie wpływa na wynik.

## 2. Tabela kryteriów końca (K1-K9, dispatch + dopiski r2/r3), pomiar na 7b2df80fb

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 Tabela webu kompletna: cztery akcje, start gry, koniec tury, zapis, odczyt, z liniami | `rust-port/engine/src/domain/player_research.rs:1-40` (nagłówek): wiersze set target, add to plan, remove, reorder, start gry, koniec tury (krok człowieka), zapis, odczyt. Spot-check 30 odwołań do pinu `git show 07d2fbd72:...`: main.ts:8578, 8580, 8630, 8642, 8660, 8674-8675, 37214, 37228, 38130, 38896, 38956, 38990, 39013, 39023, 39057, 43587, 43733, 44904, 44933, 46225, 46417, 46421; playerState.ts:375, 444, 509, 640, 656; research.ts:596 — wszystkie wskazują na wymienione funkcje/linie. | spełnione (struktura i spot-check; pełnej weryfikacji każdej linii nie wykonano) |
| K2 Komendy mostu działają na nowej grze (`PlayableGame::new`, `found_first_city(None)`); istniejące JSON bez zmian; `bridge_contract` zielony; nowe komendy na końcu listy | `p6_badania_gracza_bridge`: `research_commands_work_on_a_plain_new_game` ok, `research_query_works_after_founding_the_first_city_on_a_plain_game` ok (`found_first_city(None)`, linia 157). `bridge_contract`: 66 passed, 0 failed. `git diff e5fad4d3f HEAD -- rust-port/engine/src/bridge.rs`: 0 usuniętych linii (same dodatki). `COMMAND_KINDS` rozszerzone na końcu (indeksy 34-38). | spełnione; uwaga N1 (wariant w środku enum) |
| K3 Wektory z generatora `.mjs` z kodu pinu; ciągi akcji; wszystkie wymagane przypadki; tempa i trudności | Regeneracja: `git archive 07d2fbd72 gra/src gra/data` + `main.ts` z pinu + esbuild ze scratchpad → `generator.mjs --out ...`: `cmp` z `vectors.json` IDENTYCZNE. 18 przypadków, 123 operacje. Przypadki: plan-full-refusals-and-reorder (pełny plan, duplikat, zły indeks, reorder), finish-skips-unmet-queue-item, several-techs-in-one-step, no-target-first-available, reorder-several-items, building-gate-target-unavailable-in-turn, start-bronze/iron, 9 kombinacji tempo×trudność. Usunięcie aktywnego celu: w przypadku plan-full-refusals-and-reorder operacja `dequeue Łowiectwo` po turze (cel = Łowiectwo, kolejka promuje Obróbkę drewna) — potwierdzone w `vectors.json`. Replay: `p6_badania_gracza_replay::every_vector_case_replays_on_the_engine_state_by_state` ok. | spełnione |
| K4 Odmowy bez zmiany stanu: nieznana, zbadana, niespełniony warunek lub bramka, plan pełny, zły indeks; klient podaje tylko id | `refused_commands_leave_the_state_unchanged` (nieznana, duplikat, nie w planie) ok; `target_without_met_prerequisites_is_refused` ok; `full_plan_refuses_one_more_item_without_change` ok; `reorder_moves_items_and_bad_indices_are_refused` ok; zbadana: przypadek `researched-refusal-and-turn-with-exact-cost` (replay z web ok). Warianty `EngineCommand`: `SetResearchTarget { tech_id }`, `Enqueue…{tech_id}`, `Dequeue…{tech_id}`, `ReorderResearchPlan { from_index, to_index }` — brak kosztu w kliencie. | spełnione |
| K5 Test przez `advance_turn`: pula wstawiona jawnie; tura odejmuje dokładny koszt, zapisuje technologię, wybiera następną; budynek i ulepszenie odblokowane komendami | `complete_turn_spends_the_exact_cost_and_records_the_tech` (pula 0,5 po odjęciu kosztu) ok; `research_finished_in_a_turn_unlocks_a_building_and_an_improvement_for_the_next_commands` ok (przed badaniem odmowa `ProductionItemNotAllowed`/tech, po turze `stolarnia` i `farma` przyjęte). Wstawki (`set_human_research_pool_for_scenario`, `set_city_stock_for_scenario`, `set_owner_praca_pool`) opisane w kodzie jako wartości scenariusza. | spełnione |
| K6 Sejw: zapis/odczyt/tura = stan bez zapisu, poza jawnym celem; stary sejw czytany z wartościami startowymi | `save_load_and_the_next_turn_match_the_game_without_save` ok; `explicit_target_that_is_not_current_is_lost_on_load_as_after_a_page_reload` ok (wyjątek: jawny cel nie jest zapisywany przez web, zob. nagłówek `player_research.rs:17-18`); `save_without_research_loads_with_the_starting_research_values` ok; `fresh_game_save_has_no_research_key` ok. | spełnione (wyjątek udokumentowany) |
| K7 Niedokończona tura cofa badania człowieka; badania AI bez zmian; istniejące testy zielone bez łagodzenia | `incomplete_turn_rolls_back_the_human_research_step` ok; `failed_human_step_rolls_back_the_whole_turn` ok; `human_and_ai_research_steps_commute_in_the_turn` ok (dopisek r2 pkt 6 / ustalenie 1). Pełny `cargo +1.100.1 test --locked --no-fail-fast` na engine: 53 binarki, **5833 passed, 0 failed, 8 ignored** (D4 `--release`), exit 0. Jedyna zmiana istniejącego testu: `p6_unit_replace_l3_state.rs` (dopuszczona: tylko o nowe pole `humanResearchByOwner`). | spełnione |
| K8 Blokady w bitwie oblężniczej (jak D6-29a, `ensure_no_siege_battle`) | `research_commands_are_refused_during_a_siege_battle_and_leave_the_state_unchanged` ok; `playable.rs`: `ensure_no_siege_battle()` we wszystkich czterech komendach badań. | spełnione |
| K9 Lista luk wobec webu (D3, tematy 17, 36, 50) z plikiem i linią | `player_research.rs:25-40`: D6-36 (`playerState.ts:444-445`, `main.ts:39016`, `:39023-39057`), D6-17 (`ai_turn_research::city_economy_science`, `aiEcon.nauka` `main.ts:38956`, `:38983`), D6-50 (`main.ts:39023`, `:39057`), D3 (ekrany, `main.ts:8615`), HOT-SEAT (`turn_war_inputs.rs:82`, jeden fotel). Linie spot-checked: 444, 38956, 39023, 39057 — zgodne z pinem. | spełnione |

### Bramki (dispatch, pomiar FC na 7b2df80fb)

| Bramka | Polecenie | Wynik |
|---|---|---|
| Whitespace | `git diff --check e5fad4d3f HEAD` | exit 0 |
| Format engine | `cargo +1.100.1 fmt --check` (rust-port/engine) | exit 0 |
| Clippy engine | `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` | exit 0, 0 warning, `Checking civ-engine` |
| Testy engine | `cargo +1.100.1 test --locked --no-fail-fast` (pełne) | exit 0, 5833 passed, 0 failed |
| Testy klienta | `cargo +1.100.1 test --locked --no-fail-fast` (rust-port/client) | exit 0, 293 passed, 0 failed |
| src-tauri | `cargo +1.88.0 check --locked --lib` (src-tauri) | exit 0, 0 warning |
| Testy research turn (lib) | w pełnym przebiegu; osobno `--lib -- research_turn_tests rollback` | 7 passed, 0 failed |
| Generator suites | `python3 tests/suites/generate.py --check`; `unittest test_generate` | exit 0; 7 OK |
| Kod po angielsku | `node tools/i18n/check-new-code-en.mjs --base e5fad4d3f --head HEAD --push` | 0 hit, 38 warning, exit 0 |

## 3. Uwagi (NOTES, bez wymogu poprawki przed integracją)

- **N1 (nit, kolejność):** nowe warianty `EngineCommand` (`rust-port/engine/src/bridge.rs:115-128`) są wstawione przed `FoundFirstCity`, a nie na końcu enum. Lista `COMMAND_KINDS` w `bridge_contract.rs` i numeracja 34-38 są dopisane na końcu. Format JSON jest tagowany nazwą, więc kontrakt drutowy nie zmienia się. Dispatch K2 mówi „na końcu listy”: spełnione dla listy kontraktu.
- **N2 (nota, zachowanie istniejące):** ścieżka niekompletnej kolejki faz (`playable.rs` ok. 3022-3033) przywraca `stores.researched_techs_by_owner` oraz `economy` (czyli stan badań człowieka), ale nie cały `stores`. `run_ai_phase_research` zapisuje `stores` (stan badań AI). Baza też nie cofała stanu badań AI na tej ścieżce, więc AI bez zmian (K7). Człowiek cofany jest w pełni.
- **N3 (nota):** `PlayableGame::set_human_research_pool_for_scenario` jest `pub` w kodzie produkcyjnym (bez `cfg(test)`), ale nie jest osiągalne z mostu (grep: tylko testy w `playable.rs` i `tests/`). Wzorzec jak `set_owner_praca_pool` i inne settery scenariuszy.
- **N4 (nota):** `p6_unit_replace_l3_state.rs` przed porównaniem usuwa `economy.humanResearchByOwner` i pusty obiekt `economy`, a nowy klucz sprawdza osobno (`assert_eq!`). Reszta porównania bez zmian. Zgodne z dispatchem („tylko o nowe pole”).
- **N5 (nota, do raportu Operatora):** dochód nauki człowieka = `city_economy_science` = `0.0` (`ai_turn_research.rs:414-416`), a `player_research.rs:385` dodaje go do puli. W zwykłej grze pula człowieka nie rośnie, dopóki nie wejdzie D6-17. Zgodne z dispatchem („ustalone, nie rozstrzygać ponownie”). Tezy typu „gracz bada w zwykłej grze” byłyby fałszywe.
- **N6 (nota, bramki niezmierzone przez FC):** pełny `node tools/bramki-przed-push.mjs --base e5fad4d3f` nie został uruchomiony przez FC. Składowe zmierzone powyżej. `bridge-contract-cjs` (ok. 20 min, `tests/bridge_contract.cjs`) sprawdza listę Tauri handlers (`EXPECTED_TAURI_HANDLERS`) i asercję `handlers` w `bridge_contract.rs`; ten diff ich nie zmienia (zmieniono tylko `COMMAND_KINDS` i ramiona dopasowań), więc oczekiwany wynik zielony, ale nie zmierzony. Frontend (`src-tauri/frontend-v2`, locales) nie był zmieniany: bramki frontu nie dotyczą. Klient: testy zmierzone, `clippy` klienta nie. Przed integracją orkiestrator powinien mieć zielony pełny przebieg bramki na 7b2df80fb albo świadomie zaakceptować brak tego kroku.
- **N7 (nota, Operator):** w odpowiedzi na zarzut 3 ścieżka `rust-port/src-tauri` jest błędna (poprawnie `src-tauri/`). Wpis w raporcie do poprawki przy następnej rundzie.

## 4. Nie zmierzone (z powodem)

- Pełny `bramki-przed-push.mjs` (N6): czas i zależności frontu; składowe zmierzone osobno.
- `cargo clippy` klienta i `cargo clippy` src-tauri: nie są kryterium K1-K9 ani zarzutem r3; wymienione jako bramki Operatora w `bramki-przed-push.map.json`.
- Pomiar „przed” (dopisek r2, pkt 7): należy do raportu Operatora; FC nie odtwarzał bazy.

## 5. Ocena końcowa

PASS-WITH-NOTES. Kryteria K1-K9 spełnione na 7b2df80fb; zarzuty 1 i 3 naprawione (zweryfikowane), zarzut 2 oddalony jako nit nieblokujący. Brak ustaleń wymagających Obrony przed integracją (`defenseNeeded=false`). Wymóg przed READY_FOR_DEPLOY (poza FC): zielony pełny `bramki-przed-push --base e5fad4d3f` na tym commicie (N6). Deploy i push: NIE WYKONANO.

Porządki: worktree FC `fc--BADANIA-GRACZA-20261224-r3` usunięty, katalog `fc-target` usunięty. Logi pomiarów zostawione w `/tmp/claude-0/s/681008379446/scratchpad/` (`fc-fulltest-r3.log`, `fc-client-test-r3.log`, `fc-clippy-r3.log`, `fc-tauri-188-r3.log`, `fc-lib-r3.log`, `fc-i18n-error-mode.log`, `fc-vectors-regen.json`).
