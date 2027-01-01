STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231 (D3-75)
GOAL: Ocena rundy 2 Evaluatora dla commita 3535df8dfe2d3cee4b9b37c93ab45edc779bfbaa (gałąź claude-wip/d3-koniec-gry): zakres diffu względem ef290a2946 = allowlista, kryteria końca K1-K4 z dispatchu zmierzone we własnym świeżym worktree, porównanie z raportami. Bez poprawek kodu, bez commitów, bez integracji, deploya i pusha.

ZMIANY/COMMIT: ocena commita 3535df8dfe (15 plików, +927/-13 względem ef290a2946, w tym 4 pliki raportu tematu).
- Allowlista: wszystkie zmienione pliki mieszczą się w dispatchu (bridge.rs, domain/{game_end_view.rs, mod.rs, playable.rs}, engine/tests/bridge_contract.rs, view-model/src/{game_end.rs, lib.rs}, controller/{bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, gameEnd.ts, gameEnd.test.mjs}, runs/ tematu). Brak zmian w gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs, tools/i18n/ (poza sprawdzeniem), tests/bridge_contract.cjs.
- Dispatch nie wymaga zmiany tools/i18n/kod-en-dopuszczenia.tsv przez ten commit (brak diffu w tym pliku).
- Ustalenie rzeczowe (blokujące): silnik zapisuje błędną wartość pola `tura` względem weba. Szczegóły w findings, pozycja 1.
- Pozostałe kryteria: bez zastrzeżeń (patrz TESTY).

TESTY (świeży worktree w kontrola/eval--KONIEC-GRY-DTO-20261231-r2 na 3535df8dfe, po zakończeniu worktree i katalog CARGO_TARGET_DIR usunięte):
- git diff --check ef290a2946 HEAD: czysto (exit 0).
- node tests/bridge_contract.cjs --handlers-only: PASS (exit 0).
- node tools/i18n/check-new-code-en.mjs (tryb jak w planie bramki): 0 trafień, 0 ostrzeżeń, 785 linii dodanych w 12 plikach, mode=error (exit 0).
- cargo +1.100.1 test --locked --lib -- game_end koniec_gry (civ-engine): 4 passed, 0 failed.
- cargo +1.100.1 test --locked --test bridge_contract (civ-engine): 71 passed, 0 failed.
- cargo +1.100.1 test --locked --all-targets (civ-view-model): wszystkie zestawy PASS, 0 failed.
- node --test src/controller/gameEnd.test.mjs (src-tauri/frontend-v2, Node 22.24 ze strippingiem typów): pass 9, fail 0.
- Nie powtórzono: pełne engine-testy, engine-clippy, view-model clippy, src-tauri clippy, cargo +1.88.0 check (msrv), npm typecheck/harness (brak node_modules w worktree; operator podaje zielone), mutacja. Operator r2 raportuje zielone pełne bramki szybkie (bridge-contract-engine 246 s, frontend, engine-grupy-testy, view-model-testy, engine-inputs-clippy) i fmt/clippy; nie zweryfikowałem tego samodzielnie poza wyżej wymienionymi.
- Mutacja (K3): w rundzie 1 FC wykonał mutację tura (state.turn+1) -> czerwony test koniec_gry_dto_przegrana_niesie_dane_ekranu, cofnięta. Ta mutacja dokładnie odwraca wartość, którą według ustalenia 1 trzeba poprawić, więc jej wynik nie potwierdza poprawności pola tura.

