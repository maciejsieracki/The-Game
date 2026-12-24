STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224 (D2-47)
GOAL: Klik w mapę okna 3D zamyka listę armii otwartą w oknie `main` dokładnie wtedy, gdy zamyka ją klik mapy w web; samo odświeżenie stanu jej nie zamyka.

## Ustalenie z web (pin 07d2fbd72)

Listę zamyka przede wszystkim ogólny klik poza nią: `pointerdown` na `document` w fazie przechwytywania (`ui/hudPanelDismiss.ts:17-31`, podpięty w `armyListHud.ts:307-313`). Nie sprawdza przycisku, przeciągania ani animacji. `dismissMapOverlayModes` w `mouseup` mapy (`main.ts:32391`, `:32478`) działa później i w mniejszej liczbie przypadków. Sygnał portu wychodzi więc przy nacisku, a nie przy kliku. Pełna lista gestów: `tabela-lista.md`.

## ZMIANY/COMMIT

Kod: `30054dfbea130a9faf82514d86da482dc9e4cb69` (gałąź lokalna `claude-wip/d2-armia-lista`). Następny commit dodaje tylko ten raport.

- `gpu3d/map_click.rs`: `ClickTracker::on_input` zwraca `MapMouse::Press` (każdy przycisk, bez bitwy nad mapą) albo `MapMouse::Release(MapClick)`.
- `gpu3d/runtime.rs`: tylko `World::click` i jego import. Nacisk dopisuje zdarzenie i kończy; nie dotyka silnika ani okna „miasto czy jednostka”.
- `gpu3d/state_event.rs`: zdarzenie `map3d://map-press` z generacją sesji pokazanej w oknie 3D.
- `controller/mapPress.ts` (nowy): odbiera zdarzenie i pomija inną sesję niż pokazana.
- `controller/cameraFocusPanels.ts`: `mapPressed()` zamyka listę, chyba że nacisk był starszy niż klik gracza w medalion.
- `main.ts`: jedno podpięcie i import.
- Testy i dane: `testdata/map-press.json` (23 gesty, wspólne dla Rust i frontu), 2 testy w `map_click.rs`, 6 testów w `main.mapState.test.mjs`.
- `tabela-lista.md`, `pomiar-chromium.mjs`.

`frontend-v2/src/ui/**`, `gra/`, `camera.rs`, `battle.rs`, `mod.rs` i `lib.rs` bez zmian.

## KRYTERIA

1. PRAWDA: `tabela-lista.md`.
2. PRAWDA: każdy gest z `map-press.json` daje to samo co web, także bez zmiany stanu silnika (pusty heks, odmowa, animacja, przeciąganie, prawy i środkowy przycisk).
3. PRAWDA: z paneli `dismissMapOverlayModes` w `main` są zamontowane lista armii i okno „miasto czy jednostka”; pozostałe to BRAK ŹRÓDŁA.
4. PRAWDA: testy D2-30 zielone. Klik zmieniający stan daje jeden odczyt `get_state` + `render_session`. Sam sygnał nie czyta niczego; test w Rust przechodzi przy zajętej blokadzie silnika.
5. PRAWDA w testach (jsdom), z uwagą 1. Kolejność zdarzeń jest opisana na końcu `tabela-lista.md`.
6. PRAWDA: testy D2-43 i D2-46 zielone, nacisk na bitwie nie daje zdarzenia. Przy otwartym wyborze klik mapy wysyła dodatkowo `map-press` przed dotychczasowym `close`.
7. PRAWDA z zastrzeżeniem: test jest podzielony na dwie połowy ze wspólnym fixture (wejście okna → zdarzenia w Rust; zdarzenia → prawdziwy `main.ts` i DOM listy). Przebiegu przez działającą aplikację Tauri nie ma.

## TESTY

| Bramka | PRZED (baza 7cd5238bc6) | PO |
|---|---|---|
| `cargo test --features gpu3d --lib` | 202 zielone, 0 czerwonych, 4 pominięte | 204 zielone, 0 czerwonych, 4 pominięte |
| `node --test` (wszystkie pliki) | 515 zielonych, 0 czerwonych, 1 pominięty | 521 zielonych, 0 czerwonych, 1 pominięty |
| `cargo clippy --all-targets -D warnings`, z `gpu3d` i bez | nie mierzono | kod 0 i 0 |
| `cargo fmt --check` | nie mierzono | kod 0 |
| `npx tsc --noEmit`, `npm run check` | nie mierzono | kod 0 i 0 |
| `git diff --check` | – | czysto |

Cofnięcie poprawki (mutacje, każda czerwona):

| Mutacja | Czerwone testy |
|---|---|
| Rust: usunięte wysłanie zdarzenia | 2 |
| Rust: `Press` nigdy | 2 |
| Rust: `Press` także pod bitwą | 1 |
| `main.ts` bez podpięcia | 5 |
| bez warunku fokusu | 1 |
| bez odwołania listy w trakcie odczytu | 1 |
| bez sprawdzenia sesji | 1 |
| bez nasłuchu `blur` | 1 |

Chromium 159, prawdziwy `armyListHud.ts` z pinu i prawdziwy `input.js` portu, ta sama mysz: 9 z 9 gestów zgodnych. Zamykają: lewy klik, sam nacisk, przeciąganie, prawy i środkowy przycisk. Nie zamykają: kółko, ruch, samo puszczenie, drugi przycisk przy wciśniętym pierwszym. W web lista jest zamknięta, zanim canvas dostanie `mousedown`. Pomiar obejmuje listę i pusty canvas, nie cały `main.ts` web.

## UWAGI

1. NIE_ZMIERZONO natywnie. Rozróżnienie „nacisk starszy niż otwarcie listy” zakłada, że nacisk w oknie 3D odbiera fokus oknu `main` (`blur` albo `document.hasFocus() === false`). Jeśli na jakimś systemie nacisk nie przenosi fokusu (np. prawy przycisk w nieaktywnym oknie), lista po tym nacisku zostanie otwarta. Do sprawdzenia w próbie natywnej: otwórz listę, naciśnij mapę lewym, prawym i środkowym przyciskiem.
2. Wąski przypadek: spóźniony sygnał zamknie nowszą listę, jeśli po jej otwarciu, a przed nadejściem sygnału, gracz przejdzie do innego okna. Wymaga długiej klatki okna 3D.
3. Dwie RÓŻNICE w tabeli wynikają z osobnych okien: puszczenie przycisku bez nacisku na mapie oraz lista otwarta w `main` podczas bitwy.

## PRÓBNE SCALENIA (git merge-tree)

- `claude-wip/d2-wyciek-resize` (d8df14c3e5): bez konfliktu.
- `claude-wip/d2-bitwa-f` (3836255b9f): jeden KONFLIKT w `runtime.rs`, na początku `World::click`. Sama baza scala się z tą gałęzią bez konfliktu, więc wnosi go ten temat. D2-8 zamienia `if let Some(id) = self.city_pick.take() { … }` na `if self.cancel_city_pick() {`, a ten temat wstawia blok tuż przed tym wierszem. Rozwiązanie: zostawić oba, najpierw blok `let MapMouse::Release(click) = mouse else { … };`, potem `if self.cancel_city_pick() {`. Scalonego kodu nie kompilowałem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
