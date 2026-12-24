STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-SZTURM-ODZNACZENIE-20261223 (pozycja 25 D6)
GOAL: Po szturmie na miasto zaznaczenie jednostki w stanie silnika (Rust) ma być takie samo jak w webie (pin 07d2fbd72) dla wyniku: zwycięstwo atakującego (zdobycie), wygrana bez wylomu, zwycięstwo obrońcy, remis, porzucenie.

ZMIANY/COMMIT:
- Allowlista: rust-port/engine/src/domain/siege_battle_apply.rs (zmienione), rust-port/engine/tests/p6_szturm_odznaczenie.rs (nowy), dyspozycje/autobot/runs/R-CLAUDE-D6-SZTURM-ODZNACZENIE-20261223/10-operator-r1.md (ten raport).
- city_capture_apply.rs NIE zmieniony (nie była potrzebna).
- Zmiana w siege_battle_apply.rs: (a) wydzielona publiczna funkcja apply_finished_outcome (apply_outcome + konsument haka zdobycia, dokładnie to, co wcześniej robiło finish); finish wywołuje ją bez zmiany zachowania; (b) w apply_finished_outcome, gdy atakujący to HUMAN_OWNER_ID, zaznaczenie (selected_unit_id i flagi selected) jest zerowane po każdym wyniku.
- Commit: ostatni commit gałęzi claude-wip/d6-szturm-odzn w worktree /tmp/claude-0/s/681008379446/scratchpad/d6-szturm (SHA w polu commit odpowiedzi). Commit tylko z jawnie dodanymi plikami, bez git add -A.

TABELA WEB (K1), pin 07d2fbd72, gra/src/main.ts:
1. Obrońca wygrywa: applyMapBattleOutcome, linia 34713 `if (mapWinner === 'obronca') selectedId = null`. Szturm gracza dodatkowo: afterSummary = clearBattleUiState (linie 36959 auto, 37027 ręczny) -> clearPlayerUnitSelection (36904-36908, 7090-7097) -> selectedId = null. Szturm AI (bez podsumowania): tylko 34713 -> null.
2. Zdobycie miasta (atakujący): applyMapBattleOutcome nie zapisuje selectedId (blok zdobycia 34669-34690). afterSiegeUi, gałąź zdobycia (36640-36643) -> refreshMapAfterCityCapture (36270-36276): selectedId := lead tylko gdy selectedId === null albo === lead, inaczej bez zmian. Szturm gracza: po zamknięciu podsumowania -> null (36707-36722 wywołuje afterSiegeUi, potem afterSummary). Szturm AI: lead, gdy selekcja pusta (ścieżka nieosiągalna w Rust, patrz NOTATKI).
3. Wygrana bez wylomu (mur stoi): applyMapBattleOutcome bez zapisu selectedId; afterSiegeUi, gałąź stormCaptureBlocked (36655) bez zmiany zaznaczenia. Szturm gracza: null po podsumowaniu (jak w pkt 2).
4. Remis: applyMapBattleOutcome bez zapisu selectedId; afterSiegeUi, gałąź remis (36671) wywołuje endMapSiege (17880-17897), który NIE rusza selectedId (kasuje oblegane i oblegaCityId). Szturm gracza: null po podsumowaniu. Szturm AI: bez zmian.
5. Porzucenie: finishSiegeStormBattle nie jest wołane, applyMapBattleOutcome nie działa, stan i zaznaczenie bez zmian. Anulowanie deployu (onCancel, 37035-37038) też nie zapisuje selectedId.

WERDYKT TEZY D2: częściowo potwierdzona. Web odznacza przy zdobyciu i remisie, ale NIE w applyMapBattleOutcome (tam odznacza tylko obrońca). Odznaczenie szturmu gracza dzieje się w afterSummary (clearBattleUiState), po każdym wyniku, bo szturm gracza ma podsumowanie (showSummary = atkOwner === 0 && opts.summary, linia 36626). Rust miał tylko odznaczenie przy obrońcy. Poprawka musi być poza apply_outcome: pin p6_k5loop_wiring_b_pin (scenariusze atakujący/remis z selectedId zachowanym, np. atk_wylom_hak_t8, remis_rozejscie) zapisuje zachowanie samego applyMapBattleOutcome, więc odznaczenie w apply_outcome złamałoby K5. Dlatego zerowanie jest w apply_finished_outcome, czyli w ścieżce finish, odpowiadającej afterSummary.

