# FINAL CONTROL, runda 2: R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223
GOAL: bryły, brzeg, las, wydmy i oazy znikają w porcie z jednego, wspólnego zbioru o trwałości jak w webie (do przebudowy sceny).

ZMIANY/COMMIT: oceniony stan c0fa2ff2c10bfef1cadbc68c1a8eb3c54a1828af. FC nie zmienia kodu i nie commituje.
- Merge-base z 45cf9820e, 17d19bc72, d329edf1c i 4e45d2832 to za każdym razem sama baza.
- Runda 2 (45cf9820e..c0fa2ff2c) zmienia jeden plik: rust-port/client/tests/decor_hidden_improvements.rs.
- Cały temat (d329edf1c..c0fa2ff2c) to 17 plików, wszystkie z allowlisty z dopiskiem rundy 2. Bez gra/, engine, view-model (DTO), web_compare i src/gpu.

## Zarzuty

Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0 / 0 / 0).

## Kryteria końca

Pomiary własne na świeżym worktree c0fa2ff2c. Mutacje robione na kopii i cofnięte; drzewo po nich czyste.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Jedno wyliczenie, jeden trwały zbiór, brak własnych wyliczeń | `git grep decor_hidden / solid_hidden_hexes / hide_decor_at_hex` w client, renderer i src-tauri. Warunek klatki: tylko `view/decor_hide.rs:126`. Trwały zbiór: typ `DecorHiddenHexes` (`decor_hide.rs:169`), po jednym egzemplarzu na scenę w `MapScene` (`frame.rs:528`) i `SessionObjects` (`objects.rs:136`). `gpu/session_map.rs:254` bierze zbiór z `SessionObjects`. Las i pustynia mają kopie robocze, zasilane tylko z tego zbioru. | spełnione |
| 2. Zniszczenie miasta i usunięcie ulepszenia: wszystko zostaje ukryte | `hidden_hex_stays_bare_when_the_cause_is_gone` (MapScene::apply, 5 klatek; wzgórze, góra, brzeg, wydma, oaza): ok. Okno: `window_hides_the_hill_under_a_founded_city` (prawdziwe FoundFirstCity, AdvanceTurn, LoadGame, CreateSession) i `window_keeps_hill_and_forest_hidden_when_the_city_is_gone` (DTO): ok. `EngineCommand` nie ma poleceń usunięcia miasta ani ulepszenia; luka opisana w komentarzach testów. Web na pinie: scene.ts:3145 i :3174, brak wywołania usuwającego klucz. | spełnione |
| 3. Las wycięty na wzgórzu lub górze | `DecorHiddenHexes::advance` ukrywa heks, który stracił `Nakladka.Las`; zgodne z main.ts:16799-16802, :17008-17014, :42965-42967. Test `cut_forest_takes_the_relief_with_it`: ok; mutacja wyłączająca wykrycie wyrębu daje 3 czerwone testy. Przypadki nieodróżnialne wypisane w nagłówku `decor_hide.rs` (przyczyna, która przyszła i zniknęła między klatkami; karczunek kończący się na heksie już bez lasu, :17014). | spełnione |
| 4. Wczytanie, nowa gra i zmiana mapy od pustego zbioru | `new_scene_starts_from_the_state_of_its_first_frame`, część po wczytaniu w `play()` oraz test okna (stan po LoadGame równy scenie z silnika, który nie widział zdarzeń; CreateSession: zbiór pusty): ok. W webie każde z 5 wywołań runBuildSceneWithOverlay (m.in. main.ts:44855, :44978, :45345) buduje nową scenę. | spełnione |
| 5. Testy czerwienieją po cofnięciu | `cargo test --test view_frame_decor --test gpu_session_objects_cpu`. Zbiór z każdej klatki od nowa: 5 czerwonych. Bryły ze zbioru klatki, las z trwałego: 2 czerwone. Las ze zbioru klatki, bryły z trwałego: 1 czerwony. | spełnione |
| 6. Bez regresji, koszt klatki | Klatki i bramki: patrz R2-3. Koszt: `window_decor_cost_168x120`, release, 5 naprzemiennych prób, mediana PRZED / PO: apply bez zmiany 6,695 / 6,734 ms, dekor bez zmiany 0,060 / 0,064 ms, lista bez zmiany 16,020 / 16,245 ms. Różnice 0,6%, 0,004 ms i 1,4% są mniejsze niż rozrzut prób (apply 6,4-10,5 ms). Pomiar pod obciążeniem innych tematów (load 2,7-6,0). | spełnione (w granicy szumu) |
| R2-1. Trzy testy klienta jak web, reszta pliku bez zmian, mutacja czerwieni | `git diff 45cf9820e c0fa2ff2c`: zmiany tylko w trzech wskazanych testach. `cargo test --locked` klienta: 239 zaliczonych, 0 błędów. Mutacja „zbiór z jednej klatki”: czerwone dokładnie te trzy testy. | spełnione |
| R2-2. Po scaleniu jeden trwały zbiór na scenę; nowe miejsca nie czytają zbioru klatki | `FrameInputs::decor_hidden` czyta tylko `frame.rs:598` (zasilenie trwałego zbioru). Lista celowania okna bierze zbiór ze sceny (`gpu3d/scene.rs:727`, `:734`). Pozostałe użycia `solid_hidden_hexes` (`view/terrain.rs:174`, `placement/mod.rs:228`) budują stan jednej klatki, czyli tuż po wczytaniu. | spełnione |
| R2-3. run.sh all medium i high, klatki identyczne z d329edf1c, bramki | `run.sh` all: medium rc=0, high rc=0. Klatki Rust wobec d329edf1c (`diff -rq`): medium 46/46, 0 różnic; high 46/46, 0 różnic. Komplet bramek zielony, patrz TESTY. | spełnione |

Kryteria niemierzalne: brak. Nie sprawdzono tabel z sekcji NAJPIERW: są w raporcie Operatora, a katalogu raportów FC nie czyta; zachowanie weba sprawdzono wprost na pinie.

TESTY:
- renderer: fmt rc=0; clippy bez cech i z gpu rc=0; test bez cech 843 zaliczone, 0 błędów, 2 ignorowane; test z gpu (--test-threads=1) 977 zaliczonych, 0 błędów, 3 ignorowane.
- src-tauri: fmt rc=0; clippy gpu3d rc=0; test gpu3d --lib 203 zaliczone, 0 błędów, 4 ignorowane.
- klient: fmt rc=0; test 239 zaliczonych, 0 błędów.
- `git diff --check 45cf9820e c0fa2ff2c`: rc=0.

## Uwagi (nie wymagają poprawki przed integracją)

1. `git diff --check` dla całego zakresu tematu (d329edf1c..c0fa2ff2c) zwraca rc=2: cztery spacje na końcu wiersza w 10-operator-r1.md (:124, :135, :146, :149), w łatce wklejonej do zapisanego raportu. Kod jest czysty. Bramka uruchomiona na całym zakresie pokaże ten wynik.
2. `cargo clippy --all-targets -- -D warnings` w rust-port/client zwraca rc=101 (MSRV 1.87, `rust-port/engine/src/bridge.rs:35`). Plik jest poza tym tematem i nie był w nim zmieniany, a clippy klienta nie jest bramką z dispatchu.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
