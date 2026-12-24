STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-SZTURM-ODZNACZENIE-20261223 (pozycja 25 D6)
GOAL: Po szturmie na miasto zaznaczenie jednostki w stanie silnika (Rust) ma być takie samo jak w webie (pin 07d2fbd72) dla wyniku: zwycięstwo atakującego (zdobycie), wygrana bez wylomu, zwycięstwo obrońcy, remis, porzucenie.

ZMIANY/COMMIT:
- rust-port/engine/src/domain/siege_battle_apply.rs: w gałęzi szturmu człowieka (apply_finished_outcome, gałąź `HUMAN_OWNER_ID`) przed zerowaniem zaznaczenia wołane `state.clear_planned_march_for_unit(UnitId::new(selected), false)` (linie 2183-2187). Doc `apply_finished_outcome` (linie 2155-2158) poprawiony: usunięto zdanie o testach wołających funkcję wprost (testy idą przez komendy). Gałąź obrońcy (linie 1931-1936) bez zmian.
- rust-port/engine/tests/p6_szturm_odznaczenie.rs: przepisany na publiczne komendy bitwy. 8 testów (poprzednio 5): zdobycie (186), wygrana bez wylomu (203), zwycięstwo obrońcy (221), remis (232), porzucenie (245), jednostka spoza sceny (269), zwykły plan marszu (287), zapis i odczyt po zdobyciu i remisie (318).
- Poza allowlistą: nic. playable.rs, city_capture_apply.rs i gra/ nietknięte. Plik dyspozycje/autobot/runs/R-CLAUDE-D6-SZTURM-ODZNACZENIE-20261223/11-evaluator-r1.md pozostaje nieśledzony (nie jest artefaktem Obrony, nie commituję go).
- Commit: ostatni commit gałęzi claude-wip/d6-szturm-odzn (pełny SHA w polu commit odpowiedzi). Commit zawiera tylko te trzy pliki, bez git add -A.

TABELA WEB (K1): bez zmian względem Operatora. Potwierdzone w pinie 07d2fbd72: gra/src/main.ts:7090-7092 (`clearPlayerUnitSelection`: `if (selectedId !== null) clearPlannedMarch(selectedId, force)`), :31050-31067 (`clearPlannedMarch`), :36904-36908 (`clearBattleUiState`), :37035-37038 (`onCancel` sceny: bez zapisu selectedId). Linia :34713 (`if (mapWinner === 'obronca') selectedId = null`) potwierdzona przez Evaluatora.

TESTY:
- p6_szturm_odznaczenie (po poprawce): 8/8 passed.
- Mutacja (wyłączony blok szturmu człowieka = zachowanie bazy dla finish): FAILED 6: zdobycie, wygrana bez wylomu, remis, jednostka spoza sceny, zwykły plan marszu, zapis i odczyt. Zielone 2, zgodnie z oczekiwaniem: zwycięstwo obrońcy (zeruje już apply_outcome) i porzucenie (zachowanie bez zmian). Log: /tmp/claude-0/s/681008379446/scratchpad/d6-logs/mutant.log.
- Pełny `cargo test --no-fail-fast` (toolchain domyślny 1.97.0, CARGO_BUILD_JOBS=2), na kodzie przed edycją doc-only: 603 bloki wyników, 4841 passed, 0 failed, 2 ignored (r1: 4838; +3 to nowe testy szturmu). Log: /tmp/claude-0/s/681008379446/scratchpad/d6-logs/test-full-r2.log.
- Po edycji doc-only nie powtórzono testów: ponowny przebieg został przerwany przez timeout (bez wyniku). Zmiana to sam komentarz, kompilację na obu toolchainach potwierdza clippy --all-targets po edycji.
- `cargo clippy --all-targets -- -D warnings`: 1.97.0 OK; 1.100.1 OK (`cargo +1.97.0 clippy` nie działa, bo nazwa toolchaina rustup nie ma komponentu clippy; używany jest domyślny `cargo`, czyli 1.97.0 z clippy).
- `rustfmt --check` na obu zmienionych plikach: OK. `git diff --check`: OK.
- Katalog .target usunięty po bramkach.

BLOKADY: Brak blokad technicznych.
Otwarte notatki (poza zakresem tej rundy, bez zmian kodu):
1. Ścieżka szturmu AI (notatka 1 Operatora; web ustawia selectedId na lidera, gdy selekcja pusta). W Rust finish jest wołane tylko dla szturmu człowieka, więc nie jest osiągalna.
2. Edge case web `refreshMapAfterCityCapture` (gra/src/main.ts:36270-36276) ustawiający lidera przy pustej selekcji: nie modelowany, także w bazie.
3. Operator r1 w 10-operator-r1.md nadal zawiera wpisy nieaktualne (K2 „SPEŁNIONE dla zdobycia…” z przed przepisania testu; „poza allowlistą” dla clearPlannedMarch; „czerwone na kodzie bazy”). Ta odpowiedź je koryguje; plik 10 nie był edytowany.

