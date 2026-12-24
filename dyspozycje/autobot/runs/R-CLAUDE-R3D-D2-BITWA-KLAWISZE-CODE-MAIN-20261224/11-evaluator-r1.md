# Evaluator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-KLAWISZE-CODE-MAIN-20261224
GOAL: Klawisze kamery bitwy działają na tym samym fizycznym klawiszu co w web także wtedy, gdy fokus ma okno main, a przeciąganie zaczęte na mapie zachowuje się pod bitwą tak jak w web.

Działanie jest zgodne z web i wszystkie kryteria są spełnione. Do poprawy jest jeden nieprawdziwy komentarz w pliku zmienionym przez temat.

## ZMIANY/COMMIT

Oceniany commit: `7e77c781f672a9ef56e457fe91018b7c62f67a2d`, baza `3bee9de9c4`. 20 plików, wszystkie na allowliście. `mod.rs`: tylko `parse_input`, komentarze i testy. `runtime.rs`: usunięte kończenie przeciągania w `tick_frame` i komentarz `route_cmd`. Kodu nie zmieniałem.

## USTALENIA

1. `src-tauri/src/gpu3d/battle.rs:19-21`: nagłówek modułu nadal mówi, że `world_input_allowed` „keeps mouse camera moves out” pod bitwą. Od tego tematu jest odwrotnie: `MouseMove` przechodzi i przesuwa mapę. Poprawka: napisać, że zatrzymuje naciśnięcia i kółko, a przeciąganie zaczęte na mapie trwa do puszczenia przycisku.

## KRYTERIA

1. PRAWDA. Tabela obejmuje klawisze kamery, bitwy i gry oraz osobno przeciąganie. Sprawdziłem z pinem: `camera.ts:160-231`, `:275-289`, `battleScene.ts:10802-10920`, `:3502-3512`, `main.ts:6742`, `:44285`.
2. PRAWDA. `key-layouts.json` ma pole `main`, wytworzone przez prawdziwy `cameraKeys.ts`. Generator odtwarza plik bajt w bajt. Rust gra wszystkie układy z obu okien.
3. PRAWDA. Web słucha V, H i P na `window`, bez Ctrl, Meta i Alt oraz poza polami tekstowymi; `main` robi tak samo. Klawisz okna 3D odtworzony w `main` nie wraca do Rust (`markReplayed`).
4. PRAWDA. Pola tekstowe, puszczenie w drugim oknie, spóźnione powtórzenie i blur są w `main-keys.json`, granym na mapie i w bitwie. Otwarcie i zamknięcie bitwy w każdym kroku sprawdza osobny test dla obu okien.
5. PRAWDA. `is_main_key` to zamknięta lista; test odrzuca inne klawisze, puszczenie zoomu, mysz, kółko, fokus i obce okna.
6. PRAWDA, z różnicą opisaną w uwagach. Liczby w `map-drag.json` pochodzą z prawdziwego `CameraController` z pinu (generator daje identyczny plik), 11 gestów w 2 skalach. `MouseMove` nie uruchamia w porcie przesuwania krawędzią, bo jest ono wyłączone (`NoGate`), a `Focus` i `CursorLeft` nadal dochodzą do kamery mapy. Wiersz w `tabela-mysz.md` zaktualizowany.
7. PRAWDA. Łańcuch DOM → `main.ts` i `input.js` → fixture → Rust działa i czerwienieje po cofnięciu każdej zmiany. Zastąpiony jest jeden test, `a_drag_of_the_map_ends_when_a_battle_opens`, zgodnie z kryterium 6. Pozostałe zmiany oczekiwań (`+` i `-` od `main`, wiadomość z `code`) wynikają z kryteriów 2 i 3.

## TESTY

Własny świeży worktree na ocenianym commicie.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 271 ok, 0 błędów, 7 pominiętych |
| clippy `--all-targets -D warnings`, z `gpu3d` i bez | zielone |
| `cargo fmt --check`, `git diff --check` | zielone |
| `node --test` (src, tools) | 684 ok, 0 błędów, 1 pominięty |
| `npx tsc --noEmit`, `npm run check` | zielone |
| `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | zielone |
| `node tools/bramki-przed-push.mjs --base 3bee9de9c4` | kod 0 (długie i „tylko CI” nieuruchomione przez skrypt) |
| `git merge-tree` z `claude-wip/d2-warstwa-a` (`6323fd0186`) | bez konfliktów |

Liczby zgadzają się z raportem Operatora.

Mutacje, cofnięte z kopii plików:

| Mutacja | Czerwone |
|---|---|
| `cameraKeys.ts` z bazy | 3 testy `main.cameraKeys.test.mjs` |
| bez sprawdzania `replayed` | 1 test `main.cameraKeys.test.mjs` |
| Rust nie przyjmuje `code` od `main` | 7 testów klawiszy (Operator podał 6) |
| przywrócone kończenie przeciągania w `tick_frame` | `a_drag_of_the_map_goes_on_under_a_battle_like_the_web` |
| `MouseMove` zatrzymany pod bitwą | ten sam test i `world_input_is_gated_while_a_battle_is_open` |

Mutacje trzecia i czwarta szły w jednej kompilacji. Testu „przed” i pomiaru w Chromium (`chromium-web-drag.cjs`) nie powtarzałem.

## UWAGI (bez poprawki w tym temacie)

- W web `mouseup` dowolnego przycisku kończy przeciąganie mapy, w porcie dopiero puszczenie ostatniego. Różnica istniała wcześniej, dotyczy też samej mapy, a raport i tabela ją podają. Wymaga osobnego tematu, bo zmienia sposób nasłuchu myszy w `input.js`.
- Zoom z pola tekstowego: web go wykonuje, `main` nie wysyła. Tak każe kryterium 4.
- Strzałki w bitwie mogą przewinąć panel `main`, który ma fokus. Usunięcie tego wymaga zmiany poza allowlistą (`main.ts`).
- Natywne okno Tauri: NIE_ZMIERZONO (zakaz uruchamiania).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (poprawka komentarza), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
