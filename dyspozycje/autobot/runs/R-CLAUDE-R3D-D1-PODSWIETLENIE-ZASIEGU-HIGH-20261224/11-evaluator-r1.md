STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-PODSWIETLENIE-ZASIEGU-HIGH-20261224
GOAL: Dyski zasięgu ruchu i ataku mają w web_compare dowód zgodności z webem na poziomie ROI w medium i high, a pierścień zaznaczenia i trasa rysują się w kolejności three.

## Werdykt

Kod i scena spełniają cel. Własne pomiary potwierdziły sprawdzane liczby z raportu Operatora. Do poprawy jest jedno błędne odwołanie w komentarzu testu. Orkiestrator powinien też potwierdzić odczytanie kryteriów 1 i 2 dla celu ataku (niżej).

## Ustalenia

1. `rust-port/renderer/tests/gpu_web_compare.rs:1790` (komentarz `move_range_scene`): odwołanie `units/setup.ts:932` jest błędne. Pominięcie zajętych heksów (`if (occupied.has(nKey)) continue;`) jest w pinie w linii 940, tak jak podaje README. Poprawka: `units/setup.ts:940`; przy okazji `main.ts:31145-31210` na `31146-31210`, jak w README. Zmiana tylko w komentarzu: wystarczy `fmt --check` i kompilacja testów.

## Do potwierdzenia przez orkiestratora

Kryteria 1 i 2 mówią o „dyskach ataku”. Sprawdziłem w pinie, że mapa webowa ich nie ma:
- `computeReachable` pomija zajęte heksy (`units/setup.ts:940`);
- `setHighlight` ma jeden kolor, a cel ataku oznacza torus na końcu trasy (`render/units.ts:6657`);
- czerwony dysk istnieje tylko w `battle/manualBattle.ts:982`, a tej klasy nic w `gra/src` nie importuje.

Zastąpienie dysku torusem jest zgodne z zasadą „web to źródło prawdy”. Skutek: cel ataku ma dowód w pikselach tylko na płaskim. Na wzgórzu web nie pokazuje torusa wcale. Sprawdziłem to osobną klatką weba z celami na pięciu wzgórzach (15,8; 16,8; 17,8; 15,9; 16,9): 0 px, przy 184 px na płaskim 17,10 w tej samej klatce.

## Kryteria końca (pomiary własne)

| kryterium | wynik |
|---|---|
| 1. Scena, ROI z geometrii, PASS w obu jakościach | spełnione; web rysuje swoim `UnitRenderer`, scena jest na końcu list |
| 2. Negatywy | spełnione na poziomie sceny: 3 negatywy × 2 jakości, każdy rc 1 |
| 3. Różnice ponad próg | w `move_range` brak |
| 4. Poz. 39 | spełnione; mutacja do f32 czerwieni test jednostkowy i scenę |
| 5. Klatki i czas | spełnione: 92 z 92 klatek Rust identyczne bajtowo z bazą |
| 6. README, yml, liczby scen | zgodne: 47 scen, 44 z ROI; wyjątek to ustalenie 1 |

**Widoczność w webie** (klatka weba z nakładką i bez niej, medium / high):

| ROI | px weba | referencja SSIM | brak | zamiana kolorów |
|---|---|---|---|---|
| reach@14,10 | 6572 / 6722 | 0,9849 / 0,9919 | FAIL | FAIL |
| reach@16,10 | 6227 / 6368 | 0,9905 / 0,9919 | FAIL | FAIL |
| reach@13,11 | 8838 / 8983 | 0,9898 / 0,9954 | FAIL | FAIL |
| reach@14,11 | 9147 / 9298 | 0,9926 / 0,9937 | FAIL | FAIL |
| reach@15,11 | 9082 / 9264 | 0,9927 / 0,9944 | FAIL | FAIL |
| reach@15,8 (wzgórze) | 1276 / 1405 | 0,9945 / 0,9794 | FAIL | FAIL |
| reach@16,8 (wzgórze) | 798 / 964 | 0,9904 / 0,9803 | FAIL | FAIL |
| reach@15,9 (wzgórze) | 1004 / 1234 | 0,9907 / 0,9781 | FAIL | FAIL |
| reach@16,9 (wzgórze) | 581 / 741 | 0,9931 / 0,9806 | przechodzi | przechodzi |
| target@17,10 | 184 / 211 | 1,0000 / 0,9925 | FAIL | FAIL |
| target@17,8 (wzgórze) | 0 / 0 | 0,9939 / 0,9638 | przechodzi | przechodzi |

