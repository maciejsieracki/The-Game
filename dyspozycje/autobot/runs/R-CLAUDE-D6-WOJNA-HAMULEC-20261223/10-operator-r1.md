# 10-operator-r1 — R-CLAUDE-D6-WOJNA-HAMULEC-20261223

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WOJNA-HAMULEC-20261223
GOAL: wojna z hamulca w `advance_turn` ma te same skutki w stanie sesji co web (`processDiploCrisisQueue`, pin 07d2fbd72, main.ts:11650-11727).

ZMIANY/COMMIT: pliki w `rust-port/engine/`:
- `src/domain/brake_war_effects.rs` (nowy): wojnaOdTury + n1Zastosowany, `break_treaties_on_war` (czesc domenowa, bez kary), relacja `DeclareWar`, `zarejestrujWypowiedzenie` z przyczyna `Hamulec` (bez flagi agresora), `sync_brake_at_war_from_relations`.
- `src/domain/playable.rs`: `run_diplomacy_war_phase` synchronizuje `at_war` z relacji przed faza i stosuje skutki po `run_war_turn`; modul testow `brake_war_advance_tests` (4 testy przez `advance_turn`).
- `src/domain/turn_war_dipl_steps.rs`: `read_pair_meta` jako `pub(crate)`.
- `src/domain/mod.rs`: rejestracja modulu.
- `tests/p6_wojna_hamulec.rs` (nowy): pomiar K4.

TESTY:
- Pomiar PRZED (nowa gra, ziarno 42, 40 tur, kod bazy): `brake_phase.at_war=0`, relacje War=0. Liczba 4 z dispatchu NIE zreprodukowana: w produkcyjnym `new` nie ma miast AI, wiec zadna para nie wchodzi w kryzys. Raport D6-STAN nie byl pomiarem (cargo wylaczone).
- Pomiar PO: identyczny, 0/0, dwa przebiegi zgodne.
- Scenariusz z kryzysem (relacja pary gracz-AI w kryzysie): PRZED brak wojny w 40 turach; PO wojna w turze 7, relacja War, `at_war={(1,2)}`, licznik skasowany.
- Czerwony na bazie: wylaczenie wywolania `apply_brake_war_declarations` (kopia pliku, przywrocona) daje 4/4 FAILED.
- `cargo test --lib brake_war`: 4/4 OK (ostatni przebieg po poprawkach lintow).
- `cargo test --no-fail-fast` (przed dwiema poprawkami lintow i drobnym refaktorem `write_pair_meta`): 4836 passed, 0 failed.
- 56 celow integracyjnych war/cred/wojna (po refaktorze): 244 passed, 0 failed.
- `cargo clippy --all-targets -- -D warnings`: exit 0 (po poprawkach).
- `rustfmt --check` na nowych plikach i modulu testow: czysto; `git diff --check`: czysto.
- Uwaga: `playable.rs` i `mod.rs` nie byly rustfmt-czyste w bazie; formatowano tylko moje fragmenty.

BLOKADY (skutki web bez odpowiednika, wypisane, nie pominiete):
1. `applyAllianceObligationsOnWar` (main.ts:23867) + `joinAllyToWar` (main.ts:23797): brak producenta `buildAllianceWarObligationCtx`/`aiHonorsAllianceWarObligation` w Rust. GOAL nie jest spelniony w czesci sojuszniczej.
2. `pruneTributeNegotiationsBetween` (main.ts:24481), `pruneInvalidNegotiations` (main.ts:20315): brak magazynu negocjacji w `DiplomacyState`.
3. `recordWarDeclarationEvent` (main.ts:10753): wpis karty zdarzen jest polem `PlayableState`, nie `WarTurnState`.
4. K5 (zapis/odczyt w trakcie wojny): NIE_ZMIERZONO, brak testu.
5. K3: zasady gracz-nie-wypowiada i R1/R2 pokryte tylko testami domenowymi, nie na poziomie `advance_turn`. Brak kary wiarygodnosci sprawdzony strukturalnie (wywolana jest tylko czesc domenowa), bez asercji wartosci.
6. Rozbieznosc istniejaca (poza zakresem, nie zmieniona): `run_war_turn` przez `note_war_declarations` (turn_war_dipl_steps.rs:868, wolane po hamulcu w turn_war_pipeline.rs) zeruje licznik "bez wojny" dla deklaracji hamulca. Web `processDiploCrisisQueue` nie wola `chargeWarDeclarationCredibility` (wola ja tylko w 5 miejscach, main.ts:13168, 13205, 23806, 40441, 41931). Wymaga decyzji o parytecie.

RUNDY: 1/5 (bez LIMIT-5-EXCEEDED). Decyzja wlasciciela nie jest wymagana do kolejnej rundy poza punktem 6.

NASTEPNY KROK: runda 2 Operatora na tym samym ID: test K5 (zapis/odczyt w wojnie), asercje K3 przez `advance_turn`, producent kontekstu sojuszniczego albo jawna decyzja o zakresie sojuszy, producent negocjacji albo jawne odlozenie. Osobno decyzja o hamulcu w `note_war_declarations` (punkt 6).

DEPLOY/PUSH: NIE WYKONANO
