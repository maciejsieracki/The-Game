# FINAL CONTROL r1 — R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230
GOAL: otwarte okna zatrzymują w oknie 3D najazd, kursor i przesuwanie krawędzią dokładnie w tych stanach co w web (pin 07d2fbd72), a po zamknięciu wszystko wraca.

## ZMIANY/COMMIT

- Stan oceniany: `af9504298668363902cb825a7005a9cb699125ec` (gałąź `claude-wip/d2-blokada-okien`).
- Merge-base z bazą `0023b7f57fc450e8d93bbe953a53885e4e417437` to sama baza. Commity: `beefaf8580`, `75dcd207de`, `af95042986`.
- Zakres: 10 plików, wszystkie w allowliście. Są to `gpu3d/{camera,map_block_tests,map_click,mod,runtime}.rs`, `gpu3d/testdata/{gen-map-drag.cjs,map-drag.json}` i `runs/<ID>/{00-dispatch,10-operator-r1,tabela-blokady}.md`. `scene.rs`, `lib.rs`, renderer, engine, `.github/` i `gra/` są bez zmian.
- Dopisków rund brak (dispatch bez zmian od `beefaf8580`).
- Z katalogu raportów czytałem tylko `00-dispatch.md` (przez `git show`) i `tabela-blokady.md` (wytwór z kryterium 1).

## Zarzuty

Brak zarzutów, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. `tabela-blokady.md`: stan, web (plik:linia, co blokuje), port przed i po, werdykt | Plik ma wszystkie stany z `isWorldMapUnitMode` (main.ts:6733-6753), stawianie, okna spoza listy, pozostałe użycia bramki i kolumny z dispatchu. Odnośniki sprawdzone przez `git show 07d2fbd72:...` dla main.ts, camera.ts i plików `ui/*`. Jeden wiersz, "Pre-bitwa", ma błędny fakt o web (uwaga 1). | spełnione, z wadą treści w 1 wierszu |
| K2. Każde istniejące w porcie okno z listy blokuje to samo co web i nie więcej | Panel miasta: bez edge-panu, plakietki i trasy; kółko, klawisze i przeciąganie działają. "Miasto czy jednostka": bez edge-panu; kółko i klik zabiera tło, jak dotąd. Bitwa: `tick_camera` stoi. Stawianie: bez przeciągania i edge-panu; kółko i klawisze działają. `cargo test --features gpu3d --lib`, 7 testów `map_block_tests` zielonych. Pozostałe okna z listy nie są importowane z `main.ts` (skan grafu importów). "Oblegać czy szturmować" ma w web `pointer-events:none` i w porcie też nic nie blokuje. Kursor okna 3D jest zawsze `default` (`map3d/index.html`; brak `set_cursor` w Rust). | spełnione |
| K3. Po zamknięciu ostatniego okna (także kilku, w dowolnej kolejności) blokada znika; nie zawiesza się po bitwie, wczytaniu ani nowej grze | Testy `blockade_ends_with_the_last_window_in_any_order`, `a_loaded_or_new_game_is_not_blocked` i `a_battle_stops_edge_pan_and_ends_the_choice` zielone. Mutacje M9 i M10 je czerwienią. Kod: `MouseMove`, `CursorLeft` i `Focus` przechodzą też pod bitwą (`battle.rs:485-501`), więc pozycja kursora nie zostaje stara. Nowa generacja ładuje nową scenę, a `mapUi` innej generacji nie jest stosowane. | spełnione |
| K4a. Test przez prawdziwą pętlę i prawdziwą drogę stanu z frontu | `map_block_tests` idzie przez `parse_input`, `Gpu3dHandle::take`, kanał, `handle_cmd`, `tick_frame` i reload. Payloady panelu i odpowiedzi wyboru pochodzą z `testdata/city-panel.json` i `city-pick.json`, które sprawdzają testy node. `thread_main` (kod czytany) co obieg opróżnia kanał i woła `tick_frame`, z pauzą do 16 ms, więc przesuwanie wraca też bez nowej komendy. | spełnione |
| K4b. Test czerwienieje po cofnięciu | 10 mutacji na świeżym worktree, `cargo test ... map_block_tests`, każda z kodem 101. M1 edge-pan wyłączony: 7/7 czerwonych. M2 panel poza bramką: 2. M3 wybór poza bramką: 2. M4 tryb budowy nie stawia: 1. M5 plakietka pod panelem: 1. M6 trasa pod panelem: 1. M7 bez bramki w `handle_cmd`: 1. M8 bez bramki w `tick_frame`: 2. M9 nowa sesja trzyma panel: 1. M10 kamera pod bitwą: 2. Pliki przywrócone z kopii, `git status` czysty. | spełnione |
| K4c. Istniejące testy nie usunięte ani nie osłabione | Diff: w `camera.rs` kursor w jednej asercji przeniesiony z (5,5) na środek; w `map_click.rs` ruchy kursora poza strefę 32 px; `map-drag.json` zmienia 1 krok na skalę. `node src/gpu3d/testdata/gen-map-drag.cjs` daje plik identyczny z zatwierdzonym. Żadnego nowego `#[ignore]`. | spełnione |
| K4d. Bramki zielone | Lista w TESTY. | spełnione |

