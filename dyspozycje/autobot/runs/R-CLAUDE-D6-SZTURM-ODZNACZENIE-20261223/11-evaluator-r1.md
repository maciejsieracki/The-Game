STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-SZTURM-ODZNACZENIE-20261223 (pozycja 25 D6)
GOAL: Po szturmie na miasto zaznaczenie jednostki w stanie silnika ma być takie samo jak w webie (pin 07d2fbd72) dla wyniku: zwycięstwo atakującego (zdobycie), wygrana bez wylomu, zwycięstwo obrońcy, remis, porzucenie.
ZMIANY/COMMIT: brak zmian w kodzie (Evaluator nie commituje). Ocenionym commitem jest ccbf95d6 (gałąź claude-wip/d6-szturm-odzn). Allowlista zgodna: ccbf95d6 dotyka tylko rust-port/engine/src/domain/siege_battle_apply.rs, rust-port/engine/tests/p6_szturm_odznaczenie.rs i 10-operator-r1.md. city_capture_apply.rs i gra/ nietknięte. git diff --check OK. rustfmt --check na obu zmienionych plikach OK.
TESTY (własny worktree na ccbf95d6, usunięty po pomiarze):
- p6_szturm_odznaczenie: 5/5 passed.
- p6_k5loop_wiring_b 21/21, p6_k5loop_wiring_b_pin 2/2, p6_zdobycie_miasta_a 6/6, p6_zdobycie_miasta_a_bridge 12/12, p6_zdobycie_miasta_b_bridge 11/11, p4_1i6_dlugi 23/23, p4_save_load_bridge 36/36, bridge_contract 34/34, p4_407_fq_speed_bridge 13/13: wszystkie passed.
- cargo test --lib siege: 140 passed, 0 failed.
- cargo clippy --all-targets -- -D warnings (1.97.0): OK.
- Nie powtórzone przez Evaluatora: pełny cargo test engine (operator podaje 4838 passed), clippy na 1.100.1, fmt --check całego engine.
- Mutacja (usunięcie wyłącznie bloku zerowania w apply_finished_outcome, siege_battle_apply.rs:2183-2186, przywrócenie po pomiarze): 4 czerwone (zdobycie, wygrana bez wylomu, remis, jednostka spoza sceny), zielony tylko zwycięstwo obrońcy. Potwierdza, że test wykrywa zmianę.
- Tabela web (K1) zweryfikowana na gra/src/main.ts @ 07d2fbd72: 34713 (obronca -> null), 36276 (refreshMapAfterCityCapture), 36904-36908 (clearBattleUiState -> clearPlayerUnitSelection), 36959 i 37027 (afterSummary), 7090-7097, 17880-17897 (endMapSiege nie rusza selectedId), onCancel 37035-37038 nie zapisuje selectedId. Tabela zgodna z kodem; K1 SPEŁNIONE.
BLOKADY:
- K2 nie spełnione: brak testu porzucenia (czwarty wynik z GOAL).
- K2 nie spełnione wprost: test nie przechodzi przez komendę bitwy (finish / finish_siege_battle), tylko przez apply_finished_outcome z ręcznie zbudowanym SessionOutcome.
- K4 nie spełnione: brak asercji zapis/odczyt.
- Niezgodność z webem w mechanizmie odznaczania (punkt 4 niżej): brak kasowania zwykłego zaplanowanego marszu odznaczanej jednostki.
RUNDY: 1/5
NASTĘPNY KROK: Operator r2 na tym samym ID i gałęzi, poprawki punktów 1-4 niżej; potem Evaluator r2 i Final Control. Bez integracji.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (wszystkie z ocenionego commita ccbf95d6)

1. [K2, blokada] Brak testu porzucenia (rust-port/engine/tests/p6_szturm_odznaczenie.rs:1-3, komentarz deklaruje "bez testu tutaj"). Porzucenie jest jednym z czterech wyników wymaganych przez GOAL i K2. Poprawka: test przez publiczną ścieżkę komend: start bitwy, ActiveSiegeBattle::request_abort (siege_battle_apply.rs:722), PlayableState::finish_siege_battle (playable.rs:2050). Oczekiwane: wynik Aborted, selected_unit_id i flagi selected bez zmian (zgodnie z web onCancel, gra/src/main.ts:37035-37038, który nie zapisuje selectedId; Rust przerywa w siege_battle_apply.rs:2118 przed apply). Operator twierdzi, że pola są prywatne; request_abort i finish_siege_battle są publiczne, więc ścieżka wydaje się wykonalna.

