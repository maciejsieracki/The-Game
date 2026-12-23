# 10 · Operator · runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PLAKIETKI-HOVER-PICK-20261223
GOAL: Najechanie i klik na plakietkę miasta w oknie 3D trafia w to samo miasto i wywołuje ten sam skutek co w webie.

## Wynik

Najechanie działa jak w webie: plakietka pod kursorem rozwija się, a po zejściu z niej lub z okna zwija. Klik w plakietkę nie działa, bo okno 3D nie obsługuje żadnego kliku w mapę.

W webie plakietka nie jest osobnym celem kliku. `mouseup` używa `pickMapTarget` (`main.ts:32384`, `:2184-2191`), czyli modelu jednostki, a potem heksa za plakietką. Zgodnie z kryterium 5 nie dodałem więc nowej funkcji. Pełne porównanie jest w `tabela-plakietki.md`.

## ZMIANY/COMMIT

Commit kodu i tabeli: `44afdee054230b673e6a47b479efaabcabd29bc7`. Raport jest w następnym commicie.

- `plate_pick.rs` (nowy): trafienie w plakietkę po prostokącie rysowanego sprite'a, trafienie w model jednostki, obsługa najechania, testy.
- `runtime.rs`: ruch kursora i opuszczenie okna sterują najechaniem; w czasie bitwy najechanie jest zdejmowane. Cel trasy zaznaczonej jednostki uwzględnia teraz model jednostki przed terenem, jak web.
- `scene.rs`: pamięć plakietki pod kursorem, także po odświeżeniu stanu i zmianie jakości mapy. Namalowane tekstury zostają w pamięci tak długo jak w webie, więc najechanie nie maluje ich za każdym razem od nowa. Doszło też pole tylko dla testów (`test_badge`). `object_batches_with_units` nietknięte.
- `mod.rs`: jedna linia z nowym modułem.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 99 zielonych, 1 pominięty | 107 zielonych, 1 pominięty |
| `cargo clippy --features gpu3d --all-targets` | nie mierzone | tylko znane `incompatible_msrv` (`engine/bridge.rs:34`) |
| `cargo fmt --check`, `git diff --check` | nie mierzone | czyste |

Frontu nie zmieniałem, więc jego testów nie uruchamiałem.

Osiem nowych testów idzie od `WindowInput` do skutku. Położenie plakietki biorą z partii rysowanych w klatce, nie z kodu trafienia. Jeden test renderuje klatkę na llvmpipe i sprawdza co 37. piksel namalowany przez plakietkę. Kolejność na wierzchu pochodzi z `draw_order` renderera.

Pokrycie kryterium 3: środek, 0,7 px po obu stronach każdej krawędzi, plakietka nad sąsiednimi heksami, nakładanie w trzech układach, odległości kamery 7 i 26, skale 1,0 i 1,5.

Mutacje (każda czerwieni co najmniej jeden test):

| Mutacja | Czerwone testy |
|---|---|
| M1 brak obsługi najechania (stan PRZED) | 6 |
| M2 bez skali ekranu | 3 |
| M3a przy nakładaniu zawsze ostatnia | 1 |
| M3b przy równej głębokości pierwsza | 1 |
| M4 bez modelu jednostki | 1 |
| M5 najechanie nie trafia do stanu plakietek | 6 |
| M6 bez reguły bitwy | 1 |
| M7 bez opuszczenia okna | 2 |
| M8 plakietka jako cel zamiast heksa za nią | 1 |
| M9 najechanie ginie przy zmianie jakości | 1 |

M1–M8 uruchomiono przed dodaniem ostatniego testu (`hover_survives_a_quality_rebuild`), M9 po nim. Kod produkcyjny się między nimi nie zmienił poza komentarzem w `runtime.rs`.

## BLOKADY

Brak blokad technicznych. Uwagi do decyzji i dalszych tematów:

1. **W prawdziwej sesji rozwinięcia jeszcze nie widać.** Silnik podaje plakietkom `production = None` (`render_frame.rs:979-987`), więc nie ma czego pokazać. Zmianę rysunku sprawdziłem na danych testowych. Kandydat dla działu silnika.
2. **Brak kliku w mapę 3D.** `MouseUp` nie niesie położenia, a `camera.rs` i front są poza allowlistą. Na liście zadań nie widzę tematu na pojedynczy klik lewy (D2-13 to prawy, D2-16 podwójny). Potrzebny osobny temat; `map_target` jest gotowy do użycia.
3. **Panele z okna `main`.** Okno 3D nie wie o otwartym panelu miasta, więc nie chowa wtedy plakietek, jak robi to web.
4. **Równa głębokość.** Gdy dwie nakładające się plakietki leżą na tej samej głębokości, w webie rozstrzyga szum zmiennoprzecinkowy. W porcie wygrywa ta rysowana na wierzchu.
5. **Koszt.** Przy zaznaczonej jednostce każdy ruch kursora sprawdza modele jednostek: ok. 3 ms na 5 jednostek w kompilacji debug. Kompilacji release i dużej liczby jednostek nie mierzyłem. Samo trafienie w plakietkę: poniżej 0,02 ms.
6. **Konflikt z D2-3.** Próbne scalenie z `claude-wip/d2-zaznaczenie-cel` daje konflikt w `runtime.rs`; `scene.rs` scala się sam. W `hover_at` trzeba zachować warunek z D2-3 (`&& self.move_anim.is_none()`) i wywołanie `map_target` z tego tematu.
7. **NIE_ZMIERZONO:** natywne okno Tauri na żywo.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
