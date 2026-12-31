STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230 (D2-14, Final Control, runda 1/10)
GOAL: w trybie okna 3D klik w minimapę przesuwa kamerę 3D w to samo miejsce co w web, a ramka widoku na minimapie pokazuje rzeczywisty widok kamery 3D po przesunięciu, przybliżeniu i zmianie rozmiaru okna.

## Orzeczenie o zarzutach

Zarzutów nie zgłoszono i nie ma odpowiedzi, więc nie ma czego orzekać numerami.

## Stan i zakres

- Oceniany stan: `49c1deec9cb7388a69385b3247238b515b44f7cc`, świeży worktree (usunięty po kontroli).
- `git merge-base HEAD 7fe290dc01` = `7fe290dc01f277de2250f8f15be0781ef6560399`, czyli baza z dispatchu.
- Własne commity: `c843b7d2e0`, `70fe67820b`, `f879fe6e12`, `49c1deec9c`.
- `git diff --name-status`: 16 plików, wszystkie w allowliście (`src-tauri/src/gpu3d/**` bez `scene.rs`, `src-tauri/frontend-v2/**`, katalog runu). `lib.rs`, `capabilities`, renderer, silnik, `.github/` i `gra/` bez zmian.

## Kryteria końca (blok D2-14 dispatchu)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. `tabela-minimapa.md`: zachowanie, web (plik:linia), port przed i po, wynik | Odczyt pliku: komplet kolumn. `git show 07d2fbd72:gra/src/...` na próbie odnośników (`map/minimap.ts:121`, `:176`, `ui/minimapHud.ts:304`, `:454`, `:506`, `ui/hud.ts:1959`, `render/scene.ts:3109`, `render/camera.ts:251`, `main.ts:2219`, `:16422`, `:26977`, `:26983`, `:44324`): trafiają w opisane miejsca. Wiersze „Minimapa w panelu miasta” i „Klik w minimapę podczas bitwy” nie mają plik:linia weba (uwaga 3) | spełnione (z uwagą) |
| 2. Klik w minimapę: cel kamery jak web, zoom bez zmian | `cargo test --features gpu3d --lib` (krok `click`: `target() == (axial_to_world(30,20), dist sprzed kliku)`); `node --test src/main.minimapView.test.mjs` test 2 (payload z prawdziwego `main.ts` równy temu, który dostaje pętla; cel równy `axialToWorld` z pinu). Web `main.ts:26977-26981` robi to samo | spełnione |
| 3. Ramka zgodna z kamerą 3D: trzy oddalenia, krawędź mapy, zmiana rozmiaru | Rust: każde zdarzenie porównane z prostokątem z macierzy projekcji; JS: ostatni widok każdego kroku (poza `new-game`) porównany z `computeViewport` wyciętym z pinu. Oddalenia 22,0 / 34,6 / 54,5 / 85,7 (ramki 13x15, 19x23, 31x35, 47x55), rogi mapy, poza mapą (brak ramki), okno 720x1000 i powrót. Oba testy zielone. Wzór i FOV 50 sprawdzone z pinem (`map/minimap.ts:121`, `render/scene.ts:3082`, `cameraGroundTarget` w `main.ts`) | spełnione |
| 4. Klawiatura, mysz, krawędź aktualizują ramkę bez klikania w main; brak zdarzeń, gdy kamera stoi | `cargo test ... minimap_view -- --nocapture` na `49c1deec9c`: klawisz 60 klatek, kamera rusza się w 60, 33 widoki; przeciąganie 30 ruchów, 19 widoków; kółko: 1 widok na zmianę; 120 klatek postoju: 0 zdarzeń (asercja). Krawędź: na tym stanie okno 3D w ogóle nie ma przesuwania krawędzią (patrz „Czego nie dało się zmierzyć”) | spełnione dla klawiatury, myszy i kółka; krawędź zmierzona tylko na próbnym scaleniu |
| 5. Test przez prawdziwą pętlę okna 3D i prawdziwy front, czerwienieje po cofnięciu; testy nie usunięte ani osłabione; bramki zielone | Mutacje własne (kopia pliku, potem przywrócenie): usunięte wysyłanie w `tick_frame`: test Rust czerwony (`start: []`, kod 101); usunięty `listenMinimapView` w `main.ts`: JS 0/5; brak przerysowania w `cameraView`: JS 3/5; `getMinimapData` bez `viewport`: JS 4/5. `git diff` względem bazy: żadna asercja nie usunięta; `test_to_main` i jedno domknięcie w `map_click.rs` odfiltrowują wyłącznie nowe `MainEvent::Minimap`, które ma własny test. Bramki w sekcji TESTY | spełnione |

### Czego nie dało się zmierzyć

