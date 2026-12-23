# 11 · Evaluator · runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PLAKIETKI-HOVER-PICK-20261223
GOAL: Najechanie i klik na plakietkę miasta w oknie 3D trafia w to samo miasto i wywołuje ten sam skutek co w webie.

## Wynik

Najechanie na plakietkę działa jak w webie. Klik nie jest portowany i to jest zgodne z kryterium 5: web nie traktuje plakietki jako celu kliku, a okno 3D nie obsługuje dziś żadnego kliku w mapę. Nie znalazłem wady, która wymaga Obrony. Przed integracją trzeba rozwiązać jeden konflikt w `runtime.rs` (niżej).

## ZMIANY/COMMIT

Oceniany commit: `a8dc2f89277cacfed3fb5861b9db434b598ea0c4`, porównany z dispatchem `11acd92d5` (jego rodzic to baza `6815c0166`). Przeczytałem cały diff: 6 plików, wszystkie na allowliście. `object_batches_with_units`, `move_anim.rs`, `camera.rs`, renderer, silnik, front i `gra/` są nietknięte. Kodu nie zmieniałem i nie commitowałem.

## Kryteria

| Nr | Ocena | Dowód |
|---|---|---|
| 1. Tabela | PRAWDA, z uwagą 2 | Sprawdziłem w pinie najechanie (`main.ts:32260-32270`), `pickMapTarget` (`:2184-2191`), `mouseup` (`:32354-32384`), `mouseleave` (`:32343-32350`), `isWorldMapUnitMode` (`:6733-6750`), `cities.ts:692-715` i rozmiar 0,52 |
| 2. Różnice poprawione i pokryte od `WindowInput` do skutku | PRAWDA | Testy idą przez `map_input` do plakietek rysowanych w klatce i do planu przerysowania |
| 3. Zakres testów | PRAWDA | Środek, krawędzie ±0,7 px, plakietka nad sąsiednimi heksami, trzy układy nakładania, odległości 7 i 26, skale 1,0 i 1,5 |
| 4. Testy czerwienieją | PRAWDA | Własne mutacje niżej |
| 5. Brak nowej funkcji kliku | PRAWDA | `mouseup` woła tylko `pickMapTarget`; `MouseUp` w `camera.rs` nie ma współrzędnych |
| 6. Bramki | PRAWDA | Tabela niżej |

Reguła przeciw samooszukiwaniu jest zachowana. Testy biorą położenie plakietki z partii rysowanych w klatce, a `every_painted_badge_pixel_is_a_hit` z pikseli wyrenderowanej klatki. Ten test wykonał się naprawdę, bez pominięcia (11549 pikseli).

## TESTY

Własny świeży worktree na ocenianym commicie:

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 107 zielonych, 0 czerwonych, 1 pominięty |
| `cargo clippy --features gpu3d --all-targets` | tylko znane `incompatible_msrv` (`engine/bridge.rs:34`) |
| `cargo fmt --check`, `git diff --check` | czyste |

Stanu PRZED (99 testów według Operatora) nie powtarzałem.

Własna sonda, usunięta po pomiarze: siatka 21 × 21 punktów wokół plakietki Ostii, skale 0,75 i 2,0, odległości kamery 5 i 40. Trafienie zgadza się z rysowanym prostokątem w każdym punkcie. Ostia należy do innego właściciela niż miasto gracza, więc testy faktycznie sprawdzają cudze miasto.

Mutacje uruchomione na ośmiu testach tematu:

| Mutacja | Czerwone testy |
|---|---|
| M1 brak obsługi najechania | 7 |
| M2 bez skali ekranu | 3 |
| M3a przy nakładaniu zawsze ostatnia | 1 |
| M3b przy równej głębokości pierwsza | 1 |
| M4 bez modelu jednostki | 1 |
| M5 najechanie nie trafia do stanu plakietek | 7 |
| M6 bez reguły bitwy | 1 |
| M7 bez opuszczenia okna | 2 |
| M8 plakietka jako cel trasy | 1 |
| M9 najechanie ginie przy zmianie jakości | 1 |
| E1 (własna) tekstury nigdy nie są zwalniane | **0** |
| E2 (własna) zmiana plakietki bez przerysowania | 1 |

W M1 i M5 Operator podał 6, bo mierzył przed dodaniem ósmego testu. To zgodne z jego opisem.

## Uwagi (nie blokują)

1. **Konflikt z główną gałęzią wip.** D2-3 jest już zintegrowane. Scalenie z `be1bb4e2bf` daje jeden konflikt, w `World::hover_at` (`runtime.rs:548`). Rozwiązanie: warunek `scene.selected_unit().is_some() && self.move_anim.is_none()` z D2-3 i `map_target(...)` z tego tematu. Sprawdziłem je lokalnie: 118 zielonych, 0 czerwonych, 1 pominięty, `fmt` czysty.
2. **Znaczek liczby jednostek „×N” nie jest celem w porcie.** W webie jest dołączony do modelu jednostki (`units.ts:6299`), a `pickUnitIdAt` (`:5936`) sprawdza też takie sprite'y. Port sprawdza tylko siatki (`map_units/mod.rs:637`). Wiersz tabeli „Model jednostki w mieście pod kursorem” pomija tę różnicę. Poprawka leży w rendererze, poza allowlistą: kandydat dla D1.
3. **Zwalnianie tekstur bez testu.** Mutacja E1 nie czerwieni niczego (`scene.rs`, `sync_badges`). Kod jest poprawny, a ryzyko dotyczy tylko pamięci.
4. **Koszt.** Potwierdzam ok. 2,9 ms na sprawdzenie 5 jednostek w kompilacji debug, przy każdym ruchu kursora z zaznaczoną jednostką. Kompilacji release i dużych armii nie mierzyłem.
5. **Skutek w prawdziwej sesji.** Potwierdzam, że silnik nie podaje produkcji (`production = None`), więc gracz nie zobaczy jeszcze rozwinięcia plakietki. Potrzebne są osobne tematy: produkcja na plakietce i klik w mapę 3D.

NIE_ZMIERZONO: natywne okno Tauri.

BLOKADY: brak. Konflikt z uwagi 1 trzeba rozwiązać przy integracji.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
