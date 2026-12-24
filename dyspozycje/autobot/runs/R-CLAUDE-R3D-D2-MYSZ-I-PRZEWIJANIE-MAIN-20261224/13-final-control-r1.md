# FINAL CONTROL, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MYSZ-I-PRZEWIJANIE-MAIN-20261224
GOAL: Mysz z kilkoma przyciskami i klawisze kamery w bitwie zachowują się jak w web: puszczenie dowolnego przycisku kończy przeciąganie mapy, a klawisze kamery bitwy nie przewijają okna main.
ZMIANY/COMMIT: oceniany stan 8107594ca2c16c058d8874cdff740460e933148c; Final Control nie zmieniał kodu. merge-base z bazą = 78b1f39d8ea52885bafd843fcd1ba2a20acd0197. 17 plików, wszystkie na allowliście; `runtime.rs` (+9/-1) i `mod.rs` (+7) tylko droga wejścia i sygnał o bitwie. `main.ts`, `gra/`, `rust-port/`, `.github/`, `lib.rs` bez zmian.

## Zarzuty

1. **ODDAL (już naprawione, nic więcej do zrobienia).** Zarzut był trafny. Commit 6a9f62f703 zmienia tylko `tabela-web.md` (+8/-1). Sprawdzone z pinem 07d2fbd72, `battleScene.ts`:
   - I (:10901-10907) i M (:10936-10940) mają `preventDefault`; wpisane jako RÓŻNICA bez skutku.
   - Spacja (:17423-17428): poza trybem ręcznym i oczekiwaniem na rozkazy wraca w :17427, przed `preventDefault`; wpis zgodny.
   - R (:17415-17419) i Ctrl/Meta+M (:11715-11720, tylko sterowanie ręczne): wpis BRAK ŹRÓDŁA zgodny.
   - Lista słuchaczy klawiszy :3502-3518 jest w tabeli pełna. Jedyny dalszy, `_onAudioGesture` (:3524), nie przyjmuje zdarzenia, więc niczego nie blokuje.

## Kryteria końca (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. tabela-web.md | Odczyt pliku: przyciski × mapa i bitwa, klik, klawisze × bitwa × pole tekstowe, kolumny web / przed / po / wynik. Odnośniki `camera.ts:160-233`, `main.ts:32352-32366`, `battleScene.ts:3502-3529`, :10802-10833, :12168-12213, :12359 oraz z zarzutu 1 porównane przez `git show` | spełnione |
| 2. Mapa: dowolne puszczenie kończy przeciąganie; bitwa jak web dla pointer | `several_buttons_work_like_in_the_web`: ok; fixture 154 przypadki, ponad 1000 kroków, prawdziwy kod kamery i bitwy z pinu. Mutacja: bez `ends_map_drag` w `runtime.rs` test czerwony; bez `ButtonUp` w kamerze 2 testy czerwone | spełnione |
| 3. Klik, próg, pointercancel; jedno puszczenie daje najwyżej jeden klik | `several_buttons_click_like_in_the_web` (asercja `got.len() <= 1`) i `a_left_release_beside_a_held_button_is_one_click` (także anulowanie): ok. Mutacja: bez kliku z `ButtonUp` oba czerwone. Dotychczasowe testy klików zielone | spełnione |
| 4. Klawisze w bitwie bez akcji domyślnej, pole tekstowe jak web, bez bitwy jak dotąd, D2-40 bez zmian | `main.cameraKeys.test.mjs`: ok (keydown, powtórzenia, keyup, pola, widok 2D). `pomiar-przewijanie.mjs` w Chromium: strzałki 40 px bez bitwy, 0 w bitwie, 40 po bitwie; pole `abcwsad+-` / `abcwsad` / `abcwsad+-`, zgodnie z `_onKeyZoom` (:10802), który nie sprawdza celu. Testy panelu miasta zielone w pełnym zestawie | spełnione |
| 5. Informacja gaśnie po końcu bitwy, wczytaniu, nowej grze; test na każdy | `the_signal_goes_out_with_the_end_of_the_battle`, `a_new_and_a_loaded_game_take_the_signal_away` (oba warianty), `the_end_of_the_loop_takes_the_signal_away`: ok | spełnione |
| 6. Prawdziwe zdarzenia Chromium, prawdziwy input.js do Rust, prawdziwy main.ts; czerwień po cofnięciu; testy nieosłabione | Generator uruchomiony ponownie (Chromium 159.0.8154.112): wynik `cmp` identyczny z `mouse-buttons.json`. Cofnięty `input.js`: 1 test czerwony; cofnięty `cameraKeys.ts`: 3 czerwone; stan czysty 19/19. Usuniętych linii z asercją lub testem: 0 | spełnione |
| 7. Bramki | Sekcja TESTY | spełnione |

Nie da się zmierzyć w tym środowisku: zachowanie w uruchomionej aplikacji Tauri (dispatch zakazuje, NIE_ZMIERZONO). Dotyczy to też samego wpięcia sygnału w `thread_main` (`runtime.rs`, `battle_signal.tell(world.battle.is_open())`) i `emit_to` w `mod.rs`: testy odtwarzają kroki pętli, a te dwa miejsca sprawdziłem tylko w kodzie. Nazwa zdarzenia `map3d://battle` jest po obu stronach taka sama.

TESTY:
- `cargo test --features gpu3d --lib` bez filtra: 290 passed, 0 failed, 8 ignored.
- `cargo clippy --all-targets -- -D warnings` z `gpu3d` i bez: kod 0 i 0. `cargo fmt --check`: 0.
- `node --test` (src, tools): 735 testów, 734 pass, 0 fail, 1 skipped. `npx tsc --noEmit`: 0.
- `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: wszystkie kod 0.
- `git diff --check`: czyste. `node tools/bramki-przed-push.mjs --base 78b1f39d8…`: kod 0.
- `git merge-tree` z D2-39 (31f3f16aaa; gałąź lokalna już nie istnieje) i z `claude-wip/d2-mapa-ui` (c5c1c3542e): bez konfliktów. Scalonego kodu nie kompilowałem.
- Harnessów `mapa-duza` i `newgame` z frontend-v2.yml nie uruchamiałem: dispatch ich nie wymaga, zrobi je CI.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-mysz-przewijanie-fc i integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
