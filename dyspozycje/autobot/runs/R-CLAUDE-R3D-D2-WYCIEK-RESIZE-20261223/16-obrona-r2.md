# Obrona, runda 2: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223
GOAL: bezpośredni pomiar dowodzi, że zmiana rozmiaru okna, skali DPI i zoomu nie powoduje wycieku zasobów GPU w oknie mapy ani bitwy; znaleziony wyciek jest naprawiony.

## Wynik

- Zarzut 1 przyjęty i naprawiony: test bitwy używa teraz naprawdę najmniejszej mapy (76x52).
- Pomiar wycieku się nie zmienił: wszystkie 20 linii liczników bitwy jest identycznych przed i po.
- `adaptacja-d2-5.patch` nadal się nakłada, bez zmian w łatce. Sprawdzone na aktualnym wip.

## ZMIANY/COMMIT

Commit `ea0006de4fc985c587e382dfe2deaf5521fb5b28`, gałąź `claude-wip/d2-wyciek-resize`. Zmieniony jeden plik, `src-tauri/src/gpu3d/resize_leak_tests.rs` (+9/-6). Kod produkcyjny i łatka bez zmian. Ten raport nie jest zacommitowany.

## Odpowiedź na zarzut

**1. PRZYJMUJĘ.** „Maleńki” dawało mapę 108x74, a dawna asercja tego nie wykrywała.

| Czego wymagał zarzut | Co jest teraz |
|---|---|
| Etykieta „Malenki” | `params.map_size = "Malenki"` w `game()` |
| Dokładne wymiary obu map | `assert_eq!(scene.map_size(), size, "{map:?}")`, gdzie `size` to (168, 120) albo (76, 52) |
| Komentarz przy `Map::Smallest` | „76 x 52 (...) 1 s” |
| Zmierzony czas startu | 0,97 / 0,94 / 0,93 s (wcześniej 2,37 / 2,34 / 2,15 s) |

Kontrola nowej asercji: po przywróceniu „Maleńki” test jest czerwony, `left: (108, 74)`, `right: (76, 52)`.

### Czas testu bitwy

Przebiegi na przemian, llvmpipe, maszyna współdzielona:

| Przebieg | „Maleńki” (108x74) | „Malenki” (76x52) |
|---|---|---|
| 1 | 31,51 s | 33,27 s |
| 2 | 31,31 s | 28,32 s |
| 3 | 29,34 s | 27,86 s |
| Średnia | 30,72 s | 29,82 s |

Start jest krótszy o ok. 1,3 s, ale rozrzut całego testu jest większy niż ten zysk. Kryterium „ok. 30 s” jest spełnione nadal bez zapasu.

## TESTY

`REQUIRE_GPU=1`, llvmpipe. Bez testów SKIPPED.

| Bramka | Gałąź tematu | Scalenie z wip i łatką |
|---|---|---|
| `cargo test --features gpu3d --lib` | 148 zielonych, 0 czerwonych, 2 pominięte (`#[ignore]`); 102,27 s | 189 zielonych, 0 czerwonych, 4 pominięte (`#[ignore]`); 206,44 s |
| `clippy --features gpu3d --all-targets -- -D warnings` | kod 0 | kod 0 |
| `cargo fmt --check` | czyste | czyste |
| `git diff --check` | czyste | nie uruchamiałem |

- Na gałęzi tematu testy i clippy przeszły tuż przed wpisaniem czasu do komentarza. Commit różni się od sprawdzonego pliku tylko tą jedną linią komentarza; fmt i `git diff --check` powtórzyłem po niej.
- Wip to `rust-port-wip/civ3-claude-20261220` @ `42372d0058`, nowszy niż `4a8cf38491` z oceny Evaluatora. Scalenie bez konfliktu.
- Łatka sprawdzona na scaleniu końcowego commita (`git apply --check`, kod 0). Część fragmentów wchodzi z przesunięciem o 3 linie, co `git apply` obsługuje sam.
- Testu na żądanie `battle_over_a_drawn_map...` nie powtarzałem: używa mapy 168x120, której generowanie się nie zmieniło.

## Uwagi

Przy integracji nadal trzeba nałożyć `adaptacja-d2-5.patch`; bez niej test się nie skompiluje po scaleniu z wip.

## NIE_ZMIERZONO

Bez zmian: `Presenter` z prawdziwą powierzchnią i swap chain, sprzętowe GPU, DX12, Metal, GL, natywna aplikacja Tauri.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
