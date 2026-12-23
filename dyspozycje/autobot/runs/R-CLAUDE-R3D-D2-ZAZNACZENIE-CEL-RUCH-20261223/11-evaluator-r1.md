# Evaluator, runda 1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZAZNACZENIE-CEL-RUCH-20261223
GOAL: Podczas i po ruchu jednostki gracza okno 3D pokazuje zaznaczenie, zasięg i trasę dokładnie tak jak web.

## Wynik

Główna poprawka działa i jest dobrze pokryta testami. FAIL wynika z jednej małej różnicy względem weba, którą da się naprawić w allowliście, a która została tylko opisana (kryterium 2 wymaga poprawki i testu).

## Ustalenia

1. `src-tauri/src/gpu3d/scene.rs:574-580` (`refresh`) i `runtime.rs:544-561` (`hover_at`): po „Zatrzymaj” ruch myszy w obrębie tego samego heksu rysuje trasę do tego heksu. Web czyści trasę, ale `hoverKey` zostaje (`main.ts:31071-31073`), więc `if (k === hoverKey) return` (`main.ts:32318`) nie rysuje nic do wejścia na inny heks.
   Potwierdzone własnym testem: marsz wieloturowy, koniec animacji, kursor na celu, `CancelPlannedMarch`, `MouseMove` o 1 piksel: trasa jest narysowana.
   Oczekiwane: po anulowaniu planu bez zmiany zaznaczenia i heksu jednostki zapamiętać heks kursora jako już obsłużony; trasa wraca dopiero po wejściu na inny heks. Po rozkazie, ruchu i zmianie zaznaczenia zostaje obecne pełne czyszczenie (tam web ustawia `hoverKey = null`). Do tego test przez pętlę okna i `CancelPlannedMarch`.
2. `tabela-zaznaczenie-ruch.md`, „Drobne różnice bez wpływu albo bez źródła”, drugi punkt: ta różnica ma widoczny skutek i źródło w porcie. Oczekiwane: po poprawce przenieść ją do wiersza 9 z linią portu.

## Kryteria końca

| # | Kryterium | Ocena |
|---|---|---|
| 1 | Tabela | PRAWDA; sprawdzone wyrywkowo linie web i portu się zgadzają, ustalenie 2 dotyczy klasyfikacji |
| 2 | Każda różnica możliwa do naprawy w allowliście poprawiona i pokryta testem | FAŁSZ, ustalenie 1 |
| 3 | Testy czerwienieją po cofnięciu | PRAWDA, 8 z 8 mutacji |
| 4 | Dźwięk | PRAWDA, „nie dotyczy”; wyszukiwanie w `src-tauri` nie znalazło odtwarzania |
| 5 | Sytuacje bez źródła wypisane, bez kodu | PRAWDA; w `EngineCommand` nie ma komend Pomiń, Ufortyfikuj, scalania, OBLEGAJ ani Odwrót; D2-24 i D2-25 nietknięte |
| 6 | Bramki | PRAWDA |

ZMIANY/COMMIT: brak zmian w kodzie. Oceniany `a9d03348258b3c1b151ad528a11d8a8d8ebd3412`. Diff względem `15998fa0c`: `runtime.rs`, `scene.rs` i 3 pliki w katalogu runu, w całości w allowliście. `object_batches_with_units` bez zmian.

## TESTY

Własny świeży worktree, już usunięty:

- `cargo test --features gpu3d --lib`: 101 zaliczonych, 0 błędów, 1 pominięty (zgodnie z raportem Operatora). Stanu przed (98) nie mierzyłem ponownie.
- `clippy --features gpu3d --lib --tests -D warnings`: czysto z wyjątkiem `incompatible_msrv`; bez wyjątku tylko znany błąd `engine/bridge.rs:34`.
- `cargo fmt --check` i `git diff --check`: czysto.
- Mutacje, liczba czerwonych testów z 3 nowych: brak startu flagi 2, brak końca flagi 2, brak czyszczenia kursora 2, kursor w trakcie ruchu 1, numery tur 1, zasięg 1, trasa 1, plan pominięty w kluczu 1. Liczby jak u Operatora.
- Własne testy dodatkowe: ustalenie 1 czerwony; rozkaz bez punktów ruchu (wiersz 7 tabeli) zielony: brak animacji, pierścień na jednostce, trasa planu widoczna, zasięg pusty.

NIE_ZMIERZONO: natywne okno i obraz z GPU (zakaz w dispatchu). Wiersze 13-17 tabeli tylko z porównania kodu.

BLOKADY: brak
UWAGI: kandydaci silnikowi Operatora (odznaczenie po szturmie, powód zatrzymania marszu) są zasadni i poza allowlistą. Skutek ustalenia 1 jest mały: znika po przejściu kursora na inny heks.
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2), potem Evaluator i Final Control
DEPLOY/PUSH: NIE WYKONANO
