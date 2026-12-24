# RAPORT EWALUATORA r1: R-CLAUDE-D6-USTAW-ADV-A-20261223

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-USTAW-ADV-A-20261223 (pozycja 4 D6), runda 1/5, model haiku, effort high
GOAL: victoryMode, `off` dla miast-państw, alias `rivals` i tempo działają w silniku jak w webie (pin 07d2fbd72).
ZMIANY/COMMIT: oceniany commit 9307926837f78be8787b3dd34a76c046960bc720 (worktree claude-wip/d6-ustaw-adv-a, baza 78785842). Diff od bazy: `rust-port/engine/src/domain/playable.rs`, `victory.rs`, nowy `tests/p6_ustaw_adv_a.rs`, raport operatora. Brak zmian w gra/, DTO/render, mapgen, gpu3d. Ewaluator nie zmienił kodu; test na bazie wykonany przez podmianę pliku z kopii, przywrócony, `git status` czysty.

TESTY (własne uruchomienia):
- `p6_ustaw_adv_a` na HEAD: 16/16 OK.
- Ten sam plik na bazie (playable.rs, victory.rs z 78785842): 6 OK, 10 FAILED. Zgodnie z raportem operatora.
- Powiązane istniejące testy (p6_m02_new_game, p6_m09_rivals, p6_victory, p6_victory_wiring, playable_slice, bridge_contract, p6_m11_integration, p6_1c_start_cluster, p6_unit_replace_l3_state, p6_w6s_locks, p6_sesja_ai_a/b): wszystkie zielone.
- `cargo clippy --all-targets -- -D warnings`: EXIT 0. `rustfmt --check` na 3 plikach: EXIT 0. `git diff --check`: OK.
- Pełny `cargo test` engine: NIE_ZMIERZONO przez ewaluatora. Liczby operatora (4831 → 4847) nie są potwierdzone.

BLOKADY / ZARZUTY (numeracja ciągła, szczegóły w StructuredOutput):
- #1 BLOKUJE: nieznany `victoryMode` daje brak dominacji i nauki. Web przez `newGameFlow.ts:350, 378-388` sanitizuje do domyślnego `moc_i_dominacja` (DEFAULT_ADVANCED, `newGameFlow.ts:260`). Testy nazwane „like_web" asertują zachowanie niewebowe. Naprawa: mapować nieznany tryb na `moc_i_dominacja`, poprawić oba testy.
- #2 BLOKUJE: `"victoryMode": null` daje błąd deserializacji (pole `String`, `playable.rs:86`). Web (`main.ts:43479`, `??`) daje domyślny tryb. Naprawa: `Option<String>` albo deserializer null→default, plus test ładowania.
- #3 BLOKUJE: K4 nie jest udokumentowany wg dispatchu. `wzrostLudnosciPace` (`population_growth_pace`) nie pojawia się w raporcie i nie ma odczytu w `src` poza definicją. Raport pomija też `PlayerState` (`player.rs:300-304`), który jest realnym odbiorcą pól tempa, budowanym tylko w testach. Naprawa: linia i temat dla każdego z czterech pól.
- #4 DROBNE: `unsupported_features` nadal zawiera `rivals:NOT_IMPLEMENTED` (`playable.rs:220`), mimo że rivals działa. Zablokowane pinem; opisać w BLOKADY i przypisać do D6-7.
- #5 DROBNE: przy `off` `params.rivals` zostaje surową wartością (web `main.ts:44441` ustawia `_menuRivals = 0`). Bez skutku dziś, bo nic nie czyta pola.
- #6 DROBNE: K1 wymaga „każdego trybu", a testy sprawdzają tylko dominację. Gałąź nauki dla `moc` nie jest asertowana. Nauka jest dziś nieosiągalna (rakieta zawsze false), więc to luka pokrycia.

RUNDY: 1/5
NASTĘPNY KROK: Operator r2 na tym samym ID naprawia zarzuty #1-#3 i opisuje #4-#6 w raporcie. Potem Evaluator r2.
DEPLOY/PUSH: NIE WYKONANO
