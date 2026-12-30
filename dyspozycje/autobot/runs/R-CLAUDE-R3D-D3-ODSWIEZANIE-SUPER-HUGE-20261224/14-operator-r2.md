# OPERATOR r2: R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224

```text
STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224
GOAL: Jedno odświeżenie widoku na największej mapie jest wielokrotnie szybsze i nie zatrzymuje wątku głównego powłoki, a front dostaje dokładnie te same dane co dziś.
ZMIANY/COMMIT: 2743a84acfafacd76e11468dad2e4ced86ef776d (kod i testy); ten raport w następnym commicie.
TESTY: komplet bramek zielony, 0 czerwonych testów; 16 z 16 mutacji czerwonych; 900 z 900 porównanych odpowiedzi równych bajt w bajt.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
```

## Wynik

| Stan, 672x476 | render_session PRZED | PO | get_state PRZED | PO |
|---|---:|---:|---:|---:|
| start | 1633 ms | 65 ms (25x) | 339 ms | 4,5 ms |
| gra, 20 tur | 1721 ms | 77 ms (22x) | 337 ms | 6,3 ms |
| gra z rozkazami budowy i wycinki | 1617 ms | 74 ms (22x) | 316 ms | 6,2 ms |
| trwająca wycinka | 1660 ms | 70 ms (24x) | 323 ms | 6,2 ms |
| późna syntetyczna | nie mierzono osobno, zob. niżej | 124 ms | nie mierzono | 174 ms |

- Pierwsza odpowiedź w sesji (z mapą): ok. 1,6 s → 0,2 s, czyli 7,5-8,9 raza szybciej.
- 168x120, 28 stanów, każdy z mgłą i bez: render_session 4,9-25 razy szybciej, get_state 1,8-36 razy szybciej. Żadna odpowiedź, żadna ramka i żaden tryb budowy nie są wolniejsze.
- PRZED to świeża wspólna gałąź, a nie stary wip: 23969a049 scalone z wip 7f25c98a3. PO to dd5a5447a z testem postępu, czyli te same dwie strony razem z tym tematem.

**W tej rundzie znalazłem i naprawiłem błąd tego tematu, którego runda 1 nie sprawdziła.** Pełny `tests/bridge_contract.cjs` (bramka CI) byłby czerwony: jego mutacja szuka listy komend w `lib.rs` z wcięciem 12 spacji, a owinięcie wątkiem silnika zmieniło je na 16. Lista wróciła do poprzedniego układu, a owinięcie jest teraz w funkcji `shell_commands`. Pełny przebieg jest zielony.

## Co dołączyłem

| Commit | Treść | Konflikty |
|---|---|---|
| 424164dc2 | wspólna gałąź D3, runda 3 (23969a049) | brak |
| dd5a5447a | wip 7f25c98a3 | tylko `tests/suites/*`, rozwiązane generatorem |
| a5c978ef9 | nowy test postępu generowania świata | - |
| 3e10dff65 | wip aeb0006e2 | tylko `tests/suites/*`, rozwiązane generatorem |
| 2743a84ac | układ listy komend w `lib.rs` | - |

Wip przesunął się w trakcie bramek o kolejne commity. `merge-tree` z najnowszym wip 759652379 nie ma konfliktów. Tej ostatniej porcji nie dołączałem ani nie testowałem (przy 8806a6b28 była to praca D2 w `gpu3d` i froncie).

## Pliki zmienione po obu stronach

Od bazy rundy 1 (af2b2fdca). Druga strona to wspólna gałąź D3 i wip.

| Plik | Commity drugiej strony | Stan po scaleniu |
|---|---|---|
| `engine/src/domain/render_frame.rs` | 23969a049, c40c692fe, a674c77c0, 6374c1c68, 6e3a39424 | obie strony; żaden dodany wiersz drugiej strony nie zginął |
| `src-tauri/src/lib.rs` | 5bb24dcce, 8f15aa726, f6ba52c52, 45946b4ea | obie strony; jedyny brakujący wiersz to `.invoke_handler(guarded_commands(...`, zastąpiony przez `shell_commands`, które woła `guarded_commands` |
| `engine/tests/suites/README.md`, `g04`-`g12.rs` | 055c3feb7, f1dd9bcf9, 072ab52ad, 75ab5671c, a472d667c | wynik generatora, `--check` zgodny |

