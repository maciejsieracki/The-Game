# Final Control, runda 6/10: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231
GOAL: Od otwarcia okna 3D do pierwszej klatki gracz widzi to, co w web widzi podczas ładowania.
ZMIANY/COMMIT: stan 91f86c68c87ad411793f651ec4e9c86c65c34b88; merge-base z 6d91bd9568 = 6d91bd9568. Kod: frontend-v2/src/{main.ts, controller/mapView.ts, controller/siegeEnd.test.mjs, main.map3dBoard.test.mjs, main.mapView.test.mjs, main.nextArmy.test.mjs}, src/gpu3d/{board_order.rs, mod.rs, runtime.rs}, plus katalog runu. Zakres mieści się w allowliście. FC nie zmieniał kodu i nie commitował.
BLOKADY: brak
RUNDY: 6/10
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

1. **NAPRAW: zarzut zasadny, naprawa już jest w 7f01d8db83 i jest wystarczająca. Kolejnej rundy nie trzeba.**
   - Wada potwierdzona: na main.ts sprzed poprawki (60b6b65085) testy 11, 12 i 13 są czerwone (10 pass / 3 fail). Na stanie końcowym 13/13 zielone.
   - Zdarzenie niesie `{ sessionGeneration }`; `main` pamięta ogłoszone generacje; `beginMap3dBoard` dostaje generację (nowa gra i wczytanie przez `showLoaded`).
   - Usunięcie filtra generacji w main.ts: test 13 czerwony.
   - Mutacja Rust `hook(0)`: `first_frame_hook_gets_the_generation_of_the_presented_session` FAILED.
   - Komentarz w mod.rs wskazuje `frontend-v2/src/main.ts`.
   - Częstość wyścigu natywnie: NIE_ZMIERZONO.

## Uwagi (nie wymagają poprawki przed integracją)

a. Dwa komentarze są po tej poprawce nieaktualne: `src-tauri/src/gpu3d/mod.rs:111` („payload: none”) i `src-tauri/frontend-v2/src/controller/mapView.ts:19` („no payload”). Zdarzenie niesie `{ sessionGeneration }`. Poprawić przy najbliższej okazji.
b. `notify_first_frame` stosuje `board_order::Event::FirstFrame` bez sprawdzenia generacji. Spóźniona pierwsza klatka poprzedniej sesji mogłaby teoretycznie podnieść okno 3D nad planszę nowej. Okno czasowe jest bardzo wąskie (pętla dostaje SessionChanged przed odpowiedzią). Wniosek statyczny, NIE_ZMIERZONO.
c. Próbne scalenie z claude-wip/d2-gen-ekran (1b3f2f2985, `git merge-tree`): konflikty w frontend-v2/src/main.ts i w 5 plikach narzędzi pod `tools/`. tabela.md tego nie wymienia; do uwzględnienia przy integracji poz. 33.
d. tabela.md ma nieaktualne numery linii main.ts (606, 198).

## Kryteria końca

| Kryterium | Pomiar | Wynik |
|---|---|---|
| K1: tabela.md, element web -> port przed/po -> status | odczyt tabela.md: sekcje rundy 3 i 5 z plik:linia i statusami | spełnione (uwagi c, d) |
| K2: test przez prawdziwy main.ts albo pętlę okna, czerwony po cofnięciu | `node --test src/main.map3dBoard.test.mjs` 13/13; usunięte `beginMap3dBoard('create')`: 8 fail; usunięte `reportMap3dBoard(true)`: testy 9, 10 fail | spełnione |
| K3a: istniejące testy nieusunięte i nieosłabione | diff vs 6d91bd9568: w testach tylko dodania (atrapy pomijają `boardUp`, czyszczenie DOM) | spełnione |
| K3b: bramki zielone | `cargo test --features gpu3d --lib` 444 pass / 0 fail / 14 ignored; clippy z cechą i bez rc 0; `cargo fmt --check` rc 0; `git diff --check` rc 0; `node --test` (66 plików) 651 testów, 644 pass, 0 fail, 7 skip; typecheck, check, harness:i18n, typecheck:harness, harness:i18n:mutate, test:i18n rc 0; check-new-code-en (base 6d91bd9568) 0 trafień; bramki-przed-push rc 0 (szybkie zielone; długie i tylko-CI nieuruchomione przez skrypt) | spełnione |
| R2: rozwiązanie widoczne dla gracza | plansza w `main`, `main` nad oknem 3D do pierwszej klatki (board_order) | spełnione w kodzie; natywnie niemierzalne |
| R2/R3: test pętli okna czerwony po usunięciu wywołania | usunięte `after_present(...)` z thread_main: `first_frame_hook_is_called_from_the_render_loop` FAILED | spełnione (kontrakt tekstowy, nie wykonuje pętli) |
| R3: plansza w głównym oknie jak web, martwa nakładka usunięta | main.ts `showMapLoadingOverlay`; grep nakładki w public/map3d/index.html: 0 | spełnione |
| R3: sygnał pierwszej klatki z pętli do main, zabezpieczenia (2D, awaria, limit) | testy 4, 6, 7, 8, 11-13 zielone; `switch_to_2d` stosuje View2d | spełnione (minimalizacja: tylko limit 90 s) |
| R3: teksty Fluent PL i EN | locales/{pl,en}/ui-panels.ftl mlo-create-title, mlo-load-title, mlo-preparing, mlo-elapsed | spełnione |
| R3: nie dublować poz. 33, próbne scalenie | brak raportów postępu w diffie; merge-tree wykonany (uwaga c) | spełnione z uwagą |
| R5: main nad oknem 3D także po apply_view(ThreeD) i raise(); po klatce 3D z fokusem; 90 s / 2D / awaria | testy board_order i kontrakt wywołań; mutacja `stacking_order(true,true)` + usunięcie `apply(View3d)`: 4 testy board_order i `window_events_go_through_the_board_order` FAILED; testy JS 9, 10 | spełnione (decyzja i wywołania; natywny fokus niemierzalny) |
| R6: merge --no-ff 6d91bd9568, obie strony zachowane, bez innych zmian | 683d7d38d8 ma dwóch rodziców (82f2772bfc, 6d91bd9568); `--remerge-diff`: tylko konflikt main.ts i dopasowanie dwóch atrap | spełnione |
| R6: pełne bramki i testy obu stron | jak K3b | spełnione |
| Allowlista | `git diff --name-only 6d91bd9568 HEAD` | spełnione |
| bridge_contract po zmianie lib.rs | lib.rs bez zmian względem bazy | nie dotyczy |

## Kryteria niemierzalne w tym środowisku

- Natywna kolejność okien, faktyczny fokus i widoczność planszy (Windows, Linux): zakaz uruchamiania aplikacji Tauri.
- Wykonanie prawdziwej pętli renderu z prezentacją klatki: wymaga GPU i okna; zastępuje je test `after_present` i kontrakt tekstowy.
- Zachowanie przy zminimalizowanym oknie 3D.

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false.
