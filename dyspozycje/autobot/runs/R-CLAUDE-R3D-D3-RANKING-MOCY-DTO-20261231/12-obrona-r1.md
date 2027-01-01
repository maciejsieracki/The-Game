STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231 (D3-71)
GOAL: Most podaje składniki Mocy i ranking państw dla nakładki Mocy, liczone przez silnik jak web (pin 07d2fbd72). Tylko dane i komenda, bez UI (D2).
ZMIANY/COMMIT: commit 921c0fa6dccbda784a62f1454e61ae13840b4b93 (baza 78bf84b1c2, gałąź claude-wip/d3-ranking-mocy, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-moc). Allowlista: rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/power_ranking_view.rs, rust-port/view-model/src/power_ranking.rs. Bez zmian w gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs. Brak push, merge, PR.
TESTY:
- Zarzut 1 i 2 (kod): rustfmt 1.100.1 --check na 3 plikach: exit 0.
- civ-engine `cargo test --locked --lib`: 290 passed, 0 failed (w tym 9 testów domain::power_ranking_view, w tym nowy fog_lists_only_contacts_and_the_player_but_absolute_counts_all).
- civ-engine `cargo test --locked --test bridge_contract`: 71 passed, 0 failed.
- civ-view-model `cargo test --locked` (wszystkie cele): 0 failed.
- src-tauri `cargo test --locked` (domyślne cechy, w tym gpu3d): 441 passed, 14 ignored, 0 failed, exit 0. Obejmuje bridge::city_panel_bridge_tests::power_ranking_is_answered_read_only_for_the_active_seat.
- Clippy `-D warnings --all-targets` (toolchain 1.100.1): civ-engine exit 0, civ-view-model exit 0, src-tauri exit 0.
- `cargo +1.88.0 check --locked` src-tauri: exit 0.
- frontend-v2 `npx tsc --noEmit`: exit 0. Wszystkie pliki *.test.mjs w src/ (node --test, osobno dla każdego pliku): 0 plików z błędem.
- `node tools/bramki-przed-push.mjs --base 9c358dd4b4 --pelne --cel-cargo <katalog poza worktree>`, log /tmp/claude-0/s/895838939024/scratchpad/wt-moc-pelne.log: ZIELONE git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-grupy-testy, view-model-testy, engine-inputs-clippy, gpu3d-lokalnie (1061,9 s), frontend-v2-testy-node, bridge-contract-cjs (841 s), engine-clippy, engine-testy (3208 s), client-testy, view-model-clippy, client-clippy, renderer-clippy, renderer-testy. NIE SPRAWDZONO: src-tauri-clippy (brak src-tauri/frontend-v2/dist; bramka nie zbudowała frontendu). Wynik bramki: WYNIK NIEPELNY. Zastępczo src-tauri clippy uruchomiony ręcznie (pozycja wyżej, exit 0). Bramki tylko CI (bridge-contract.yml, frontend-v2.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows*.yml, msrv.yml) zgodnie z listą bramki nie były uruchamiane lokalnie.
- Katalog cargo (CARGO_TARGET_DIR) usunięty po bramkach. Worktree tematu nie usunięty.
- git diff --check: czysto.
BLOKADY: brak blokad technicznych. Jedna decyzja procesowa (zarzut 6) w odpowiedziach poniżej. Luka src-tauri-clippy w bramce to brak dist frontendu, nie błąd kodu.
RUNDY: 1/10 (runda obrony 1; Evaluator r2 i Final Control wg obiegu)
NASTĘPNY KROK: Evaluator r2 (ten sam ID) weryfikuje commit 921c0fa6dc względem zarzutów 1-5; orkiestrator rozstrzyga zarzut 6 (stopka). Nie integrować, nie pushować.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — fog filter (production fogOn=true). Poprawka: rust-port/engine/src/domain/power_ranking_view.rs:93 `.filter(|oid| contacts.is_none_or(|seen| *oid == viewer || seen.contains(oid)))`; kontakty z `read_discovered(&state.war.opaque, viewer_id)` w linii 199. Dowód webu: gra/src/game/power-ranking.ts:34 `if (!showAll && !opts.discoveredOwners.has(oid)) continue;`, main.ts:12801 `fogOn = true`, main.ts:22523 `getDiplomaticContacts` (dyplomatyczne kontakty). Test: fog_lists_only_contacts_and_the_player_but_absolute_counts_all (power_ranking_view.rs:389) — ranking [0, 2] przy kontaktach {2} i rank 2/total 4 dla pozycji absolutnej; engine --lib 290 passed. Opis luki trybMgly zmieniony: rust-port/view-model/src/power_ranking.rs:16-18 (tryb produkcyjny, brak przełącznika dev, lista = kontakty + gracz). Moduł-nagłówek: power_ranking_view.rs:10-14.

