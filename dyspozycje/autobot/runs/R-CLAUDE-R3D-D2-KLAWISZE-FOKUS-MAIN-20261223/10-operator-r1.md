STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-FOKUS-MAIN-20261223
GOAL: Gdy trwa gra i aktywne jest okno main, klawisze kamery z webu ruszają kamerą 3D tak samo jak w web, z tymi samymi wyjątkami.

ZMIANY/COMMIT: kod i tabela w 7d8b7952f9c68ffa801101170ff87ef161d7ab17 (gałąź lokalna claude-wip/d2-klawisze-main, baza f4e4568f0); ten raport w następnym commicie. Wszystkie pliki są na allowliście.
- `frontend-v2/src/controller/cameraKeys.ts` (nowy): nasłuch `keydown`/`keyup` na `window`, wysyłka W A S D i strzałek przez `gpu3d_input`.
- `frontend-v2/src/main.ts`: import i jedno podpięcie; warunek: trwa gra i włączony jest widok 3D.
- `gpu3d/camera.rs`, `gpu3d/mod.rs`: Rust przyjmuje z `main` fokus kamery oraz zamkniętą listę klawiszy ruchu. Przejęcie fokusu przez okno 3D zwalnia klawisze; dotąd działało to tylko w stronę `main`.
- `gpu3d/testdata/main-keys.json` (80 kroków) i `frontend-v2/src/main.cameraKeys.test.mjs`: wspólny fixture i test na faktycznym `main.ts`.
- `tabela-klawisze-main.md`.

KRYTERIA
1. Tabela web → port: PRAWDA.
2. Naciśnięcie i zwolnienie w `main` → ruch i zatrzymanie kamery: PRAWDA. Test frontu sprawdza ładunki, a test Rust podaje te same ładunki filtrowi `parse_input` i mierzy ruch po każdym kroku. `accept_input` wywołuje `parse_input`; samej komendy Tauri test nie uruchamia.
3. Brak wysyłania w polu tekstowym, w kreatorze i na ekranie startowym: PRAWDA (uwaga 1).
4. Przejście fokusu w obu kierunkach: PRAWDA, także dla klawisza puszczonego między oknami i dla spóźnionego powtórzenia z poprzedniego okna.
5. Rust odrzuca z `main` mysz i inne klawisze: PRAWDA (`main_window_input_is_a_closed_list`).
6. Widok 2D: PRAWDA. Nic nie jest wysyłane, a domyślna akcja klawiszy zostaje.
7. Testy czerwienieją po cofnięciu poprawki: PRAWDA.

TESTY
| Bramka | PRZED | PO |
|---|---|---|
| `cargo test --features gpu3d --lib` | 110 passed, 1 ignored | 113 passed, 0 failed, 1 ignored |
| `node --test` (src, tools) | 227/227 | 231/231 |
| `tsc --noEmit` | 0 błędów | 0 błędów |
| clippy `--lib --tests -D warnings`, bez `incompatible_msrv` | nie mierzono | 0 błędów |
| `cargo fmt --check`, `git diff --check` | nie mierzono | czysto |

- PRZED w Rust zmierzone w osobnym worktree na f4e4568f0.
- Pierwszy przebieg PO w Rust był czerwony (112/1): `input_command_rejects_foreign_senders_and_bad_payloads` wymagał odrzucenia `w` z `main`, czyli starego kontraktu. Usunąłem `main` z listy obcych nadawców w tym teście. Co wolno `main`, sprawdza teraz test listy zamkniętej.
- Mutacje frontu, 8 z 8 czerwone: bez podpięcia, bez blokady pola tekstowego, bez warunku gry, bez warunku 3D, bez pamięci wciśniętych, bez `keyup` klawisza z mapy, bez czyszczenia na `blur`, bez `keyup`.
- Mutacje Rust, 4 z 4 czerwone na nowych testach albo na teście zwalniania klawiszy: filtr bez klawiszy, brak zwolnienia przy przejściu do map3d, lista otwarta, brak zwolnienia przy przejściu do main. Puszczone przed poprawką starego testu, więc w logach M2-M4 jest czerwony także on.
- Próbne scalenie z D2-21 (3f15e101f): bez konfliktów, tsc 0 błędów, node 243/243, `gpu3d::` 89 passed. Jednorazowa próba (nie w commicie): `w` i Spacja naciśnięte razem dały ruch kamery i jeden skok do jednostki.
- Próbne scalenie z wip 1b7f1233a: bez konfliktów, testów po nim nie uruchamiałem.

UWAGI
1. Kryterium 3 różni się od webu. W web kamera nie ma blokady pola tekstowego (`camera.ts:222`), więc mapa jedzie podczas pisania nazwy zapisu. Wykonałem kryterium dispatchu; różnica jest w tabeli.
2. `tools/native-harness/run-gpu3d-proba.mjs:106-109` wymaga, żeby Rust odrzucił `w` z `main`. Po tej zmianie punkt 4 tej natywnej próby będzie czerwony. Plik jest poza allowlistą. Poprawka: wysłać z `main` np. `mouseUp` zamiast `w`.
3. Komentarz przy `gpu3d_input` w `src-tauri/src/lib.rs` („only the map3d window steers the camera”) jest nieaktualny; plik poza allowlistą.
4. Po zmianie okna z wciśniętym klawiszem ruch wznawia dopiero powtórzenie klawisza z systemu. Przy dwóch klawiszach wraca tylko ostatni.
5. Klawisz trzymany przy Alt+Tab z okna 3D jest teraz zwalniany po powrocie. W web kamera jedzie dalej.
6. W widoku 3D strzałki przewijają też widok sesji w `main`, jeśli jest dłuższy niż okno. Nie blokuję tego, bo web nie blokuje domyślnej akcji, a blokada odebrałaby przewijanie z klawiatury.
7. NIE_ZMIERZONO: natywne okna, czyli kolejność zdarzeń fokusu i klawiszy w WebView. Wpięcie `focus_inputs` w `on_event` nie ma testu; testowana jest sama funkcja.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
