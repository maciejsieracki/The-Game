# 10-operator-r1: R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224 (D2-52 węzeł B, D2-41)
GOAL: w trakcie szturmu gracz widzi w oknie 3D minimapę bitwy z rzędem Tempo jak w web; klik i przeciągnięcie na minimapie przesuwają kamerę bitwy, a przyciski pauzują i zmieniają prędkość.

Cel jest spełniony w testach i w próbie okien pod Xvfb. Samej gry nie uruchamiałem (zakaz), a Windows jest niesprawdzony.

## ZMIANY/COMMIT

Kod: `dea5bbd18a` na `claude-wip/d2-minimapa-tempo`; ten raport jest w następnym commicie. Baza `79490b82b`. Tylko pliki z allowlisty; `lib.rs` i `capabilities/battle-panels.json` bez zmian.

- `battle_panels.rs`: dane panelu z bitwy rysowanej w tej klatce oraz skrzynka wejść, która przyjmuje tylko trwającą bitwę.
- `panel_window.rs`: zamknięta lista wejść strony (pauza, wolniej, szybciej, naciśnięcie, przeciąganie, klik w pole). Strona dostaje tylko zmienione części stanu, a następny stan dopiero po odpowiedzi na poprzedni.
- `battle_camera.rs`: ruchy minimapy na tej samej kamerze co klawisze i mysz.
- `siege_lead.rs`: pauza tą samą funkcją co klawisz P; prędkość w jednej kolejce z klawiszem V.
- `runtime.rs`, `mod.rs`, `state_event.rs`: tylko przekazanie danych i wejścia. Panele są teraz czytane po ruchu kamery.
- Front: `ui/battleMinimap.ts` (kopia 1:1 z pinu), `battlePanels/tempoMinimap.ts`, `battlePanels/page.ts`, teksty PL i EN. Style w `battleHudTheme.ts` już były i są równe pinowi.
- Dane testów: `testdata/battle-minimap.json`. Kolumnę `web` liczy kod wycięty z pinu i uruchomiony w jsdom (`gen-battle-minimap.cjs`).
- W katalogu runu: `tabela-minimapa.md`, `chromium-minimapa.mjs`, `proba/`, `wyniki/`, `zrzuty/`.

## CO ROZSTRZYGNĄŁ WEB (pin 07d2fbd72)

- Klik i przeciąganie na minimapie NIE są ograniczane do pola, a następna klatka celu nie cofa. Robi to dopiero klawisz przesuwania albo przeciąganie pola (`battleScene.ts:10766, 10836, 11853-11871`). Kamera może więc stanąć poza polem. Port robi tak samo.
- Każdy ruch po naciśnięciu już przeciąga; próg 6 px decyduje tylko o tym, czy puszczenie jest klikiem (`:11845-11873`).
- Kółko nad panelem nic nie robi (`:3501`).

## KRYTERIA

| Kryterium | Wynik |
|---|---|
| 1. Tabela | zrobione; AUTO to jawna różnica, nagłówek rozstawiania to BRAK ŹRÓDŁA |
| 2. Wygląd i położenie | 126/126 stanów zgodnych z web w Chromium (DOM, prostokąty, style, piksele): 6 rozmiarów przy DPI 1, dwa przy DPI 2 i jeden przy 1,5 |
| 3. Kamera | 51 gestów z klawiszami i kółkiem: cel i odległość jak w kodzie pinu (różnica < 1e-9), prostokąt widoku identyczny |
| 4. Tempo | silnik, zegar i przyciski mają jedną wartość po przycisku i po klawiszu; krańce jak w web |
| 5. Mysz i klawisze | próba okien: przeciąganie trwa poza panelem, klik i kółko tuż obok idą do `map3d`, V i P działają po kliku w panel |
| 6. Bezpieczeństwo | testy odmów i próba ze strony paneli: 8 odmów, przyjęta tylko dozwolona pauza |
| 7. Dane i koszt | najwyżej jeden stan na klatkę; koszt niżej; panel znika z końcem walki, a stare wejście jest odrzucane |
| 8. Testy | dwa prawdziwe szturmy (78 chwil) i droga strona → Rust → kamera; mutacje niżej |
| 9. Bramki | zielone; Windows NIESPRAWDZONE |

