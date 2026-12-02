# #422 / #417B · Operator r2/5

```text
STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-RUSTPORT-P4-422-K5EXEC-H4-MANUAL-MODE-WIRING-Q1
GOAL: Produkcyjny ręczny szturm od UI Tauri przez sesję do SiegeLoop.
ZMIANY/COMMIT: ab83fd268047f38087cf71b8c70548c129632f7b po konsolidacji W7
TESTY: fmt i Clippy EXIT 0, pełny silnik 563 zestawów, 4441 PASS, 0 FAIL, 1 ignored
BLOKADY: Z1 natywne okno Tauri, AF_UNIX EPERM na uprawnionym runnerze
RUNDY: 2/5
NASTĘPNY KROK: niezależna weryfikacja dowodów r2 i wykonanie Z1 na działającym runnerze GUI
DEPLOY/PUSH: NIE WYKONANO
```

## Bramka skonsolidowanego kandydata

Rust 1.97.0, jeden proces kompilujący `-j1`, zależności offline, wyłączony incremental i symbole debug. Katalog `target-422` zachowuje binarki dla niezależnego pomiaru. Przed startem `--all-targets` było dostępne 11 930 808 320 B. Pełny przebieg obejmował `p6_k5loop_wiring_a_pin` 21/21, `p6_k5loop_wiring_b` 16/16 oraz regresje W7. `node --check` dla rzeczywistego frontendu i generatora, `git diff --check` oraz kontrola zakresu `gra/` i konfiguracji wydań przeszły.

| Polecenie | Wynik | SHA-256 logu |
| --- | --- | --- |
| `cargo fmt --all -- --check` | EXIT 0 | `f1d571c95ee12aed1fc8d1df1999b575df45ddd700d8855feb079be3c44475e1` |
| `cargo clippy --all-targets -- -D warnings` | EXIT 0 | `18377abdfa5742218a5dae34e7322308c723ac36bb8bbacca723cd0692fb54f0` |
| `cargo test --lib` | EXIT 0, 214 PASS | `b2244c3d3a04bd3315c7999f4e6316fc155529d7b87c70c204fbaf8c9b726626` |
| `cargo test --all-targets` | EXIT 0, 563 zestawów, 4441 PASS, 0 FAIL, 1 ignored | `947f556eb3d54c31fe1b2baeb6244b73d488a819c1cefba53604e37273105fde` |

## Podstawa i zakres

Dodatek `176ca0b5873dac0a477474a01078c98b8be0d364` po Final Control r1 `5a227edf2c906017127a475a8d45d9b26feeafa6`. Kandydat celowanych prób `7b2beacb79570620af1af259f178785beb72c49b` ma drzewo engine `37642823ef9a7abb3e713e1af3aa627becd2e50b` i frontend `c5ae05b9ae7c910f1b65cb8bafa63bc4d0083f9b`. Pin WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, SHA-256 tekstu z importami `3eeeb760bc0efdbb8108ac3dcf36efe5a202a8f1bec5583ede354abc0d4da34d`. Zmiany w `rust-port/engine`, skonfigurowanym `src-tauri/frontend` i raporcie rundy.

Checkpointy zdalne obejmują kotwicę `600238d573c7d3a1956ca0bfc2bb7817d5164f8e`, rozstawienie `63b8d8601183efb8b8a8c6556140b7b5e2655926` i wektory `7b2beacb79570620af1af259f178785beb72c49b`. Konsolidacja `af9d15928d71385359da65357d29028ea84cbaf2` dodała odizolowane zmiany W7 z integracji `98136c80b643fb256f6fa012386961586722b147`. Pierwszy Clippy na konsolidacji wykrył dwa zbędne casty `i64 → i64` w asercji. Po korekcie testu kandydat pełnej bramki to `ab83fd268047f38087cf71b8c70548c129632f7b`, drzewo `809d8e5d3ea2009eb4e2d0cbab43a2f90b0e7cc7`, engine `85ef9e6f8637531a351a0e05bfc77dbe349b2fe8`, frontend `c5ae05b9ae7c910f1b65cb8bafa63bc4d0083f9b`.

