# OPERATOR r4: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223
GOAL: gałąź tematu połączona ze świeżym wip kompiluje się i ma zielone testy w całości.

Gałąź kompiluje się po scaleniu, a wszystkie bramki rundy są zielone. Oprócz zapowiedzianego wiersza w teście renderera trzeba było zmienić drugi plik: test okna 3D w `src-tauri/src/gpu3d/scene.rs`, czerwony po scaleniu. Kod produkcyjny jest bez zmian.

## Ustalenia

1. **Dopisek „RUNDA 4/5": wykonany.**
2. **`zloze_ukryte: None,` w `view_frame_objects.rs`: dopisane.** Komplet bramek uruchomiony na scalonej gałęzi.
3. **Kod rund 1-3: bez zmian.** Zmiana wymuszona czerwonym testem jest opisana niżej.

## Drugi plik: src-tauri/src/gpu3d/scene.rs

- **Co było czerwone:** `window_map_object_rules_come_from_the_engine` (tylko z cechą `gpu3d`), asercja `rules.zloze_hidden.contains(&at.coal)`, wiersz 2970.
- **Dlaczego:** test przyszedł z wip (ULEPSZENIA-SESJA-OKNO, D1), gdzie ramka niosła surowe `zloze`, a węgiel ukrywała reguła okna. Po tym temacie węgiel ukrywa już ramka silnika, więc reguła okna nie ma czego dopisać do `zloze_hidden`.
- **Poprawka:** test sprawdza teraz, że w ramce węgiel ma puste `zloze` i ustawione `zloze_ukryte`, i że `zloze_hidden` go nie powtarza. Asercja, że okno nie rysuje węgla, została. Zmieniony jest też komentarz testu.
- **Czy test nadal pilnuje reguły:** tak. Po mutacji silnika (surowe `zloze` w `build_hex_dyn_for_era`) jest czerwony: `left: Some("wegiel")`, `right: None`. Mutacja cofnięta z kopii pliku.
- **Zakres:** `gpu3d/**` jest w części pierwszej dispatchu na liście „NIE" (D2). Kryterium 3 rundy 4 dopuszcza miejsca wymuszone czerwonym testem i nadpisuje tę listę. Zmieniłem tylko ten jeden test.

## ZMIANY/COMMIT

Commit: dde6654a5d77a03a7651d32f4abb4f54122a2fda (gałąź lokalna claude-wip/d3-zloza-era). Raport jest w następnym commicie.

- `rust-port/renderer/tests/view_frame_objects.rs`: 1 wiersz.
- `src-tauri/src/gpu3d/scene.rs`: jeden test i jego komentarz.

## Kryteria rundy

1. PRAWDA. Pole dopisane; wszystkie testy renderera, clienta, src-tauri i wskazane testy silnika się kompilują. view-model kompilował się jako zależność, jego własnych testów nie uruchamiałem.
2. PRAWDA. PRZED: `error[E0063]: missing field zloze_ukryte in initializer of HexDynDto`, `tests/view_frame_objects.rs:59:25`. PO: zielone.
3. PRAWDA. Względem bazy 2bc54a471: dwa pliki wyżej, dispatch i ten raport.
4. PRAWDA. `r3d_sejw_stan_3d` 22/22 bez zmian w teście.
5. PRAWDA na chwilę pomiaru: brak konfliktów (niżej).

## TESTY

| Bramka | PRZED | PO |
|---|---|---|
| renderer bez gpu | nie kompiluje się | 834 zielone, 2 pominięte |
| renderer z gpu | nie uruchamiano | 955 zielonych, 3 pominięte |
| p4_364_render_frame / p4_1b_map_view | - | 61/61, 12/12 |
| bridge_contract / r3d_sejw_stan_3d | - | 44/44, 22/22 |
| client | - | 189/189 |
| src-tauri --lib | - | 33/33 |
| src-tauri --features gpu3d --lib | 177 zielonych, 1 czerwony | 178 zielonych, 2 pominięte |
| front: wszystkie `*.test.mjs` | - | 365/365 |
| tsc, `npm run check` | - | czyste |
| clippy `-D warnings`: renderer z gpu z testami, src-tauri z gpu3d | - | czyste |
| fmt: renderer, src-tauri | - | czyste |
| `git diff --check` od bazy rundy | - | czysto |

„-" oznacza, że przed poprawką tej bramki nie uruchamiałem. Po ostatnim przebiegu testów src-tauri `rustfmt` złamał jeszcze jedną asercję w scene.rs na kilka wierszy; testów po tym nie powtarzałem.

Nie uruchomiono: aplikacji Tauri (zakaz), harnessów DOM, clippy i fmt dla engine, view-model i client (runda nie zmienia ich plików).

## Scalenie z wip

- wip 242b1b693f62977669a6cfcac7b76567fc2f56ac, HEAD dde6654a5: `git merge-tree` kod 0, brak konfliktów, drzewo f4263102033c606e786c406ad8d952574c8b9cea.
- Ten wip jest nowszy niż scalony w gałęzi 889af5088. Liczba literałów `HexDynDto` w plikach Rust jest na obu drzewach taka sama.
- Nowszy wip zmienia listy kontrolne frontu, więc front uruchomiłem na tym drzewie: 412/412, tsc i `npm run check` czyste. Próbny worktree usunięty.
- Testów Rust na tym drzewie nie uruchamiałem. Nowszy wip zmienia w Ruście `siege_battle_apply.rs`, `gpu/draw.rs` i trzy pliki testów.

## UWAGI

- **Stopka commitów odbiega od zlecenia.** Zlecenie i dispatch chcą `Co-Authored-By: Claude`. Użyłem `Claude Opus 5.6`, bo tak każe ustawienie sesji, a odstępstwo dopuszcza ono tylko na polecenie użytkownika. Jeśli ma być bez modelu, trzeba zmienić opis dwóch commitów tej rundy przed publikacją.
- **Dwie różne epoki w oknie 3D.** `map_object_rules` w scene.rs liczy ukrycie złóż z epoki patrzącego, a ramka z epoki fotela głównego. Dziś obie są zawsze równe, bo silnik nie awansuje epok. Gdy zacznie (D3-30), patrzący w niższej epoce niż fotel główny nie zobaczy złóż, które web pokazuje. To kod okna (D1/D2), poza tą rundą; wystarczy usunąć tam liczenie `zloze_hidden`.
- Uwaga 4 z raportu 21 jest nieaktualna: po scaleniu okno 3D tworzy `ExternalInputs` i rysuje złoża (test `window_draws_improvements_deposits_and_villages_of_the_session`).

BLOKADY: brak
RUNDY: 4/5
NASTĘPNY KROK: Evaluator, potem Final Control z własnym pomiarem merge-tree
DEPLOY/PUSH: NIE WYKONANO
