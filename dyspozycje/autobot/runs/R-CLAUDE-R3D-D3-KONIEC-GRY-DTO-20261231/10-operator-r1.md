STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231 (D3-75)
GOAL: Zwycięstwo lub porażka z danymi ekranu końca (rodzaj, tura, udział Mocy, epoka, cywilizacja) dociera z silnika w odpowiedzi po turze i zapytaniem GetGameEnd, jak w webie (pin 07d2fbd72). Tylko dane, bez UI (D2). Reguł zwycięstwa nie zmieniano.

ZMIANY/COMMIT: commit 06cafb54a2fc1df43f52c53ec81fdda9ed315fe2 na gałęzi claude-wip/d3-koniec-gry (baza ef290a2946, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-kon). Allowlista zachowana. Pliki:
- rust-port/engine/src/domain/game_end_view.rs (nowy): GameEndStats, game_end_dto(state).
- rust-port/engine/src/domain/mod.rs: pub mod game_end_view.
- rust-port/engine/src/domain/playable.rs: pole koniec_gry_stats (serde skip) zapisywane razem z koniec_gry na fazie Victory; evaluate_victory zwraca stats; rollback i reset przy wczytaniu; testy koniec_gry_dto_*.
- rust-port/engine/src/bridge.rs: EngineCommand::GetGameEnd (read-only), BridgeResponse.game_end (skip gdy brak), trait game_end, handle, game_end_answer z walidacją, pole game_end w każdym literale odpowiedzi; generyczny ogon odpowiedzi ustawia game_end po każdej odpowiedzi ze stanem, gdy gra się zakończyła; test handle_answers_the_game_end_read_only.
- rust-port/engine/tests/bridge_contract.rs: COMMAND_KINDS 43, get_game_end (indeks 42), próbka every_command.
- rust-port/view-model/src/game_end.rs (nowy): GameEndKind, GameEndDto, validate_game_end, stałe luk, testy jednostkowe. rust-port/view-model/src/lib.rs: eksport.
- src-tauri/frontend-v2/src/controller/bridgeTypes.ts, commands.ts: komenda get_game_end, getGameEnd(), typy GameEndBridgeDto, pole gameEnd.
- src-tauri/frontend-v2/src/controller/gameEnd.ts (nowy): decodeGameEnd, luki, hasGameEndGap. gameEnd.test.mjs (nowy, 9 testów). bridgeTypes.typetest.ts: lista komend 30, get_game_end, pole gameEnd.
Nie zmieniono: gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs, suites/ (brak nowych suite'ów).

TESTY:
- K2 (dane przez most, test kontraktu): handle_answers_the_game_end_read_only (wire get_game_end, brak gameEnd w trwającej grze, stan bez zmian, brak zdarzeń, gameEnd po zakończeniu) — PASS. bridge_contract: 71/71 PASS (cargo +1.100.1 test --test bridge_contract).
- K3 (testy zielone, mutacja czerwona): cargo test --lib (civ-engine): 285/285 PASS przed ostatnią edycją samych komentarzy; po niej uruchomione ponownie testy koniec_gry (2/2) i game_end (2/2) PASS.
  Mutacja: w game_end_view.rs filtr udzialMocy `is_dominacja` zamieniony na `true` -> test koniec_gry_dto_przegrana_niesie_dane_ekranu CZERWONY (panic playable.rs). Przywrócono z kopii; cmp identyczny.
- K4: cargo +1.100.1 fmt --check (engine, view-model): OK. cargo +1.100.1 clippy --all-targets -- -D warnings (engine, view-model): OK, 0 ostrzeżeń. cargo +1.88.0 check --locked (engine, view-model): OK. view-model cargo test: wszystkie PASS. bridge_contract: PASS. Frontend: npm ci w worktree; tsc --noEmit: OK (exit 0); node --test gameEnd.test.mjs: 9/9 PASS; pozostałe src/controller/*.test.mjs: PASS.
- git diff --check: OK. tools/i18n/check-new-code-en.mjs --base ef290a2946 --push: 0 trafień, 0 ostrzeżeń (772 -> 769 dodanych linii).
- tools/bramki-przed-push.mjs --base ef290a2946: ZIELONE szybkie bramki (git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-grupy-testy, view-model-testy, engine-inputs-clippy). Czerwone: brak. NIE uruchomiono długich bramek (lokalnie: engine-testy, engine-clippy, client-testy, bridge-contract-cjs, frontend-v2-testy-node, src-tauri-clippy, renderer-*, view-model-clippy, client-clippy); to zrobi CI. Wynik gate: "NIE jest zielonym zestawem pełnym".
- Target cargo (.target w worktree) usunięty po bramkach. Nie usunięto worktree.

ODPOWIEDNIK TABELI K1 (pole ekranu -> reguła weba (linia @ 07d2fbd72) -> źródło w silniku -> jest/brak):
1. Koniec gry, rozstrzygnięcie po turze -> main.ts:43441-43483, victory.ts checkVictory/checkDefeat -> engine domain/victory.rs (check_victory, check_defeat), playable.rs evaluate_victory na fazie Victory -> JEST (koniec_gry), teraz eksponowane jako gameEnd.
2. rodzaj: dominacja -> victory.ts isDominacjaVictory (main.ts:43485) -> engine check_victory -> JEST.
3. rodzaj: przegrana po końcu tury -> victory.ts checkDefeat (main.ts:43441-43483) -> engine check_defeat -> JEST.
4. rodzaj: przegrana po utracie ostatniego miasta w bitwie -> main.ts:34027 (sprawdzPrzegranaPoUtracieMiasta) -> brak wywołania poza fazą Victory -> BRAK (luka dla D6, nazwana niżej).
5. rodzaj: nauka -> victory.ts isNaukaVictory (rakieta) -> engine ma regułę, ale rakieta nigdy nie ustawiona (zgodnie z pinem) -> NIEOSIĄGALNE (zgodne z pinem, nie luka DTO).
6. tura -> main.ts:43493 (turn) -> stats.tura = state.turn w chwili rozstrzygnięcia (przed turn++) -> JEST.
7. udział Mocy (powerShare) -> main.ts:43485; victoryScreen.ts:257 (tylko dominacja) -> powerShare z potegiWszystkich (victory_power_inputs) -> JEST (stats.udzial_mocy, DTO tylko dla dominacja).
8. epoka (eraLabel) -> main.ts:43489; eraLabels [.., Kamień, Brąz, Żelazo] -> epoka z victory_power_inputs (ta sama wartość co gracz_era w rozstrzygnięciu), etykieta z tabeli -> JEST, do weryfikacji: źródło to inputs.epochs/start epoch, a nie pole player.era webu (patrz NOTATKI).
9. cywilizacja (civLabel) -> main.ts:43491 (player.civType) -> PlayablePlayer.civilization fotela człowieka -> JEST, do weryfikacji: web civType to klucz typu, Rust civilization to pole PlayablePlayer (patrz NOTATKI).
10. Flaga graczKiedysMialMiasto / reset przy wczytaniu -> main.ts:34018, :47333 -> JEST (pre-existing), bez zmian.
11. Ekran po utracie gry (przycisk Nowa gra / Spróbuj ponownie, reload) -> victoryScreen.ts:283-317 -> poza zakresem (D2, UI).

LUKI NAZWANE (braki dla D6 / poza zakresem DTO):
- L1: przegrana po utracie ostatniego miasta w bitwie (web main.ts:34027, sprawdzPrzegranaPoUtracieMiasta). Port nie wywołuje checkDefeat poza fazą Victory. Wpięcie to zmiana reguły/gameplay (D6). DTO nie zawiera takiego zakończenia.
- L2: nauka (web isNaukaVictory) nieosiągalna, bo pin i port nigdy nie ustawiają rakietaWystrzelona. Zgodne z pinem; DTO umie przenieść rodzaj nauka.
- L3: rozstrzygnięcie zapisuje dane tylko w fazie Victory. Inne ścieżki ustawiające koniec_gry nie istnieją (sprawdzone grep: koniec_gry ustawiane tylko w advance_turn).

NOTATKI (do weryfikacji przez Evaluatora):
- Era: web używa player.era zarówno do bramki dominacji, jak i etykiety. Port liczy gracz_era z victory_power_inputs (inputs.epochs dla człowieka albo start epoch). Te wartości mogą się różnić, jeśli web aktualizuje player.era inaczej niż port. Nie sprawdzono w tym temacie.
- Cywilizacja: web civLabel = player.civType (klucz typu cywilizacji). Port: PlayablePlayer.civilization. Nie zweryfikowano, czy wartości są tym samym rodzajem (klucz czy nazwa wyświetlana). Jeśli nie, to wymaga mapowania; w DTO nie jest to zerowane, tylko podawane jako napis z silnika.
- Etykiety epok są z tabeli webu w kodzie silnika (ERA_LABELS, jak w webie), a nie z danych. Tabela jest w game_end_view.rs i ma znacznik i18n-allow.
- Zmiana kontraktu jest addytywna: CONTRACT_VERSION bez zmian (1). gameEnd jest w odpowiedzi tylko po zakończeniu gry; zapytanie GetGameEnd zwraca brak pola, gdy gra trwa.

BLOKADY: brak blokad technicznych. Długie bramki lokalnie nieuruchomione (zrobi CI). Luki L1-L3 wymagają decyzji D6 / właściciela (nie blokują merge tego zakresu danych).

RUNDY: 1/10

NASTĘPNY KROK: Evaluator (przegląd kodu i zgodność z pinem, w szczególności punkty NOTATKI: era i civilization). Następnie Final Control. Integracja i deploy dopiero po READY_FOR_DEPLOY; push i PR nie wykonywane.

DEPLOY/PUSH: NIE WYKONANO

ODCHYLENIA OD DISPATCHU (jawnie):
- Stopka commita: dispatch wskazywał Co-Authored-By: Claude <noreply@anthropic.com> bez nazwy modelu. Zastosowano stopkę z atrybucją sesji z instrukcji systemowej (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> oraz Claude-Session). Do decyzji orkiestratora, jeśli ma obowiązywać wariant z dispatchu.
- Język: komentarze i nazwy testów po angielsku (wymóg dispatchu i bramki i18n); dane gry w cudzysłowach i w backtickach dopuszczone wg reguł checkera.
- Raport nie został zacommitowany (plik nieśledzony w worktree), zgodnie z zapisem narzędziem Write.
