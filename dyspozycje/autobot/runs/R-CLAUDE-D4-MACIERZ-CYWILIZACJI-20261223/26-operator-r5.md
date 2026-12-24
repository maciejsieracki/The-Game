STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
GOAL: usunąć trzy ustalenia Final Control rundy 4 (ustalenia 1–3 w TABELA-LIMITOW.md) bez zmiany kodu i danych: poprawny procent w jednej parze, wstęp dla właściciela najwyżej pół strony, brak nazw funkcji i odwołań plik:linia w dokumencie dla właściciela. Wytwór oddany do Final Control rundy 5.

ZMIANY/COMMIT:
- Allowlista zmian (commit tematu, gałąź claude-wip/d4-macierz-cywilizacji, worktree /tmp/claude-0/s/130721666475/scratchpad/wt-macierz-cywilizacji):
  - dyspozycje/autobot/runs/R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223/TABELA-LIMITOW.md (zmieniony)
  - dyspozycje/autobot/runs/R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223/26-operator-r5.md (nowy, ten raport)
- Kod (rust-port/engine/src, rust-port/engine/tests/*.rs), dane CSV, gra/, src-tauri, locales: bez zmian.
- Ustalenie 1 (poprawka procentu): para „Mały kontynenty 20%: 6 przy 4” ma (95%), nie (100%). Sprawdzenie w tests/p6_d4_civ_capacity_data/agregat-pomiar.csv, wiersz Mały,kontynenty,20,k6,6,civ_max,c4,4,cs_min: n_seedow 20, n_fits 19, share_fits 0.95. Pozostałe pary bez zmian.
- Ustalenie 2 (długość wstępu): sekcja nad „Pełne tabele” skrócona z 31 linii / 472 słów do 15 linii / 218 słów (z tytułem). Zachowano: definicje, trzy warianty (ostrzejszy 100%, zapas co najmniej 90%, łagodniejszy co najmniej 50%) z rekomendacją oraz zdanie o cywilizacjach przy 0 miast-państw („8 (pula epoki) we wszystkich zmierzonych komórkach. Kreator nie wymaga tu zmiany.”). Lista 14 par w zapasie przeniesiona bez zmian (poza ustaleniem 1) pod nagłówek „Pełne tabele”; ze wstępu zostało jedno zdanie-odsyłacz. Tabele komórek nie zmienione.
- Ustalenie 3 (nazwy funkcji): w sekcji „Ograniczenia” (poprawka filtra miast) i w „Większe rozmiary” usunięto nazwy funkcji i odwołania plik:linia; kopia reguły opisana po polsku. Liczby (46 z 46, 15 z 46, wpływ na udziały) nie zmienione.
- Nazwy funkcji i miejsca w kodzie, przeniesione z dokumentu dla właściciela do tego raportu (stan po tej rundzie, bez zmian kodu):
  - check_can_found: rust-port/engine/src/domain/playable/first_city.rs:177 (koniec ok. 216), kolejność stolica, rywale, sloty.
  - found_first_city: rust-port/engine/src/domain/playable/first_city.rs:92.
  - PlayableGame::new: rust-port/engine/src/domain/playable.rs:1558.
  - build_same_type_rival_candidate_hexes: rust-port/engine/src/domain/mapgen/cluster_rivals.rs:687.
  - session_can_found (kopia filtra w pomiarze): rust-port/engine/tests/p6_d4_civ_capacity.rs:313.
  - measure_combo (pomiar kombinacji): rust-port/engine/tests/p6_d4_civ_capacity.rs:341.
  - d4_capacity_map_time (czas jednej mapy): rust-port/engine/tests/p6_d4_civ_capacity.rs:772.
  - d4_capacity_session_check (walidacja 46 uruchomień sesji): rust-port/engine/tests/p6_d4_civ_capacity.rs:957.
- Stopka commita: Co-Authored-By: Claude Haiku 5.5 (model tej sesji) zamiast Opus 5.6 z zapisu zlecenia, zgodnie z zasadą atrybucji sesji. Claude-Session bez zmian.
- Commit: SHA w polu commit odpowiedzi StructuredOutput (`git log -1` na gałęzi claude-wip/d4-macierz-cywilizacji).

TESTY:
- Bramki kodu (cargo fmt, clippy, test) nie uruchamiano w tej rundzie: zmiana jest wyłącznie tekstowa w TABELA-LIMITOW.md, kod i dane nietknięte. Zgodnie z zapisem FC rundy 4 („Poprawki 1-3 są tekstowe i nie wymagają ponownego pomiaru”). Test kontrolny d4_capacity_control_cells czyta pliki CSV, nie tabelę, więc jego wynik nie zmienia się. Nie używano CARGO_TARGET_DIR; nic do usunięcia.
- Tabela: wiersze zaczynające się od „|” w HEAD (d6e97050d) i w pliku po zmianie są identyczne (diff pusty).
- Ustalenie 1 sprawdzone w agregat-pomiar.csv (patrz wyżej): 19 z 20 seedów, 0.95.
- Nazwy funkcji w TABELA-LIMITOW.md: zero trafień dla check_can_found, found_first_city, PlayableGame, build_same_type_rival_candidate_hexes, session_can_found, measure_combo, d4_capacity_*; pozostają tylko nazwy plików (tests/p6_d4_civ_capacity.rs, agregat-pomiar.csv) i nazwy kolumn danych.
- git diff --check: wynik w odpowiedzi operatora (przed commitem czysto).
- Diff commita wobec poprzedniego HEAD: dokładnie dwa pliki z allowlisty (patrz ZMIANY/COMMIT).

BLOKADY:
- Brak blokad technicznych tej rundy.
- Poza zakresem tej rundy, nieponownie sprawdzone przez Operatora (do wiadomości Final Control):
  - zdanie „Walidacja: 46 uruchomień … 46 z 46” w sekcji „Ograniczenia” (pochodzi z obrony rundy 4); FC rundy 4 zweryfikował 32 z 32, nie 46;
  - treść raportów 14-operator-r2.md (plik:linia, polecenie odtworzenia, czas map, lista map ponad 60 s) i wpis „Uzupełnienie rundy 4” o braku pomiaru startu gracza;
  - pliki raportów 15, 16, 17, 20, 21, 23, 24, 25 w katalogu runa są nieśledzone w gałęzi (git status „??”). Nie dodano ich do commita, bo zlecenie nakazuje git add konkretnych plików; decyzja kierownika, czy je dołączyć.
- Ustalenie 5 FC (kopia reguły w measure_combo wobec shift_spawn_plan_owner_ids, różnica StartCityNamePicker): DO DECYZJI CZŁOWIEKA; kod nietknięty.

RUNDY: 5/5 (Operator r5). Po limicie: kolejny FAIL od Final Control rundy 5 oznacza LIMIT-5-EXCEEDED; wtedy decyzja wymagana od kierownika działu (wyjątek od limitu albo zamknięcie tematu).

NASTĘPNY KROK: Final Control rundy 5. Sprawdzić ustalenia 1–3 w TABELA-LIMITOW.md (95% przy 6 przy 4; długość wstępu do 15 linii; zero nazw funkcji), zgodność tabel z HEAD (diff wierszy „|”), diff commita = 2 pliki z allowlisty.

DEPLOY/PUSH: NIE WYKONANO
