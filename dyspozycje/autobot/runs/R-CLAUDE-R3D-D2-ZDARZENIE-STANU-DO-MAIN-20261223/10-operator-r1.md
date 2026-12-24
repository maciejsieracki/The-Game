# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223
GOAL: Po każdej zmianie stanu gry wywołanej w oknie 3D minimapa, lista armii i pozostałe zamontowane panele okna main pokazują nowy stan silnika bez działania gracza w main, jak w web.

Po każdym przyjętym rozkazie z okna 3D panele w main odświeżają się same. Sprawdziły to testy; aplikacji natywnej nie uruchamiałem. **Na największej mapie jedno odświeżenie trwa ok. 2,4 s w silniku (uwaga 1), na standardowej ok. 0,12 s.**

## ZMIANY/COMMIT

Commit kodu i tabeli: `c58cd0fb13f939e7ccd4daeb06cc99afface4fad` (raport jest w następnym commicie). Baza `dedd60e834`.

- **Okno 3D** (`runtime.rs`, `mod.rs`, nowy `state_event.rs`): przyjęty rozkaz daje jedno zdarzenie `map3d://state-changed` z `sessionGeneration`. Zdarzenie nie niesie danych gry, main czyta je z silnika.
- **Main** (nowy `controller/mapStateEvents.ts`, podpięcia w `cameraFocusPanels.ts` i `main.ts`): po zdarzeniu jeden odczyt `get_state` i `render_session`. Potem w tych samych elementach zmieniają się minimapa, lista armii, „Załóż miasto”, rywale, panel wybranego heksu i teksty widoku.
- **Wspólny plik testowy** `testdata/state-event.json`: 15 kroków jednej gry. Rust gra je na prawdziwym silniku i wejściu okna, Node podaje te same zdarzenia i stany prawdziwemu `main.ts`.

Zestawienie z web, plik i linia: `tabela-odswiezanie.md`.

## Kryteria

| # | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `tabela-odswiezanie.md` |
| 2 | PRAWDA | Rust `every_order_of_the_window_tells_main_once`, `a_series_of_orders_tells_main_once_each`; każdy test odrzuconego kliknięcia sprawdza też brak zdarzenia. Zaznaczenie i odznaczenie dają zdarzenie, bo web odświeża po nich listę armii |
| 3 | PRAWDA, z różnicą wobec web (uwaga 2) | Node: otwarte ustawienia, lista armii z przewinięciem i fokusem wiersza, wybrany heks, przewinięcie widoku, otwarte surowe dane. Minimapa zachowuje ten sam element; trybów w porcie jeszcze nie ma |
| 4 | PRAWDA | Node: przycisk znika, pojawia się nazwa miasta i „Miasto założone”; próba z obu okien naraz daje jedno miasto |
| 5 | PRAWDA | Node: zdarzenie starej sesji, w trakcie wczytywania, otwierania nowej gry, zakładania miasta i końca tury; seria 5 zdarzeń = 2 odczyty, najwyżej 1 w locie; stara odpowiedź po nowszej jest odrzucana |
| 6 | PRAWDA | Node: komendy main bez dodatkowego odczytu, odświeżenie nic nie wysyła do okna 3D. Rust: przeładowanie po komendzie main nie daje zdarzenia |
| 7 | PRAWDA | dotychczasowe testy D2-43 i D2-28 zielone; nowy: odświeżenie nie zamyka okna wyboru |
| 8 | PRAWDA, z luką | pomiar niżej; rysowania canvasu minimapy nie zmierzyłem |
| 9 | PRAWDA | mutacje i bramki niżej |

## Koszt jednego odświeżenia (kryterium 8)

Maszyna: ten kontener, Intel Xeon 2,30 GHz, 4 rdzenie, równolegle działały inne tematy.

| Mapa | `get_state` | `render_session` z JSON | JSON |
|---|---|---|---|
| Standardowa 168x120, release | 25-34 ms | 88-91 ms | 356 kB |
| Super Huge 672x476, release | 409-534 ms | 1927-1987 ms | 3,1 MB |
| Super Huge 672x476, debug | 778-904 ms | 4277-4494 ms | 3,1 MB |

Main na mapie 672x476, od zdarzenia do przerysowanych paneli: 342-573 ms (18 prób w dwóch przebiegach, jsdom, bez rysowania canvasu i bez czasu silnika).

