# 32 Obrona, runda 6/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17)
GOAL: od otwarcia okna 3D do pierwszej klatki gracz widzi to, co w web podczas ładowania; plansza w głównym oknie do pierwszej klatki sesji.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — wyścig był realny i jest naprawiony.
   - Zdarzenie `map3d://first-frame` niesie `{ sessionGeneration }`: `src-tauri/src/gpu3d/mod.rs` (`first_frame_payload`, `notify_first_frame`), hook `FirstFrameHook = Arc<dyn Fn(u64)>` i `hook(generation)` w `after_present` (`src-tauri/src/gpu3d/runtime.rs`).
   - `frontend-v2/src/main.ts`: `map3dShownGenerations` pamięta ogłoszone generacje; `beginMap3dBoard(mode, state, sessionGeneration)` ustawia `map3dFirstFramePending = !map3dShownGenerations.has(sessionGeneration)`, więc nie pokazuje planszy i nie wysyła `boardUp`; listener przy `generation !== map3dBoardGeneration` nie zdejmuje bieżącej planszy. Oba wywołania (wczytanie, nowa gra) przekazują generację.
   - Testy przez prawdziwy `main.ts` (`main.map3dBoard.test.mjs`, 13/13): sygnał przed odpowiedzią `render_session` dla nowej gry i dla wczytania, spóźniony sygnał starej generacji. Mutacje: `pending = true` czerwieni testy 11 i 12; usunięcie warunku generacji czerwieni test 13; `main.ts` sprzed poprawki (HEAD 60b6b650) czerwieni 11, 12 i 13. Plik przywrócony z kopii (`cmp`).
   - Testy Rust: `first_frame_hook_gets_the_generation_of_the_presented_session` (mutacja `hook(0)`: FAILED) i `the_first_frame_signal_carries_the_session_generation` (kształt ładunku).
   - Nit: komentarz w `mod.rs` wskazuje teraz `frontend-v2/src/main.ts`.

## Uwaga (poza zarzutem)

Strona Rust (`board_order::apply(Event::FirstFrame)`) nie porównuje generacji, zmienia tylko kolejność okien. Aby spóźniony sygnał starej sesji przykrył nową planszę, zadanie wysłane z pętli renderu przed `SessionChanged` musiałoby wykonać się na wątku głównym po `boardUp(true)` nowej sesji, czyli po odpowiedzi silnika, `render_session` i kolejnym IPC. To wniosek z czytania kodu, nie pomiar; natywnie NIE_ZMIERZONO. Nie zmieniałem.

## ZMIANY/COMMIT

Commit kodu 7f01d8db83228542036a4b337d05a93f5cbac441 (baza rundy 60b6b650857ee536a3e97b3335b5c6e726a4350e): `frontend-v2/src/main.ts`, `frontend-v2/src/main.map3dBoard.test.mjs`, `src/gpu3d/mod.rs`, `src/gpu3d/runtime.rs`. Wszystko w allowliście. Osobny commit: ten raport i raport Evaluatora 31. `gra/`, `lib.rs`, `rust-port/` bez zmian w tej rundzie.

## TESTY (po poprawce; przed poprawką trzy nowe testy `main.ts` czerwone)

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` (1.100.1, flock) | 444 passed, 0 failed, 14 ignored |
| clippy `--features gpu3d --lib --tests` (-D warnings) | rc=0 |
| clippy `--lib --no-default-features` (-D warnings) | rc=0 |
| `cargo fmt --check`, `git diff --check` | rc=0 |
| `node --test`, jawna lista śledzonych `*.test.mjs` frontend-v2 | 966: 958 pass, 1 fail, 7 skipped |
| `check`, `typecheck`, `typecheck:harness`, `harness:i18n`, `harness:i18n:mutate`, `test:i18n` | rc=0 |
| `check-new-code-en --base 6d91bd956 --head HEAD` (7f01d8db) | 0 trafień |
| `bramki-przed-push.mjs --base 6d91bd956` | rc=0, szybkie bramki zielone; długie i tylko-CI nie uruchomione |

Jedyny fail `node --test`: „locale-only files carry the narrow mark...” (ten sam co u Operatora i Evaluatora; poza zakresem tej poprawki).

NIE URUCHOMIONO: bridge_contract (`lib.rs` bez zmian), harnessy Chromium, MSRV, Windows, natywna aplikacja.

## BLOKADY

Brak. NIE_ZMIERZONO: natywny z-order, fokus, widoczność planszy, częstość wyścigu.

## RUNDY

6/10.

## NASTĘPNY KROK

Evaluator / Final Control.

## DEPLOY/PUSH: NIE WYKONANO