KRYTERIA (po r2):
- K1: SPEŁNIONE (tabela bez zmian, patrz wyżej).
- K2: SPEŁNIONE. Pięć wyników (zdobycie, wygrana bez wylomu, obrońca, remis, porzucenie) przez start_siege_storm / skip_siege_battle / finish_siege_battle i request_abort; zaznaczenie przez select_unit. Przypadki różne od bazy są czerwone w mutancie (patrz TESTY). Odstępstwa nie ma.
- K3: SPEŁNIONE: jednostka_spoza_sceny_tez_odznaczona, czerwona w mutancie.
- K4: SPEŁNIONE w pamięci: po szturmie człowieka zaznaczenie jest zerowane bezwarunkowo (także po zdobyciu i remisie). Zapis i odczyt daje ten sam stan (po_odczycie), ponowny zapis bajt w bajt. Brak dedykowanego testu „kotwica zginęła” — odznaczenie nie zależy od losu jednostki, więc nie ma osobnej asercji.
- K5: SPEŁNIONE. Żadna asercja w innych testach oblężeń nie zmieniona; p6_k5loop_wiring_b, p6_zdobycie_miasta_a zielone w pełnym przebiegu.

RUNDY: 1/5 (obrona r1; poprawki w tej samej rundzie, ID bez zmian)
NASTĘPNY KROK: Evaluator (weryfikacja odpowiedzi 1-5 i nowych testów; mutacja jako dowód czerwoności). Potem Final Control. Bez integracji.
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — test porzucenia dodany: p6_szturm_odznaczenie.rs:245 `porzucenie_szturmu_zostawia_stan_i_zaznaczenie`. start_siege_storm, potem siege_battle().request_abort() (siege_battle_apply.rs:722, metoda publiczna), potem finish_siege_battle zwraca Aborted{city_id}; asercje: bitwa zamknięta, state() == stan sprzed szturmu, selected_unit_id == Some(7001) i flaga selected kotwicy. Zgodne z web onCancel (gra/src/main.ts:37035-37038, bez zapisu selectedId). Zielony na poprawce.
2. PRZYJMUJĘ — wszystkie wyniki idą przez komendy: funkcja play_storm (p6_szturm_odznaczenie.rs, start_siege_storm → skip_siege_battle → finish_siege_battle), a finish_siege_battle (playable.rs:2047-2080) woła siege_battle_apply::finish → apply_finished_outcome. Ręcznie budowanego SessionOutcome nie ma. Odstępstwo od K2 nie jest potrzebne, bo wynik da się wywołać komendami. Scenariusze wybrane eksploracją silnika (ten sam sposób co publiczne API): zdobycie = taran, ziarno 1 (Atakujacy, wyłom, hak, właściciel 1); wygrana bez wylomu = wieża oblężnicza, ziarno 1 (Atakujacy, capture_blocked, mur stoi; taran zawsze daje wyłom); obrońca = taran, ziarno 4; remis = bez machiny, ziarno 1.
3. PRZYJMUJĘ — zapis i odczyt: test zapis_i_odczyt_po_szturmie_maja_ten_sam_stan (p6_szturm_odznaczenie.rs:318) dla zdobycia i remisu. Asercje: assert_cleared przed zapisem; save_json → load_json; wczytany stan == po_odczycie(stan po szturmie) (wzór expected_after_load z p4_save_load_bridge.rs); assert_cleared po odczycie; ponowny zapis == tekst. Zastrzeżenie: ten round-trip jest zielony także na bazie, bo zapis zeruje zaznaczenie z założenia (playable.rs:2656 `body.selected_unit_id = None`, wczytanie czyści je jak web). Rozróżnia dopiero assert_cleared przed zapisem (w mutancie FAILED).
4. PRZYJMUJĘ — poprawka: siege_battle_apply.rs:2183-2187, `if let Some(selected) = state.selected_unit_id { state.clear_planned_march_for_unit(UnitId::new(selected), false); }` przed zerowaniem. Web: gra/src/main.ts:7090-7092 (`if (selectedId !== null) clearPlannedMarch(selectedId, force)`). Dowód: zwykly_plan_marszu_odznaczanej_jednostki_znika (p6_szturm_odznaczenie.rs:287) — plan kotwicy (bez ataku) usunięty, plan innej jednostki 7002 zostaje; zielony na poprawce, FAILED w mutancie. Plan z atakiem zostaje z mocy clear_planned_march_for_unit(force=false) (playable.rs:1248-1258, bez zmian). Notatka 2 operatora „poza allowlistą” była błędna: zmiana mieści się w siege_battle_apply.rs; playable.rs nie wymaga edycji. Gałąź obrońcy nie została zmieniona.
5. PRZYJMUJĘ — opis r1 był błędny: baza d2dfefdb nie ma apply_finished_outcome, więc „czerwone na kodzie bazy” nie było pomiarem bazy. Czerwoność pochodzi z mutacji (wyłączony blok = zachowanie bazy dla finish). Testy r2 używają wyłącznie API istniejącego w d2dfefdb (sprawdzone git grep: select_unit, start_siege_storm, skip_siege_battle, finish_siege_battle, siege_battle, request_abort, save_json, load_json, clear_planned_march_for_unit), więc kompilują się na bazie. Dosłownie na bazie nie budowałem: wynik dla ścieżki finish jest równoważny mutacji. Opis w tym raporcie już to odnotowuje.