Powtórzenie: test Rust `perf_refresh_reads_on_the_largest_map` (`--ignored --nocapture`) z `CIV_STATE_EVENT_DUMP=<folder>`, potem z tą samą zmienną `node --test src/main.mapState.test.mjs`.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 169 zielonych, 2 pominięte | 173 zielone, 3 pominięte (nowy pominięty to pomiar) |
| `node --test`, wszystkie `*.test.mjs` | 356 z 356 | 371 zielonych, 1 pominięty (pomiar), 372 razem |
| `tsc --noEmit`, `npm run check` | nie mierzyłem | czyste |
| clippy z `gpu3d` i bez, `--all-targets -D warnings` | nie mierzyłem | czyste |
| `cargo fmt --check`, `git diff --check` | nie mierzyłem | czyste |

- **Mutacje Rust:** 6, wszystkie czerwienią testy.
- **Mutacje frontu:** końcowe 8 na ostatecznym kodzie, wszystkie czerwienią testy. Wcześniejsza seria 23 dała 20 czerwonych i 1 nieważną (błąd składni, powtórzona poprawnie). 2 zielone ujawniły zbędny warunek, który usunąłem, i brak testu dla otwierania nowej gry, który dodałem. Po tej serii uprościłem panel heksu, a całej serii już nie powtarzałem.
- **Próbne scalenie** (`git merge-tree`): bez konfliktów z `claude-wip/d2-bitwa-f` (`fe4514cf1f`) i `claude-wip/d2-wyciek-resize` (`d72480c13d`).
- **Gałąź D2-8 ma na razie tylko dispatch**, dlatego porównałem też niezapisane pliki z jej worktree. Konflikty: `runtime.rs` 2 miejsca, `mod.rs` 1. Dwa z nich to sąsiednie linie importów i modułów. Trzeci, w `handle_cmd`, nie dotyczy tego tematu: gałąź D2-8 nie ma jeszcze D2-43.

## Dla D2-8

Gdy silnik przyjmie `FinishSiegeBattle` z okna, w `runtime.rs` wystarczy `world.to_main.push(MainEvent::state_changed(generation))` z `session_generation` odpowiedzi. Pętla wysyła zdarzenia po `handle_cmd` i po `tick_frame`, więc działa też dla rozkazu danego w trakcie klatki.

## Uwagi

1. **Super Huge jest za wolna na płynną grę.** Silnik potrzebuje ok. 2,4 s po każdym rozkazie, także po samym zaznaczeniu. W tym czasie kliknięcia w panele main czekają w kolejce. `get_state` i `render_session` to zwykłe (nie `async`) komendy Tauri, więc na ten czas może też stanąć interfejs; natywnie NIE_ZMIERZONO. Koszt leży w silniku i `lib.rs`, poza allowlistą. Proponuję osobny temat: lżejszy odczyt samej ramki bez mapy i komendy poza głównym wątkiem.
2. **Lista armii zostaje otwarta po kliknięciu w mapę**, bo tak każe kryterium 3. W web każdy klik w mapę ją zamyka (`main.ts:32478`, `:7269`). Jeśli ma być dokładnie jak w web, trzeba zmienić kryterium.
3. **Main pokazuje nowe pole jednostki od razu po rozkazie**, a figurka w oknie 3D jeszcze idzie. W web minimapa zmienia się po dojściu.
4. „Odwołanie marszu” w oknie 3D to odznaczenie jednostki, które kasuje jej plan. Osobnego przycisku „Zatrzymaj” port nie ma.
5. Rust i Node łączy wspólny plik, nie jeden proces. Samego `emit_to` w `mod.rs` nie obejmuje żaden test.
6. Bramki stały ok. 30 minut, bo zawieszony test D2-8 (`siege_tests`) trzymał wspólną blokadę cargo. Zgłosiłem to orkiestratorowi, procesu nie ruszałem.
7. Dispatch wskazuje `gra/src/ui/minimap.ts`. W pinie są `map/minimap.ts` i `ui/minimapHud.ts`.

BLOKADY: brak. Bez źródła zostają panele niezamontowane w main (pasek zasobów, pasek tury, pasek armii, listy miast i dyplomacji, wydarzenia), ramka kamery na minimapie (D2-14) i koniec bitwy (D2-8).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