2. PRZYJMUJĘ — zakres właścicieli jak w webie. Poprawka: power_ranking_view.rs:157-178 `all_owner_ids(state, viewer)`: gracz (zamiast web `0`), właściciele miast i gracze nie-ludzcy (odpowiednik aiStartHexes) przez istniejący `brake_inputs::all_power_owner_ids` (ta sama mapa co w turn_war_pipeline.rs:210-214). Dowód webu: gra/src/main.ts:19124-19129 `allPowerOwnerIds` = 0 + cities + aiStartHexes. Zastrzeżenie: równoważność aiStartHexes z graczami nie-ludzkimi przyjęta z potoku wojny portu; nie zweryfikowana osobno w webie. Dodatkowo `power_ranking_dto` zwraca błąd "owner N is not in the session" dla nieznanego fotela (power_ranking_view.rs:187-193).

3. PRZYJMUJĘ — bramki wykonane i zapisane w sekcji TESTY powyżej: cargo test i clippy src-tauri (441 passed; clippy exit 0), pełny zestaw frontend-v2 node (0 plików z błędem) i tsc, bridge-contract-cjs (zielona, 841 s), `bramki-przed-push.mjs --pelne` (21 zielonych; src-tauri-clippy NIE SPRAWDZONO, bo brak dist; WYNIK NIEPELNY zgłoszony wprost). Dodatkowo 1.88.0 check src-tauri (exit 0).

4. PRZYJMUJĘ — dokumentacja testów w rust-port/engine/src/bridge.rs: blok "The list is built for the ACTIVE seat..." przeniesiony przed `#[test] fn diplo_list_follows_the_active_seat` (bridge.rs:4167-4171, test w 4172); blok "R-CLAUDE-R3D-D3-RANKING-MOCY..." zostaje przed testem power_ranking_is_answered_read_only_for_the_active_seat (bridge.rs:4135). git diff HEAD~1 pokazuje przeniesienie w bridge.rs (8 linii).

5. PRZYJMUJĘ — komentarz absoluteRank. Poprawka: rust-port/view-model/src/power_ranking.rs:107-108 "The engine always fills it (the player is always an owner of the session); the field is optional so that the JSON may omit it, and the validator checks it when present." Kod nie zmieniony; engine zawsze ustawia Some (power_ranking_view.rs, assemble_power_ranking), a walidator sprawdza pole, gdy jest (view-model power_ranking.rs:180 `if let Some(absolute)`).

6. DO DECYZJI CZŁOWIEKA — stopka commitów. Dispatch (tekst skryptu) wymaga dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu. Atrybucja na poziomie sesji (instrukcja systemowa) wymaga `Co-Authored-By: Claude <model> <noreply@anthropic.com>` i linii `Claude-Session`. Zastosowałem wariant sesyjny (<model> + Claude-Session), spójny z istniejącym 78bf84b1c2. Która stopka obowiązuje, rozstrzyga orkiestrator. Jeśli ma być wariant dispatchu, to lokalny amend 921c0fa6dc bez push (ta sama zmiana w 78bf84b1c2 wymagałaby rebase). Nie wykonano push.
