# Tabela paneli bitwy: pointer-events web -> port -> mysz -> widoczność

Web = `gra/` @ 07d2fbd72 (tylko `git show`). Port = worktree `claude-wip/d2-klik-przez-panele`.
Kolumna „mysz (port)" = wartość, którą `battlePanels/page.ts` (`rectsOf`) podaje oknu paneli (`input`).
Kolumna „widoczny" = czy element jest rysowany w oknie paneli, gdy bitwa trwa.

| # | Panel bitwy | pointer-events w web (plik:linia) | w porcie (plik:linia) | bierze mysz w porcie | widoczny | uwagi |
|---|---|---|---|---|---|---|
| 1 | Mur (lewy panel oblężenia, `data-siege-panel="left"`) | `siegeHud1E.ts:109` (korzeń `none`), `:167` (panel `none`) | `src/ui/siegeHud1E.ts:110` (korzeń `none`), `:168` (panel `none`) | nie (`input: false`) | tak (gdy oblężenie) | test `page.test.mjs` „the page tells where…” (wejście `false`, prostokąt z prawdziwej strony) |
| 2 | Siły oblężnicze (prawy panel, `data-siege-panel="right"`) | `siegeHud1E.ts:109`, `:167` | `src/ui/siegeHud1E.ts:110`, `:168` | nie (`input: false`) | tak (gdy oblężenie) | jak wiersz 1; przycisk w środku panelu z `auto` bierze mysz (nowy test „a button inside a panel…”) |
| 3 | Minimapa z tempem (`wrap`) | brak ustawienia `pointer-events` na `wrap` (styl `wrap`: `battleScene.ts:11759-11765`, bez `pointerEvents`; styl panelu zewnętrznego: `battleHudTheme.ts:338-346` w funkcji `applyTempoMinimapOuterPanel1E` (deklaracja w :337), bez `pointerEvents`) = domyślne `auto` | `src/battlePanels/tempoMinimap.ts:58-63` (bez `pointerEvents`) = `auto` | tak (`input: true`) | tak (gdy tempo) | zgodne z web; `page.minimap.test.mjs` sprawdza `[true]` |
| 4 | Sygnał pauzy (`pauseHud`) | `battleScene.ts:2905` (`none`, `display:none`) | `src/battlePanels/battleLayer.ts:178` (`none`, `display:none`) | nie (`input: false`) | tak, gdy pauza | `page.layer.test.mjs` sprawdza `[true, false, false]` przy pauzie |
| 5 | Dymek karty / podpowiedź (`tip`) | `battleScene.ts:3400` (`none`, `display:none`) | `src/battlePanels/battleLayer.ts:222` (`none`, `display:none`) | nie (`input: false`) | tak, gdy karta | `page.layer.test.mjs` (karta: `[true]` = tylko pole karty) |
| 6 | Etykiety jednostek i murów (`label`) | `battleScene.ts:7818` (`none`) | `src/battlePanels/battleLayer.ts:241` (`none`) | nie | tak | nie są w `shown()` jako osobne prostokąty; nie biorą myszy |
| 7 | Liczby obrażeń | `battleScene.ts:9948` (`none`) | nie rysowane w oknie paneli (rysowane przez stronę między odpowiedziami) | nie dotyczy | tak | wg `panel_window.rs` (moduł doc, „Input”): liczby nie są w żadnym prostokącie i nigdy nie biorą myszy |
| 8 | Górny pasek bitwy (`topBar`, zegar, tura, odznaka pauzy) | `battleScene.ts:2971` (`none`) | `src/battlePanels/battleLayer.ts:188` (`none`) | nie (nie jest w `report()`) | tak | w porcie puste (bez przycisków); w web prawa część paska (`battleScene.ts:3248`, `pointerEvents: 'auto'`) — przyciski, jeszcze nie w porcie. Obsługa `auto` wewnątrz `none` jest w `rectsOf` (wiersz 9) |
| 9 | Element `auto` wewnątrz panelu `none` (wzorzec web `battleScene.ts:3248` w `:2971`) | `auto` w `battleScene.ts:3248`, rodzic `none` w `:2971` | `page.ts` `rectsOf`: dzieci z jawnym `pointer-events` inne niż `none` dodawane jako `input: true` | tak (po poprawce) | tak | BYŁ BRAK: przed zmianą dziecko `auto` w panelu `none` nie trafiało do kształtu wejścia. Naprawione w tej rundzie. |

Wniosek dla kryterium 1: wiersze 1-8 są zgodne z web. Jedyna luka w porcie: wiersz 9 (przed zmianą prostokąt panelu `none` przesłaniał dziecko `auto`, które w web bierze mysz).

Kryterium 3 (przycisk `auto` w panelu `none` bierze mysz) — zakres dowodu: sprawdzone WYŁĄCZNIE syntetycznym przyciskiem dopisanym do DOM strony w teście `page.test.mjs:121-134` (przycisk z `pointerEvents: 'auto'` w linii 125; obok `span` bez stylu). Prawdziwy element `auto` w porcie jeszcze NIE ISTNIEJE: górny pasek bitwy (wiersz 8) w porcie nie ma przycisków. Dopóki wiersz 8 nie zostanie wdrożony, kryterium 3 jest potwierdzone tylko na elemencie zastępczym.

Kaskada `pointer-events` w Chromium: NIE SPRAWDZONO (brak uruchomienia przeglądarki w tej rundzie). Wynik testu nie zależy od różnicy jsdom względem przeglądarki dla przypadków objętych `rectsOf` (`page.ts:98-105`): `getComputedStyle(...).pointerEvents` dla dziecka bez jawnej wartości to w przeglądarce odziedziczone `none` (odrzucane przez `!== 'none'`), a w jsdom pusty ciąg (odrzucany przez `!== ''`); dziecko z jawnym `auto` daje `auto` w obu środowiskach.

Okno (Windows): `panel_window.rs` nie tnie okna regionem (moduł doc, „Platforms”); mysz trafia do okna tylko nad panelami z `input: true` (`takes_mouse`). Zachowanie na Windows NIE_ZMIERZONO (potwierdzi próba właściciela, Q25).