## Z2 · rozstawienie po spawn

W starej wersji Rust a3 startował z `(10,78)` wobec pinu `(14,78)` (`422-pin-comparison.log`, SHA-256 `c12f6af06faa87a99b4babd148a478762f627dea4c8379cf81b94426e78d1927`). Produkcyjna `SiegeBattleSession::prepare_scene` po `place_units_on_field` zakłada domyślne grupy deploy w kolejności konnica, wręcz, dystans. Grupa wymaga dwóch członków. Pasma, offset i rzeczywista zajętość wynikają z istniejących danych jednostek i terenu. Rangi odpowiadają zakończeniu deploy pinu. Grupy otrzymują `steady` i `autoPlay`. `ProdBody` przechowuje offset na potrzeby doktryny. Wznowienie odbudowuje rozstawienie i odtwarza dotychczasowe operacje. Test EngineBridge porównał klatkę oddziałów i zegar po odbudowie bez cache.

Pin oraz Rust wykonały cztery kroki a3 z `(14,78)` do `(15,78)` przy 0 ms, `(15,77)` przy 320, `(15,76)` przy 640 i `(15,75)` przy 960, zgodnie z wektorem. `done=1200`, `refresh=1`, zwycięstwo atakujących w rundzie 48, wyłom, 63 rzuty oraz zgodne bity HP i flagi jednostek. Rust wykonał ruch w obu trybach marszu. Mieszany układ ma trzy grupy `steady`. Ten sam roster bez dowódcy zachowuje AUTO z pustymi grupami. Ponowna generacja obu wzorców Node z TypeScript 5.9.3 i `cmp` na odzyskanym runnerze dały EXIT 0 i identyczne bajty.

| Dowód | Wynik | SHA-256 |
| --- | --- | --- |
| `grouped-layout.log` | EXIT 0, pozycje, kolejność obydwu stron, grupy, offsety, rangi i zajętość dla trzech scenariuszy | `3072a62fbb5f0b96f50497d5b5034f1cb70b316ce5b09e70700615c6f135ac4b` |
| `grouped-full-siege.log` | EXIT 0, pełny grouped i solo w obu trybach marszu | `dd5bb23d95aa8bf48aec880fa4e546c02ade389c399c45d5070f77dc28ece826` |
| `bridge-replay.log` | EXIT 0, rzeczywiste kolejka, busy, done, refresh, zapis i replay bez cache | `a5d0937515598f2e69bb4ab5d3757f9afa719f41c900a5adaff46c1997d90c6a` |
| Wielojednostkowy wektor pinu | Oczekiwane rozstawienie i pełna bitwa | `1217b50e8d226ffe3a815f5fbee29c24f62301e921b39dbdfeb215983b249238` |
| Wektor pinu pojedynczych ról | Zgodne bajty | `9173e0b79dbf4ceffcad3c11a2351934c85e9acd466071bb1d3daa110a84bcc2` |
| `group-pin-mutant.log` | EXIT 1 na braku rzeczywistego marszu po wyłączeniu `_autoGroupDeployByKind` w kopii harnessu | `3ce847abaf8ed4db602958984656b195133ee462fc7a77a4e376ce95546adb46` |
| `group-pin-no-group.log` | Powtórzenie tej samej mutacji Node na odzyskanym runnerze, EXIT 1 | `997dbc4df3f5aa100d2c5f0153797351fe726d41c7526a9217c2e6625119707d` |
| `mutant-domyslne_rozstawienie_szturmu_zgodne_z_pinem.log` | EXIT 101, asercja stanu rozstawienia bez grup | `2893a558a784b3b1bffb7149013f9ad2c0758ab1b1ab02450c0be4be050338f7` |
| `mutant-reczna_kolejka_i_wynik_pelnego_szturmu_zgodne_z_pinem.log` | EXIT 101, pozycja aktora bez grup `(10,78)` wobec `(14,78)` | `4ed8eb89f71e342a3b17043d7c9e8a1a3677013a5113b86ad4527c3e71c8954f` |

