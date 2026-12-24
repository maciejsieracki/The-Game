# FINAL CONTROL r1

STATUS: PASS-WITH-NOTES (jedna poprawka w tabeli przed integracją)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223
GOAL: po każdej zmianie stanu gry wywołanej w oknie 3D minimapa, lista armii i pozostałe zamontowane panele okna main pokazują nowy stan silnika bez działania gracza w main, jak w web.
ZMIANY/COMMIT: ocenione 274fbb1a49f7cfaa169ebbd8234aa0d1a48d93c9; FC nic nie zmienia i nie commituje. Merge-base z bazą = dedd60e83496dab5e4ffc82672e987c48191c7fe. 12 plików, wszystkie w allowliście (jeden nowy plik Rust: state_event.rs); lib.rs, ui/**, gra/, engine i renderer bez zmian.

## Werdykt

Kod działa: jeden rozkaz okna 3D daje jedno zdarzenie, a main odświeża panele w miejscu. Wszystkie bramki są zielone. Do poprawy jest jedno zdanie w `tabela-odswiezanie.md`.

## Zarzuty

Brak zarzutów, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Ustalenie własne FC

1. NAPRAW: `tabela-odswiezanie.md`, sekcja „Zdarzenia”, wiersz „przycisk Zatrzymaj”. Tabela podaje „komendy silnika i panelu nie ma” i jako brak wymienia komendę silnika. To nieprawda: komenda istnieje, `EngineCommand::CancelPlannedMarch { unit_id, force }` (`rust-port/engine/src/bridge.rs:75`), a front ma jej typ (`frontend-v2/src/controller/bridgeTypes.ts:67`). Web `stopPlannedMarchForSelected` woła `clearPlannedMarch(selectedId, true)`, czyli dokładnie tę komendę z `force: true`. Brakuje tylko panelu armii w main z przyciskiem. Błędny wpis mógłby uruchomić zbędny temat w silniku. Kod bez zmian.

## Kryteria końca

| Kryterium | Pomiar | Wynik |
|---|---|---|
| 1. Tabela web → port → ZROBIONE / BRAK ŹRÓDŁA | plik istnieje; wyrywkowo sprawdzone wiersze web przez `git show 07d2fbd72` (main.ts 7090, 7263, 13475, 16504-16520, 18835, 31293, 32110, 32478, 44113+; hud.ts 1962, 2062-2070) i wskazania portu: zgodne; `grep CancelPlannedMarch`: jeden fałszywy powód braku | niespełnione w jednym wierszu (ustalenie 1), reszta spełniona |
| 2. Jedno zdarzenie z generacją na rozkaz; odrzucony rozkaz, najechanie i kamera żadnego | `every_order_of_the_window_tells_main_once`, `a_series_of_orders_tells_main_once_each`, `escape_before_the_reload_...`: ok. Mutacje runtime.rs: bez zdarzenia po kliku 2 testy czerwone, zdarzenie zawsze 9 czerwonych, bez zdarzenia po Escape 3 czerwone. Zaznaczenie i odznaczenie: rozstrzygnięte w tabeli | spełnione |
| 3. Minimapa i lista z silnika, stan gracza zostaje | testy Node „the game of the fixture”, „the player loses nothing”, „the selection of the 3D window”: ok. Mutacje: bez `showFrame` 9 czerwonych, bez przywrócenia przewinięcia 1 czerwony. Tryb minimapy: w porcie `minimapHud.ts` nie ma trybów, element minimapy zostaje ten sam | spełnione |
| 4. Założenie miasta z okna 3D | test „the first city founded in the 3D window”: przycisk znika, drugie założenie niemożliwe. Mutacja (bez odrysowania widoku) czerwona | spełnione |
| 5. Stara sesja, wczytywanie, koniec tury, seria | testy: seria (odczyty 2, w locie najwyżej 1), odpowiedź w odwrotnej kolejności, rozkaz w trakcie końca tury, zakładania, wczytywania i nowej gry: ok. Mutacje: bez `late` 4 czerwone, bez `reading` 1, bez porównania generacji 1 | spełnione |
| 6. Komendy z main bez podwójnego odświeżenia i pętli | testy „commands of main are not read again”, „founding with the button of main reads once”; w fixture kroki `main` mają puste `events`; `rust.inputs` puste | spełnione |
| 7. Wybór „miasto czy jednostka” i klawisze D2-28 | test „the choice stays open during a refresh”, Rust `only_a_lost_question_frees_the_map`, cały dotychczasowy zestaw testów | spełnione |
| 8. Koszt na największej mapie, z nazwą maszyny | `perf_refresh_reads_on_the_largest_map` i test pomiaru w Node; Super Huge 672x476, maszyna `vm`, Intel Xeon 2.30 GHz, 4 rdzenie. Profil dev bez optymalizacji: get_state 788-945 ms, render_session 4587-4661 ms, 3,13 MB. Standardowa: 55-69 ms i 235-244 ms. Zdarzenie → przerysowane panele: 292-485 ms (jsdom, bez rysowania canvas) | spełnione |
| 9. Testy od wejścia okna do zdarzenia i od zdarzenia do paneli, wspólny fixture, czerwone po cofnięciu, bramki zielone | `testdata/state-event.json` czytają obie strony; bez reakcji na zdarzenie 10 testów Node czerwonych, mutacje Rust jak wyżej; bramki niżej | spełnione |

Nie do zmierzenia: natywne okno Tauri (dispatch zabrania uruchamiania), w tym rzeczywiste `emit_to` i wygląd. NIE_ZMIERZONO. Kosztu w profilu release nie mierzyłem.

TESTY (świeży worktree na 274fbb1a4):
- `cargo test --features gpu3d --lib`: 173 passed, 0 failed, 3 ignored
- clippy `--all-targets -- -D warnings` z gpu3d i bez: 0 ostrzeżeń; `cargo fmt --check`: 0
- `node --test` (wszystkie pliki): 371 pass, 0 fail, 1 skipped (pomiar na żądanie, uruchomiony osobno: 16/16)
- `tsc --noEmit`: 0; `npm run check`: 0; `git diff --check`: 0

## Uwagi dla integracji (bez poprawki w tym temacie)

- `git merge-tree` z claude-wip/d2-bitwa-f (5c42b5415): konflikt w `gpu3d/mod.rs` i `gpu3d/runtime.rs`; do rozwiązania przy scalaniu D2-8. Z claude-wip/d2-wyciek-resize (0983901dc): bez konfliktu.
- Otwarta lista armii zostaje otwarta po kliknięciu w mapę, inaczej niż w web. Wymaga tego kryterium 3, tabela to zapisuje.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: poprawka jednego wiersza tabeli, potem Final Control samej poprawki i integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
