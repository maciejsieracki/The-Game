# FINAL CONTROL r2: R-CLAUDE-R3D-D2-KLIK-LEWY-MAPA-20261223

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLIK-LEWY-MAPA-20261223
GOAL: lewy klik w mapę okna 3D ma ten sam skutek co w webie dla każdego przypadku, do którego silnik ma dane i komendę; pozostałe nic nie psują i są wypisane.
ZMIANY/COMMIT: oceniony stan 5080847f119d600091d50a226b7cc98d8422fc10, baza bad63c2bcef1484c0e1358c6fe8e204bce69f839; Final Control nie zmienia kodu i nie commituje.

## Orzeczenie per zarzut

**1. NAPRAW: poprawka wykonana i potwierdzona, nic nie zostało do zrobienia.**

- `git merge-base HEAD bad63c2b` = bad63c2bcef1484c0e1358c6fe8e204bce69f839.
- `git range-diff`: z sześciu przeniesionych commitów pięć jest identycznych, zmieniony tylko commit z kodem kliku (d461baff21). Po przebazowaniu doszły dwa: 8fa1194c3c (tylko testy w map_click.rs) i 5080847f11 (raport).
- Konflikty odtworzone przez `git merge-tree`: dwa miejsca w mod.rs (`take` / `send_input` oraz `accept_input`) i opis `map_input` w runtime.rs. To dokładnie te trzy, które podaje odpowiedź. Każde zachowuje zmiany obu stron.
- 8fa1194c3c nie osłabia testów: zastępuje kopię pętli w teście prawdziwymi `Gpu3dHandle::take`, `handle_cmd` i `tick_frame` i dodaje asercje kamery bitwy.
- Próbne scalenie z obecnym stanem D2-28 (b49d0899b6, w kodzie o 26 linii w window_keys.rs dalej niż baza) przechodzi bez konfliktu. Samego wyniku scalenia nie testowano.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela gałęzi handlera | tabela-klik.md (wiersze 0-59 + `planMarchTo`) porównana z `git show 07d2fbd72:gra/src/main.ts`, 32352-32719: każda gałąź ma wiersz ze stanem; wskazane linie bridge.rs (56, 60, 66, 81, 1667) i camera.rs:36 zgadzają się po przebazowaniu | spełnione |
| 2. Przypadki z istniejącą komendą | testy map_click (13/13): stos własny, poza mapą, pusty heks, własne miasto, obca jednostka, obce miasto, pierwsze miasto; asercje na stanie silnika | spełnione |
| 3. Próg przeciągnięcia | web i port: 6 px CSS; test 5,9 i 6,0 px przy skali 1 i 1,5; mutacja `>=` na `>` wykryta. Wyjątek zakładania miasta jest zgodny z webem (32364, 2201-2205) | spełnione |
| 4. Blokady kliku | testy: animacja, bitwa, prawy i środkowy przycisk, puszczenie bez wciśnięcia, anulowanie; mutacje blokady animacji, bitwy i przycisku wykryte | spełnione |
| 5. Test od DOM do następnej klatki | map-click.json: node odtwarza zdarzenia na prawdziwym input.js, Rust podaje te same dane przez `parse_input`, `take`, `handle_cmd`, `tick_frame` i przeładowanie sceny | spełnione |
| 6. Rozkaz odrzucony | test `refused_order_keeps_the_selection_and_the_window_alive`: stan i zaznaczenie bez zmian, następny rozkaz działa | spełnione |
| 7. Jedna komenda i jeden skok; stan w main | `run_click` ma jedno wywołanie komendy zmieniającej stan; test marszu: jeden rozkaz, jeden skok. Kod nie wysyła zmiany do main; zależność od D2-30 jest wymieniona w raportach tematu (`git grep -c`) | spełnione (jako zgłoszona zależność) |
| 8. Testy czerwienieją, bramki zielone | 9 własnych mutacji, 9 wykrytych (niżej); bramki jak w kryterium 11 | spełnione |
| 9. Przebazowanie, zmiany obu stron | merge-base = baza. Klawisz gry: `take` kończy się przed `send_input`; mutacja wysyłająca go też do pętli wykryta (2 testy window_keys). Pominięcie rozwinięcia mouseRelease wykryte. Bitwa: klik nic nie zmienia, W rusza kamerą; obie mutacje wykryte. Konflikty opisane i odtworzone | spełnione |
| 10. Testy D2-4, D2-27, D2-28, D2-29 | plate_pick 9, battle 8, window_keys 2, battle_camera 12: zielone. Testów gpu3d było 125, jest 138 (+13 map_click); żadna funkcja z bazy nie zniknęła, w src-tauri nie ma usuniętej asercji | spełnione |
| 11. Bramki na nowej bazie | wyniki w sekcji TESTY | spełnione |

Kryteria niemierzalne: brak. Zachowanie w natywnym oknie: NIE_ZMIERZONO, zgodnie z granicą dispatchu.

Zakres: 17 plików, wszystkie w allowliście; `gra/` i `rust-port/` bez zmian.

TESTY (świeży worktree na 5080847f11):
- `cargo test --features gpu3d --lib`: 161 passed, 0 failed, 1 ignored (pomiar wydajności na żądanie, `perf_large_map_frame_times`)
- `cargo clippy --all-targets` z cechą gpu3d i bez niej: kod 0, zero ostrzeżeń
- `cargo fmt --check`: czysto; `git diff --check` od bazy: czysto
- `node --test` (cały front): 310 passed, 0 failed; `npx tsc --noEmit`: czysto

Mutacje (każda: `cargo test --features gpu3d --lib gpu3d::`, plik potem przywrócony):

| Mutacja | Czerwone testy |
|---|---|
| `take` bez rozwinięcia mouseRelease | 1 (map_click) |
| klik nie zna otwartej bitwy | 1 (map_click) |
| wejście nie trafia do kamery bitwy | 13 (battle_camera, map_click) |
| klawisz gry także do pętli 3D | 2 (window_keys) |
| próg `>` zamiast `>=` | 1 (map_click) |
| brak przeładowania po kliku | 13 (map_click) |
| brak blokady podczas animacji | 1 (map_click) |
| dowolny przycisk działa jak lewy | 1 (map_click) |
| brak odświeżenia trybu zakładania po kliku | 1 (map_click) |

Katalogu raportów nie czytano; wyjątki: tabela-klik.md (wytwór z kryterium 1) i zliczenie wystąpień „D2-30” (kryterium 7).

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora po wejściu D2-28 na wip; na scalonym stanie powtórzyć bramki.
DEPLOY/PUSH: NIE WYKONANO
