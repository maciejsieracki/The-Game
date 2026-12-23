# EVALUATOR R-CLAUDE-R3D-D2-KLAWISZ-W-BITWIE-20261223, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZ-W-BITWIE-20261223
GOAL: klawisz kamery naciśnięty w trakcie bitwy i trzymany po jej końcu rusza mapą od pierwszej klatki po zamknięciu bitwy, tak jak w web, a w trakcie bitwy mapa świata stoi.

## ZMIANY/COMMIT

Oceniany commit: `dfdf106dd0b68816d6f14f52d2df81008d1a2908`, baza z dispatchu `4c41444809`. Kodu nie zmieniałem i nic nie commitowałem.

Zakres zgodny z allowlistą. Zmienione są cztery pliki: `battle.rs`, `runtime.rs` i dwa pliki w katalogu runu. Przeczytałem cały diff kodu. Działanie zmienia jedna linia, `battle.rs:272` (`KeyDown` w `world_input_allowed`); reszta to komentarze i testy.

## WEB (pin 07d2fbd72, `gra/src`)

- `camera.ts:222-223`, `:230-231`: nasłuchy klawiszy na `window`, bez warunku na bitwę.
- `main.ts:44285`: bitwa wstrzymuje tylko `camCtrl.update()`.
- `battleScene.ts:3502-3524`, `:10814-10834`: klawisze ruchu kamery bitwy wołają tylko `preventDefault`. W pliku nie ma `stopImmediatePropagation`.
- `cityUxFrame.ts:131-146`: panel miasta zatrzymuje strzałki w lewo i w prawo. Port robi to w `camera.rs:304`, `:322-324`, także w trakcie bitwy.
- `main.ts:7138-7139` z `:6742`: Esc w trakcie bitwy nie kasuje zaznaczenia. W porcie `map_input` kończy się od razu przy otwartej bitwie (`runtime.rs:639`).

Ustalenia Operatora o web są zgodne z kodem.

## KRYTERIA KOŃCA

| Nr | Wynik | Dowód własny |
|---|---|---|
| 1 | PRAWDA | Test wysyła dokładnie jedno `KeyDown`, w trakcie bitwy, przez `route_cmd`; pierwszy `tick_camera` po bitwie przesuwa kamerę. Obejmuje 8 klawiszy. |
| 2 | PRAWDA | 30 klatek w trakcie bitwy bez zmiany celu i odległości. Po usunięciu warunku z `tick_camera` test jest czerwony (`battle.rs:485`). |
| 3 | PRAWDA | Wariant z `KeyUp` w trakcie bitwy: kamera stoi. Po odrzuceniu `KeyUp` test jest czerwony (`battle.rs:496`). |
| 4 | PRAWDA | Po przepuszczeniu myszy i kółka oraz, osobno, po usunięciu warunku z `map_input` nowy test jest czerwony. |
| 5 | PRAWDA | Odwrócona jedna asercja (`KeyDown` w bitwie), z linią web. W `open_battle_freezes_the_world_camera` doszło `KeyUp`, asercje bez zmian. Żaden test nie zniknął ani nie jest wyłączony. |
| 6 | PRAWDA | Test poprawki czerwienieje po jej cofnięciu, test kryterium 4 po usunięciu jego warunków; bramki zielone. |

## TESTY

Własny świeży worktree na ocenianym commicie:

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 112 zielonych, 0 czerwonych, 1 pominięty (pomiar na żądanie) |
| `cargo clippy --features gpu3d --all-targets` | kod 0, tylko znane `incompatible_msrv` (`bridge.rs:34`) |
| `cargo clippy` | kod 0, to samo ostrzeżenie |
| `cargo fmt --check` | czysto |
| `git diff --check` od bazy | czysto |

Stanu PRZED (110 zielonych) nie powtarzałem; diff dodaje dwa testy, co zgadza się ze 112.

Mutacje, każda osobno, filtr `gpu3d::`:

| Mutacja | Czerwone |
|---|---|
| `KeyDown` odrzucany w bitwie (cofnięta poprawka) | 2: nowy test klawisza (`battle.rs:500`), `world_input_is_gated_while_a_battle_is_open` |
| `KeyUp` odrzucany w bitwie | 2: te same testy |
| Mysz i kółko przepuszczone w bitwie | 3: w tym nowy test myszy i Esc |
| `map_input` bez warunku na bitwę | 1: nowy test myszy i Esc |
| `tick_camera` bez warunku na bitwę | 3: w tym nowy test klawisza |

## UWAGI (bez poprawki w tym temacie)

- Potwierdzam uwagę Operatora z czytania kodu: `reload_world` zamyka bitwę po `tick_camera` w tym samym obiegu pętli. Pierwszy obraz mapy jest więc jeszcze bez przesunięcia, a kamera rusza w następnym obiegu, bez czekania na powtórzenie klawisza. Kryterium 1 (pierwszy `tick_camera` po bitwie) jest spełnione. Kolejność pętli jest poza allowlistą i była taka przed zmianą.
- NIE_ZMIERZONO: natywne okno Tauri (zakaz w dispatchu).

Ustalenia do naprawy: brak.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
