# FINAL CONTROL, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MAIN-POZYCJA-PO-DOJSCIU-20261224
GOAL: minimapa i panele main pokazują nowe pole jednostki w tej samej chwili marszu co web, a nie przed dojściem figurki w oknie 3D.
ZMIANY/COMMIT: oceniony stan 450c0d57652fa8f6099939369d2492521cb6e7d2; merge-base z bazą = 924a482fc25979e76c285e5a8cdcc73161af79b3. 13 plików, wszystkie na allowliście (jeden nowy plik kodu: arrival.rs; mod.rs tylko deklaracja modułu). Kodu nie zmieniałem.

## Orzeczenia

1. NAPRAW, wykonane i potwierdzone. `LastEvents` (runtime.rs:1115, `Drop` :1140) jest użyty w `thread_main` (:1253, `drop(world)` :1385) i obejmuje całą pętlę, więc działa przy wyjściu z niej i przy odwijaniu stosu. `src-tauri/Cargo.toml` nie ustawia `panic`. Test `a_loop_that_ends_on_the_way_tells_main` sprawdza panikę w drodze, koniec pętli w drodze i panikę po dojściu: po jednym zdarzeniu. Moja mutacja (usunięte `arrival.end` w `Drop`) daje dokładnie ten jeden test czerwony. Wątek zawieszony w sterowniku jest opisany w tabeli jako ograniczenie, co zarzut dopuszczał.
2. NAPRAW, wykonane i potwierdzone. Tabela ma osobny wiersz „BRAK ŹRÓDŁA, osobny temat D2-25”. Pin 44197-44203 to rzeczywiście `cycleToAdjacentPlayerUnit`; `arrival.json` „a long way” kończy z `movement` 0 i `selectedUnitId` 1; `onUnitDone` wołają tylko testy. Kodu w tej sprawie nie zmieniono.

## Kryteria końca (K1)

| Kryterium | Pomiar | Wynik |
|---|---|---|
| 1. Tabela dojścia | Przeczytana: wszystkie wymagane rzeczy i źródła ruchu mają web, port i wynik. Wyrywkowo `git show 07d2fbd72:gra/src/main.ts`: 13477, 31213-31215, 31285-31293, 44060, 44084-44106, 44137-44157, 44195-44203, 43616-43666, 43546 zgodne | spełnione |
| 2. Odświeżenie w chwili zgodnej z web | `main_hears_of_a_march_when_the_figure_arrives` i `every_order_of_the_window_tells_main_once` zielone: ruch po dojściu, zaznaczenie i założenie miasta od razu | spełnione |
| 3. Zdarzenie nie ginie, limit | `a_march_without_an_arrival_is_told_too`, `the_wait_for_a_glide_has_a_limit`, `a_loop_that_ends_on_the_way_tells_main` zielone. Limit: 1 s + 3 × 0,14 s × liczba heksów. Okno ukryte i widok 2D ocenione z kodu: `tick_frame` nie zależy od widoczności | spełnione, z opisanym ograniczeniem (zawieszony wątek) |
| 4. Jedno odświeżenie na rozkaz, sesje | `a_series_of_marches_tells_main_once_for_each`, `orders_on_the_way_wait_for_the_same_session_only` zielone; `mapStateEvents.ts` (bez zmian) porównuje numer sesji i ponawia odczyt po zdarzeniu w trakcie odczytu; testy frontu zielone | spełnione |
| 5. Inne odświeżenia w trakcie marszu | Sekcja w tabeli: 6 przypadków, 2 zapisane jako RÓŻNICA; diff nie wstrzymuje komend ani końca tury | spełnione |
| 6. Silnik źródłem prawdy | `git diff <baza> HEAD -- src-tauri/frontend-v2`: zmieniony tylko plik testu, kod frontu bez zmian | spełnione |
| 7. Wcześniejsze testy | Atrybuty `#[test]` w gpu3d 192 → 198, testy frontu 461 → 462 (grep na bazie i stanie końcowym); żaden test nie usunięty. Zmienione oczekiwania dotyczą tylko chwili zdarzenia marszu (`arrives`, `later`) | spełnione |
| 8. Test od wejścia okna i bramki | Test używa `WindowInput`, prawdziwego silnika i `tick_frame`; `main.mapState.test.mjs` podaje te same marsze prawdziwemu `main.ts`. Mutacja cofająca poprawkę (marsz zgłaszany od razu): 6 testów czerwonych. Bramki niżej | spełnione |

Nie do zmierzenia: zachowanie natywnego okna (zakaz uruchamiania Tauri) oraz samo podpięcie strażnika w `thread_main` (wymaga okna i karty graficznej; sprawdzone z kodu).

TESTY:
- `cargo test --features gpu3d --lib`: 236 ok, 0 błędów, 6 pominiętych (pomiary i test na żądanie).
- `cargo clippy --all-targets -- -D warnings` z cechą gpu3d i bez niej: 0. `cargo fmt --check`: 0.
- `node --test` (src, tools): 543, w tym 542 ok, 0 błędów, 1 pominięty. `npx tsc --noEmit`: 0. `npm run check`: 0.
- `git diff --check`: czysto.
- `git merge-tree` z `origin/rust-port-wip/claude-d2-bitwa-panele-fc` (4a771d1d52): bez konfliktów. Lokalna gałąź `claude-wip/d2-bitwa-panele` już nie istnieje. Testów na scalonym stanie nie uruchamiałem.

Uwaga bez potrzeby poprawki: Escape w trakcie marszu wysyła zdarzenie razem z dojściem, więc marsz i Escape dają wtedy dwa zdarzenia naraz, po jednym na rozkaz. Tabela to opisuje.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-main-pozycja-fc i integracja orkiestratora; po scaleniu z D2-45 powtórzyć bramki.
DEPLOY/PUSH: NIE WYKONANO
