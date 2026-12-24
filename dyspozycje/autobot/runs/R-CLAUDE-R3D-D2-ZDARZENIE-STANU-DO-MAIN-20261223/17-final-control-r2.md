# FINAL CONTROL r2

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223
GOAL: po każdej zmianie stanu gry wywołanej w oknie 3D minimapa, lista armii i pozostałe zamontowane panele okna main pokazują nowy stan silnika bez działania gracza w main, jak w web.

Trzy zarzuty są zasadne i już naprawione w ocenianym stanie. Wszystkie 9 kryteriów zmierzyłem ponownie i są spełnione. Nie ma nic do poprawy przed integracją.

## ZMIANY/COMMIT

- Oceniany stan: `d88cc5014cf084dbc2bbd8e4565902000835dc45`. Merge-base z bazą to dokładnie `dedd60e83496dab5e4ffc82672e987c48191c7fe`.
- Zakres: 14 plików, wszystkie na allowliście. `lib.rs`, `ui/**`, `scene.rs`, silnik, renderer i `gra/` bez zmian.
- Od raportu Operatora r2 (`5dbeb3d095`) zmieniły się tylko 4 wiersze tabeli i doszedł raport Obrony.
- Final Control nie zmieniał kodu i nie commitował.

## Zarzuty

| Nr | Orzeczenie | Pomiar |
|---|---|---|
| 1 | NAPRAW, wykonane w `3d3748e4b3` | web 7264: `if (!keepListOpen) hideArmyListHud();`, 7269: `}`. Tabela :20 i :49 podaje 7264 |
| 2 | NAPRAW, wykonane w `3d3748e4b3` | web 8241: `const lead = group[0]!;`, 8242: `const inGarnizon = …`. Tabela :50 podaje 8241 |
| 3 | NAPRAW, wykonane w `3d3748e4b3` | web 31249: `showHintMessage('Cel niewidoczny (mgła).', 3500);`, 31251: `}`. Tabela :24 podaje „31249, 31271” |

`grep -nE '7269|8242|31251'` w tabeli nie daje trafień. Dalszych poprawek nie trzeba.

## Kryteria końca

Pomiary w świeżym worktree na `d88cc5014`. „Test Node” to `src/main.mapState.test.mjs`, „test Rust” to `gpu3d::map_click::tests`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela web → port → stan | `git show 07d2fbd72:<plik>` i `sed`/`awk` na podanych liniach: sprawdzone 17 numerów z web `main.ts`, 13 z `hud.ts` i 16 z portu. Wskazują opisane miejsca. Każdy BRAK ŹRÓDŁA mówi, czego brakuje; dział lub temat jest podany tam, gdzie istnieje | spełnione |
| 2. Jedno zdarzenie na przyjętą komendę, z generacją sesji; odrzucenie, najechanie i kamera bez zdarzenia | `cargo test --features gpu3d --lib`: `every_order_of_the_window_tells_main_once`, `a_series_of_orders_tells_main_once_each`, `escape_before_the_reload_names_the_game_it_has_changed` ok. Fixture gra założenie miasta, marsz, marsz na kolejne tury, odwołanie przez Escape, zaznaczenie i odznaczenie (po 1 zdarzeniu) oraz klik odrzucony, najechanie, kółko, klawisz kamery i przeciągnięcie (0). Zaznaczenie i odznaczenie rozstrzygnięte w tabeli | spełnione |
| 3. Odświeżenie z silnika bez utraty stanu gracza | Test Node: każde zdarzenie to `get_state` i `render_session`; zostają te same elementy listy i minimapy, otwarte ustawienia, zaznaczony heks, przewinięcie, fokus wiersza i znacznik zaznaczonej armii. Minimapa w main nie ma dziś przycisków trybu (`createMinimapHud` w `cameraFocusPanels.ts:359` ich nie dostaje), a jej element nie jest przebudowywany | spełnione |
| 4. Założenie miasta z okna 3D | Test Node „the first city founded in the 3D window”: przycisk znika, jest „Miasto założone”; przy kliknięciu w obu oknach naraz jest jedno miasto | spełnione |
| 5. Stara sesja, wczytywanie, koniec tury, seria | Testy Node: seria 5 rozkazów daje 2 odczyty, najwyżej 1 w locie, i wygrywa ostatni stan; stara odpowiedź po nowej turze jest odrzucona; rozkaz w trakcie końca tury, zakładania, wczytywania i otwierania nowej gry nie ginie; zdarzenie starej sesji daje 0 odczytów | spełnione |
| 6. Komendy z main jak dotąd, bez podwójnego odczytu i pętli | Test Node: założenie z main to `found_first_city`, `render_session`; zaznaczenie z listy to samo `select_unit`; koniec tury czyta raz; zdarzenie nie wysyła nic do okna 3D (`inputs` = []). Test Rust: komendy main dają 0 zdarzeń okna | spełnione |
| 7. Okno „miasto czy jednostka” i klawisze D2-28 | Test Rust: `city_pick_*`, `open_city_pick_keeps_the_mouse_off_the_map`, `only_a_lost_question_frees_the_map` i `window_keys::*` ok. Test Node: pytanie zostaje otwarte po odświeżeniu, klawisz 2 wybiera jednostkę, Escape trafia do okna 3D raz | spełnione |
| 8. Koszt na największej mapie, z nazwą maszyny | `perf_refresh_reads_on_the_largest_map -- --ignored --nocapture`, potem test Node z `CIV_STATE_EVENT_DUMP`. Maszyna: `vm`, Intel Xeon 2.30 GHz, 4 rdzenie. Super Huge 672x476: `get_state` 844–1209 ms, `render_session` 4733–4905 ms, od zdarzenia do przerysowanych paneli 374–743 ms (jsdom, bez rysowania canvas). Standardowy: 61–71 ms i 253–261 ms | spełnione |
| 9. Testy od prawdziwego wejścia okna, wspólny fixture, czerwone po cofnięciu, bramki zielone | Fixture `testdata/state-event.json` gra test Rust na prawdziwym silniku i czyta test Node z prawdziwym `main.ts`. Mutacje i bramki niżej | spełnione |