ZGODNOŚĆ Z WEBEM (pin 07d2fbd72, sprawdzone przez git show):
- udzialMocy tylko dla dominacji: zgodne (victoryScreen.ts: karta "Power świata" i podtytuł tylko dla dominacji; silnik i DTO tak samo).
- epoka: zgodne jako nazwana luka (web eraLabels main.ts:43489; silnik nie śledzi ery człowieka, KNOWN_GAPS[0]).
- cywilizacja: web civLabel = player.civType (main.ts:43491); port = player.civilization (playable.rs:881), zgodne co do pola.
- tura: NIEZGODNE, patrz findings 1.
- Luka: przegrana po utracie ostatniego miasta w bitwie (web main.ts:34027, sprawdzPrzegranaPoUtracieMiasta) nie jest wpięta w silniku; nazwana w komentarzu game_end_view.rs:8-9 i w raporcie operatora jako luka dla D6. Nie jest to pole w `gaps`, ale dispatch przewiduje nazwanie luki w DTO lub raporcie; uznaję za zgodne z dispatchem (brak ustalenia blokującego).

RAPORTY TEMATU: raport operatora r2 (14-operator-r2.md) zgadza się z diffem co do trzech plików z ustaleń FC r1 (bridge.rs:218, bridgeTypes.ts:131, nazwy testów playable.rs). Jego twierdzenie "tura = state.turn w chwili rozstrzygnięcia (przed turn++)" (także 10-operator-r1.md:32) nie zostało poparte kolejnością w webie i jest błędne, patrz finding 1.

BLOKADY: brak blokad technicznych. Jedna wada w danych (finding 1) wymaga poprawki przed FC.

RUNDY: 2/10
NASTĘPNY KROK: Operator runda 3 (ten sam temat, ten sam ID): poprawić tura wg finding 1, zaktualizować testy i komentarze, ponowić bramki (koniec_gry/game_end, bridge_contract, view-model), potem Evaluator r3 i Final Control.
DEPLOY/PUSH: NIE WYKONANO

FINDINGS (dla Operatora, plik:linia):
1. rust-port/engine/src/domain/playable.rs:3742-3744 (evaluate_victory, pole `tura: state.turn`) oraz test game_end_dto_defeat_carries_screen_data (playable.rs ok. 5127-5160, asercje `dto.tura == Some(2)` i `stats.tura == 2`): web zapisuje `turn` po inkrementacji. W gra/src/main.ts:38156 `turn++` jest wykonywane w runWorldEndTurn (main.ts:38130-43575, bez zagnieżdżonych funkcji na tym poziomie), a sprawdzenie zwycięstwa i `buildVictoryScreenData({ turn, ... })` jest w tej samej funkcji w main.ts:43481-43493, czyli po inkrementacji. Port inkrementuje `state.turn` dopiero w playable.rs:3330, już po fazie Victory, więc `state.turn` w chwili rozstrzygnięcia jest o jeden mniejszy niż wartość pokazywana przez web. Oczekiwana poprawka: w evaluate_victory zapisać tura = state.turn.saturating_add(1) z komentarzem wskazującym main.ts:38156 i main.ts:43493 (albo równoważnie zapisać wartość po inkrementacji), poprawić komentarz "decision turn, not the next one" w teście, zaktualizować asercje na 3 w obu miejscach (dto.tura i stats.tura), a w raporcie wyjaśnić, że poprzednie twierdzenie "przed turn++" było błędne. Sprawdzić, czy w tej samej logice nie trzeba odpowiednio przesunąć komentarza w game_end_view.rs:1-10 i w playable.rs (komentarz "current turn: state.turn only grows after the Victory phase"). Ta sama poprawka dotyczy mutacji FC r1, która odwracała wartość; mutacja nie powinna być cofana do wartości błędnej.
2. rust-port/engine/tests/ i rust-port/engine/src/domain/playable.rs (test game_end_dto_dominacja_and_gaps, asercje na stats wstrzykiwane ręcznie): brak testu end-to-end przez advance_turn dla zwycięstwa dominacja/nauka, więc kolejność tura/inkrementacja nie jest pokryta testem ścieżki rzeczywistej. Oczekiwana poprawka (nit, niekoniecznie blokujące): dopisać test, który doprowadza grę do dominacji lub sprawdza Victory przez advance_turn i asercjonuje tura zgodnie z finding 1.
