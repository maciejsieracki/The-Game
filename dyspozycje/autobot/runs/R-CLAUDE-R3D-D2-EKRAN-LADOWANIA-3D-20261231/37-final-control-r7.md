STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231
GOAL: Od otwarcia okna 3D do pierwszej klatki gracz widzi to, co w web widzi podczas ładowania, a nie puste albo śmieciowe okno.
ZMIANY/COMMIT: ocena stanu faa286cada8ab53c809ae2c0a51e2b6a44414b85 (claude-wip/d2-ladowanie), baza 0b7ffe755f8a45d4764771370e66576fc09bcab4. Final Control nie zmieniał kodu i nie commitował.
RUNDY: 7/10

## Orzeczenie o zarzutach

1. NAPRAW. Zarzut zasadny, naprawa wykonana (5670cf99d7) i potwierdzona pomiarem. Dalszych działań nie wymaga.
   - W 12 plikach doszły tylko dwie linie (komentarz i `test.after`). Asercji nie usunięto, limit 90 s bez zmian.
   - Czasy temat / baza w sekundach: mapView 1,4 / 1,3; nextArmy 10,4 / 10,2; cameraFocus 3,2 / 3,3; cameraKeys 4,0 / 4,0; cityList 6,7 / 7,4; diploList 11,6 / 11,4; mapState 14,0 / 14,1; saveKeys 11,4 / 11,4; cityAttack 11,5 / 10,2; cityPick 14,6 / 12,8; cityPanel 117,2 / 119,5 (długi czas jest już w bazie). map3dBoard 1,6 (w bazie nie istnieje).
   - Czerwony przebieg `main.map3dBoard` po usunięciu `reportMap3dBoard(true)`: rc=1 po 1,8 s (testy 9 i 10 czerwone).
2. NAPRAW. Zarzut zasadny, naprawa wykonana i potwierdzona. `gpu3d/mod.rs` i `controller/mapView.ts` mówią po angielsku o ładunku `{ sessionGeneration }`, zgodnie z `first_frame_payload`. Dalszych działań nie wymaga.

Tezy z odpowiedzi potwierdzone: node --test 981 pass, 0 fail, 7 skip (102 pliki); cargo test --lib 455 pass; fmt, clippy, typecheck i check zielone.

## Kryteria końca (pomiar na faa286cada)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 (dispatch 1): tabela element web plik:linia, port przed i po, status | odczyt tabela.md: 12 wierszy ze statusami; brakuje wariantu linii meta przy wczytaniu (web `mapLoadingOverlay.ts` `overlayCopy`, «etykieta zapisu») | spełnione z uwagą (ustalenie 1) |
| K2 (dispatch 2): test przez prawdziwy main.ts, czerwienieje po cofnięciu | mutacje main.ts + node --test main.map3dBoard: bez `reportMap3dBoard(true)` 2 fail; bez startu planszy przy nowej grze 8 fail; bez startu przy wczytaniu 2 fail; bez zdjęcia po pierwszej klatce 9 fail; plik przywrócony (cmp) | spełnione |
| K3 (dispatch 3): testy nie usunięte ani nie osłabione, bramki zielone | `git diff --numstat` dla *.test.mjs: 0 linii usuniętych; w *.rs jedyne usunięcia to przepisany kod produkcyjny; bramki niżej | spełnione |
| R2/R3: pętla okna, test czerwienieje po cofnięciu wywołania | usunięte wywołanie `after_present` w `thread_main`; cargo test: `first_frame_hook_is_called_from_the_render_loop` FAILED | spełnione w zakresie kontraktu tekstowego (pętla GPU niewykonywana) |
| R2: nakładka w public/map3d/index.html usunięta | `grep -c civ-map-load` = 0; diff public/ względem bazy pusty | spełnione |
| R3: plansza w głównym oknie do pierwszej klatki; zabezpieczenia 2D, awaria, limit | testy main.map3dBoard 13/13 pass (2D, awaria, limit 90 s, spóźniony sygnał) | spełnione (jsdom) |
| R3: teksty przez Fluent PL i EN | `mlo-*` w locales/pl i locales/en `ui-panels.ftl`; harness:i18n i mutate rc=0 | spełnione |
| R3: co pokazuje main z poz. 33, próbne scalenie | `git merge-tree faa286cada origin/rust-port-wip/claude-d2-gen-ekran-fc`: konflikty w main.ts, expected-newgame-diffs.json, expected-repin-ui3b-diffs.json, run-newgame-rust-path.mjs, repin-ui3-manifest.json, verify-repin-ui3-copies.test.mjs; lista taka sama jak dla samej bazy z tą gałęzią | spełnione (pomiar FC; tabela.md nie wymienia konfliktów) |
| R5: main nad oknem 3D do pierwszej klatki, potem 3D z fokusem; test kolejności i fokusu | testy `board_order::*` w cargo test pass; usunięte `Event::View3d` z `apply_view`: `window_events_go_through_the_board_order` FAILED | spełnione dla decyzji i miejsc wywołań (patrz uwaga 2) |
| R6/R7: scalenie `--no-ff` z obiema stronami | rodzice 683d7d38d8 = 82f2772bfc + 6d91bd9568; 70c2628dd9 = 018155ac42 + 0b7ffe755f; `git show --remerge-diff` dla 70c2628dd9 (R7): tylko mod.rs, obie strony zachowane; dla R6 obie strony potwierdzone testami planszy i klawiszy zapisu | spełnione |
| Allowlista i merge-base | merge-base = 0b7ffe755f; filtr ścieżek spoza allowlisty pusty; brak scene.rs, siege_tests.rs, gra/, rust-port/ | spełnione |
| KOD-EN | `check-new-code-en.mjs --base 0b7ffe755f --head HEAD`: 0 trafień, rc=0 | spełnione |