Pozostałe pliki tematu zmieniła tylko ta strona: `roads.rs`, `odswiezanie_drogi.rs`, `odswiezanie_ramka.rs`, `odswiezanie_tests.rs`, `odswiezanie_pomiar_tests.rs`, a `g01`-`g03.rs` to wynik generatora. Znaczników konfliktu nie ma. Brakujące wiersze sprawdzałem skryptem: każdy dodany wiersz drugiej strony, dłuższy niż 12 znaków, jest w pliku po scaleniu. To nie sprawdza kolejności wierszy; tę pokrywają porównanie bajtów i testy.

## Porównanie bajtów po ostatnim scaleniu

| Zestaw | Pary | Różne |
|---|---:|---:|
| 168x120: kontynenty, wyspy, pangea, ziemia; 7 stanów każdy | 768 | 0 |
| 672x476: start, gra, rozkazy, trwająca wycinka | 108 | 0 |
| 672x476: późna gra | 24 | 0 |

- Każdy stan z mgłą i bez. Pliki: `get_state`, `render_session` w obu formatach oraz ramka w trybach: założenie miasta, cud, panel budowy, sześć kluczy budowy (w tym `wyrab` i `droga`), zaznaczona jednostka.
- Pominięte: zaznaczona jednostka na zabudowanej mapie 672x476. Jej koszt leży w `playable_movement.rs`, poza tematem.
- Po porównaniu zmieniły się tylko pliki renderera, testy, narzędzia i układ `lib.rs`. `engine/src`, `view-model` i `client` są identyczne (`git diff` pusty).

## Pomiar

Release, PRZED i PO na zmianę, 2 pary po 3 powtórzenia, mediany. Obciążenie maszyny (1 min): 168x120 2,9-8,9; 672x476 3,8-6,4. Obok pracowali inni agenci.

- **Późna gra 672x476:** PRZED zapisywałem tylko odpowiedzi, więc nie ma mediany `render_session`. Pojedyncza ramka w trybach budowy trwała PRZED 45-113 s, PO 0,1-0,67 s.
- **Kryterium 5 % na 168x120:** kroki o niezmienionym kodzie i czasie poniżej 3 ms (klony DTO i klon stanu) wahają się w obie strony. Największe odchylenie: klon stanu 0,8 → 2,8 ms w jednym z 56 wariantów (kontynenty, trwająca wycinka, bez mgły). Całe `get_state` i `render_session` są wszędzie szybsze, co najmniej 1,8 raza.
- **Koszt kwadratowy w nowych ścieżkach:** pola robotników, klucze tury i miasta-państwa nie podnoszą kosztu ramki. Na 672x476 ramka trwa 55-63 ms w stanach start i gra oraz 92-109 ms w późnej.

## Kryteria końca

| # | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | tabela plików wyżej |
| 2 | PRAWDA | 900 z 900 par równych; pełny zestaw 922 par był równy także przed ostatnimi scaleniami |
| 3 | PRAWDA | 22-25 razy na 672x476; na 168x120 żaden stan nie jest wolniejszy, zastrzeżenie o krokach poniżej 3 ms wyżej |
| 4 | PRAWDA | 16 z 16 mutacji czerwonych |
| 5 | PRAWDA | payload_limit 13/13, limitu nie zmieniałem; gpu3d 378 zielonych, 0 czerwonych |
| 6 | PRAWDA | bramki `i18n-kod-en` i `i18n-kod-en-testy` zielone |

## Mutacje

Cofane z kopii pliku. M12, M16 i M3 uruchomione na końcowym commicie, reszta na a5c978ef9 (te same źródła silnika).

| Mutacja | Czerwony test |
|---|---|
| M1 podwójna ramka, M2 podwójna mapa | `a_refresh_composes_one_frame_and_no_map` |
| M3 rozkazy poza wątkiem silnika | `orders_keep_their_order_off_the_sending_thread` |
| M4 mapa w pamięci bez sprawdzenia terenu | `the_kept_map_is_used_only_for_its_own_terrain` |
| M5 kafle usuwane z niepełnej mapy | `dropping_the_unsent_state_does_not_change_the_json` |
| M6 bez czekania po zdarzeniach, M12 bez straży okna paneli, M16 bez wątku silnika | `the_commands_are_wired_to_the_engine_thread_and_events_go_first` (czyta źródło) |
| M7 zgubiona droga w kluczach | `result_and_order_match_the_old_version_on_random_data`, `cost_is_not_quadratic` |
| M8 powtórzony klucz z pierwszą wartością | `result_and_order_match_the_old_version_on_random_data` |
| M9 zgubiona droga w masce, M11 cudze terytorium bez mgły | `map_and_frame_equal_the_general_rules_on_four_world_types` |
| M10 mgła szuka ulepszeń liniowo | `frame_cost_is_not_tiles_times_improvements` |
| M13 zgubione klucze tury | `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most`, `k3_nieznana_trudnosc_...` |
| M14 zgubione pola robotników | `worked_fields_are_the_web_ones_in_the_web_order` |
| M15 postęp nie dochodzi do odbiorcy | `map_generation_progress_goes_before_the_answer_on_the_engine_thread` |

