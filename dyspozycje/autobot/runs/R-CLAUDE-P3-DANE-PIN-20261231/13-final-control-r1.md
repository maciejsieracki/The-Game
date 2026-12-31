STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-P3-DANE-PIN-20261231
GOAL: Każdy plik danych JSON pinu 07d2fbd72 ma w porcie odpowiednik zgodny treścią albo udokumentowany, sprawdzony powód, dlaczego go nie potrzeba.
STAN BADANY: a8fa7dd92c93265a37687c7472f43f4b43cba397 (gałąź claude-wip/p3-dane). Worktree FC: detached, usunięty po pomiarach.
BAZA: a1175ba4c jest przodkiem stanu badanego. Zakres zmian od bazy: 6 plików: 3 w rust-port/engine/data (tech.json, terrain-improvements.json, terrain-yields.json) i pliki katalogu runu. Allowlista: zachowana.

== Ocena zarzutów ==

1. Handel → Podatek: NAPRAW częściowo (wymaga kolejnej rundy)
   - Zweryfikowane: git grep "Handel (plon heksa)" w terrain-improvements.json i terrain-yields.json = 0 trafień. terrain-yields.json: diff vs pin = 0 linii. terrain-improvements.json: napisy Podatek w liniach 296, 300, 315, 319 zgodne z pinem.
   - Pomiar operatora (18 linii różnicy w terrain-improvements) jest poprawny: diff vs pin = 18 linii.
   - Nie obejmuje: tę samą rodzinę napisu "handlu" → "podatku" zostawiono w dwóch miejscach, których nie ma w odpowiedzi:
     a) rust-port/engine/data/terrain-improvements.json:384 (surowiecOdblokowany_uwaga): port "przy mnożniku handlu→Pieniądz", pin gra/data/terrain-improvements.json:392 "mnożniku podatku→Pieniądz".
     b) rust-port/engine/data/resources.json:70 (Uwagi): port "przy mnożniku handlu", pin gra/data/resources.json:60 "przy mnożniku podatku".

2. Mury kamienne w tech.json: NAPRAW częściowo + NOWA CZERWIEŃ (wymaga kolejnej rundy)
   - Zweryfikowane: rust-port/engine/data/tech.json:35 "Warsztat kamieniarski; Mury kamienne; Stela / Pomnik" jest zgodny z pinem gra/data/tech.json:33 (brak różnicy w tej linii).
   - Odpowiedź ma rację, że weryfikacja "tylko pola id" jest NIE: diff vs pin tech.json = 42 linie, z tego 32 to pola "id", 10 to treść, czyli 5 wierszy:
     a) wiersz konny (Odblokowuje budynek, ok. linii 231): pin "Rydwan konny, ..., Rydwan Kapadokijski"; port "Konnica, Jeździec chiński, Rydwan konny, ..., Rydwan Shang".
     b) "Mury ceglane; Akwedukt" (pin) vs "Mury; Akwedukt" (port).
     c) "Warsztat oblężniczy" (pin) vs "Warsztat oblężniczy; Jednostki: Katapulta" (port), plus Uwagi oblężnicze (Taran / Katapulta) różne.
     d) wiersz Akademia wojskowa: port nie ma "Konnica, Jeździec chiński, Katapulta" na początku listy.
   - NOWA CZERWIEŃ wprowadzona przez tę zmianę: cargo test -p civ-engine (suite_g02) → FAILED tests/p6_1b_playerstate.rs:173, test parity_vectors_use_the_engine_tech_data. Dane: left (wektor tests/p6_1b_vectors/web-vectors.json) = "Warsztat kamieniarski; Stela / Pomnik", right (tech.json silnika) = "Warsztat kamieniarski; Mury kamienne; Stela / Pomnik". Przed zmianą test był zielony (wartości były zgodne). Dispatch wymaga: zmiana oczekiwań testu tylko gdy wynika z wartości pinu, z odnośnikiem. Operator tego nie wykonał.

