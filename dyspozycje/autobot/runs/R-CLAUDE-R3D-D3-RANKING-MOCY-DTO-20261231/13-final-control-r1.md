STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231 (D3-71)
GOAL: Final Control rundy 1/10 na stanie 921c0fa6dccbda784a62f1454e61ae13840b4b93 (gałąź claude-wip/d3-ranking-mocy). Rozstrzygnięcie zarzutów 1-6, pomiar kryteriów końca K1-K4 i zakres względem allowlisty.
ZMIANY/COMMIT: Zakres 9c358dd4b4..921c0fa6dc, 13 plików, wszystkie w allowlist dispatchu: rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/{mod.rs,power_ranking_view.rs}, rust-port/engine/tests/bridge_contract.rs (plik ręczny, nie suite), rust-port/view-model/src/{lib.rs,power_ranking.rs}, rust-port/view-model/tests/power_ranking_dto.rs, src-tauri/frontend-v2/src/controller/{bridgeTypes.ts,bridgeTypes.typetest.ts,commands.ts,powerRanking.ts,powerRanking.test.mjs}, runs/…/00-dispatch.md. Brak zmian w gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs. Commity: 78bf84b1c2 (składniki i ranking), 921c0fa6dc (poprawki zarzutów). git diff --check 9c358dd4b4 HEAD: exit 0. Worktree kontroli usunięty, katalog target usunięty.
TESTY: Pełna tabela K1 poniżej. Skrót: engine --lib 290 passed; engine power_ranking 9/9; engine tests/bridge_contract 71 passed; view-model cargo test 0 failed; src-tauri cargo test 441 passed, 14 ignored, 0 failed; clippy --all-targets -D warnings (1.100.1) engine, view-model, src-tauri: exit 0; cargo +1.88.0 check --locked: engine, view-model, src-tauri: exit 0; fmt --check (1.100.1) engine, view-model: exit 0; tsc --noEmit: exit 0; testy kontrolera frontend-v2 (26 plików, node 22.24 --experimental-strip-types): 305 passed, 0 failed; mutacja filtra mgły: test fog_lists_only_contacts_and_the_player_but_absolute_counts_all czerwony (panic power_ranking_view.rs:401), przywrócone, git status czysty.
BLOKADY: Nie zmierzono w tej rundzie (szczegóły w tabeli): bridge-contract-cjs (dowód orkiestratora 841 s, nie powtórzony), bramki-przed-push.mjs --pelne (nie uruchomione; długie bramki zostawione CI), fmt --check dla src-tauri, bramki wyłącznie CI (Playwright/harness, Windows, msrv.yml dla wszystkich celów, gpu3d pełny na lavapipe). Decyzja do człowieka: zarzut 6 (stopka commitów).
RUNDY: 1/10
NASTĘPNY KROK: Orkiestrator rozstrzyga stopkę Co-Authored-By (zarzut 6). Jeśli dispatch (rozstrzygnięte: bez nazwy modelu) obowiązuje, lokalny amend 78bf84b1c2 i 921c0fa6dc bez push. Potem integracja wg obiegu; FC nie integruje.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (numer = numer zarzutu)

1. NAPRAW (zasadny, poprawka w 921c0fa6dc, zweryfikowana). Engine: power_ranking_view.rs:93 filtruje kontaktami: `contacts.is_none_or(|seen| *oid == viewer || seen.contains(oid))`, kontakty z read_discovered (linia 199). Web: gra/src/game/power-ranking.ts:34 (`if (!showAll && !opts.discoveredOwners.has(oid)) continue;`), main.ts:12801 (`let fogOn = true`), main.ts:19154-19158 (discoveredOwners: getDiplomaticContacts(), showAllCivs: !fogOn). Opis trybMgly (view-model/src/power_ranking.rs:16-18) mówi o trybie produkcyjnym, bez "lista pełna". Test fog (power_ranking_view.rs:389) zielony, mutacja czerwona.

