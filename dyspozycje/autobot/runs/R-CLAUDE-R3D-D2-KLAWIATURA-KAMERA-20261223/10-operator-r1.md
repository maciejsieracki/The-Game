STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWIATURA-KAMERA-20261223
GOAL: każdy skrót klawiszowy kamery z webu działa w oknie 3D tak samo, a port nie ma skrótów, których web nie ma.

ZMIANY/COMMIT: 9c61b9e4509857b24840905f97995592b39851cc (gałąź claude-wip/d2-klawiatura-kamera, baza cfa5efbdb)
Zgodne już przed zmianą: WASD i strzałki, prędkość 0,3·(dist/30), skosy, znoszenie przeciwnych klawiszy, modyfikatory, brak zoomu i obrotu z klawiatury.
Znalezione różnice:
1. input.js gubił powtórzenia keydown. Web nie sprawdza e.repeat (camera.ts:222). Klawisz trzymany przez start nowej gry albo koniec bitwy przestawał działać. Poprawione.
2. Port zwalniał klawisze przy blur, web kasuje wtedy tylko kursor (camera.ts:212). Poprawione. Klawisze zwalnia teraz tylko przejęcie fokusu przez okno `main` (mod.rs ui_window_inputs), bo tam trafia keyup, który w webie dostaje ta sama strona.
3. Przy otwartym panelu miasta web oddaje ←/→ zmianie miasta i mapa stoi (cityUxFrame.ts:131-146), port ją przesuwał. Poprawione w CameraRig.
Tabela: dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KLAWIATURA-KAMERA-20261223/tabela-klawisze.md.

TESTY:
- PRZED: gpu3d --lib 96 passed / 1 ignored; map3dInput 3/3; cały node 209/209.
- PO (na commicie): gpu3d --lib 101 passed / 1 ignored; map3dInput 4/4; cały node 210/210; tsc 0; clippy 0 (-D warnings -A clippy::incompatible_msrv); fmt --check i git diff --check czyste; fixture = wynik generatora.
- Droga testu: zdarzenie DOM → input.js → map3d-input.json → parse_input → CameraRig → przesunięcie w liczbach (dist 22 i 60; dt 1/60, 1/30, 1 s).
- Cofnięcie poprawek (mutacje, log mutacje.log): powtórzenia → 2 testy node i 3 Rust czerwone; blur → 3; panel miasta → 1; fokus `main` → 1; filtr bitwy → 3 (w tym nowy).
- Próbne scalenie z claude-d2-kamera-podazanie-fc: bez konfliktów, testy gpu3d:: 82 passed / 1 ignored. Scalenie z wip: bez konfliktów.

UWAGI:
- NIE_ZMIERZONO: natywne okno (powtórzenia klawisza w WebView, zdarzenie fokusu okna `main`).
- Zmieniłem dwa istniejące testy w camera.rs, bo zapisywały zwalnianie klawiszy przy blur, niezgodne z webem.
- Skutek zgodności z webem: Alt+Tab z trzymanym W i puszczenie go w innym programie zostawia ruch mapy do ponownego naciśnięcia W, tak jak w przeglądarce.
- Ruch kończy się przy przejściu do okna `main`, a nie przy puszczeniu klawisza. Możliwy rzadki wyścig: powtórzenie wysłane tuż przed zmianą fokusu może dojść po zwolnieniu klawiszy; kończy to ponowne naciśnięcie klawisza.
- Blokada ←/→ zależy od saveFocus/restoreFocus, które front wyśle dopiero po montażu D2-21.

KANDYDACI poza allowlistą (szczegóły w tabeli):
1. Klawisze kamery przy fokusie w oknie `main` (front + parse_input).
2. KeyDown w trakcie bitwy powinien być zapamiętany; blokuje to test open_battle_freezes_the_world_camera w runtime.rs. Po poprawce 1 różnica to jedno powtórzenie klawisza, a przy dwóch klawiszach naraz wraca tylko ostatni.
3. Spacja, Esc, N oraz ←/→/,/. w panelu miasta naciśnięte w oknie 3D nie docierają do logiki skoków kamery (D2-21 i runtime.rs).
4. Kamera bitwy z klawiatury: WASD, strzałki, +/- (renderer, runtime.rs; D2-8).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
