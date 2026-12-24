# Raport Final Control, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-MYSZ-20261224
GOAL: W bitwie okna 3D kółko i przeciąganie myszą poruszają kamerą bitwy tak samo jak w web, a kamera mapy pod spodem się nie rusza.

Wszystkie 7 kryteriów spełnionych, nic nie wymaga poprawki przed integracją.

## ZMIANY/COMMIT

Oceniony stan: `b01ede8152eac679a816e4a5397d3c52ec620573` w świeżym worktree. Final Control nie zmieniał kodu.

- Merge-base z commitem dispatchu to `a05c70d2a`, a jego rodzic to baza `5a742c05d`.
- Zakres: 12 plików zmienionych od dispatchu, wszystkie z allowlisty. W `camera.rs` zmienił się tylko komentarz. `gra/`, renderer, `lib.rs` i `main.ts` bez zmian.

## ZARZUTY

Brak zarzutów, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0).

## KRYTERIA KOŃCA

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela gestów | Odczyt `tabela-mysz.md`: są wszystkie gesty z dispatchu, każdy z wynikiem. Odwołania do web sprawdzone przez `git show 07d2fbd72:…battleScene.ts` (10765-10863, 12165-12290, 12359-12384) i `endScreen1E.ts:109-122`, odwołania do portu wyrywkowo w `battle_camera.rs`, `input.js` i `runtime.rs`: zgodne | spełnione |
| 2. Kółko | Własny skrypt wyciął z pinu 15 prawdziwych metod i pól `BattleScene` i odtworzył na nich `battle-mouse.json`: 1215 kroków, 0 różnic, największa 2,0e-13. Fixture obejmuje obie delty, obie granice i DPI 1, 1,5 i 2. Test Rust `mouse_moves_the_battle_camera_like_the_web` zgadza się z tymi liczbami do 1e-9: ok | spełnione |
| 3. Przeciąganie | To samo porównanie: lewy, środkowy i prawy przycisk, brak progu, trzy zbliżenia, margines pola, przeciąganie w trakcie zoomu. Mutacja „bez przeliczenia DPI”: test zgodności z web pada | spełnione |
| 4. Mapa pod bitwą | Test zgodności sprawdza kamerę mapy po każdym kroku. Przechodzą też `a_drag_of_the_map_ends_when_a_battle_opens`, `a_drag_of_a_battle_ends_with_it` i `open_battle_keeps_mouse_and_escape_off_the_world`. Mutacja „bitwa nie kończy przeciągania mapy”: pierwszy z nich pada. Odczyt `ClickTracker::on_input`: naciśnięcie lub puszczenie pod bitwą nie daje kliknięcia mapy | spełnione |
| 5. Pauza, prędkość, koniec, rozmiar, sesja | `the_mouse_moves_the_camera_of_a_running_storm` (walka, szybsza walka, pauza, ekran końca), `a_new_session_closes_a_paused_battle` z przeciąganiem w trakcie oraz przypadki fixture „pause”, „window resized in a drag” i „the end screen”: ok. Różnice opisane w tabeli | spełnione |
| 6. Klawisze razem z myszą | Przypadek „drag with a held key”: suma obu ruchów równa web. Wcześniejsze testy klawiszy zielone | spełnione |
| 7. Test od `input.js`, obraz, bramki | Fixture wygenerowany ponownie z prawdziwego `input.js`: identyczny bajt w bajt. Test node odtwarza zdarzenia DOM, test Rust te same wiadomości przez `parse_input` i pętlę okna. Mutacja „mysz nie dochodzi do kamery”: 4 testy padają, w tym test obrazu. Mutacja kółka w `input.js`: 2 testy padają. Usunięte linie testów: tylko jeden import zastąpiony szerszym. Bramki niżej | spełnione |

Nie do zmierzenia: zachowanie w prawdziwym oknie Tauri (puszczenie przycisku poza oknem, wartości `deltaY` w WebView2 i WebKitGTK), bo dispatch zakazuje uruchamiania aplikacji. Żadne kryterium nie wymaga tego pomiaru wprost.

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` (bez filtra) | 257 ok, 0 błędów, 6 pominiętych (pomiary i testy na żądanie) |
| `cargo clippy --all-targets -- -D warnings`, z `gpu3d` i bez | kod 0, oba |
| `cargo fmt --check` | kod 0 |
| `node --test` frontu | 590 ok, 0 błędów, 1 pominięty |
| `npx tsc --noEmit`, `npm run check` | kod 0, oba |
| `git diff --check` | kod 0 |
| `git merge-tree` z `claude-wip/d2-panel-miasta` (D2-55) | bez konfliktów; scalonego kodu nie kompilowano |

Mutacje cofnięto przez kopię pliku. Worktree i katalog `.target` usunięto.

## UWAGI (bez poprawki przed integracją)

1. Próby Operatora w Chromium nie powtórzono. Zgodność z web potwierdza niezależnie wykonanie metod z pinu (kryterium 2).
2. Web nie obsługuje `pointercancel` i przesuwa mapę dalej pod otwartą bitwą. Port kończy przeciąganie w obu przypadkach. Druga różnica wynika z kryterium 4, pierwsza zapobiega „wciśniętemu” przyciskowi.
3. Lewy przycisk zawsze przesuwa pole w walce, bo silnik nie ma trybu ręcznego (`ManualModeNotPorted`). Temat, który doda ten tryb, musi zmienić stałą `manual` w `battle_camera.rs`.
4. Stopka commitów zawiera nazwę modelu, a dispatch prosił o wersję bez niej. Nie wpływa to na kod.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora, po D2-37 i D2-48; po scaleniu z D2-55 ponowne bramki
DEPLOY/PUSH: NIE WYKONANO