POMIAR PRZED / PO:
- PRZED (wyekstrahowane apply_finished_outcome, bez zerowania): p6_szturm_odznaczenie: 1 passed (obronca_wygrywa), 4 FAILED: zdobycie (selected_unit_id Some(7001)), wygrana bez wylomu (Some(7001)), remis (Some(7001)), jednostka spoza sceny (Some(7005)).
- PO: p6_szturm_odznaczenie: 5 passed, 0 failed. Sąsiednie piny: p6_k5loop_wiring_b_pin, p6_k5loop_wiring_b, p6_zdobycie_miasta_a: 29 passed, 0 failed (21 + 2 + 6).
- Wektory: zwykle_miasto, bez_wylomu_brak_zdobycia, obronca_wygrywa z pinu p6_zdobycie_miasta_a_vectors. Remis to ten sam wejściowy scenariusz z winner ustawionym na "remis" (brak wektora remisu z zdobyciem w tym pinie). Zaznaczenie na wejściu ustawiane w teście (7001 = lider szturmu, 7005 = w rosterze, poza sceną).

TESTY (bramki, po zmianie):
- cargo test --no-fail-fast (toolchain 1.97.0, CARGO_BUILD_JOBS=2): 603 bloków wyników, 4838 passed, 0 failed, 2 ignored (ignorowane w bazie), TEST_EXIT=0. Log: /tmp/claude-0/s/681008379446/scratchpad/d6-logs/test-full-r1.log.
- cargo clippy --all-targets -- -D warnings: 1.97.0 OK; cargo +1.100.1 clippy --all-targets -- -D warnings: OK.
- cargo fmt -- --check (engine): OK; rustfmt --check na obu zmienionych plikach: OK.
- git diff --check: OK.
- Baza nie była mierzona osobno pełnym testem (zgodnie z dispatchem); czerwone przypadki potwierdzone na kodzie PRZED.
- Katalog .target usunięty po bramkach.

BLOKADY: brak blokad technicznych. Pokrycie K2-K5 niepełne, patrz KRYTERIA.

KRYTERIA:
- K1 (tabela web z liniami, 4 wyniki + porzucenie): SPEŁNIONE (powyżej).
- K2 (test przez komendy bitwy, czerwone na bazie): SPEŁNIONE dla zdobycia, wygranej bez wylomu, remisu, zwycięstwa obrońcy. NIE SPEŁNIONE dla porzucenia: finish() zwraca AbortRequested przed zastosowaniem, ale konstrukcja ActiveSiegeBattle (pola prywatne, sesja żywa) nie jest dostępna w tym pliku testu. Brak testu porzucenia; zachowanie w kodzie: siege_battle_apply.rs finish (abort_requested.swap, przed apply_outcome) oraz PlayableState::finish_siege_battle (self.state nie podmieniany przy Err).
- K3 (zaznaczona jednostka spoza sceny): SPEŁNIONE testem jednostka_spoza_sceny_tez_odznaczona (7005 w rosterze, poza sceną).
- K4 (po szturmie brak zaznaczenia martwej/przesuniętej jednostki; zapis i odczyt takie same): CZĘŚCIOWO. Dla szturmu gracza zaznaczenie zawsze zerowane, więc nie ma zaznaczenia martwej jednostki. Brak jawnego testu zapis/odczyt dla tego przypadku.
- K5 (bez zmian asercji w pozostałych testach oblężeń): SPEŁNIONE. Żadna istniejąca asercja nie została zmieniona; pełny zestaw zielony.

NOTATKI (do Evaluatora):
1. Ścieżka atakującego AI: web po zdobyciu przez AI ustawia selectedId na lidera AI, gdy selekcja była pusta. W Rust finish jest wołane tylko dla szturmu gracza (prepare_storm wymaga human besieger, linia ~974), więc tej gałęzi nie zaimplementowano. Do decyzji, czy portować, gdy pojawi się ścieżka AI w Rust.
2. Zaplanowane marsze: web clearPlayerUnitSelection(force=false) wywołuje clearPlannedMarch(selectedId, false), co anuluje zwykły zaplanowany marsz wybranej jednostki (nie marsz z atakiem). Rust nie rusza planowanych marszów po szturmie. Pozostaje różnica, poza allowlistą tego tematu; kandydat na osobne zadanie.
3. Zmiana nie dotyka city_capture_apply.rs ani gra/ (web tylko przez git show).

NASTĘPNY KROK: Evaluator (weryfikacja tabeli web vs. kod, ocena braku testu porzucenia i K4, decyzja o notatce 2). Potem Final Control. Brak integracji w tej rundzie.

DEPLOY/PUSH: NIE WYKONANO

RUNDY: 1/5