Nie da się zmierzyć: natywne okno i Windows, w tym rzeczywiste `pointerleave` i `blur` w WebView. Zgodnie z dispatchem NIE_ZMIERZONO.

## TESTY

Rust 1.100.1, pod `flock`:
- `cargo test --features gpu3d --lib`: 400 passed, 0 failed, 13 ignored.
- `cargo clippy --all-targets -- -D warnings`, z cechą `gpu3d` i bez: kod 0.
- `cargo fmt --check`: kod 0.

Pozostałe:
- `git diff --check 0023b7f57f HEAD`: kod 0.
- `check-new-code-en.mjs --base 0023b7f57f... --head HEAD`: 0 trafień.
- frontend-v2: `tsc` 0; `node --test` (jawna lista) 831 testów, 825 pass, 0 fail, 6 skipped; `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` kod 0.
- `node --test tools/testdata-gen.test.mjs`: 10 pass, 5 skipped, 0 fail.
- `node tools/bramki-przed-push.mjs --base 0023b7f57f...`: kod 0, szybkie bramki zielone. Długich i tylko-CI ten skrypt nie uruchamiał (`node --test` i clippy wykonałem osobno; `bridge-contract` JS nieuruchomiony, `lib.rs` bez zmian). Skrypt działał równolegle z mutacjami w tym worktree; jego szybkie bramki nie kompilują Rust.

Próbne scalenie:
- `claude-wip/d2-podpowiedzi` (`51c593cea3`): jeden konflikt, `gpu3d/mod.rs`. Obie strony dodają linię `mod`; zostawić obie (`mod map_block_tests;` z `#[cfg(test)]` i `pub mod hint;`).
- `claude-wip/d2-pixelratio` i `claude-wip/d2-esc-nakladki` nie istnieją lokalnie. Z `origin/rust-port-wip/claude-d2-pixelratio-fc` i `...-esc-nakladki-fc` scalenie jest czyste.

## Uwagi do poprawy

1. `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230/tabela-blokady.md:30`, wiersz "Pre-bitwa": podaje, że kółko i klik blokuje nakładka, i powołuje się na `ui/preBattle.ts:433-445`. Te linie mówią odwrotnie.
   - `.pb-map-scrim` i `.pb-overlay` mają `pointer-events:none`; zdarzenia łapią tylko panele `.pb-cmd`, `.pb-roster`, `.pb-deploy` (:445, :471, :506).
   - `blockWheelAt` to tylko panel miasta (main.ts:2214), a `mouseup` mapy (main.ts:32352-32385) nie sprawdza `isPreBattleOpen`.
   - Poprawka: kolumna "Web blokuje" = najazd tak / kursor tak / edge-pan tak / kółko nie / klik nie (poza obszarem trzech paneli).
   - Zachowania portu to nie zmienia (okna nie ma), ale D2-51 mógłby z tej tabeli zablokować za dużo.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Obrona poprawia uwagę 1 (tylko dokument, bez zmian kodu), potem push na `rust-port-wip/claude-d2-blokada-okien-fc` i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO.