2. [K2, blokada] Test pomija komendę bitwy. tests/p6_szturm_odznaczenie.rs:291-318 (finish_storm) woła apply_finished_outcome z ręcznie zbudowanym SessionOutcome. Produkcyjna ścieżka to playable.rs:2053 (finish_siege_battle -> siege_battle_apply::finish). Dispatch wymaga wyników "przez komendy bitwy oblężniczej (nie przez wpis do stanu)" i wymienia "test niewykonujący komend" jako blokadę. Poprawka: przeprowadzić co najmniej zdobycie i remis przez finish_siege_battle na sesji z publicznej komendy startu. Jeśli to niewykonalne, zgłosić odstępstwo od K2 jawnie i poprosić właściciela o decyzję. Nie raportować K2 jako SPEŁNIONE.

3. [K4, blokada] Brak asercji zapis/odczyt. K4 wymaga, by stan po zapisie i odczycie był taki sam. Test tego nie sprawdza. Poprawka: dodać asercję round-trip przez istniejący mechanizm zapisu/odczytu stanu (wzór: tests/p4_save_load_bridge.rs) po zwycięstwie gracza i po remisie, z sprawdzeniem selected_unit_id i flag selected.

4. [niezgodność z webem, PLAUSIBLE] Brak odpowiednika clearPlannedMarch. Web: clearBattleUiState (gra/src/main.ts:36904-36908) -> clearPlayerUnitSelection() bez force (gra/src/main.ts:7090-7097) -> clearPlannedMarch(selectedId, false) (gra/src/main.ts:31050-31067), który kasuje zwykły zaplanowany marsz odznaczanej jednostki (plany z attackUnitId zostają). Rust: apply_finished_outcome (rust-port/engine/src/domain/siege_battle_apply.rs:2180-2187) zeruje tylko selected_unit_id i flagi. Metoda PlayableState::clear_planned_march_for_unit(unit_id, false) (rust-port/engine/src/domain/playable.rs:1248-1258) ma semantykę web i wystarczy ją wywołać w gałęzi human przed zerowaniem zaznaczenia. To jest w allowlisty tematu: playable.rs nie wymaga edycji. Notatka 2 operatora ("poza allowlistą") jest błędna. Wpływ obserwowalny zależy od istnienia zwykłego planu wybranej jednostki w chwili szturmu; nie odtwarzałem tego. Powiązane z K4 ("zmieniła miejsce wbrew webowi").

5. [nit] Opis K2 w raporcie operatora. Baza d2dfefdb nie ma apply_finished_outcome, więc test nie kompiluje się na bazie. "Czerwone na kodzie bazy" zmierzył operator przez wyekstrahowaną funkcję bez zerowania. Evaluator potwierdził to mutacją (patrz TESTY). Poprawić opis w raporcie r2: czerwoność z mutacji, nie z bazy.

## Zakres poza tematem (bez ustaleń)
- Notatka 1 operatora (szturm AI, selectedId na lidera po zdobyciu): w Rust finish jest wołane tylko dla szturmu człowieka, więc ścieżki nie ma. Akceptuję jako poza zakresem.
- Różnica edge-case: web refreshMapAfterCityCapture (gra/src/main.ts:36276) ustawia selectedId na lidera, gdy selekcja była pusta, a potem clearPlannedMarch działa na tym liderze. Rust tego nie modeluje. Do odnotowania przy punkcie 4, bez osobnej blokady.

## Potwierdzone (bez zastrzeżeń)
- K1: tabela webowa operatora zgodna z kodem pinu.
- K3: test jednostki spoza sceny (7005) zgodny z web: clearPlayerUnitSelection nie sprawdza udziału w bitwie.
- K5: asercje istniejących testów oblężeń bez zmian; wszystkie wymienione testy zielone.
- Gałąź obrońcy (apply_outcome, siege_battle_apply.rs:1932-1936) nie została zmieniona i nadal zeruje zaznaczenie.