- Kryterium 4, część „krawędź”, na stanie `49c1deec9c`: `MapGate` (`src-tauri/src/gpu3d/camera.rs`) nie włącza `edge_pan_active`, więc kursor przy krawędzi nie rusza kamery. Web ma przesuwanie krawędzią zawsze na mapie świata (`main.ts:2219`). Brak jest sprzed tematu i dodaje go D2-78 (`claude-wip/d2-blokada-okien`). Pomiar zastępczy: scalenie próbne `49c1deec9c` + wip `ee417dff00` + `400dd2a77b` z tymczasowym testem (po założeniu miasta kursor przy prawej krawędzi przez 60 klatek): kamera z x=272,8 na x=285,6, 9 widoków; po `cursorLeft` cisza.
- Okno natywne i Windows: NIE_ZMIERZONO.
- `actionlint`: NIE_ZMIERZONO (brak programu; temat nie zmienia żadnego pliku w `.github/`).

### Bloki dispatchu spoza tematu

`00-dispatch.md` zawiera pod tym samym ID dwa obce bloki. Ich kryteriów nie mierzyłem i nie zaliczam do tego tematu:

- „DOPISEK DZIAŁU D5 — RUNDA 2” (B7, B5): dotyczy narzędzia bramek i reguły językowej działu D5, nie minimapy.
- Blok D2-78 (kryteria 1-4, blokada okien): ma własną bazę `0023b7f57f` i gałąź `claude-wip/d2-blokada-okien`.

Z bloku D2-78 zastosowałem tylko ogólne zasady środowiska i bramek.

## Uwagi (nie wymagają poprawki przed integracją)

1. Zlanie dispatchy w `00-dispatch.md` to wada procesu po stronie skryptu lub orkiestratora. Kod tematu jest zgodny z blokiem D2-14.
2. Część „krawędź” kryterium 4 zacznie działać po integracji D2-78. Orkiestrator powinien to odnotować. Scalenie obu jest czyste i przechodzi testy.
3. Dwa wiersze tabeli bez plik:linia weba (zachowania, których temat nie zmienia).
4. Nazwa zdarzenia `map3d://minimap-view` zgadza się po obu stronach (`minimap_view.rs`, `mapStateEvents.ts`), ale żaden test nie porównuje obu literałów ze sobą. Tak samo jest z pozostałymi zdarzeniami `map3d://*`.
5. Ramka nie uwzględnia pochylenia kamery. To wierne odwzorowanie weba, nie wada.
6. `11-evaluator-r1.md` leży w worktree tematu jako plik niezacommitowany. Ten raport też nie jest commitowany.
7. Przejrzystość: przed zauważeniem zakazu czytania katalogu raportów przeczytałem `10-operator-r1.md`. Raportu Evaluatora nie otwierałem. Wszystkie wyniki w tym raporcie pochodzą z moich pomiarów.

## ZMIANY/COMMIT

Kod nie poprawiany, bez commitów i pushu. Jedyny nowy plik w worktree tematu to ten raport. Pobrałem (`git fetch`, sama nazwana gałąź) `rust-port-wip/civ3-claude-20261220`; wip stoi teraz na `ee417dff00`.

## TESTY

Na `49c1deec9c`, Rust 1.100.1:

- `cargo test --locked --features gpu3d --lib`: 394 passed, 0 failed, 13 ignored (test 309 s; z czekaniem na blokadę 639 s).
- `cargo clippy --locked --all-targets -- -D warnings` z cechą `gpu3d` i bez: kod 0.
- `cargo fmt --all -- --check`: kod 0.
- `node --test`, wszystkie `*.test.mjs` z `src/` i `tools/` (jawna lista): 836 testów, 830 pass, 0 fail, 6 skipped.
- `node tools/bramki-przed-push.mjs --base 7fe290dc01`: kod 0; szybkie bramki zielone (w tym typecheck, `npm run check`, harnessy i18n z mutacjami, testdata-gen). Długie i tylko-CI skrypt oznacza jako nieuruchomione; testy node i clippy puściłem osobno.
- `node tests/bridge_contract.cjs --handlers-only`: PASS (`lib.rs` bez zmian, więc pełny kontrakt mostu nie jest wymagany).
- `check-new-code-en --base 7fe290dc01 --head HEAD`: 0 trafień. `git diff --check`: kod 0. `cargo-locked-check`: 0 naruszeń.

Scalenia próbne:

- Tekstowo bez konfliktów: wip `ee417dff00`, `2bc8bf483e` (esc-nakladki), `d41fbb2289` (pixelratio), `400dd2a77b` (blokada okien), `51c593cea3` (podpowiedzi).
- Zbudowane (wip `ee417dff00` + temat + blokada okien): `cargo test --features gpu3d --lib` 403 passed i 1 failed, przy czym czerwony był tylko mój tymczasowy test w pierwszej wersji (nie założył miasta, więc web i port słusznie blokowały przesuwanie krawędzią). Po poprawce przeszedł. Typecheck i trzy pliki testów node na scalonym drzewie: 38 pass, 0 fail.

Prywatny `CARGO_TARGET_DIR` i worktree kontrolny usunięte.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: push na `rust-port-wip/claude-d2-minimapa-kamera-fc` i integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