2. NAPRAW (zasadny, poprawka w 921c0fa6dc). power_ranking_view.rs:157-177 all_owner_ids = gracz + właściciele miast + gracze nie-ludzcy przez brake_inputs::all_power_owner_ids (brake_inputs.rs:235, bez 0). Web: main.ts:19124-19129 (0 + cities + aiStartHexes). Ta sama mapa jest w turn_war_pipeline.rs:210-214 (ai_start_owner_ids = !is_human). Zastrzeżenie bez blokady: równoważność aiStartHexes z graczami nie-ludzkimi nie jest sprawdzona osobno w webie dla każdego przypadku (web dodaje aiStartHexes w main.ts:11168, 11291, 11354; state.rs:1159 mapuje aiOwnerCivMap na is_human == false). Odnotowane jako uwaga, nie wada.

3. NAPRAW w zakresie wymaganym dispatchem. Zmierzone w tej rundzie: engine cargo test --lib (290), engine power_ranking (9), bridge_contract (71), view-model cargo test (0 failed), src-tauri cargo test (441 passed), clippy -D warnings 1.100.1 (engine, view-model, src-tauri), check +1.88.0 --locked (engine, view-model, src-tauri), tsc, testy kontrolera (305), bramki-przed-push.mjs --base 9c358dd4b4 (exit 0, Czerwone: -), git diff --check. Nie zmierzone: bridge-contract-cjs (841 s wg dowodu orkiestratora), --pelne (długie bramki uruchamiane tylko w CI; skrypt bez --pelne pisze "NIE URUCHOMIONO" i "to nie jest zielony zestaw pełny"), fmt --check dla src-tauri.

4. NAPRAW (zasadny, zrobione). bridge.rs:4132-4135: dokumentacja power_ranking_is_answered_read_only_for_the_active_seat stoi przed swoim #[test]. bridge.rs:4167-4172: dokumentacja diplo_list_follows_the_active_seat stoi przed swoim #[test] (fn na 4172). Wynik poprawny.

5. NAPRAW (zasadny, zrobione). view-model/src/power_ranking.rs:107-108: komentarz mówi, że silnik zawsze wypełnia absolute_rank, a walidator sprawdza pole, gdy jest obecne. Zgodne z engine (power_ranking_view.rs:142 zawsze Some) i walidatorem (power_ranking.rs:182 `if let Some`).

6. DO DECYZJI CZŁOWIEKA (nie rundą obrony). Dispatch w commicie 9b7da676ad zapisuje: stopka "Co-Authored-By: Claude <noreply@anthropic.com>", "BEZ nazwy modelu (rozstrzygnięte)". Commity 78bf84b1c2 i 921c0fa6dc mają "Co-Authored-By: Claude <model> <noreply@anthropic.com>" plus Claude-Session. Odpowiedź obrony "zastosowano wariant sesyjny" nie ma śladu w repo; dispatch mówi "rozstrzygnięte" w przeciwnym kierunku. Konflikt jest realny: atrybucja sesyjna z instrukcji tej sesji żąda wersji z <model>. Decyzja orkiestratora: albo lokalny amend obu commitów do formy z dispatchu (bez push), albo zgoda na wariant sesyjny jako świadome odstępstwo. Bez push w obu przypadkach.

