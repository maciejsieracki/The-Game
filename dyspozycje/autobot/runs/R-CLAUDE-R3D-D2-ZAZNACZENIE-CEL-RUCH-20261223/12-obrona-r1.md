# Obrona, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZAZNACZENIE-CEL-RUCH-20261223
GOAL: Podczas i po ruchu jednostki gracza okno 3D pokazuje zaznaczenie, zasięg i trasę dokładnie tak jak web.

## Wynik

Oba zarzuty przyjęte i naprawione. Po „Zatrzymaj” trasa do kursora wraca dopiero, gdy kursor wejdzie na inny heks, jak w web.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Web w `clearPlannedMarch` czyści trasę bez zmiany `hoverKey` (`main.ts:31071-31073`), a `main.ts:32318` ma `if (k === hoverKey) return;`.
   - `scene.rs:583-584` (`refresh`): gdy zniknął tylko plan marszu, a zaznaczenie i heks jednostki są te same, scena zapamiętuje heks kursora (`spent_hover`). Każda inna zmiana kasuje tę pamięć, czyli zostaje pełne czyszczenie.
   - `scene.rs:658` `hover_after_cancel`, wołane w `runtime.rs:556`: ten heks nie daje trasy, dopóki kursor na nim stoi. Wejście na inny heks lub zejście z mapy kończy blokadę.
   - `scene.rs:688`: pamięć przechodzi przez przebudowę terenu po zmianie jakości mapy, bo w web `hoverKey` też jej nie traci.
   - Test `cancelled_march_draws_no_route_until_the_cursor_enters_another_hex` (`runtime.rs:1635`) idzie przez pętlę okna i `CancelPlannedMarch`. Po cofnięciu poprawki jest czerwony: `assertion left == right failed: 1 px on the same hex`.
2. PRZYJMUJĘ. Punkt usunięty z „Drobnych różnic”. Wiersz 9 tabeli opisuje teraz obie różnice i podaje linie portu `sc:583-584`, `sc:658`, `rt:556`. Przesunięte numery linii `sc:` i `rt:` w pozostałych wierszach poprawione.

## ZMIANY/COMMIT

Commit kodu i tabeli: `fba625974f12d51a724343e115ed48313afe45ea` (gałąź `claude-wip/d2-zaznaczenie-cel`, na `a9d033482`). Ten raport i raport Evaluatora są w następnym commicie.

- `src-tauri/src/gpu3d/scene.rs`: +21 linii.
- `src-tauri/src/gpu3d/runtime.rs`: 1 linia kodu i nowy test.
- `tabela-zaznaczenie-ruch.md`.

Nic poza allowlistą. `object_batches_with_units` bez zmian.

## TESTY

| Bramka | Przed (`a9d033482`, z raportu Evaluatora) | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 101 zaliczonych, 0 błędów, 1 pominięty | 102 zaliczone, 0 błędów, 1 pominięty |
| `clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv` | czysto | czysto |
| to samo bez wyjątku | tylko znany błąd `engine/bridge.rs:34` | tylko znany błąd `engine/bridge.rs:34` |
| `cargo fmt --check`, `git diff --check` | czysto | czysto |

Mutacje, na testach `gpu3d::runtime`, cofane przez kopię pliku. Każda daje dokładnie 1 czerwony test, ten nowy:

| Mutacja | Asercja, która padła |
|---|---|
| brak wywołania `hover_after_cancel` | „1 px on the same hex” |
| heks zapamiętywany po każdej zmianie, nie tylko po anulowaniu | `hover_hex() == Some(far)` po zwykłym rozkazie (`runtime.rs:1650`): kursor na tym samym heksie jest pomijany |
| pamięć nie przechodzi przez przebudowę terenu | „same hex after a terrain rebuild” |
| blokada nie kończy się po wejściu na inny heks | „back on the first hex” |

Mutacji Operatora z rundy 1 nie powtarzałem; jego 3 testy są zielone.

NIE_ZMIERZONO: natywne okno Tauri (zakaz w dispatchu) i obraz z GPU. Asercje dotyczą partii przekazywanych do rysowania.

## BLOKADY

Brak.

## UWAGI

1. Scena rozpoznaje anulowanie po stanie: plan zniknął, a zaznaczenie i heks jednostki zostały. Tak samo wygląda nowy rozkaz dla jednostki z planem, który silnik odrzuca przez limit stosu (`playable_movement.rs`, `StackLimitCancelled`, limit 500). Web ustawia wtedy `hoverKey = null`, więc okno pokaże trasę o jeden heks kursora później. Przypadek wynika z czytania kodu, nie był odtwarzany.
2. Kandydaci silnikowi z raportu Operatora (odznaczenie po szturmie, powód zatrzymania marszu) bez zmian, poza allowlistą.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (ponowna ocena), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
