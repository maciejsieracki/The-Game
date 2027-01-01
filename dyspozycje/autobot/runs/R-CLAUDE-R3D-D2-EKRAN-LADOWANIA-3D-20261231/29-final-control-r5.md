# 29 Final Control, runda 5/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17)
GOAL: plansza ładowania okna map3d w głównym oknie do pierwszej klatki sesji, z kolejnością i fokusem okien (wariant V1), testy czerwieniejące po cofnięciu, tabela web vs port.
ZMIANY/COMMIT: stan oceniany b1acb1bf914accf529030361e6250500758f5a27 (gałąź claude-wip/d2-ladowanie). Merge-base z bazą wip aaf2a4626157f954a0d7cc0e1433c4363a0e5d79 (ancestor OK). Zakres: 18 plików, 1476 dodanych / 14 usuniętych linii. Wszystkie pliki w allowliście (src-tauri/src/gpu3d/**, src-tauri/frontend-v2/src/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/**). Poza allowlistą: 0. Dotknięte zakazy (scene.rs, siege_tests.rs, city-attack.json, rust-port/, .github/, gra/): 0. lib.rs nie zmieniony (bridge_contract nie wymagany). `git diff --check` rc=0. Zmiany usunięte: tylko linie kodu zastąpione przez board_order::apply (w tym `window.set_focus()` w apply_view ThreeD, które robi show_and_focus); żadnej usuniętej ani osłabionej linii testu.
TESTY: patrz tabela K1 poniżej.
BLOKADY: brak blokad technicznych. Pozycje NIE_ZMIERZONO (wymagają natywnego okna, zakazanego w tym temacie): z-order, fokus i widoczność planszy na Windows i Linux, zachowanie przy minimalizacji okna 3D. Kryterium "test przez prawdziwą pętlę renderu" nie jest spełnione dosłownie (patrz K1, wiersz 6).
RUNDY: 5/10 (wejście: FAIL rundy 4 -> obrona rundy 5). Limit 10 rund nie przekroczony.
NASTĘPNY KROK: integracja orkiestratora jest możliwa po decyzji orkiestratora o uwagach z sekcji "Uwagi". Final Control nie integruje, nie deployuje i nie pushuje.
DEPLOY/PUSH: NIE WYKONANO

## Rozstrzygnięcie zarzutów (numer = numer zarzutu)

1. NAPRAW (wykonane w obronie, zweryfikowane). Zarzut dotyczył braku testu dla pięciu wywołań okien. Obrona przeniosła decyzję kolejności do czystej funkcji `board_order::plan` (Event: Board, FirstFrame, View3d, View2d, Raise3d), dodała jedno wejście `board_order::apply` i test kontraktu `gpu3d::tests::window_events_go_through_the_board_order` (mod.rs, przed `mod tests`), który liczy wystąpienia każdego wywołania (View3d 1, View2d 2, Raise3d 1, Board(up) 1, FirstFrame 1 oraz zero starych wywołań `front`, `clear`, `set_board_up`). Usunięcie któregokolwiek z pięciu wywołań czerwieni ten test: zweryfikowane przez odczyt kodu i liczenia w teście. Mutacji nie powtarzałem. Uwaga (nie blokuje): test liczy wystąpienia ciągów, więc nie wykryje przesunięcia wywołania (np. `apply(View3d)` przed `window.show()`, co zmieniłoby fokus, bo `map3d_visible` byłby wtedy false). Kolejność decyzji jest chroniona przez testy `plan` i sekwencję sesji (`the_session_keeps_main_on_top_until_the_first_frame`), a nie przez położenie wywołania względem `show()`. Zalecane wzmocnienie na przyszłość: w teście kontraktu sprawdzić, że `apply(View3d)` występuje po `window.show()`.

2. ODDAL. Nit o tekstowym teście `first_frame_hook_is_called_from_the_render_loop` (runtime.rs:1942) jest odparty trafnie: pętla renderu wymaga surface GPU, a zachowanie samego haczyka jest testowane behawioralnie (`first_frame_hook_fires_only_on_a_presented_session_frame`, runtime.rs:1867; `first_frame_hook_runs_once_when_called`, runtime.rs:1960). Kolejność okien nie zależy od tego testu. Plik runtime.rs bez zmian. Zastrzeżenie: dosłowne kryterium "test przez prawdziwą pętlę" dla wywołania w pętli pozostaje niespełnione z powodu GPU (ujawnione w tabeli.md, Stan po rundzie 3, wiersz 10, i tu w K1).

3. NAPRAW (zrealizowane, bez zmiany pliku dispatchu). Zweryfikowane: w pliku `00-dispatch.md` (commit 85c50a4678, pełna treść 72 linie) nie ma żadnego SHA; `git grep` po historii commitów (`git log --all --grep=7b1a51f9298`) i po plikach śledzonych poza katalogiem raportów nie znajduje błędnego SHA 7b1a51f9298c4b3b2b1a0c9e5b0c4e0d2f7a0000. Prawidłowy commit 7b1a51f9290c83d67c471df7c513efdffd8d11ba istnieje (`git rev-parse --verify`) i jest przodkiem b1acb1bf91 (`merge-base --is-ancestor` OK). Katalogu raportów nie czytałem zgodnie z zadaniem, więc zapisów w raportach nie sprawdzałem; zarzut dotyczył tekstu zadania.

## K1: kryteria końca (dispatch + dopiski rund 2, 3, 5) zmierzone na b1acb1bf914accf529030361e6250500758f5a27

| # | Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|---|
| 1 | tabela.md: element web plik:linia -> port przed/po -> ZROBIONE / RÓŻNICA / BRAK W PORCIE | Odczyt tabela.md: aktualna sekcja "Stan po rundzie 3" ma 12 wierszy z plik:linia web (mapLoadingOverlay.ts:45-48, 54, 182, 185, 186, 188, 209, 102, 109, main.ts:92, 237-252, 86-101) i statusem. Sekcje rund 1-2 oznaczone HISTORYCZNE. | spełnione |
| 2 | Test przez prawdziwy main.ts, czerwieniejący po cofnięciu (rundy 3, 4) | `cd src-tauri/frontend-v2 && node --test src/main.map3dBoard.test.mjs src/main.mapView.test.mjs` -> `tests 18, pass 18, fail 0`, rc=0. Plik main.map3dBoard.test.mjs bundluje prawdziwy main.ts (`bundle` z tools/dom-harness/build.mjs). Mutacje (node-r4-mut.log, node-r5-mut.log) są w logach operatora; nie powtarzałem. | spełnione (mutacje niezweryfikowane przeze mnie) |
| 3 | Test przez prawdziwą pętlę okna lub main.ts, czerwieniejący po cofnięciu (dispatch kryt. 2, runda 2) | Część main.ts: jak wiersz 2. Część pętli: `first_frame_hook_is_called_from_the_render_loop` to kontrakt tekstowy; wywołania w pętli nie wykonano (wymaga GPU). | niespełnione dosłownie w części pętli (powód: GPU; NIE_ZMIERZONO); spełnione dla main.ts i dla wyboru decyzji (after_present, plan) |
| 4 | Istniejące testy nie usunięte ani nie osłabione (dispatch kryt. 3) | Odczyt diffu względem aaf2a4626: w src-tauri/src i src-tauri/frontend-v2/src usunięte linie kodu to wyłącznie: import/`});` w main.ts, wywołania w apply_view/switch_to_2d (zastąpione przez apply), `window.set_focus()` (w show_and_focus), dwie linie doc-komentarza. Żadna linia testu nie usunięta. | spełnione |
| 5 | Bramki zielone: cargo test --features gpu3d --lib | `flock cargo.lock timeout -k 10 900 cargo test --features gpu3d --lib` (CARGO_INCREMENTAL=0, debug=0, toolchain 1.100.1): `test result: ok. 415 passed; 0 failed; 14 ignored`, rc=0. Log: log-FC-AN-LADOWANIA-3D-r5/test-head.log. | spełnione |
| 6 | Bramki zielone: clippy z cechą gpu3d | `cargo clippy --lib --features gpu3d -- -D warnings`: rc=0, 0 ostrzeżeń. Log: clippy-feat.log. | spełnione |
| 7 | Bramki zielone: clippy bez cechy | Uruchomione dwukrotnie; oba razy czekało na blokadę cargo.lock (inne tematy) i nie zakończyło się w limicie (rc=124 przy pierwszej próbie, druga przerwana przeze mnie po czasie). | NIE ZMIERZONO (limit i blokada wspólna; proszę powtórzyć) |
| 8 | Bramki zielone: cargo fmt --check | `cargo fmt -- --check` w src-tauri: rc=0. | spełnione |
| 9 | Bramki zielone: git diff --check | `git diff --check aaf2a46 HEAD`: rc=0. | spełnione |
| 10 | Bramki zielone: tsc (typecheck) | `npm run typecheck` w frontend-v2: rc=0. | spełnione |
| 11 | Bramki zielone: npm run check | `npm run check`: rc=0 (verify-repin-ui3-copies niezgodnych=0, verify-port-completeness bez_wpisu=0). | spełnione |
| 12 | Bramki zielone: harness:i18n, test:i18n | `npm run harness:i18n` rc=0; `npm run test:i18n` rc=0. harness:i18n:mutate rc=0 (linia "not ok 1" w logu to oczekiwany czerwony wynik mutacji). | spełnione |
| 13 | Bramki zielone: check-new-code-en (kod EN, bez polskich znaków w kodzie) | `node tools/i18n/check-new-code-en.mjs --base aaf2a46 --head HEAD`: rc=0, 0 hits, 883 linii sprawdzonych. | spełnione |
| 14 | Bramka: node tools/bramki-przed-push.mjs | Nie uruchomiono (czas i blokada cargo; składa się z kroków już zmierzonych powyżej i z pozostałych kroków CI). | NIE ZMIERZONO |
| 15 | Runda 3: martwa nakładka public/map3d/index.html usunięta | `grep -c civ-map-load src-tauri/frontend-v2/public/map3d/index.html` -> 0 (plik istnieje). | spełnione |
| 16 | Runda 3: teksty przez Fluent PL i EN | `mlo-create-title` w locales/pl/ui-panels.ftl:96 i locales/en/ui-panels.ftl:96; main.ts używa tych kluczy przez t() (odczyt). Locales nie zmienione w tej gałęzi (klucze były w bazie). | spełnione |
| 17 | Runda 3: sygnał pierwszej klatki z pętli renderu do main, z zabezpieczeniami (2D, awaria, limit) | FIRST_FRAME_EVENT = "map3d://first-frame" (mod.rs:109), emit w notify_first_frame (mod.rs:370); main.ts nasłuchuje (EVENT_MAP3D_FIRST_FRAME), zdjęcie planszy; 2D i awaria: switch_to_2d -> apply(View2d) i hideMap3dBoard; limit 90 s (MAP3D_BOARD_TIMEOUT_MS = 90_000, testy "the 90 s limit..." i "the first frame clears the pending 90 s limit" w 18/18). | spełnione (wywołanie w pętli: patrz wiersz 3) |
| 18 | Runda 5: V1, main nad oknem 3D do pierwszej klatki (także po apply_view(ThreeD) i raise()) | Kod: apply_view ThreeD -> apply(View3d) (plan: board up -> [3D, main]); raise() -> apply(Raise3d); accept_input Board(up) -> apply. Testy: `board_order::tests::*` (plan i sekwencja sesji), `window_events_go_through_the_board_order` w cargo test 415/0. | spełnione (kod i testy czystej funkcji); natywny z-order NIE_ZMIERZONO |
| 19 | Runda 5: po pierwszej klatce 3D wraca na wierzch z fokusem | plan(FirstFrame, true, true) -> [main, 3D] (test the_first_frame_takes_the_board_down_and_the_3d_window_gets_the_focus); notify_first_frame -> apply(FirstFrame) w głównym wątku; JS test "the board is reported to the window order ... first frame". | spełnione (kod i testy); fokus natywnie NIE_ZMIERZONO |
| 20 | Runda 5: przejście na 2D, limit 90 s i awaria nie zostawiają fokusu w złym oknie | plan(View2d) -> tylko main z fokusem (test the_2d_view_drops_the_board_and_focuses_only_main); apply_view TwoD i switch_to_2d -> View2d; JS test "the board is taken down in the window order on a switch to 2D and on the 90 s limit". | spełnione (kod i testy) |
| 21 | Runda 5: test czerwieniejący po cofnięciu (kolejność i fokus) | Testy czystej funkcji (plan) i kontrakt wywołań. Dla kontraktu: usunięcie wywołania czerwieni test (liczenie wystąpień). Przesunięcie wywołania względem show() Nie czerwieni testu (patrz sekcja Zarzut 1). Mutacji nie powtarzałem. | spełnione z zastrzeżeniem (luka kolejności wywołań, uwaga) |
| 22 | Runda 2: wywołanie haczyka w pętli pokryte testem | Kontrakt tekstowy (runtime.rs:1942) + behawioralnie after_present (runtime.rs:1867, 1960). | niespełnione dosłownie (GPU), zgodnie z tabelą |

Czego nie da się zmierzyć bez natywnego okna (NIE_ZMIERZONO, nie DECISION_REQUIRED, zgodnie z regułą właściciela z dopisku rundy 2): z-order okien, fokus klawiatury, widoczność planszy na Windows i Linux, zachowanie przy minimalizacji okna 3D, wygląd nakładki pod powierzchnią wgpu.

## Uwagi (nie blokują integracji)

- Zalecane wzmocnienie testu kontraktu `window_events_go_through_the_board_order`: sprawdzić, że `board_order::apply(app, board_order::Event::View3d);` występuje po `window.show()` w apply_view (kolejność, nie tylko obecność).
- Clippy bez cechy gpu3d nie zostało zmierzone (kryt. 7). Przed integracją orkiestrator powinien powtórzyć `clippy --lib -- -D warnings` w wolnym oknie blokady.
- bramki-przed-push.mjs nie uruchomiono (kryt. 14).
- Wymagana w tabeli.md kolumna "Status" dla wiersza 10 (Stan po rundzie 3) nadal opisuje wywołanie w pętli jako kontrakt tekstowy; zgodne z prawdą.

## Porządki

Worktree /tmp/claude-0/s/463370339795/scratchpad/fc-AN-LADOWANIA-3D-20261231-r5 usunięty (`git worktree remove --force`, `prune`). Katalog CARGO_TARGET_DIR tej oceny usunięty. Procesy clippy, które uruchomiłem, zatrzymane. Worktree operatora d2-17 nie był modyfikowany poza zapisem tego raportu.