## TESTY

| Bramka | PRZED | PO |
|---|---|---|
| `cargo test --features gpu3d --lib` | 287 zielonych, 9 pominiętych | 293 zielone, 9 pominiętych |
| testy frontu (`node --test`, jawna lista) | 731 zielonych, 1 pominięty | 740 zielonych, 1 pominięty |
| `npm run harness:i18n` | zielone | zielone |

- Zielone po zmianie: clippy `-D warnings` z cechą `gpu3d` i bez niej, `cargo fmt --check`, `tsc`, `npm run check`, `typecheck:harness`, `harness:i18n:mutate`, `vite build` poza repo, `git diff --check`, `check-new-code-en` (kod 0).
- `tools/bramki-przed-push.mjs`: kod 0, trzy szybkie bramki zielone. Nie uruchomił długich; z nich clippy przeszło osobno. `bridge-contract-cjs` i `i18n-testy`: NIE URUCHOMIONO, zrobi CI. `bridge_contract` nie był wymagany (`lib.rs` bez zmian).
- Mutacje: Rust 14/14 czerwonych. Jedna była najpierw zielona, więc dodałem brakujący gest i sprawdziłem ją ponownie. Front 13/14; czternasta (promień kropki) nic nie zmienia, bo na tym polu zawsze działa minimum 1,2 px.
- Zmiany w starych testach: żaden nie usunięty. Pomocnik `Window` wybiera panele boczne z większego stanu i dodatkowo sprawdza, że żadne zdarzenie się nie powtarza. Pomiar `perf_battle_panels` (pomijany) mierzy teraz także minimapę.
- **Koszt w wątku renderera** (wersja nieoptymalizowana): klatka bez zmiany 1,4 us (p99 1,9), ze zmianą 20 us (p99 55). W zmierzonym szturmie 442 zmiany na 16 935 klatek.
- **Koszt okna** (próba, 60 zmian na sekundę, bez karty graficznej): wysłanie 58 us (mediana), najdłużej 6,4 ms. Aplikacja ze stroną zużywa ok. 77-81% jednego rdzenia przy ciągłych zmianach i ok. 13-15% bez zmian. Na komputerze gracza NIE_ZMIERZONO.

## BLOKADY

Brak blokad. Uwagi:

1. **AUTO.** Ręcznego dowodzenia nie ma w porcie. Przycisk pokazuje prawdziwy tryb (zawsze AUTO), jest wyłączony i mówi o tym w podpowiedzi.
2. **Windows: kompilacja NIESPRAWDZONA, zachowanie NIE_ZMIERZONO.** Kompilację sprawdzi `tauri-windows-check.yml`, krok `cargo check --locked --features gpu3d`. Z kodu wynika różnica: skoro minimapa bierze mysz, region okna obejmuje też panele „mur” i „siły”, więc zabiorą one klik, który w web przepuszczają.
3. **Rozmycie tła** pod panelem nie działa, bo przeglądarka nie widzi obrazu 3D pod swoim oknem. Panel jest półprzezroczysty.
4. **V i przycisk ± w tej samej klatce** (16 ms): port liczy najpierw V. Wynik różni się od web tylko na krańcu drabiny.
5. **Próba z węzła A** (`WARSTWA-A/proba`) nie zbuduje się z nowym modułem okna, bo zmienił się jego konstruktor. Zastępuje ją `proba/` z tego runu.
6. **Stopka commita** ma `Claude Opus 5.6` zamiast samego `Claude` z polecenia. Ustawienia tej sesji podają dokładnie taki wiersz, a zmienić go może tylko użytkownik. Wiersz sesji bez zmian.

Próbne scalenie (`git merge-tree`):

- `claude-wip/d2-mapa-ui` (`5e4c3c5a2c`): konflikt tylko w `siege_tests.rs`. Obie gałęzie dopisały testy w tym samym miejscu na końcu pliku; trzeba zachować obie części.
- `rust-port-wip/claude-d2-mysz-przewijanie-fc` (`f1ae6b0abe`): bez konfliktów.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
