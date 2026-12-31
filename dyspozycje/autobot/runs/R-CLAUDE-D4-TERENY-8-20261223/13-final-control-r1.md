# Final Control, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.

ZMIANY/COMMIT: oceniany stan 6282b3a4e8603c44ad4be22e2619b5454b34bdd6; bez zmian w kodzie i bez commitów z tego etapu.

## Orzeczenie o zarzutach

1. NAPRAW, wykonane. Web zdejmuje las przy założeniu miasta (`city-hex-clear.ts:64`), po wczytaniu i na granicy tury (`main.ts:16193, 16210, 38173`). Port robi to samo przez `clear_forest_under_city` (`playable.rs:477`), w pięciu miejscach. Jedyne trzy miejsca produkcyjne, które dodają miasto, są objęte (`first_city.rs:228`, `playable.rs:1727`, `ai_turn_exec.rs:604`). Pomiar własny: 60 nowych gier (4 typy świata, seedy 1-15, mapa Malenki), 1917 miast, 1051 założonych na lesie, 0 z lasem po założeniu i po jednej turze. Wyłączenie każdego z pięciu wywołań osobno czerwieni właściwy test.
2. NAPRAW, wykonane. Cztery testy istnieją. Cofnięcie zmiany osobno w każdym z czterech plików czerwieni dokładnie jeden, właściwy test.

Żaden zarzut nie wymaga decyzji człowieka ani kolejnej rundy.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. 8 terenów, osobny las, rzutowanie bezstratne | `cargo test --test p6_d4_terrain8_state`: 13/13. Test mapy porównuje teren i las każdego kafla na 8 mapach (4 typy świata, 2 seedy) przez nazwy webu | spełnione |
| 2. Przejezdność i koszt jak w webie, start na przejezdnym heksie | Wektory wygenerowane od nowa z uruchomionego kodu pinu (`gen_terrain8_vectors.mjs`): plik identyczny bajt w bajt z plikiem w repo. 16 kombinacji teren i las zgodnych; Góry i Polarny nieprzejezdne. Start: 16 map w teście oraz 60 gier z pomiaru własnego, 0 jednostek na nieprzejezdnym heksie | spełnione |
| 3. Konsumenci poprawieni albo opisani | `git grep "PlayableTerrain\|TerrainDto"` i przegląd całego diffu `src`: każde rozwinięcie terenu wymienia 8 wariantów, bez ramienia `_ =>`. Ruch, bitwa, oblężenie, odwrót, szlaki, cuda, ulepszenia, AI, zapis i render czytają nowe dane | spełnione w części kodu; tabela niezmierzona, patrz niżej |
| 4. Zapis: round-trip i stary zapis | Testy `new_save_round_trips...` i `save_from_before_the_change...` zielone; drugi na zapisie sprzed zmiany (40 kafli, 6 lasów). „Forest” daje Równinę z lasem, reszta bez zmian | spełnione w części kodu; opis utraty informacji niezmierzony, patrz niżej |
| 5. Nietautologiczność | Osobne mutacje: rzutowanie Gór na wzgórza, 1 test czerwony; Góry przejezdne w regule, 2 czerwone; brak migracji „Forest”, 1 czerwony. Po cofnięciu przez kopię pliku 13/13 | spełnione |
| 6. Skróty map i znaczniki 0, 1, 2 | `p6_d4_genopts_session` 11/11, w tym mapy starych znaczników. Diff nie dotyka `mapgen/` ani złotych plików. Zmienione asercje to przeliczenie „Forest” na Równinę z lasem oraz nowe rzutowanie; zgodne z `types/hex.ts` i wektorami pinu | spełnione; wykaz zmian w raporcie niezmierzony, patrz niżej |
| 7. Rozmiar `render_session` 168x120 | Test `compact_render_session_standard_168x120...`, seed 13732: przed 329 652 B, po 340 199 B, limit 500 000. Inne typy świata w tabeli niżej | spełnione |
| 8. Testy silnika, client, src-tauri | `cargo test --locked --no-fail-fast`: silnik 4861 zielonych (4858 i 3 doctesty), 0 porażek, 2 pominięte; client 104/104; src-tauri 24/24 | spełnione |

Rozmiar odpowiedzi kompaktowej w bajtach, nowa sesja 168x120, przed i po zmianie:

| Typ świata | Seed 1 | Seed 13732 |
|---|---|---|
| kontynenty | 328 210 → 338 764 | 329 652 → 340 199 |
| pangea | 381 681 → 396 139 | 370 102 → 384 200 |
| wyspy | 554 424 → 566 636 | 563 228 → 575 402 |
| ziemia | 127 435 → 132 541 | 127 339 → 132 539 |

### Czego nie dało się zmierzyć

Dispatch wymaga trzech wykazów w raportach: tabeli konsumentów (kryterium 3), opisu informacji nieobecnej w starym zapisie (kryterium 4) i listy zmienionych asercji (kryterium 6). Zlecenie tego etapu zakazuje czytania katalogu raportów, więc ich treści nie potwierdzam. Dotyczy to też tezy z odpowiedzi 1 o wierszach dodanych do tabeli.

## Bramki i zakres

- Merge-base z bazą: 5395904395af74801fcfa250b145f7a26cd9ec14, zgodny z dispatchem.
- `git diff --check`: czysto. `cargo fmt --check`: czysto w silniku, client i src-tauri.
- `cargo clippy --locked --all-targets -- -D warnings`: silnik czysty. Client: błąd `incompatible_msrv` w `rust-port/engine/src/bridge.rs:34`. Ten sam błąd występuje na bazie, a temat nie zmienia tego pliku. Z wyłączoną tą jedną regułą client jest czysty.
- Bez zmian w `gra/`, `mapgen/` i frontendzie. Brak nowych `#[ignore]`.
- Zakres: 66 z 67 plików mieści się w allowliście, wyjątek opisuje uwaga 1.

## Uwagi, bez poprawek przed integracją

1. `rust-port/engine/src/domain/overlays_view.rs:1036` jest poza allowlistą. To jeden wiersz `forest: false` w module `#[cfg(test)]`; bez niego testy biblioteki silnika się nie skompilują, bo pole jest wymagane. Zachowania gry nie zmienia. Orkiestrator musi świadomie włączyć ten plik do integracji.
2. Mapy „wyspy” przekraczają 500 000 B już na bazie; temat dodaje do nich ok. 12 kB. Należy to do osobnego tematu RENDER-PAYLOAD-WYSPY.
3. Błąd clippy w `bridge.rs:34` istniał wcześniej i wymaga osobnej poprawki.

TESTY: wyniki w tabelach wyżej.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push gałęzi -fc przez kierownika działu, potem integracja orkiestratora (z uwagą 1)
DEPLOY/PUSH: NIE WYKONANO
