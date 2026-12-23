# Klawisze kamery z okna `main`: web → port (R-CLAUDE-R3D-D2-KLAWISZE-FOKUS-MAIN-20261223)

Web: `gra/src` @07d2fbd72. Port: `cameraKeys.ts` = `src-tauri/frontend-v2/src/controller/cameraKeys.ts`,
`main.ts` = `src-tauri/frontend-v2/src/main.ts`, `gpu3d/…` = `src-tauri/src/gpu3d/…`.
Test „fixture”: `gpu3d/testdata/main-keys.json` (80 kroków). `main.cameraKeys.test.mjs` odtwarza kroki jako zdarzenia DOM
na faktycznym `main.ts` i sprawdza ładunek; `main_window_keys_pan_the_camera_like_the_web` podaje te same ładunki filtrowi
`parse_input` (wywołuje go `accept_input`) i mierzy ruch kamery po każdym kroku.

Droga w porcie: `main.ts:273` → `cameraKeys.ts:33-44` → komenda `gpu3d_input` → `gpu3d/mod.rs:428, 436` →
`gpu3d/camera.rs:95` (lista zamknięta) → ta sama kamera co dla klawiszy okna 3D.

| Warunek | Web | Port | Wynik |
|---|---|---|---|
| Nasłuch na `window`, nie na płótnie: element z fokusem nie ma znaczenia | camera.ts:230-231 | cameraKeys.ts:33, 39 | **poprawione**, zgodne (fixture; test z fokusem na przycisku) |
| `W A S D`, strzałki; prędkość; skosy; Shift; Ctrl; powtórzenia | camera.ts:222-223, 274-289 | cameraKeys.ts:12-14, 33-38 | zgodne (fixture) |
| Inne klawisze (Spacja, Esc, `N`, `Q`, `+`, `Home`, `PageUp`, Tab, Shift) nie ruszają kamery ciągle | camera.ts:276-281 | cameraKeys.ts:35; odrzuca też Rust, gpu3d/mod.rs:436 | zgodne (fixture, `main_window_input_is_a_closed_list`) |
| Pole tekstowe, lista wyboru | kamera **nie** ma blokady: camera.ts:222. Blokadę mają skróty N i Spacja (main.ts:43935, 44029) i strzałki panelu miasta (cityUxFrame.ts:122-126) | cameraKeys.ts:19-21, 35 (selektor z cityUxFrame.ts:125) | **różnica** wymagana kryterium 3 dispatchu: w web mapa jedzie podczas pisania nazwy zapisu, w porcie nie |
| Klawisz wciśnięty na mapie, puszczony w polu tekstowym | camera.ts:223 (`keyup` zawsze) | cameraKeys.ts:43 | zgodne (fixture) |
| Ekran startowy, kreator | gracz nie widzi mapy; klawisze zbiera kontroler, który start gry zastępuje nowym: main.ts:44867-44868, 44995-44996 | main.ts:273 (`activeGeneration > 0`) | zgodne w skutku (test „start screen and wizard”) |
| Otwarty panel miasta: `←` `→` zmieniają miasto, reszta przesuwa mapę | cityUxFrame.ts:131-146 | gpu3d/camera.rs:332 (wspólne dla obu okien) | zgodne w Rust; działa po zamontowaniu panelu miasta (`saveFocus`), dziś brak źródła w porcie |
| Inne panele, menu, pauza, listy | brak blokady: camera.ts:230 | brak blokady | zgodne |
| Otwarta bitwa: mapa świata stoi | main.ts:44285 | gpu3d/battle.rs:260 (wspólne) | zgodne; `KeyDown` w trakcie bitwy → D2-27 |
| Przejście fokusu między panelem a mapą z wciśniętym klawiszem | jedna strona, ruch trwa do `keyup` | oba kierunki: Rust zwalnia klawisze (gpu3d/mod.rs:626, 636), a następne powtórzenie z nowego okna wznawia ruch | **dostosowane** (fixture, oba kierunki). Różnica: przerwa do najbliższego powtórzenia; przy dwóch klawiszach system powtarza tylko ostatni |
| Klawisz puszczony między oknami, spóźnione ostatnie powtórzenie z poprzedniego okna | nie występuje | zwolnienie w Rust; `keyup` idzie także dla klawisza, którego `main` nie wysłał: cameraKeys.ts:43 | nie zostaje wciśnięty (fixture). Wyjątek teoretyczny: spóźnione powtórzenie **i** puszczenie, którego nie dostało żadne okno; kończy go następna zmiana fokusu |
| Przejście do innej aplikacji (Alt+Tab) | camera.ts:212: klawisz zostaje wciśnięty | gpu3d/mod.rs:636: utrata fokusu niczego nie zwalnia; zwalnia dopiero powrót do któregoś okna | zgodne przy wyjściu; po powrocie port przestaje jechać, a web jedzie do ponownego naciśnięcia i puszczenia klawisza |
| Widok 2D | brak widoku 2D w web | main.ts:273 (`view === '3d'`): nic nie jest wysyłane; strona przewija się strzałkami jak dotąd, mapa SVG nie ma klawiszy | brak źródła w web; test „2D view”, także klawisz trzymany przy przełączeniu |
| Domyślna akcja klawisza | camera.ts:222 (brak `preventDefault`) | cameraKeys.ts: brak `preventDefault` | zgodne. Skutek w widoku 3D: gdy widok sesji w `main` jest dłuższy niż okno, strzałki jednocześnie go przewijają. W web strona się nie przewija (main.ts:2110) |

`main` nadal nie może wysłać myszy, kółka, fokusu, rozmiaru ani innych klawiszy (`main_window_input_is_a_closed_list`).