- Dwa ROI, które nie wykrywają braku, są jawnie opisane w README i w raporcie Operatora. Pozostałe 3 dyski na wzgórzach i 5 na płaskim wykrywają brak i zły kolor.
- Najmniejszy zapas referencji do progu SSIM 0,90: 0,0849 w medium, 0,0638 w high.
- Najwęższe wykrycie: zamiana kolorów na reach@15,9 w high, BAD% 12,31 przy progu 12.

**Poz. 39:**
- `wrong` 0 i `webOnly` 0 we wszystkich 47 scenach, w obu jakościach.
- `rivers` z nakładką i trasą: 257 par, 0 błędnych, wyjątek dla trasy usunięty.
- Po mutacji `b.sort_point` na `None` scena `move_range` zgłasza trasę przed pierścieniem (z 6,302361555314 i 6,302361552019), rc 1 w obu jakościach. Test `ring_and_route_draw_in_the_web_order_on_flat_land` pada na asercji kolejności.
- Zmiana idzie w stronę weba: medium 60 px bliżej i 0 dalej (suma różnic 6491 → 51), high 72 bliżej i 2 dalej (6463 → 411).

**Czas** (release, benchmark Operatora uruchomiony przeze mnie na bazie i na commicie, po 2 przebiegi, mediany): składanie listy 7,94 i 7,95 ms → 7,86 i 8,26 ms; sortowanie 139 i 134 µs → 100 i 103 µs. Bez zauważalnego wzrostu.

## ZMIANY/COMMIT

Oceniany commit `1ff0b8e1e663b8d611812f3264a96c7b9b2b32c3`. Przeczytałem cały diff: 23 pliki względem dispatchu `19611bbb0`, wszystkie z allowlisty. `src-tauri`, `gra/`, progi i kamery istniejących scen bez zmian. Miejsca, które podmieniają `matrices` gotowej partii (`battle.rs`, `decor.rs`), zerują `sort_point`; innych takich miejsc w `renderer/src` ani `src-tauri/src` nie znalazłem. Evaluator nie zmieniał kodu.

## TESTY

Świeży worktree na ocenianym commicie; baza `19611bbb0` w drugim worktree.

| bramka | wynik |
|---|---|
| `run.sh` all medium / all high | rc 0 / rc 0, 47 z 47 |
| `check-reference.sh` | OK |
| negatywy `move_range` (6) | rc 1 w każdym |
| `cargo fmt --check` | rc 0 |
| `clippy -D warnings` bez cech / `gpu` | rc 0 / rc 0 |
| `cargo test` bez cech | 840 passed, 0 failed, 2 ignored |
| `cargo test --features gpu`, `--test-threads=1` | 975 passed, 0 failed, 3 ignored, 0 SKIPPED |
| `src-tauri`: `cargo test --locked --features gpu3d --lib` | 201 passed, 0 failed, 4 ignored |
| `actionlint`, `git diff --check` | rc 0, rc 0 |

- Pełny `run.sh` all wykonałem na końcowym commicie, więc zastrzeżenie Operatora (jego pełny przebieg był sprzed ostatniej poprawki) jest zamknięte.
- `rivers` z `RIVER_OVERLAY=1` w medium ma FAIL river@8,10 (SSIM 0,8962). To diagnostyka poza CI, opisana w README już na bazie.
- Nie powtórzyłem porównania klatek weba między bazą a commitem. Zmiana w `entry.ts` działa tylko, gdy `scene.json` ma `moveRange`.
- Worktree, katalog `.target` i pliki robocze usunięte.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona poprawia komentarz z ustalenia 1, potem Final Control
DEPLOY/PUSH: NIE WYKONANO