## K1: tabela kryteriów końca (pomiar na 921c0fa6dccbda784a62f1454e61ae13840b4b93)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 tabela w raporcie | ta tabela, kolumny kryterium / pomiar / wynik | spełnione |
| K2 zapytanie przez most (test kontraktu) | `cargo test --lib` w rust-port/engine (power_ranking_is_answered_read_only_for_the_active_seat w module city_panel_bridge_tests): 290 passed; `cargo test --test bridge_contract`: 71 passed, 0 failed; `tsc --noEmit` (fixtura get_power_ranking w bridgeTypes.typetest.ts): exit 0 | spełnione |
| K3 testy zielone, mutacja czerwona | `cargo test --lib power_ranking`: 9/9 passed. Mutacja filtra mgły (power_ranking_view.rs:93 zamieniony na `.filter(\|_oid\| true)`): FAILED fog_lists_only_contacts_and_the_player_but_absolute_counts_all (panic power_ranking_view.rs:401). Przywrócono `git checkout`, git status czysty | spełnione |
| K4a engine testy tematu | domain::power_ranking_view::tests: 9 passed, 0 failed | spełnione |
| K4b engine --lib | 290 passed, 0 failed | spełnione |
| K4c bridge_contract (engine) | 71 passed, 0 failed | spełnione |
| K4d view-model testy | `cargo test` w rust-port/view-model: wszystkie binaria ok, 0 failed | spełnione |
| K4e src-tauri testy | `cargo test` w src-tauri (po `npm run build` frontend-v2 w worktree kontroli, bo Tauri wymaga frontend-v2/dist): 441 passed, 0 failed, 14 ignored | spełnione |
| K4f cargo +1.100.1 fmt --check | engine: exit 0; view-model: exit 0; src-tauri: nie zmierzono w tej rundzie | spełnione dla engine i view-model; src-tauri nie zmierzono |
| K4g clippy --all-targets -D warnings (1.100.1) | engine exit 0; view-model exit 0; src-tauri exit 0 | spełnione |
| K4h cargo +1.88.0 check --locked | engine --all-targets exit 0; view-model --all-targets exit 0; src-tauri exit 0 | spełnione |
| K4i front tsc | `npx tsc --noEmit` w src-tauri/frontend-v2 (npm ci: 60 pakietów): exit 0 | spełnione |
| K4j front testy kontrolera | 26 plików controller/*.test.*, `node --experimental-strip-types --test`: 305 passed, 0 failed (powerRanking.test.mjs: 9/9) | spełnione |
| K4k bramki-przed-push --base 9c358dd4b4 bez czerwonych | exit 0; "Czerwone: -"; WYNIK: szybkie bramki zielone; długie i tylko-CI NIE URUCHOMIONO | spełnione w części "bez czerwonych"; pełny zestaw niespełniony (patrz niżej) |
| K4l git diff --check | `git diff --check 9c358dd4b4 HEAD`: exit 0 | spełnione |

Kryteria nieczytelne albo nie zmierzone w tej rundzie, z powodem:
- bridge-contract-cjs (tests/bridge_contract.cjs): dowód orkiestratora 841 s, nie powtórzony przez FC (koszt czasowy; wynik podany tylko jako dowód obrony).
- bramki-przed-push.mjs --pelne: nie uruchomione. Długie bramki (gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, engine-testy, client-testy, renderer-testy, src-tauri-clippy i inne) skrypt oznacza jako NIE URUCHOMIONO i przenosi do CI. Poszczególne rdzenie (clippy, testy) zmierzone bezpośrednio wyżej.
- fmt --check dla src-tauri: nie zmierzono w tej rundzie.
- Bramki wyłącznie CI (frontend-v2.yml z Playwright/harness, tauri-windows*.yml, rust-engine.yml job Windows, msrv.yml dla wszystkich celów, tauri-gpu3d.yml pełny na lavapipe): wymagają CI lub runnera Windows; lokalnie niedostępne.

## Notatki do orkiestratora
- Fix dla zarzutów 1, 2, 4, 5 potwierdzony na kodzie i w webie (linie wyżej). Zarzut 2 ma jedną nieodrębnie zweryfikowaną równoważność (aiStartHexes vs gracze nie-ludzcy); nie blokuje integracji.
- Nie wykonano push, merge, PR ani zmian w gra/. Worktree kontroli i katalog target usunięte. Pozostały worktree fc--MIASTA-PANSTWA-20261224-r7 należy do wcześniejszej rundy i nie był ruszany.
