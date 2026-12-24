# FINAL CONTROL r1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLIK-LEWY-MAPA-20261223
GOAL: lewy klik w mapę okna 3D ma ten sam skutek co w webie dla każdego przypadku, do którego silnik ma dziś dane i komendę; pozostałe przypadki nic nie psują i są wypisane.
ZMIANY/COMMIT: sprawdzony stan f98d08d44dfa40fb54be76e59a46cb1f25de42a1 (świeży worktree). Merge-base z dispatchem = 06561f732, a ten stoi na bazie 68889451f. Zmienione pliki: 6 źródeł Rust i frontu (camera, map_click, mod, runtime, scene, input.js), test frontu, 3 pliki testdata, katalog runu; wszystkie z allowlisty. Bez zmian w gra/, silniku, rendererze, battle.rs i move_anim.rs. FC nie zmienił kodu.

## Zarzuty

1. ODDAL (naprawione). Web potwierdzony na pinie: `blockPointerAt` zwraca true przy `foundCityMode` (main.ts:2201-2205), `_onMouseDown` wtedy wychodzi (render/camera.ts:164-166), `blockWheelAt` patrzy tylko na panel miasta (main.ts:2214). Port ma to samo w `MapGate` (camera.rs:232-249); flaga jest ustawiana przy przeładowaniu i zaraz po kliku. Test `long_drag_before_the_first_city_founds_it_and_moves_no_map` przechodzi dla skali 1 i 1,5. Czerwienieje po każdej z czterech mutacji: powrót `NoGate` (x 272,798 -> 271,178), blokada także kółka, brak ustawienia flagi po kliku, brak ustawienia flagi przy przeładowaniu.
2. ODDAL (naprawione). tabela-klik.md, wiersz 5 i uwaga 1, podają `blockPointerAt` i `_onMouseDown` oraz piszą, że mapa stoi. 10-operator-r1.md ma sprostowanie, a sugestii decyzji właściciela już nie ma (grep „decyzj” w obu plikach: jedno trafienie, o blokadzie silnika, bez związku).

## Kryteria końca (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela gałęzi | `git show 07d2fbd72:gra/src/main.ts`, linie 32300-32722, porównane z tabela-klik.md: wiersze 0-59 pokrywają gałęzie handlera, osobna tabela pokrywa `planMarchTo`. Braki mają wskazane brakujące źródło i dział albo „bez pozycji” | spełnione |
| 2. Przypadki z komendą | `cargo test --features gpu3d --lib`: testy `click_on_an_own_stack_*`, `click_off_the_map_*`, `click_on_a_hex_*`, `click_on_an_own_stack_or_city_*`, `click_on_a_foreign_unit_*`, `click_on_a_foreign_city_*`, `click_founds_the_first_city_*` zielone; warunki porównane z kodem web. Wyjątek z dowodem w tabeli (wiersz 39): jednostka we własnym mieście bez zaznaczenia wymaga okna, którego port nie ma | spełnione |
| 3. Próg przeciągnięcia | `only_a_left_click_below_the_drag_threshold_selects`: 5,9 px CSS to klik, 6 px nie, dla skali 1 i 1,5. Mutacja `>=` na `>` i mutacja bez przeliczenia na CSS: czerwone. Wyjątek z web: przed pierwszym miastem przeciągnięcie też zakłada miasto (main.ts:32364-32365) | spełnione |
| 4. Blokady kliku | animacja, otwarta bitwa, prawy i środkowy przycisk, puszczenie bez wciśnięcia, anulowanie: testy zielone. Mutacje bez blokady animacji, bitwy i przycisku: czerwone | spełnione |
| 5. Od DOM do stanu silnika | node: zdarzenia DOM przez prawdziwy input.js dają payloady z map-click.json. Rust: te same payloady przez `parse_input`, `Gpu3dHandle` i pętlę do stanu silnika i następnej klatki. Mutacja input.js bez `mouseRelease`: 2 testy node czerwone. Klatka sprawdzana jako lista rysowania, nie piksele | spełnione |
| 6. Rozkaz odrzucony | `refused_order_keeps_the_selection_and_the_window_alive`: stan i zaznaczenie bez zmian, następny rozkaz działa | spełnione |
| 7. Jedna komenda, jeden skok | `run_click` wysyła najwyżej jedną komendę zmieniającą stan; `click_on_a_hex_marches_once_and_waits_for_the_glide`: jeden rozkaz, jeden skok kamery. Brak drogi do okna main zgłoszony jako zależność od D2-30 (10-operator-r1.md) | spełnione |
| 8. Testy czerwienieją, bramki zielone | 10 mutacji Rust i 1 w input.js: wszystkie czerwone (wyłączenie kliku obala większość testów map_click). Bramki niżej | spełnione |

Nie do zmierzenia: działanie w natywnym oknie Tauri (zakaz z dispatchu), NIE_ZMIERZONO.

TESTY:
- `cargo test --features gpu3d --lib`: 134 passed / 0 failed / 1 ignored.
- `node --test` (src, tools): 239 passed / 0 failed. `npx tsc --noEmit`: czysto.
- `cargo fmt --check`: czysto. `git diff --check` 68889451f..HEAD: czysto.
- `cargo clippy --features gpu3d --lib --tests -- -D warnings`: jedyny błąd to znany incompatible_msrv (engine/bridge.rs:34); z wyłączonym tym lintem czysto.
- Próbne scalenie z D2-26 (0b929acf4): bez konfliktu; na scalonym drzewie cargo 137 / 0 / 1, node 243 / 0.

BLOKADY: brak.

UWAGI (nie wymagają poprawki przed integracją):
1. Lokalna gałąź claude-wip/d2-klawisze-skoku (D2-28, w toku) koliduje tekstowo z tym tematem w mod.rs. Kto wejdzie drugi, rozwiązuje konflikt.
2. Commity 4c8e7876d i 303421794 mają w stopce nazwę modelu, a dispatch jej nie chciał. Kodu to nie dotyczy; zmiana wymagałaby przepisania historii.
3. Po założeniu miasta jednostek startowych nie da się zaznaczyć w oknie 3D, dopóki stoją w mieście. Marsz z atakiem, któremu starcza ruchu, nie zaczyna bitwy. Oba braki są opisane w tabeli (uwagi 2 i 3), leżą poza allowlistą i potrzebują pozycji w planie działów.

RUNDY: 1/5
NASTĘPNY KROK: push gałęzi FC i integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