3. Pola "id" (resources 15, tech 32, society-params 9): ODDAL z udokumentowanym powodem (przyjęte) z jednym zastrzeżeniem
   - Zweryfikowane liczby: resources 19 linii diff, z tego 15 "id" i 4 treść; tech 42 linie, 32 "id" i 10 treść; society-params 9 linii, 9 "id" i 0 treści.
   - Kod: rust-port/engine/src/data/economy_society.rs:594 i :889 oraz rust-port/engine/src/data/buildings_tech.rs:395 mają #[serde(rename="id", default, skip_serializing_if)]. Pole jest opcjonalne, więc usunięcie nie łamie parsowania. Czytelnik: src/data/entity_ids.rs:10 (ENTITY_IDS_JSON) i test tests/data_entity_ids.rs. Usunięcie id osłabiłoby test data_entity_ids. Uzasadnienie odnotowane.
   - Zastrzeżenie (nit, poprawić w opisie): odwołanie "diplomacy.rs:2360" wskazuje plik, którego nie ma w rust-port/engine/src. Czytelnik katalogu tech to src/data/buildings_tech.rs:36 (serde_json::from_str(TECH_JSON)). Poprawić odnośnik.
   - Dodatkowe, NIE ujęte w odpowiedzi: resources.json ma poza id jeszcze 4 linie treści różne od pinu (patrz zarzut 1b oraz "Spichlerz II" w port resources.json:~ w Uwagach zamiast "Spichlerz Królewski" w pinie, pin gra/data/resources.json:~). Pozycja "resources" w tabeli nie może być zgodna z pinem bez tych poprawek.
   - society-params po odfiltrowaniu pola id: zgodny (0 linii treści).

4. Pliki bez odpowiednika w pinie (entity-ids.json, derived/): ODDAL (fakty przyjęte; treść sekcji w raporcie poza zakresem FC)
   - Zweryfikowane: entity-ids.json istnieje tylko w porcie (rust-port/engine/data/entity-ids.json, czytany przez src/data/entity_ids.rs:10 include_str). W pinie gra/data nie ma żadnego pliku o nazwie entity* ani katalogu derived (0 trafień).
   - rust-port/engine/data/derived/ = 78 plików, czytane przez src/data/derived.rs:16-23 (include_str).
   - Nie weryfikowano treści sekcji w raporcie operatora (katalog raportów poza zakresem FC).

5. Status PASS-WITH-NOTES przy niepełnej rundzie: ODDAL w części dotyczącej uzasadnienia
   - Kontrakt w CLAUDE.md (Minimalny kontrakt raportu) wymienia INTEGRATION_PENDING wśród dozwolonych wartości STATUS. Teza odpowiedzi, że wartości tej nie ma w polu status, jest fałszywa. Poprawny kierunek: status INTEGRATION_PENDING (GOAL nie domknięty), nie PASS-WITH-NOTES.
   - Wartości w raporcie operatora nie weryfikowano (katalog raportów poza zakresem FC).

== Dodatkowe ustalenia (nie w zarzutach) ==

A. terrain-improvements.json:238-240 "lodzie_rybackie" bonus: port zywnosc 2 / praca 3 / handel 3; pin gra/data/terrain-improvements.json:234-241 zywnosc 6 / praca 6 / handel 6. Realna różnica wartości liczbowej. Nie jest w zarzutach ani w odpowiedzi.
B. terrain-improvements.json: 18 linii różnicy vs pin, poza napisami: brak pól zastosowanie_surowca w 6 wpisach (pin ma je np. przy glinie, kamieniu, drewnie, soli, rudzie miedzi, rudzie żelaza, cynie, złocie), zmieniony warunek konia (pin: "od epoki Żelaza (3) także bez złoża"; port: "albo po imperialnym odblokowaniu Konia — bez złoża"), surowiecOdblokowany_uwaga "podatku" vs "handlu" (patrz zarzut 1a).
C. Dziewięć plików różni się od pinu (ai-params, combat-params, counters, econ-params, resources, society-params, tech, terrain-improvements, ui-params). Dwanaście plików pinu nie ma odpowiednika w porcie. Dwadzieścia plików jest identycznych (w tym terrain-yields po tej rundzie).

