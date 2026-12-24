# Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZAZNACZENIE-CEL-RUCH-20261223
GOAL: Podczas i po ruchu jednostki gracza okno 3D pokazuje zaznaczenie, zasięg i trasę dokładnie tak jak web.

## Wynik

W trakcie animacji ruchu okno rysuje teraz tylko pierścień na celu, jak web. Zasięg i reszta zaplanowanej trasy pojawiają się dopiero na końcu animacji.
Jedna różnica zostaje, bo leży w silniku: po szturmie zakończonym zdobyciem miasta albo remisem web odznacza jednostkę, a silnik zostawia ją zaznaczoną.

Poprawione różnice (pełna tabela: `tabela-zaznaczenie-ruch.md`):

1. Od pierwszej klatki ruchu było widać zasięg liczony z celu, trasę i numery tur. Web czyści je na starcie (`main.ts:31423-31428`).
2. Ruch myszy w trakcie animacji rysował nową trasę. Web to blokuje (`main.ts:32296-32300`).
3. Po ruchu, zmianie zaznaczenia, końcu tury i „Zatrzymaj” wracała trasa do starego heksu kursora. Web ustawia wtedy `hoverKey = null` albo czyści trasę (`main.ts:31290`, `:7103`, `:7248`, `:31071-31073`).

## ZMIANY/COMMIT

Commit kodu i tabeli: `937901644bfb4bae5706daa663fe3fdcf7bbe463` (gałąź `claude-wip/d2-zaznaczenie-cel`, baza `ab7f07f4c`). Ten raport jest w następnym commicie.

- `src-tauri/src/gpu3d/scene.rs`: flaga `gliding` ukrywa zasięg, trasę i numery tur; `session_order` (zaznaczenie, heks, plan marszu) czyści heks kursora, gdy się zmieni. `object_batches_with_units` bez zmian.
- `src-tauri/src/gpu3d/runtime.rs`: flaga włączana na starcie animacji i wyłączana na końcu lub przy odświeżeniu; kursor zablokowany w trakcie animacji; 3 testy.
- `tabela-zaznaczenie-ruch.md`.

`mod.rs` nie wymagał zmian. Nic poza allowlistą.

## TESTY

| Bramka | Przed (`ab7f07f4c`) | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 98 zaliczonych, 0 błędów, 1 pominięty | 101 zaliczonych, 0 błędów, 1 pominięty |
| `clippy --features gpu3d --lib --tests -D warnings -A incompatible_msrv` | nie mierzono | czysto |
| to samo bez wyjątku | nie mierzono | tylko znany błąd `engine/bridge.rs:34` |
| `cargo fmt --check`, `git diff --check` | nie mierzono | czysto |

Stan przed zmierzyłem w osobnym, już usuniętym worktree na `ab7f07f4c`. Pominięty test to pomiar czasu klatek uruchamiany na żądanie.

Nowe testy idą przez pętlę okna (`reload_world`, `map_input`, `tick_move`) i prawdziwe komendy silnika. Sprawdzają listę rysowania klatki: położenie pierścienia, liczbę heksów zasięgu, trasę i numery tur. Jednostki gracza dostają 4 punkty ruchu przez zapis i wczytanie gry.

- `move_with_movement_left_hides_range_and_route_until_the_glide_ends`
- `march_of_several_turns_shows_the_rest_of_the_route_after_the_glide`
- `deselect_end_of_turn_and_new_selection_leave_no_old_overlays`

Cofnięcie każdej części poprawki daje czerwony test (każda mutacja cofnięta przez kopię pliku):

| Mutacja | Czerwone testy |
|---|---|
| brak ukrycia na starcie ruchu | 2 |
| brak przywrócenia na końcu ruchu | 2 |
| kursor nie jest czyszczony po zmianie | 2 |
| kursor działa w trakcie ruchu | 1 |
| numery tur widoczne w trakcie ruchu | 1 |
| zasięg widoczny w trakcie ruchu | 1 |
| trasa widoczna w trakcie ruchu | 1 |
| plan marszu pominięty przy wykrywaniu zmiany | 1 |

Dźwięk marszu: nie dotyczy, front nie ma odtwarzania dźwięku (dowód w tabeli).

NIE_ZMIERZONO: natywne okno Tauri (zakaz w dispatchu) i obraz z GPU. Asercje dotyczą partii przekazywanych do rysowania, nie pikseli.
Bez osobnego testu, tylko z porównania kodu: wiersze 7, 13, 14, 15, 16 i 17 tabeli.

## BLOKADY

Brak dla tego zakresu.

## UWAGI

1. Kandydat, silnik: `siege_battle_apply::finish` powinien odznaczać jednostkę po każdym wyniku szturmu, nie tylko po wygranej obrońcy. Nie obszedłem tego w oknie, bo stan gry zależałby od tego, czy okno 3D jest otwarte.
2. Kandydat, silnik: `PlayerMoveRecord` nie podaje powodu zatrzymania marszu, a silnik nie zatrzymuje marszu na granicy mgły. Web w takim przypadku nie rysuje reszty trasy do ruchu myszy.
3. Drobne: po „Zatrzymaj” okno narysuje trasę także przy ruchu myszy w obrębie tego samego heksu, web dopiero na innym. Ponownego zaznaczenia tej samej jednostki okno nie widzi, bo stan silnika się nie zmienia.
4. Sytuacje bez źródła w porcie (bitwa polowa, panel oblężenia, scalanie, garnizon, tryb budowy, klik i prawy przycisk na mapie) są wypisane w tabeli, bez kodu. D2-24 i D2-25 nietknięte.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