## Bramki

| Bramka | Wynik | Drzewo |
|---|---|---|
| silnik `cargo test` (z `suite_guard` i `bridge_contract`) | 5904 zielone, 0 czerwonych, 8 pominiętych | końcowe |
| `src-tauri --lib` | 99 / 0 / 15 pominiętych | końcowe |
| `src-tauri --lib --features gpu3d` | 378 / 0 / 26 pominiętych | końcowe |
| `payload_limit -- --ignored` | 13 / 0 | końcowe |
| renderer `cargo test` | 854 / 0 / 2 pominięte | końcowe |
| `node tests/bridge_contract.cjs`, pełny z próbą powłoki | zielony | końcowe |
| clippy 1.100.1 `-D warnings`: silnik, src-tauri z gpu3d i bez | zielone | końcowe |
| fmt 1.100.1, `+1.88.0 check --locked`: silnik, src-tauri | zielone | końcowe |
| `node tools/bramki-przed-push.mjs` | kod 0, nic niesprawdzonego; długie bramki uruchomione osobno | końcowe |
| view-model 162, client 329 | 0 czerwonych | a5c978ef9, ich źródła się nie zmieniły |
| front: `npm ci`, `tsc --noEmit`, `npm run check` | zielone | a5c978ef9, front się nie zmienił |
| front: `node --test` wszystkich `*.test.mjs` | 813 zielonych, 0 czerwonych, 5 pominiętych | a5c978ef9, front się nie zmienił |

Czerwone testy z bazy rundy 1 (jeden payload_limit i pięć gpu3d) są zielone.

## handle_with_progress (dla D2-33)

Funkcja z D4-33 jest na bazie (`rust-port/engine/src/bridge.rs`) i działa z wątku silnika bez zmiany kolejności odpowiedzi. Dowód: nowy test `map_generation_progress_goes_before_the_answer_on_the_engine_thread`. Kolejność: zgłoszenia postępu, `Done 100`, zdarzenie, odpowiedź, dopiero potem następny rozkaz. Trafienie w pamięć map daje jedno `Done 100`. Podpięcia nie robiłem.

Co D2-33 musi uwzględnić (odczyt kodu tauri 2.11.5, bez próby natywnej):
1. `engine_command` woła `handle` przez `handle_request`. Podpięcie to przekazanie odbiorcy tylko dla `CreateSession`.
2. Odbiorca musi być `'static`, więc bierze klon `AppHandle`. Nie musi być `Send`, jeśli powstaje już na wątku silnika.
3. Odbiorca działa pod blokadą silnika. Może wołać `app.emit`: z innego wątku tylko dopisuje do kolejki pętli głównej i nie czeka. Nie może wołać `after_main_thread`, mostu ani `render_session`.
4. Wyjątek: z cechą `tracing` w tauri `emit` czeka na wątek główny. Dziś ta cecha jest wyłączona.
5. Obecne `after_main_thread` po zdarzeniach obejmie też postęp, bo wszystko idzie tą samą kolejką. Postęp dotrze więc przed odpowiedzią. Przy nieudanym `CreateSession` zdarzeń stanu nie ma, więc dla tej drogi czekanie trzeba dodać.
6. Wątek główny jest w czasie generowania wolny, a okno 3D bierze silnik na własnym wątku, więc przez ten czas tylko ono czeka.

## Uwagi

1. **Bez próby natywnej.** Próba w `bridge_contract.cjs` wysyła prawdziwy rozkaz przez zarejestrowaną komendę i atrapę Tauri: przychodzi odpowiedź i zdarzenie, bez zakleszczenia. Atrapa nie ma działającej pętli zdarzeń, więc kolejność „zdarzenie przed odpowiedzią” na żywej stronie nadal potwierdza tylko kod i test czytający źródło.
2. Poza allowlistą, bez zmian od rundy 1: liniowe szukanie ulepszeń w `playable_movement.rs` oraz `get_state` ok. 170 ms w stanie późnym (`serialize_state_wire`).
3. Web nie wymagał nowych rozstrzygnięć. Punkt odniesienia z rundy 1 bez zmian: `refreshFog`, `gra/src/main.ts:13475` na pinie 07d2fbd72.