== Kryteria końca (K1) — pomiar na a8fa7dd92 ==

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Tabela 41 plików: status zgodny albo pominięty z powodem | Pętla: git show 07d2fbd72:gra/data/<f> | cmp rust-port/engine/data/<f>. Wynik: 20 identyczne, 9 różnych, 12 brak w porcie | NIESPEŁNIONE (9 różnych, z czego resources/tech/terrain-improvements bez pełnej zgodności treści; ai-params, combat-params, counters, econ-params, ui-params bez zmierzonego powodu w tej rundzie) |
| cargo fmt czysto | cd rust-port/engine && cargo fmt --check; exit 0 | SPEŁNIONE |
| cargo test --no-fail-fast, engine, bez nowych czerwonych | cargo test --locked --no-fail-fast (CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, CARGO_TARGET_DIR poza worktree). Wynik częściowy: 40 binarek zakończonych, 2316 passed, 1 FAILED: p6_1b_playerstate::parity_vectors_use_the_engine_tech_data. Przebieg nie zakończył się przed przerwaniem sesji FC | NIESPEŁNIONE (nowa czerwień). Pełny wynik: NIE ZMIERZONO (kilka binarek nieukończonych) |
| cargo test, rust-port/client | nie uruchomiono (czas, zasoby 4 rdzenie współdzielone) | NIE ZMIERZONO |
| cargo test, src-tauri | nie uruchomiono (zależności GTK/WebKit, czas) | NIE ZMIERZONO |
| Zmiana oczekiwań testów tylko z wartości pinu, z odnośnikiem | Test p6_1b nie został zaktualizowany mimo zmiany tech.json:35 | NIESPEŁNIONE |
| generate.py --check | cd rust-port/engine && python3 tests/suites/generate.py --check; wynik "OK: grupy i Cargo.toml zgodne z generatorem", exit 0 | SPEŁNIONE |
| Zgodność treści 41 plików z pinem (wymóg GOAL) | Patrz wiersz 1 tabeli; dodatkowo lodzie_rybackie 2/3/3 vs 6/6/6 | NIESPEŁNIONE |

Kryteria niemierzalne w tej rundzie: pełny wynik cargo test (przerwany), testy client i src-tauri (nie uruchomione), treść sekcji w raporcie operatora (katalog raportów poza zakresem FC).

== Werdykt ==

STATUS: FAIL. Realne wady: (a) nowa czerwień testu p6_1b_playerstate::parity_vectors_use_the_engine_tech_data po zmianie tech.json; (b) niezgodność treści z pinem w terrain-improvements, resources i tech (w tym lodzie_rybackie 2/3/3 vs 6/6/6, 5 wierszy tech, 2 napisy "handlu"); (c) GOAL nie domknięty.
DEFENSE NEEDED: TAK.

== Ustalenia do naprawy (dla Obrony, kolejna runda 2/10) ==

1. tests/p6_1b_vectors/web-vectors.json: zaktualizować wartość "Warsztat kamieniarski; Stela / Pomnik" na "Warsztat kamieniarski; Mury kamienne; Stela / Pomnik" z odnośnikiem gra/data/tech.json:33 (pin 07d2fbd72). Potem cargo test p6_1b_playerstate — zielony.
2. rust-port/engine/data/terrain-improvements.json:384 oraz rust-port/engine/data/resources.json:70: "mnożniku handlu" → "mnożniku podatku" (wg pinu gra/data/terrain-improvements.json:392 i gra/data/resources.json:60).
3. rust-port/engine/data/terrain-improvements.json:238-240 (lodzie_rybackie): zywnosc/praca/handel → 6/6/6 wg pinu gra/data/terrain-improvements.json:234-241, albo udokumentować świadomą różnicę z odnośnikiem (wtedy zgłosić do właściciela; nie zmieniać sam).
4. terrain-improvements.json: 6 brakujących pól zastosowanie_surowca i zmieniony warunek konia uzupełnić wg pinu (linie pinu: 111, 127, 146, 205, 264, 334, 353, 372, 391 — patrz diff), albo udokumentować każdą różnicę w tabeli.
5. tech.json: 5 wierszy treści (konny/Kapadokijski, Mury ceglane/Mury, Warsztat oblężniczy + Katapulta, Uwagi oblężnicze, Akademia wojskowa) przywrócić zgodnie z pinem gra/data/tech.json, albo udokumentować każdą różnicę.
6. resources.json: Spichlerz II vs Spichlerz Królewski (Uwagi, pin gra/data/resources.json:~linia 55) przywrócić do pinu lub udokumentować; plus pozostałe 2 linie treści.
7. Odnośnik "diplomacy.rs:2360" w opisie zarzutu 3 poprawić na src/data/buildings_tech.rs:36 (lub właściwy plik).
8. Zarzut 5: w raporcie operatora ustawić status INTEGRATION_PENDING (wartość dozwolona w CLAUDE.md), nie PASS-WITH-NOTES.
9. Po poprawkach: pełny cargo test --no-fail-fast engine (zero nowych czerwonych), cargo test client i src-tauri (lub jawnie NIE ZMIERZONO z powodem), cargo fmt --check, generate.py --check, tabela 41 plików z poleceniem cmp dla każdej pozycji.

DEPLOY/PUSH: NIE WYKONANO (FC nie pushuje, nie merguje; worktree FC usunięty; proces cargo FC zatrzymany; katalog target FC usunięty; dysk po sprzątaniu: 23 GB wolne na /).
