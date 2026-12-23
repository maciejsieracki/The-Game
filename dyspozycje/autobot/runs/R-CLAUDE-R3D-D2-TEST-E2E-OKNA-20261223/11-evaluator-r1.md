STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TEST-E2E-OKNA-20261223
GOAL: jeden test nowa gra → zaznaczenie → ruch → koniec tury → klatki, potwierdzający poprawny obraz stanu na każdym etapie, bez natywnego okna.
ZMIANY/COMMIT: oceniony 977f2b4e4ac5161e212dcb06bd6a55b60e24bdd4; evaluator nie zmienia kodu.

## Powód FAIL
Test przechodzi, gdy okno nie rysuje modeli jednostek albo miast. GOAL wymaga potwierdzenia poprawnego obrazu, a dwie asercje sprawdzają mniej, niż mówią.

U1. Miasto: e2e_tests.rs:382 `city_image != new_image`, komunikat „the first city is not drawn”. Po założeniu miasta zmieniają się też kamera, mgła i granice, więc obrazy różnią się także bez miasta.
  Odtworzenie: scene.rs, object_batches_with_units, usunięte dwa wiersze city_batches i city_outline_batches → test ZIELONY. Miasta zmieniają w tych klatkach 534-556 px (porównanie z klatką wzorcową), więc brak da się wykryć.
U2. Jednostka: asercje różnicy obrazów ruchu (e2e_tests.rs, od `let changed = changed_pixels(&first, &last)` do pętli po `between`). Bez modelu przechodzą dalej, bo pozostałe rysowane części (m.in. plakietka) dają dość zmienionych pikseli.
  Odtworzenie: scene.rs, unit_object_batches, `unit_batches(units)` → pusta lista → test ZIELONY (68 zmienionych pikseli zamiast 204, próg 20 na każdym końcu nadal spełniony).
Oczekiwana poprawka (tylko e2e_tests.rs): osobna kontrola, że model jednostki i miasto gracza są w rysowanym obrazie. Na przykład render tej samej klatki tą samą kamerą bez paczek modelu/miasta i wymaganie różnicy pikseli przy ich heksie, albo obecność niepustych paczek modelu i miasta na liście rysowania połączona z różnicą obrazu. Bez progów dobranych pod dokładne piksele. Obie mutacje mają dać czerwony test. Komunikat z wiersza 382 dopasować do tego, co asercja sprawdza.

## Kryteria końca
1. PRAWDA. Plik, test, `#[cfg(test)] mod e2e_tests;`. Diff względem 78785842e: dispatch, e2e_tests.rs, 2 wiersze mod.rs. Zgodny z allowlistą.
2. PRAWDA. Tylko komendy mostu; powiadomienie przez Gpu3dHandle::send, czyli to samo wywołanie co w notify_state_changed. FoundFirstCity uzasadnione. Samo engine_command wymaga AppHandle, a cecha `test` tauri nie jest włączona (Cargo.toml poza allowlistą); uwaga B Operatora słuszna.
3. PRAWDA. Klatki na llvmpipe/Vulkan, zakres błędów Validation, kontrola niejednolitości działa (E8).
4. PRAWDA dla położenia jednostki, tury i braku animacji; kontrola obrazu niepełna, patrz U1, U2.
5. PRAWDA formalnie (co najmniej 3 czerwone mutacje, potwierdzone własnym przebiegiem), z lukami U1, U2.
6. PRAWDA. 5/5 zielonych: 22,43 / 22,50 / 22,37 / 22,07 / 21,99 s.
7. Nie znalazłem błędu kodu produkcyjnego.

## Własne mutacje (po każdej git diff --quiet rc 0)
| Mutacja | Wynik |
|---|---|
| E1 reload bez scene.refresh | czerwony (:382) |
| E2 modele jednostek nierysowane | ZIELONY, luka U2 |
| E3 miasta nierysowane | ZIELONY, luka U1 |
| E4 pusta lista rysowania | czerwony (przepełnienie w runtime.rs:302, nie asercja testu) |
| E5 reload nie kasuje animacji | czerwony (:468) |
| E6 skok na cel w pierwszej klatce | czerwony (:426) |
| E7 klatka ruchu bez odrysowania | czerwony (:410) |
| E8 bez terenu | czerwony (:313, blank frame) |

TESTY (własny świeży worktree):
- cargo test --features gpu3d --lib: 97 passed, 0 failed, 1 ignored (perf, sprzed tematu); 40,31 s.
- clippy --features gpu3d --all-targets: rc 0, tylko znane incompatible_msrv bridge.rs:34.
- cargo fmt --check: czysto. git diff --check: czysto.
- Dodatkowo ta sama zmiana na bieżącym wip 544e2203c: 107 passed, 0 failed, 1 ignored.
- Logi, skrypt mutacji i klatki: run-d2-20/eval/.

## Uwagi nieblokujące
- Uwaga C Operatora potwierdzona w kodzie: thread_main i World::render nie są wykonywane, bo wymagają Presenter. To jawna granica testu, nie do usunięcia w tej allowliście.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (U1, U2), potem ponowna ocena
DEPLOY/PUSH: NIE WYKONANO
