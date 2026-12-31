# 14 OPERATOR r2 — R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A)
GOAL: po odcinku marszu z atakiem silnik otwiera bitwę w polu jak web `tryLaunchMarchAttack` → `openPlayerMapUnitAttack` (pin 07d2fbd72); gracz rozstrzyga ją automatycznie z tym samym skutkiem na mapie (K1–K8 z dispatchu i dopisków rund).
ZMIANY/COMMIT:
- `5caf8a14e` — scalenie wip `25752064e` (`rust-port-wip/civ3-claude-20261220`) w gałąź tematu. Konflikty rozwiązane przez zachowanie obu stron: `bridge.rs`, `playable.rs`, `tests/bridge_contract.rs` (COMMAND_KINDS: 36 wariantów, `command_index` przenumerowany), `tests/suites/*` przegenerowane przez `generate.py`. Scalenie wnosi 1157 plików z wip (nie są zmianą tematu).
- `8f0e24d65` — runda 2 (B1–B5, F1–F7). Pliki: `src/bridge.rs`, `src/domain/ai_turn_attack.rs`, `src/domain/field_battle.rs`, `src/domain/playable.rs`, `src/domain/playable_movement.rs`, `src/domain/siege_battle_apply.rs`, `tests/bridge_contract.rs`, `tests/p4_1h_move_q6.rs`, `tests/p6_marsz_bitwa.rs`, `tests/r3d_ruch_sciezka_kontrakt.rs`, `tests/suites/generate.py`, NOWE `tests/p6_marsz_bitwa_gen.mjs`, `tests/p6_marsz_bitwa_vectors/k3.json`, `src-tauri/frontend-v2/src/controller/bridgeTypes.ts`, `bridgeTypes.typetest.ts`. Allowlista OK.
- `gra/`: 0 zmian (względem 7be9ee9c2 i względem wip). `Cargo.toml`: +4 linie bloku generowanego przez `generate.py` (z wip), bez ręcznej edycji. `WERSJE.md`, render, mapgen, gpu3d: bez zmian.
- Raport: ten plik (commit raportu w gałęzi tematu, po `8f0e24d65`).

TESTY (wszystko na `8f0e24d65`, worktree tematu, `CARGO_TARGET_DIR` prywatny, usunięty po bramkach):
- `cargo +1.100.1 test --locked --no-fail-fast` (silnik, pełny): EXIT 0; passed 5753, failed 0, ignored 8.
- `cargo +1.100.1 test --locked --test suite_g08 p6_marsz_bitwa`: 26 passed, 0 failed (w tym 70 przypadków wektorów rozstrzygnięcia, 3 geometrie, wartości trudności).
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: EXIT 0.
- `cargo +1.100.1 fmt --check`: EXIT 0.
- MSRV `cargo +1.88.0 check --locked --lib --test bridge_contract --test suite_g08`: EXIT 0.
- `python3 rust-port/engine/tests/suites/generate.py --check`: OK (grupy, Cargo.toml i wektory K3: pin + SHA-256 generatora).
- `git diff --check`: EXIT 0.
- Frontend (`src-tauri/frontend-v2`): `npm run typecheck` (tsc --noEmit): EXIT 0; `npm run test:i18n`: EXIT 0.
- Wip checker `node tools/i18n/check-new-code-en.mjs --base FETCH_HEAD --head HEAD --mode error`: EXIT 0, 0 błędów; 36 ostrzeżeń (nie blokują): identyfikator zadania `R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224` w komentarzach (słowo „BITWA” w ID), identyfikatory `ruch_jednostka_of`, klucz JSON `Jednostka` z danych gry.
- `node tools/bramki-przed-push.mjs --base FETCH_HEAD`: EXIT 0. Zielone szybkie: git-diff-check, i18n-kod-en, bridge-contract-engine (351 s), frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. NIE URUCHOMIONO (długie, bez `--pelne`): frontend-v2-testy-node, bridge-contract-cjs, engine-clippy (ręcznie: clippy EXIT 0 jak wyżej), engine-testy (ręcznie: pełny zestaw zielony jak wyżej), client-clippy, src-tauri-clippy. Tylko CI: frontend-v2.yml, rust-engine.yml, tauri-*.yml, msrv.yml.
- NIE ZMIERZONO: toolchain 1.97.0; MSRV dla src-tauri, client, view-model, i18n (wymagane w dispatchu, tylko lib silnika, bridge_contract i suite_g08 sprawdzone); K1 „test czerwony na bazie” (baza 59b222ed9 nie ma modułu `field_battle`).

