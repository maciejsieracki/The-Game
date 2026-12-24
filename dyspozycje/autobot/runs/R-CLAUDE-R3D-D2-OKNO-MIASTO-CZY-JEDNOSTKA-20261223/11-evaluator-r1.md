# Raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-OKNO-MIASTO-CZY-JEDNOSTKA-20261223
GOAL: Klik własnego miasta z jednostkami w oknie mapy 3D otwiera okno wyboru „miasto czy jednostka” jak w web, a wybór jednostki zaznacza ją w silniku i w obu oknach, także dla jednostek startowych w stolicy.

Cel jest osiągnięty w testach: po założeniu stolicy klik miasta pyta, wybór jednostki ją zaznacza, następny klik wysyła marsz. Kod działa jak web. Do poprawy przed Final Control są trzy drobne rzeczy: błędny opis Spacji, zastępnik maksymalnego HP i jedna linia bez testu.

ZMIANY/COMMIT: oceniany `11398666777c6c90ac768277802f109355b08532`, baza `c99cd7510e60340022e24fa50f307e8f805f5793`. Niczego w kodzie nie zmieniałem. Diff to 16 plików, wszystkie w allowliście; jedyny nowy plik Rust to `city_pick.rs`. `ui/cityUnitPick.ts` jest bez zmian i różni się od pinu tylko tekstami z tłumaczeń.

## Ustalenia

1. **Spacja przy otwartym wyborze jest źle opisana i test tego nie widzi.** `tabela-miasto-jednostka.md:64` i `10-operator-r1.md:16` mówią, że Spacja nic nie robi. W Chromium Spacja wybiera kafel „Miasto”, bo ma on fokus: w module web z pinu wywołała `onCity`, w porcie zamknęła okno. Web i port zachowują się więc tak samo, gdy fokus ma main. Spacja z okna 3D faktycznie nic nie robi, a w web wybrałaby miasto. Test `cityPick.test.mjs:252` przechodzi dla main tylko dlatego, że jsdom nie naciska przycisku Spacją. Poprawka: opisać to w tabeli i w raporcie, a nazwę testu zawęzić do „nie przełącza armii”. Dziś skutek dla gracza jest mały, po D2-35 Spacja otworzy panel miasta.
2. **Zastępnik maksymalnego HP.** `src-tauri/src/gpu3d/city_pick.rs:71`: `u.hp_max.unwrap_or(u.hp)` pokazałoby 100% zdrowia, gdyby ramka nie miała maksimum. Kryterium 2 zakazuje zastępników. Dziś silnik zawsze podaje tę wartość (`render_frame.rs:615`), więc gracz tego nie zobaczy. Poprawka: brak `hp_max` u którejkolwiek jednostki = `unit_health_percent: None`.
3. **Zamknięcie wyboru po nieudanym starcie gry nie ma testu.** `src-tauri/frontend-v2/src/main.ts:553`: po usunięciu `cityPick.close(false)` testy `cityPick` i `mapWindowKeys` zostają zielone, a tabela podaje tę linię jako ZROBIONE. Poprawka: dodać test albo usunąć linię, jeśli ten stan jest nieosiągalny.

Bez poprawki, do wiadomości:

- Dwa inne warunki można usunąć i testy zostają zielone, ale dziś powtarzają inne zabezpieczenia: sesja main w `cityPick.ts` (`deps.sessionGeneration()`, obok `saveLoad.busy`) i podgląd trasy w `runtime.rs:750` (bez zaznaczenia trasy i tak nie ma).
- Kodu `mod.rs` (`to_main`, `raise`) nie obejmuje żaden test. Operator podał to wprost. Przełączanie okien trzeba sprawdzić w natywnej aplikacji.

## Kryteria

| # | Wynik | Co sprawdziłem |
|---|---|---|
| 1 | PRAWDA z ustaleniem 1 | tabela porównana z pinem w miejscach wskazanych w dispatchu |
| 2 | PRAWDA z ustaleniem 2 | wzory jak w `main.ts:32609-32629`; mutacja ruchu czerwieni testy |
| 3 | PRAWDA | założenie stolicy klikiem, klik miasta, marsz w stanie silnika; reprezentant jak `unitAtRepresentative`. W teście Rust samo zaznaczenie robi komenda testu, drogę od okna do `select_unit` sprawdza test Node |
| 4 | PRAWDA | jedno miejsce `openCityPanel` w `main.ts`; wybór miasta tylko zamyka okno, raport i tabela mówią to wprost |
| 5 | PRAWDA | Esc, Anuluj, tło, klik mapy, wczytanie, N, klawisze 1 i 2 z obu okien; Esc z okna 3D nie trafia do silnika, gdy okno wyboru go zabrało |
| 6 | PRAWDA z ustaleniem 1 | blokada myszy, plakietek i Spacji jako przełącznika armii; N jak w web |
| 7 | PRAWDA | mutacje sprawdzania tury i sesji silnika czerwienieją; zmiany stanu przed oknem i przed wyborem są w testach |
| 8 | PRAWDA w kodzie, natywnie NIE_ZMIERZONO | `show`, `unminimize`, `set_focus` dopiero po pokazaniu wyboru |
| 9 | PRAWDA z ustaleniami 1 i 3 | testy, mutacje, własny pomiar w Chromium |

## TESTY

Własny świeży worktree na ocenianym commicie.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 165 zielonych, 0 czerwonych, 1 pominięty |
| clippy `--all-targets -D warnings`, z `gpu3d` i bez | czyste |
| `cargo fmt --check`, `git diff --check` | czyste |
| `node --test` (wszystkie pliki) | 324 z 324 |
| `tsc --noEmit`, `npm run check` | czyste |

- **Mutacje własne:** 20, z tego 17 czerwonych. Front 11 z 13 (testy `cityPick` i `mapWindowKeys`), Rust 6 z 7 (testy `map_click`). Trzy zielone opisują ustalenie 3 i pierwszy punkt „do wiadomości”.
- **Chromium:** powtórzyłem pomiar skryptem Operatora na modułach web wyjętych na nowo z pinu, przy 1280x800 i 400x700. Wszystkie 36 elementów ma to samo położenie, rozmiar, kolory i czcionkę, tekst jest identyczny. Dołożyłem próbę ze Spacją.
- **Próbne scalenie:** bez konfliktów z `claude-wip/d2-gpu-skalowanie` (`48bd826cec`, gałąź poszła dalej niż w raporcie Operatora) i z `claude-wip/d2-wyciek-resize` (`d72480c13d`). Scalonego kodu nie kompilowałem.

BLOKADY: brak. Bez źródła zostają panel miasta (D2-35) i podsumowanie bitwy (D2-8).
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1-3), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
