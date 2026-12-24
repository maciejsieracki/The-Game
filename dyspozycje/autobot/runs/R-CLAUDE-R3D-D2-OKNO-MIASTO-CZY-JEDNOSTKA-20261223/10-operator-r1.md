# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-OKNO-MIASTO-CZY-JEDNOSTKA-20261223
GOAL: Klik własnego miasta z jednostkami w oknie mapy 3D otwiera okno wyboru „miasto czy jednostka” jak w web, a wybór jednostki zaznacza ją w silniku i w obu oknach, także dla jednostek startowych w stolicy.

Gracz tuż po założeniu stolicy może zaznaczyć jednostki startowe: klika miasto, w oknie main wybiera „Jednostka”, a następny klik w mapę wysyła marsz. Sprawdziły to testy; aplikacji natywnej nie uruchamiałem.

## ZMIANY/COMMIT

Commit kodu: `1b85f827e437c9f9d45362887233f7bad5059da5` (raport jest w następnym commicie). Baza `c99cd7510e`.

- **Klik w Rust** (`map_click.rs`, `runtime.rs`, nowy `city_pick.rs`): własne miasto z jednostkami, gdy nic nie jest zaznaczone, daje zdarzenie `map3d://city-pick` do main. Niesie dane z silnika pobrane pod tą samą blokadą co klik.
- **Okno w main** (nowy `controller/cityPick.ts`, małe podpięcia w `cameraFocusPanels.ts` i `main.ts`): sprawdza sesję, turę i jednostki w silniku, dopiero wtedy pokazuje istniejące `showCityUnitPick`. Tuż przed zaznaczeniem sprawdza jeszcze raz.
- **Blokada mapy**: od kliknięcia do zamknięcia wyboru mysz nie rusza mapy, a klik w mapę tylko anuluje, jak klik w tło okna w web. WASD i strzałki dalej przesuwają mapę, Spacja nie przełącza armii, N kończy turę. Tak jest w web. Spacja z fokusem w main naciska kafel z fokusem (na początku „Miasto”), jak w web; z okna 3D nic nie robi, a w web wybrałaby kafel (sprostowanie z Obrony r1).
- **Klawisze 1 i 2** z okna 3D idą do main tą samą drogą co Escape i N (`input.js`, `window_keys.rs`).
- `ui/cityUnitPick.ts` bez zmian. Różni się od web tylko tekstami z tłumaczeń.
- `src-tauri/capabilities/**` bez zmian: nowe uprawnienia nie były potrzebne.

Każdy warunek z odnośnikami: `tabela-miasto-jednostka.md`.

## Kryteria

| # | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `tabela-miasto-jednostka.md` |
| 2 | PRAWDA | test Rust `city_pick_carries_the_values_of_the_stack`: ranny wojownik, ruch 0, ludność 4, stan nowszy niż obraz |
| 3 | PRAWDA | `click_on_the_new_capital_offers_the_starting_units`: założenie stolicy klikiem, klik miasta, wybór, marsz sprawdzony w stanie silnika |
| 4 | PRAWDA | jedno miejsce: `openCityPanel` w `main.ts:296`. **Panelu miasta w main jeszcze nie ma (D2-35), więc wybór „Miasto” tylko zamyka okno** |
| 5 | PRAWDA | `cityPick.test.mjs`: Escape, Anuluj, tło, klik mapy, wczytanie gry, N, klawisze 1 i 2 z obu okien |
| 6 | PRAWDA | `open_city_pick_keeps_the_mouse_off_the_map` i testy klawiszy z obu okien |
| 7 | PRAWDA | 6 zmian stanu między klikiem a oknem i 4 zmiany między oknem a wyborem: nic się nie otwiera i nic nie zostaje zaznaczone |
| 8 | PRAWDA w kodzie, natywnie NIE_ZMIERZONO | opis niżej |
| 9 | PRAWDA, z uwagą 1 | testy, zrzut, 19 mutacji, bramki |

**Jak gracz zobaczy okno (kryterium 8).** Gdy wybór jest już na ekranie main, Rust wysuwa okno main na wierzch i daje mu fokus (`show`, `unminimize`, `set_focus`, te same wywołania co przy przełączaniu na 3D). Po wyborze jednostki, anulowaniu, końcu tury i na razie też po wyborze miasta fokus wraca do okna 3D. Odrzucony klik nie przełącza okien.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 161 zielonych, 1 pominięty | 165 zielonych, 1 pominięty (ten sam pomiar wydajności) |
| `node --test` (wszystkie pliki `*.test.mjs`) | 310 z 310 | 324 z 324 |
| `tsc --noEmit`, `npm run check` | czyste | czyste |
| clippy z `gpu3d` i bez, `-D warnings` | nie mierzyłem | czyste |
| `cargo fmt --check`, `git diff --check` | nie mierzyłem | czyste |

- **Mutacje:** 19 cofnięć pojedynczych fragmentów (13 w main i `input.js`, 6 w Rust). Każde czerwieni co najmniej jeden test.
- **Wygląd:** Chromium, prawdziwy `main.ts` z atrapą Rust obok modułu web z pinu, przy 1280x800 i 400x700. Wszystkie 36 elementów okna ma to samo położenie, rozmiar, kolory i czcionkę, tekst jest identyczny. Zrzut `okno-web-obok-port.png` (web po lewej). Złota obwódka kafla miasta po lewej to fokus klawiatury: strona web w pomiarze nie dostała kliknięcia myszą.
- **Próbne scalenie** (`git merge-tree`): bez konfliktów z `claude-wip/d2-gpu-skalowanie` (`9ffecbb42e`) i z `claude-wip/d2-wyciek-resize` (`d72480c13d`). Scalonego kodu nie kompilowałem.

## Uwagi

1. Test od DOM do silnika składa się z dwóch połówek: Rust i Node. Łączą je wspólne pliki `map-click.json`, `map-keys.json` i `city-pick.json`. Jednego procesu z prawdziwym Tauri nie ma. Kodu, który wysyła zdarzenie i przełącza okna (`mod.rs`: `to_main`, `raise`), nie obejmuje żaden test.
2. Zaznaczenie w main to zapamiętany identyfikator na liście armii. Na ekranie go nie widać, bo wybór zamyka tę listę, a jej otwarcie kasuje zaznaczenie. Tak samo działa web. Obwódkę rysuje okno 3D.
3. W web nie znalazłem zamykania tego okna przy końcu tury. Port je zamyka, bo tak każe kryterium 5.
4. Klik własnego miasta bez jednostek nadal nic nie robi. W web otwiera panel miasta, więc czeka na D2-35.
5. Strzałki naciśnięte w oknie 3D przesuwają mapę, ale nie przechodzą po kaflach. Działa to, gdy fokus ma main, czyli normalnie po otwarciu wyboru.
6. Ludność stoi w miejscu, bo silnik nie symuluje jeszcze wzrostu miasta.

BLOKADY: brak. Bez źródła zostają panel miasta (D2-35) i podsumowanie bitwy (D2-8).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