BLOKADY: brak blokad po stronie kodu. Nie zmierzone wyżej (MSRV pozostałych crate'ów, 1.97.0, bramki długie CI-only) — do zrobienia przez Evaluator albo CI.

## Realizacja punktów rundy 2

**B1 (K3, zarzut 6) — wykonane.** Generator `rust-port/engine/tests/p6_marsz_bitwa_gen.mjs` uruchamia kod webowy z pinu `07d2fbd72f758705f8e1d59cc4968027ffbafe75` (esbuild bundluje `game/auto-battle-power.ts`, `game/post-battle-map.ts`, `game/ai-difficulty-bonus.ts`). Wynik: `tests/p6_marsz_bitwa_vectors/k3.json`:
- `resolve`: 70 przypadków `resolveAutoBattleByPower` (zwycięstwo atakującego/obrońcy bez losowania, remis, brak siły, przewrót przy R<1,15, 60 losowych), z ziarnami i liczbą losowań;
- `geometry`: `applyPostBattleMap` dla trzech gałęzi (`attacker_wins`, `defender_wins`, `tie`);
- `difficulty`: `sumRosterFieldM(applyDifficultyCombatToUnitDef(Wojownik, 1+bonusWalka))` = easy 26,6 / normal 27 / hard 27,4.
Testy: `k3_resolution_matches_pinned_web_vectors` (wszystkie 70, w tym `rngCalls`), `k3_geometry_attacker_win_matches_pinned_vector`, `k3_geometry_defender_win_matches_pinned_vector`, `k3_geometry_tie_matches_pinned_vector` — każda gałąź ma własny scenariusz sterowany siłą (stos 2 vs 1 daje stosunek > 1,15, więc zwycięzca jest deterministyczny), asercje pozycji i MP są bezwarunkowe. `k3_klon_stanu_nie_zmienia_oryginalu` przemianowany na `k3_save_load_round_trip_keeps_battle_counter_and_positions`. `generate.py --check` pilnuje pinu i SHA-256 generatora zapisanego w wektorach. Uwaga: `--check` NIE uruchamia node/esbuild (wymaga pinu i narzędzi); regeneracja to komenda z nagłówka generatora.

**B2 (kod po angielsku) — wykonane.** Wip `25752064e` dołączony (merge). Wszystkie komentarze, nazwy testów i identyfikatory dodane przez temat przetłumaczone; nagłówek `field_battle.rs` przepisany. Dopuszczenia `i18n-allow` zostały tylko dla danych gry: `Równina`, `Łatwy`/`Normalny`/`Trudny`. Checker: 0 błędów (przed rundą: 88).

**B3 (mnożnik trudności AI, F1) — wykonane.** `apply_difficulty_to_fighter` (`ai_turn_attack.rs`) = `applyDifficultyCombatToUnitDef` (`ai-difficulty-bonus.ts:41-60`: atak, obrona, pocisk × mult, bez cache `fieldPower`). `difficulty_combat_mult` z `siege_battle_apply.rs` jest teraz `pub(crate)` i reużyta. `field_battle::apply_difficulty` stosuje ją do obu składów w `open_field_battle` (przed szansami) i w `resolve_field_battle_auto`, jak `combatPowerScaledDefFor` (`main.ts:9543-9546`) w `rosterFieldPowerM` (`:33785`) i `effectiveDefenderM` (`:33840`). Gracz: mnożnik 1. Test `k2_ai_difficulty_scales_defender_m_and_odds_not_attacker`: M obrońcy równe wektorom webu (26,6 / 27 / 27,4), M atakującego bez zmian. Test `k2_pre_battle_odds_are_auto_battle_win_pct_of_the_same_m`: szansa = `round(100·a/(a+d))` z tych samych M.

**B4 (okno modalne, K5) — wykonane.** Pin: okno przed bitwą to nakładka modalna (`ui/preBattle.ts:268` `pushOverlay`); `onCancel` = `hidePreBattle()` (`main.ts:33630`); `onSave` = `doQuickSave(false)` (`main.ts:33632`, zapis dozwolony, okna nie zapisuje). Ustawiacze `set_human_treasury`, `set_owner_treasury`, `set_owner_praca_pool`, `set_capital_stock` nie mają komendy w UI web — w port są teraz odrzucane (`FieldBattleInProgress`) przy otwartym oknie, przed zmianą stanu; test `k5_scenario_setters_are_refused_while_window_is_open`. `LoadGame`: w webie nie ma ścieżki ładowania przy oknie (dialog wczytywania tylko z menu i pauzy: `main.ts:26193`, `:26298`, `:44022`; `loadGameFromSlot` `main.ts:46005` → `prepareSessionForLoad` `main.ts:9774` nie zamyka okna jawnie). Port zastępuje sesję, a okna nie ma w zapisie. Opisane w K8 pkt 14–16.

**B5 (K8 i dokumentacja) — wykonane.** Nagłówek `field_battle.rs` przepisany i uzupełniony: (a) fortyfikacja polowa (pkt 12, `fortifyFieldScaledDefFor` `main.ts:33081-33090`, `unitGetsFortifyBonus` `main.ts:32915-32922`; port bez stanu ufortyfikowania `playable.rs:746-756`); (b) kontynuacja marszu między turami (pkt 13, D6-23; `advance_turn` nie przetwarza `planned_marches`); (c) pkt 1 poprawiony (widoczność przy dojściu, odmowa rozkazu dla celu ukrytego), opis `resolve_field_battle_auto` poprawiony (odrzuca tylko miasto; fort i posterunek są portowane); (d) pkt 9 uzasadniony przez `playable.rs:748` (`owner_id: PlayerId`) i `city_view.rs:443`, nie `player.rs:23`.

**Zarzuty 1–12 i F1–F7:**
- Zarzut 1 (K1): bez zmian merytorycznych; nagłówek poprawiony (pkt 5c). Test czerwony na bazie: NIE ZMIERZONO.
- Zarzut 2 (galąź barbarzyńców): ODDALONY, uzasadnienie w pkt 9 nagłówka.
- Zarzut 3 (kotwica): test `k2_combat_unit_from_march_is_anchor_and_stack_joins_roster`; remis kotwic po id liczbowym vs web string opisany w pkt 11 (F4).
- Zarzut 4 (szanse i dane okna): wartość szans przypięta testem względem M (F5); mnożnik trudności uwzględniony.
- Zarzut 5 (fort, posterunek, miasto): fort +100 i posterunek +50 portowane; miasto — odmowa przed zmianą stanu z linią webu (pkt 3).
- Zarzut 6 (wektory K3): wykonane (B1).
- Zarzut 7 (strażnicy okna): rozszerzony o ustawiacze i LoadGame (B4, pkt 14–16).
- Zarzut 8 (kod WarConsentRequired): bez zmian, zielony.
- Zarzut 9 (pkill): ODDALONY jako blokujący (zgodnie z dispatchem); w tej rundzie nie zabijano żadnych procesów innych tematów (zatrzymywano wyłącznie własne PID-y).
- Zarzut 10 (komentarz D-WIRB-2): bez zmian, zielony.
- Zarzut 11 (typy frontu, nit): bez zmian (pole `state` nadal `unknown`, nit).
- Zarzut 12 (kopia stanu w `plan_march_to`): DO DECYZJI CZŁOWIEKA (wydajność, nie parytet) — bez zmian.
- F1 → B3. F2 → K8 pkt 12. F3 → nagłówek. F4 → K8 pkt 11. F5 → test wartości szans. F6 → K8 pkt 13. F7 → wip scalony.

**Notatki do decyzji / uwag (nie blokują):**
1. Cztery komunikaty statusu silnika w kodzie tematu zostały przepisane na angielski i nie mają już `i18n-allow` (dispatch dopuszcza wyjątki tylko dla danych gry). Istniejące polskie statusy silnika w bazie (np. `playable.rs` „Dodano gracza testowego.”) nie są zmieniane — to dług poza tematem (D6-15 I18N-TEKSTY-SILNIK).
2. Wektory K3 są generowane ręcznie komendą z nagłówka generatora (wymagają node i esbuild); `generate.py --check` pilnuje tylko spójności pliku z generatorem i pinem.
3. Ostrzeżenia checkera o słowie „BITWA” dotyczą identyfikatora zadania w komentarzach, nie prozy; nieblokujące.

NASTĘPNY KROK: Evaluator r2 (ten sam ID, gałąź `claude-wip/d6-marsz-bitwa`, commit `8f0e24d65`) → Final Control r2.
DEPLOY/PUSH: NIE WYKONANO
