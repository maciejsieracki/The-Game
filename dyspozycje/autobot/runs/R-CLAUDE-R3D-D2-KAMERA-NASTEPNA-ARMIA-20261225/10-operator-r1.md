# Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225
GOAL: Po marszu, który wyczerpał ruch, i po wyprodukowaniu jednostki okno 3D samo zaznacza właściwą armię i przenosi do niej kamerę dokładnie wtedy, gdy robi to web.

Marsz (D2-25) i skok na początek marszu (D2-24) działają jak w web i są sprawdzone na prawdziwym silniku. Nowa jednostka (D2-87) jest gotowa tylko po stronie frontu: silnik nie tworzy dziś jednostek gracza, więc w grze nic się jeszcze nie pokaże.

## ZMIANY/COMMIT

Kod i tabela: b091fc8a41e7f58e20d243f58d27b0ee42211b03, baza 479f0269ed. Ten raport jest osobnym commitem.

- **D2-25, okno.** Po ostatniej klatce marszu pętla wysyła do `main` nowe zdarzenie `map3d://unit-arrived` z sesją, turą i jednostką, raz na marsz, zaraz po `map3d://state-changed`. Nie wysyła go, gdy jednostka weszła na inną własną (w web pytanie o połączenie) i gdy mapę przykryła bitwa. Pliki: `arrival.rs`, `state_event.rs`, `move_anim.rs` (`marching_unit`), `runtime.rs`.
- **D2-25, front.** `main` czyta stan silnika i przechodzi dalej tylko wtedy, gdy ta jednostka jest nadal zaznaczona, jej armia nie ma ruchu, nie ma dalszego planu, trwa ta sama tura i nic nie zasłania mapy. Następną armię wybiera ta sama funkcja co Spacja (`nextArmy`). Bez następnej armii zaznaczenie znika. Pliki: `cameraFocus.ts`, `cameraFocusPanels.ts`, `mapStateEvents.ts`, `main.ts`.
- **D2-24 nie było zamknięte.** Przejazd figurki szedł już z numeru ruchu, ale kamera porównywała dwie klatki. Teraz `reload_world` skacze tylko przy nowym `last_player_move.seq`, na heks `from` z zapisu silnika. Naprawia to też przypadek końca tury wydanego, zanim okno wczytało klatkę marszu.
- **D2-87.** Po końcu tury front zaznacza ostatnią nową jednostkę gracza i przenosi do niej kamerę; gdy stoi ona z inną własną jednostką, nie robi nic, jak web.

Wszystkie sytuacje z kryterium 1: `tabela-kamera-armia.md`.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 308 zielonych, 0 czerwonych, 10 pominiętych | 310 zielonych, 0 czerwonych, 10 pominiętych |
| `node --test` (cały frontend-v2) | 764 zielone, 0 czerwonych, 1 pominięty | 772 zielone, 0 czerwonych, 1 pominięty |
| clippy z `gpu3d` i bez, `-D warnings` | nie mierzono | czyste |
| `cargo fmt --check`, `git diff --check` | nie mierzono | czyste |
| `tsc --noEmit`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | nie mierzono | kod 0 |
| `check-new-code-en` od bazy | nie dotyczy | kod 0, 2 ostrzeżenia (słowo z ID tematu) |
| `bramki-przed-push.mjs` od bazy 479f0269ed | nie dotyczy | kod 0: 5 szybkich zielonych |

`bramki-przed-push` uruchomiono bez `--pelne`. Z bramek długich testy node i clippy przeszły osobno (tabela wyżej); `bridge-contract-cjs` NIE URUCHOMIONO.

Nowe testy na wspólnym pliku `testdata/next-army.json` (11 marszów, do czterech armii gracza, jedna bez ruchu):
- `arrival.rs` `march_tests`: klik myszą, prawdziwy silnik i pętla okna, kolejność zdarzeń, stan przed i po, kamera i zoom.
- `main.nextArmy.test.mjs`: te same zdarzenia i stany w prawdziwym `main.ts`; także okno „miasto czy jednostka”, panel miasta, koniec tury, widok 2D, szybka Spacja, nowe jednostki, wczytanie i nowa gra.

Mutacje: 12 z 12 czerwonych.
- Rust (4): brak zgłoszenia dojścia, brak wyjątku stosu, brak wyjątku bitwy, skok bez numeru ruchu.
- Front (8): brak nasłuchu, planu, ruchu, okien, zaznaczenia, nowej jednostki, wyjątku stosu, blokady końca tury i 2D.

Istniejących testów nie zmieniałem.

## BLOKADY

Nic nie blokuje rundy. BRAK ŹRÓDŁA, dla D6:
- ukończona rekrutacja jednostki gracza: `complete_ai_recruitment` obsługuje tylko AI, kolejka gracza przyjmuje tylko budynki;
- `followGeneral` jednostki i plan z `generalTargetId` przy narodzinach (wyjątek „idzie do wodza”);
- `sentry`, `inGarnizon`, `ufortyfikowanyWPolu`, `autoExplore` w stanie (kolejka armii, tak samo jak przy Spacji; przejście po włączeniu zwiedzania);
- okno łączenia armii (D6-76, D2-77).

## UWAGI

1. RÓŻNICA: gdy gracz w drodze kliknie na liście tę samą jednostkę, przejazd się urywa (było tak wcześniej) i przejście do następnej armii następuje od razu, a nie na końcu animacji.
2. Nieużywane w kodzie produkcyjnym zostały `MarchPoint` i `focus_march_start` w `camera.rs` oraz `take_applied` w `siege_lead.rs`. Oba pliki są poza allowlistą; do usunięcia osobno.
3. Marsz z atakiem na końcu nie ma własnego testu; brak przejścia wynika z lektury silnika (plan zostaje w `plannedMarches`) i z testu planu na dalsze tury.
4. Wywołanie `send_arrived` w `thread_main` i natywne okno: NIE_ZMIERZONO. Test woła te same funkcje pętli bez powierzchni okna.

Próbne scalenie (`git merge-tree`):
- D2-35+56 (`claude-wip/d2-mapa-ui`, b1d2b1c387): dwa konflikty, oba tylko w wierszach importów (`main.ts`, `runtime.rs`); zostają obie strony, bez `BuildDesk` i `MarchPoint`.
- D2-65+66 (644909098e; gałęzi `claude-wip/d2-panel-esc` już nie ma): bez konfliktów.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
