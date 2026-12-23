# FINAL CONTROL r1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZAZNACZENIE-CEL-RUCH-20261223
GOAL: Podczas i po ruchu jednostki gracza okno 3D pokazuje zaznaczenie, zasięg i trasę dokładnie tak jak web.
ZMIANY/COMMIT: oceniony stan f68b99f0ef9a974c6643e26798abe5fd41957551; merge-base z bazą = 15998fa0c186ecb56f5eb542b6bc06bce2c51357. Zmienione tylko `src-tauri/src/gpu3d/runtime.rs`, `src-tauri/src/gpu3d/scene.rs` i katalog runu: zgodne z allowlistą. `object_batches_with_units` bez zmian. FC nie zmieniał kodu i nie commitował.

## Orzeczenie per zarzut

„NAPRAW” znaczy tu: zarzut był zasadny. Obie poprawki są już w ocenianym stanie, nic nie zostaje do zrobienia.

1. NAPRAW (zasadny, naprawiony w fba625974).
   - Web (pin 07d2fbd72): `clearPlannedMarch` woła `clearPathRoute` bez zmiany `hoverKey` (main.ts:31071-31073), a main.ts:32318 kończy obsługę na tym samym heksie. Teza zarzutu jest prawdziwa.
   - Port: scene.rs:583-584 zapamiętuje heks kursora tylko wtedy, gdy zaznaczenie i heks jednostki są te same, a planu już nie ma. scene.rs:658, wołane w runtime.rs:556, nie rysuje trasy do wejścia na inny heks albo zejścia z mapy. Każda inna zmiana czyści stan w całości.
   - Test `cancelled_march_draws_no_route_until_the_cursor_enters_another_hex` idzie przez pętlę okna i prawdziwe `CancelPlannedMarch`, a sprawdza partie rysowane. Po usunięciu wywołania `hover_after_cancel` jest czerwony: „1 px on the same hex”, `route: true`.
2. NAPRAW (zasadny, naprawiony w fba625974).
   - Punkt zniknął z „Drobnych różnic”, a wiersz 9 tabeli opisuje obie różnice z liniami portu. Sprawdzone linie z tabeli (runtime.rs: 336, 355, 364, 382, 396, 551, 556, 569; scene.rs: 433, 439, 574, 580, 583, 584, 658, 807, 811) wskazują właściwy kod.

## Kryteria końca

1. Tabela: PRAWDA. Wyrywkowo sprawdzone linie web (7096-7106, 7247-7266, 31290, 31423-31428, 31462-31474, 43720, 44165-44178) zgadzają się z opisem.
2. Różnice naprawialne w allowliście poprawione i pokryte testami przez pętlę okna i komendy silnika: PRAWDA. Wiersz 7 (rozkaz bez punktów ruchu) jest w tabeli jawnie opisany jako zgodny z kodu, bez osobnego testu.
3. Testy czerwienieją po cofnięciu poprawki: PRAWDA, patrz mutacje.
4. Dźwięk „nie dotyczy”: PRAWDA. Brak `new Audio(`, `AudioContext`, `createOscillator`, `decodeAudio` i katalogu `frontend-v2/src/audio`.
5. Sytuacje bez źródła wypisane, bez kodu: PRAWDA. D2-24 i D2-25 nie są wykonane w tym temacie.
6. Bramki zielone: PRAWDA.

TESTY (świeży worktree):
- `cargo test --features gpu3d --lib`: 102 zaliczone, 0 błędów, 1 pominięty.
- `cargo clippy --features gpu3d --lib --tests`: kod wyjścia 0; jedyne ostrzeżenie to znane bridge.rs:34.
- `cargo fmt --check` i `git diff --check`: czyste.
- Mutacje (filtr `gpu3d::runtime`), każda czerwona:

| Mutacja | Testy czerwone |
|---|---|
| usunięte wywołanie `hover_after_cancel` | `cancelled_march_…` |
| heks zapamiętywany po każdej zmianie, nie tylko po anulowaniu | `cancelled_march_…` |
| zapamiętany heks gubiony przy przebudowie terenu | `cancelled_march_…` |
| `set_gliding` bez skutku | `march_of_several_turns_…`, `move_with_movement_left_…` |
| brak czyszczenia kursora po zmianie rozkazu | `deselect_…`, `cancelled_march_…`, `march_of_several_turns_…` |
| brak blokady kursora w trakcie animacji | `move_with_movement_left_…` |

NIE_ZMIERZONO: natywna aplikacja Tauri (zakaz w dispatchu).

BLOKADY: brak. Kandydaci poza allowlistą, do osobnych tematów silnika: odznaczanie po każdym wyniku szturmu (wiersze 16-17); powód zatrzymania marszu w `PlayerMoveRecord` i zatrzymanie na granicy mgły. Do ich wykonania widok w tych sytuacjach różni się od web.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