Mutacja Rust zmieniła wyłącznie warunek założenia grupy. Blob `807b188593c3b63db3a1f554d32fdb608661e703`. Przywrócono śledzone bajty i sprawdzono diff.

## Z4 · kotwica

Skonfigurowany frontend wyszukuje pierwszą obcą jednostkę sąsiadującą z miastem w kolejności rostra, zgodnie z obecnym odczytem w `siege_battle_apply.rs`. Akcja dla aktywnego oblężenia wymaga tej tożsamości również przy zerowym ruchu. Bez aktywnego oblężenia działa wejście przez legalne sąsiedztwo. Silnik rozstrzyga start szturmu.

Sonda DOM i gotowy most stdio z r1 wykonały rzeczywiste komendy. Przy zaznaczonej `7001` kontrolka była ukryta, a wymuszona komenda zwróciła `not_siege_anchor` z `7002`. `7002` przy ruchu 0 otworzyła bitwę po kliknięciu (`b93e9391568194d286ce23cfd9f3a8619a6c14d95fedb1820c74f879cae86164`). Wczytanie starego JS dało EXIT 1 na dostępności dla `7001` (`c99bb86de3798d1ca5e2162b354aa747f9c630d012e70664e8110580b832bbac`). Macierz 12 przypadków dostępności i legacy pozostała zielona. Sąsiadująca alternatywa uruchomiła cztery kroki i `refresh=1` w produkcyjnej sesji mostu (`e255499c08a298c79ed1aced900effc643a596d08daf8bd324e06b3ef1796962`).

Po kompilacji `ab83fd26` powtórzono DOM → stdio na właśnie zbudowanej bibliotece silnika. Sonda w scenariuszu bez aktywnego oblężenia uwzględnia pomijanie pustego pola `oblegane` w DTO. Rzeczywisty formularz dodał rozkaz do kolejki, kliknięcie ją uruchomiło, a timer ekranu wywołał kolejne komendy silnika. Oddział `7004` wykonał cztery kroki `(14,78) → (15,75)` przy 0, 320, 640 i 960 ms. Ostatnie `arriveAt` wyniosło 1200 ms. UI otrzymało klatkę z `acted=true` i `refresh=1` przy 1248 ms.

| Dowód na bieżącym silniku | Wynik | SHA-256 |
| --- | --- | --- |
| `candidate-dom-active.log` | EXIT 0, ukryta `7001` i autorytatywne `not_siege_anchor`, `7002` przy ruchu 0 startuje | `ba02a28e2cfb4b9c2e64c46cbecb04f9b6b4495420a12b88f4b9727fe3500443` |
| `candidate-dom-adjacent.log` | EXIT 0, start przez sąsiedztwo z pominiętym `oblegane` | `14a595f63de1e6d24134c5e23fa44feba3858b6ea44bbc4337e20a6fe152f82f` |
| `candidate-dom-mutant.log` | EXIT 1 na niesłusznej dostępności `7001` po podaniu JS z r1 | `486f2888ff0c79415fa5e7d8bef37151586966867fa8e578a03c27e8d9619c2c` |
| `candidate-dom-safe.log` | EXIT 0, formularz → kolejka → bezpieczny marsz → done | `51c006bcbb3a9059b6226d5732cb41a4b9ecaf5e31ca64b9614959670e2f90e0` |

## Z1 i Z3

Z1 pozostaje otwarte. Na odtworzonym runnerze `socket(AF_UNIX, SOCK_STREAM)` ponownie dało `EPERM` (SHA-256 `84ef4119cc3a265f948bfe49a44a714efdaeefe1553b0c0b329df106565887b2`). `pkg-config` nie znalazł GTK 3 ani WebKitGTK 4.1 (EXIT 1, SHA-256 `1be3e986cae27849f26a0ef61e75bf4bc1835389d797172629459c86cd78e077`). Sonda ze stdio kończy się przed granicą natywnego okna. Z3 działa na poprawnym zapisie z kanonicznym generałem. Świeże `CreateSession` w sondzie wytworzyło zero obcych miast, oblężeń i generałów. Producent zwykłego stanu gry pozostaje zależnością poza tym dodatkiem.