Kryteria niemierzalne (NIE_ZMIERZONO): widoczność, kolejność i fokus okien natywnych (Windows, Linux) oraz zachowanie przy minimalizacji. Powód: zakaz uruchamiania aplikacji Tauri. Test przez prawdziwą pętlę renderu wymaga GPU i okna.

## TESTY

- cargo test --features gpu3d --lib: 455 passed, 0 failed, 14 ignored.
- clippy `-D warnings` z cechą i bez: rc=0. cargo fmt --check: rc=0. git diff --check: rc=0.
- frontend-v2: node --test (wszystkie 102 pliki) 981/0/7; typecheck, check, harness:i18n, typecheck:harness, harness:i18n:mutate: rc=0.
- bramki-przed-push --base 0b7ffe755f: rc=0, szybkie bramki zielone; długie i tylko-CI nie uruchomione przez to narzędzie.
- bridge_contract: nie dotyczy (lib.rs bez zmian).

## Ustalenie do naprawy

1. Linia meta przy wczytaniu różni się od web i nie ma jej w tabeli.
   - Web (pin 07d2fbd72): `gra/src/main.ts` około 46060 przekazuje `saveLabel = saved.meta?.label || slotId`, a `overlayCopy` pokazuje wtedy «etykietę zapisu».
   - Port: `beginMap3dBoard` (`src-tauri/frontend-v2/src/main.ts`) nie przekazuje `saveLabel`, więc przy wczytaniu slotu widać tylko rozmiar (wniosek z kodu).
   - Dane są dostępne: `controller/saveKeys.ts`, `loadSlot` ma `meta?.label || slot` przed `deps.showLoaded(outcome)`.
   - Poprawka: przekazać etykietę przez `showLoaded` do `beginMap3dBoard('load', …)` i opcji planszy; test przez prawdziwy main.ts sprawdzający «etykietę» w `.civ-map-load-meta`, czerwieniejący po cofnięciu; dopisać wiersz w tabela.md. Wczytanie ostatniego zapisu z przycisku (bez slotu) zostaje z rozmiarem.

## Uwagi bez wymaganej poprawki

2. Pętla `show_and_focus` w `board_order::apply` nie jest wykonywana przez żaden test (testy obejmują `plan` i miejsca wywołań `apply`). Efekt na oknach i tak wymaga weryfikacji natywnej.
3. Integrator: gałąź D2-33 (gen-ekran) ma konflikty z bazą i z tym tematem w tych samych plikach. Scalenie próbne z bieżącym `origin/rust-port-wip/civ3-claude-20261220` (2aed559019, bez fetch) jest czyste.

BLOKADY: brak.
NASTĘPNY KROK: Obrona naprawia ustalenie 1, potem ponowna kontrola.
DEPLOY/PUSH: NIE WYKONANO
