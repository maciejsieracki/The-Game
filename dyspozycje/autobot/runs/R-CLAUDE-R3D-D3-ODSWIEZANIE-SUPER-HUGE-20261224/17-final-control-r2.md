# FINAL CONTROL r2: R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224
GOAL: Jedno odświeżenie widoku na największej mapie jest wielokrotnie szybsze i nie zatrzymuje wątku głównego powłoki, a front dostaje dokładnie te same dane co przed zmianą; w rundzie 2 to samo na drzewie scalonym ze wspólną gałęzią D3.
ZMIANY/COMMIT: oceniony stan ce1957d0cbb65ddab97e4744385d36ae1f0c139a; Final Control nie zmienia kodu i nie commituje.

## Zarzuty
Brak zarzutów i brak odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: nie dotyczy).

## Baza i zakres
- merge-base z wip: aeb0006e2. Commity 3985e1714, c7d29efd3 i aeb0006e2 są przodkami ocenianego stanu.
- PRZED zbudowałem niezależnie: `git merge-tree --write-tree 23969a049 aeb0006e2` (wspólna gałąź D3 r3 + wip, bez tego tematu; drzewo b6ad30743, konflikt tylko w tests/suites, rozwiązany generatorem).
- `git diff --stat b6ad30743 ce1957d0c` daje poza raportami: render_frame.rs, roads.rs, tests/odswiezanie_{drogi,ramka}.rs, tests/suites/*, src-tauri/src/lib.rs, odswiezanie_tests.rs, odswiezanie_pomiar_tests.rs. Wszystko w allowliście. Bez zmian względem PRZED: bridge.rs, view-model, renderer, gpu3d, render_payload.rs, frontend-v2, gra/, WERSJE.md, playbook.
- Stopki commitów tematu bez nazwy modelu.

## Tabela kryteriów: runda 2
| Kryterium | Pomiar | Wynik |
|---|---|---|
| r2-1. Zmiany obu stron zachowane, bez znaczników | Niezależne scalenie b6ad30743 różni się od HEAD tylko plikami tematu, więc nic z drugiej strony nie zginęło. `git grep` znaczników w .rs/.ts/.mjs/.js/.cjs/.toml: 0. `generate.py`: „zapisano 0 plik(ów)”. `git diff --check`: 0. Ponad 60 plików zmienionych po obu stronach wypisane przez `comm` dla 5 scaleń | spełnione |
| r2-2. Odpowiedzi bajt w bajt | sha256 odpowiedzi get_state, render_session (pełna i kompaktowa) i ramek trybów (budowa z 6 kluczami, cud, zakładanie miasta, wybrana jednostka). 168x120: 4 światy x 7 stanów (start, gra, późna, trwająca wycinka) x mgła/bez mgły, razem 768 plików, 3 powtórzenia. 672x476: start, gra, wycinka: 108; późna: 24. Różnic: 0 z 900 | spełnione |
| r2-3. 672x476 co najmniej 3 razy szybciej; 168x120 żaden stan nie wolniejszy o ponad 5 % | release, na zmianę PRZED/PO, 3 pary, mediany. Start: 1628,1 → 66,1 ms (24,6x), bez mgły 1961,3 → 69,2 (28,4x). Gra: 1622,3 → 75,8 (21,4x), bez mgły 1866,7 → 70,5 (26,5x). Pierwsza odpowiedź sesji: 6,8x do 10,1x. 168x120, 56 stanów: render_session 4,1x do 26,4x szybciej, get_state co najmniej 2x szybciej; żaden stan nie jest wolniejszy | spełnione |
| r2-4. Mutacje czerwienią testy | 16 mutacji w osobnym worktree na ce1957d0c, wszystkie czerwone. Podwójna ramka: `a_refresh_composes_one_frame_and_no_map`. Podwójna mapa: ten sam test. Zgubiona droga: `result_and_order_match_the_old_version_on_random_data`, `map_and_frame_equal_the_general_rules_on_four_world_types`. Rozkazy poza wątkiem: `orders_keep_their_order_off_the_sending_thread` | spełnione |
| r2-5. payload_limit 13/13 bez zmiany limitu; gpu3d zielone | `cargo test --lib payload_limit -- --ignored`: 13/0. `cargo test --lib --features gpu3d`: 378/0 (26 ignorowanych). Pliki render_payload*.rs bez różnic względem PRZED | spełnione |
| r2-6. KOD-EN | `check-new-code-en.mjs --mode error …`: 0 trafień, 2 ostrzeżenia (istniejące nazwy typów `RuchJednostka`, `ruch_jednostki_from_state`), exit 0. Linie pisane ręcznie w scaleniach narzędzie pomija; w różnicy względem b6ad30743 polskie znaki są tylko w README z generatora | spełnione |

## Tabela kryteriów: 00-dispatch, które obowiązują dalej (2, 3, 4, 6, 7, 8) oraz 1 i 5
| Kryterium | Pomiar | Wynik |
|---|---|---|
| 1. Tabele kroków PRZED/PO | Ten sam test pomiarowy uruchomiony po obu stronach, wszystkie kroki mają pary | spełnione |
| 2. render_session 672x476 co najmniej 3x | Jak r2-3: co najmniej 21,4x | spełnione |
| 3. Na 168x120 żaden KROK nie wolniejszy o ponad 5 % | Kroki get_state i render_session w sumie: 0 z 56 stanów wolniejszych. Krok cząstkowy `get_state: engine` ma medianę wyższą o 5 do 10 % w 8 z 56 stanów (najwyżej o 0,14 ms), bo doszło w nim zwalnianie pól niewysyłanych; sąsiedni krok `get_state: JSON` jest krótszy o co najmniej 18 ms. Osobno mierzone klony i zwalnianie mapy i ramki: wahania do 0,16 ms, a `RENDER_SESSION total` jest krótszy | literalnie niespełnione dla kroku `get_state: engine`; kryterium r2-3 (per stan) spełnione. Bez poprawki, patrz uwaga 1 |
| 4. Bajty na zestawie stanów | Jak r2-2 | spełnione |
| 5. collect_road_keys liniowe, ten sam wynik i kolejność | Test ze starą wersją na losowych danych i `cost_is_not_quadratic` zielone w suite_g01 (530/0); mutacje M7 i M8 czerwone | spełnione |
| 6. Silnik poza wątkiem głównym, kolejność, brak zakleszczenia | Odczyt lib.rs: `engine_command` i `render_session` idą jednym wątkiem w kolejności przyjęcia; kolejność blokad: pamięć mapy, potem silnik; `after_main_thread` czeka bez blokady silnika; `siege_answer` tylko wkłada do skrzynki, `notify_state_changed` tylko wysyła komunikat. Testy współbieżności zielone. `node tests/bridge_contract.cjs`: PASS razem z próbą powłoki na atrapie Tauri | spełnione |
| 7. Próg na zliczaniu pracy | `a_refresh_composes_one_frame_and_no_map` liczy składania: (1,1) pierwsza odpowiedź, (0,1) odświeżenie | spełnione |
| 8. Mutacje | Jak r2-4 | spełnione |

Dopisek r2 (wznowienie 2): dołączenie wspólnej gałęzi i generator: spełnione (jak r2-1). `handle_with_progress` z wątku silnika: test `map_generation_progress_goes_before_the_answer_on_the_engine_thread` zielony, mutacja M15 czerwona.

Kryteria niezmierzone: zachowanie w działającej natywnej aplikacji z oknem 3D (uruchamianie jest zakazane w tym zadaniu). Kolejność i brak zakleszczenia sprawdzone odczytem kodu, testami i atrapą.

TESTY:
- src-tauri: --lib 99/0 (15 ignorowanych), gpu3d 378/0, payload_limit 13/0; clippy z gpu3d i bez: 0 ostrzeżeń; fmt czysty; `cargo +1.88.0 check --locked` zielony.
- engine: wszystkie binarki zielone, razem 5904/0. Pierwszy przebieg całości zatrzymał limit czasu narzędzia w trakcie suite_g04 (do tego miejsca 2289/0); suite_g04 do suite_g12, suite_guard, terrain_movement_fix, view_overlays_siege_wonder_save i doctesty uruchomiłem osobno. Clippy, fmt, MSRV zielone.
- view-model 162/0; client 329/0; renderer 854/0 (2 ignorowane).
- frontend-v2: npm ci, tsc --noEmit 0, npm run check 0, node --test 813/0 (5 pominiętych), typecheck:harness i harness:i18n zielone, testy ścieżek CI i generatorów 21/0.
- `bramki-przed-push.mjs`: uruchomiony tylko z --plan. Bramki planu puszczone osobno, poza frontend-v2-newgame-rust-path, harness:i18n:mutate, testami skryptu i18n i engine-inputs-clippy: NIE URUCHOMIONO.
- Obciążenie maszyny przy pomiarach 6 do 14 na 4 rdzeniach (praca innych tematów), dlatego przebiegi na zmianę. Czasy PRZED dla późnej gry na 672x476 zmierzone równolegle z bramkami, użyte tylko do porównania bajtów.

## Uwagi (bez poprawki w tym temacie przed integracją)
1. Kryterium 3 z 00 w brzmieniu „żaden krok” nie jest spełnione dosłownie dla `get_state: engine` (do 0,14 ms). To przeniesienie kosztu między krokami; całe get_state jest co najmniej 2x szybsze.
2. Wip poszedł dalej: merge-tree z ee417dff0 daje konflikt w rust-port/engine/src/domain/mod.rs i tests/suites (README, g01-g04, g12). Temat nie zmienia mod.rs, konflikt pochodzi ze wspólnej gałęzi. Do rozwiązania przy integracji (suites generatorem) i po nim powtórka bramek, w tym czterech nieuruchomionych.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja przez orkiestratora na świeżym wip, z uwagą 2.
DEPLOY/PUSH: NIE WYKONANO