Nie zmierzono: działania w natywnej aplikacji i czasu w kompilacji release. Dispatch zabrania uruchamiania aplikacji (NIE_ZMIERZONO), a czasy z kryterium 8 pochodzą z profilu testowego.

## TESTY

- `cargo test --features gpu3d --lib`: 173 passed, 0 failed, 3 ignored.
- `cargo clippy --features gpu3d` i `cargo clippy`: kod wyjścia 0, 0 ostrzeżeń. `cargo fmt --check`: 0.
- `node --test $(find src tools -name '*.test.mjs')`: 372 testy, 371 pass, 0 fail, 1 skip (pomiar na żądanie; uruchomiony osobno, 16/16 pass).
- `npx tsc --noEmit`: 0. `npm run check`: 0. `git diff --check` względem bazy: czysto.
- Mutacje Rust, każda cofnięta z kopii: bez zdarzenia po kliknięciu 2 testy czerwone, bez zdarzenia po Escape 3 testy czerwone.
- Mutacje frontu, każda cofnięta z kopii, wszystkie czerwone: brak odczytu po zdarzeniu (10 testów), brak łączenia odczytów (1), brak odczytu po nowym widoku (4), brak filtra sesji (1), brak strażnika widoku (1), brak przywrócenia przewinięcia (1), brak odświeżenia heksa (1), brak wymiany panelu miasta (2).
- Usunięcie samej gałęzi `else cityPanel?.remove()` w `main.ts` nie czerwieni testów. Dotyczy to przypadku, gdy po założeniu nie ma panelu z nazwą miasta. Kryterium 4 pokrywa gałąź z wymianą panelu, więc to nie jest wada.

## Uwagi, bez poprawki w tym temacie

1. Próbne scalenie (`git merge-tree --write-tree`): z `claude-wip/d2-wyciek-resize` (`0983901dca`) czysto; z `claude-wip/d2-bitwa-f` (`beac8ed583`) konflikt w `gpu3d/mod.rs` i `gpu3d/runtime.rs`. Rozwiązuje go ten temat, który wchodzi na wip drugi.
2. Na mapie Super Huge samo odczytanie stanu trwa w kompilacji testowej około 5,6 s. Większość to `render_session`, używane przez main już przed tematem. Czas w wersji release warto zmierzyć przy najbliższym uruchomieniu aplikacji.
3. Szukając w diffie, wyświetliłem fragment raportu Obrony r2 (`16-obrona-r2.md`). Orzeczenia opieram wyłącznie na własnych pomiarach powyżej.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: push na `rust-port-wip/claude-d2-zdarzenie-stanu-fc` i integracja przez orkiestratora, po D2-5 i D2-43
DEPLOY/PUSH: NIE WYKONANO
