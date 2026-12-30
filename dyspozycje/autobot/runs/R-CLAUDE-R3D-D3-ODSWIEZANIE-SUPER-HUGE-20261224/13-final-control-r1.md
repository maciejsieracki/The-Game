# FINAL CONTROL r1: R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224
GOAL: jedno odświeżenie widoku na największej mapie wielokrotnie szybsze, bez zatrzymywania wątku głównego powłoki, z tymi samymi danymi dla frontu.
ZMIANY/COMMIT: oceniony stan e7088cc50e8da6d6aac9cc7a7384baeec9128d93 (kod 4a9abcb89); Final Control nie zmienia kodu i nie commituje.

## Zakres
- merge-base z dispatchem = af2b2fdca (baza e94f98f97 + dispatch).
- 21 plików, wszystkie z allowlisty: roads.rs, render_frame.rs, dwa nowe testy odswiezanie_*, tests/suites (wynik generatora, `generate.py --check` = 0), src-tauri/src/lib.rs, dwa nowe pliki testów w src-tauri/src, raport w runDir. Bez zmian w bridge.rs, view-model, frontend-v2, gpu3d, renderer, gra/, WERSJE.md.
- Zarzuty: brak, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca
Pomiar własny w release: PRZED (af2b2fdca) i PO (e7088cc50) zbudowane od nowa i uruchamiane na zmianę na tej samej maszynie (4 rdzenie; load 6-8 w pomiarach huge start i gra oraz PRZED huge pozna, 2-3 w PO huge pozna i std). Stany wejściowe (zapisy gry) wzięte z katalogu odsw-stany.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabele „NAJPIERW", ten sam pomiar PO, na zmianę, mediany | `odswiezanie_pomiar --ignored` obu wersji: huge start 3 pary, gra 2 pary, pozna 1 para, std 3 pary. Tabela kroków niżej. Składanie na odświeżenie PO: 0 map, 1 ramka. Web: `refreshFog`, gra/src/main.ts:13475 @ 07d2fbd72. | spełnione pomiarem własnym; obecności tabel w raporcie Operatora nie sprawdzano (patrz „Niemierzalne") |
| 2. render_session 672x476 co najmniej 3x szybciej | mediany: start 1840 → 91 ms (20x); po 20 turach 2025 → 89 ms (23x); późna gra z zabudową 51 243 → 381 ms (134x); późna gra bez mgły 50 205 → 265 ms (190x) | spełnione |
| 3. 168x120: żaden krok nie wolniejszy o ponad 5 % | render_session x5,3 do x25, get_state x2,1 do x37 szybciej we wszystkich 12 stanach (16 pomiarów z „bez mgły"); mapa i ramka szybsze w każdym stanie, koder i JSON render_session najwyżej 3 % wolniejsze. Izolowane klony i zwolnienia DTO różnią się o dziesiętne części ms (uwaga 1). | spełnione, z uwagą 1 |
| 4. Odpowiedzi bajt w bajt | `cmp` 60 par plików (get_state, render_session format 2 i pełny; cztery typy świata std + huge; start, gra, późna gra z drogami, ulepszeniami i miastami, z mgłą i bez): 60 równych | spełnione |
| 5. collect_road_keys | HashMap + sortowanie kluczy-indeksów. Test ze starą wersją na 400 losowych zestawach (powtórzenia, indeksy JS, wartości brzegowe) i test czasu względem starej wersji: zielone; p6_m15_roads 8/8 | spełnione |
| 6. Wątek główny, kolejność, zakleszczenia, test współbieżności | `engine_command` i `render_session` idą przez jeden wątek FIFO. Test 40 rozkazów z trzecim wątkiem na tym samym silniku zielony; analiza blokad niżej | spełnione; podłączenie do prawdziwej pętli zdarzeń sprawdzone tylko w źródle (uwaga 2) |
| 7. Próg na liczbie pracy | `a_refresh_composes_one_frame_and_no_map`: (1,1) pierwsza odpowiedź, (0,1) odświeżenie | spełnione |
| 8. Mutacje | 15 z 15 czerwonych, w tym podwójna ramka, podwójna mapa, zgubiona droga (klucze i maska), rozkazy we własnych wątkach i zamienione parami | spełnione |

Kroki na 672x476, start, mediany PRZED → PO w ms: get_state silnik 4,9 → 5,2 (kod bez zmian); get_state JSON 372 → 0,26; GET_STATE razem 376 → 5,6; mapa 416 → 153; ramka 400 → 66; koder 11,4 → 12,4 (kod bez zmian); JSON render_session 1,8 → 1,6; RENDER_SESSION razem 1840 → 91. Pierwsza odpowiedź w sesji (z mapą) PO: 227 ms.

### Niemierzalne
- Kolejność „zdarzenie przed odpowiedzią" i brak zakleszczenia na żywym Tauri z oknem 3D: natywnej aplikacji nie wolno uruchomić, a atrapy środowiska Tauri nie ma w testach.
- Obecność tabel w raporcie Operatora (część kryterium 1): Final Control nie czyta katalogu raportów.

### Kolejność blokad (sprawdzona w kodzie)
- Kolejność: pamięć mapy (MapCache), potem silnik; nikt nie bierze MapCache, trzymając silnik. Silnik jest zwalniany przed kodowaniem ramki.
- `siege_answer` działa pod blokadą silnika jak dotąd i tylko odkłada odpowiedź do skrzynki; `notify_state_changed` tylko wysyła polecenie do pętli 3D.
- `after_main_thread` czeka na wątek główny już bez blokady silnika. `emit` i `run_on_main_thread` z wątku silnika trafiają do tej samej kolejki (`send_user_message` w tauri-runtime-wry), więc zdarzenie wyprzedza odpowiedź.

## TESTY
- src-tauri: fmt 0; `test --lib` 65/0; `check --lib --features gpu3d` 0; clippy `-D warnings` bez cechy i z gpu3d 0; `+1.88.0 check --locked` 0.
- src-tauri `payload_limit -- --ignored`: 12 zielonych, 1 czerwony (`continents_dense_wizard_seed_99`, 518 220 B > 500 000 B).
- src-tauri `--features gpu3d`: 277 zielonych, 5 czerwonych (own_city_opens_its_panel…, a_march_under_the_city_panel…, hover_textures_are_kept…, window_draws_each_map_overlay…, window_labels_plates…).
- Te same 6 testów uruchomione na bazie af2b2fdca: 6 czerwonych, z tymi samymi porównanymi wartościami (518 220 B, 4 zamiast 5, „worker:126,62", brak nakładki). Nie pochodzą z tego tematu.
- engine: fmt 0; `--lib` 266/0; suite_guard, bridge_contract, p4_364_render_frame, r3d_podswietlenie_budowy, suite_g01: 725/0; r3d_sejw_stan_3d 42/0; p4_1b 12/0; p4_1c 5/0; p4_364_dto_bridge 5/0; p4_364_bridge_layers 47/0; clippy 0; MSRV 0.
- client: `cargo test` 329/0. `git diff --check`: 0.
- `tools/bramki-przed-push.mjs` nie uruchomiono; bramki z dispatchu wykonano osobno.

## Uwagi (bez poprawki przed integracją)
1. Izolowany krok „klon ramki" jest PO wolniejszy: huge 6,8 → 17,4 ms, std ok. 0,45 → 0,6 ms. Kod klonowania się nie zmienił, a nowa ścieżka render_session ramki już nie klonuje, więc odświeżenie na tym nie traci. Przyczyny nie ustalono (możliwy układ pamięci). Pozostałe różnice powyżej 5 % na std to klony i zwolnienia rzędu 0,01-0,1 ms oraz get_state silnik na std-wyspy-start (1,13 → 1,22 ms, w powtórce 1,14 → 1,19), którego kod jest bez zmian.
2. Test podłączenia czyta tekst lib.rs, a nie działającą pętlę zdarzeń. Przy pierwszej próbie natywnej sprawdzić serię rozkazów z otwartym oknem 3D.
3. Integracja: merge-tree z wip 762348ea1 ma konflikty w render_frame.rs (4 miejsca), lib.rs (1) i tests/suites. Sama baza też koliduje z tym wip w render_frame.rs i README grup. Trzeba połączyć `turn_keys` z wip z `deposit_facts` i nową mgłą `fog`, wygenerować grupy od nowa i powtórzyć test odswiezanie_ramka oraz porównanie bajtów.

BLOKADY: brak w temacie; integracja wymaga scalenia z wip (uwaga 3).
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora z rozwiązaniem konfliktów i powtórzeniem bramek na scalonym stanie.
DEPLOY/PUSH: NIE WYKONANO
