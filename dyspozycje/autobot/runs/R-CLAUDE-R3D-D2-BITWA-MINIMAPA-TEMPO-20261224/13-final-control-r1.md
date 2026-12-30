# FINAL CONTROL r1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224
GOAL: w trakcie szturmu gracz widzi w oknie 3D minimapę bitwy z rzędem Tempo jak w web; klik i przeciągnięcie przesuwają kamerę bitwy, przyciski pauzują i zmieniają prędkość.
ZMIANY/COMMIT: oceniany stan `0cb15c986d06c65ee5eb27d503d43c0a3230ea3d`. Final Control nie zmienił kodu i nie commitował.

Merge-base z bazą = `79490b82ba4dd2f8bfa8664f2b966adf4683c527` (zgodny z dispatchem). Zakres: 33 pliki, wszystkie w allowliście. `lib.rs`, `capabilities/`, `scene.rs`, `battle.rs`, renderer, `gra/` bez zmian. W katalogu runu nie ma `Cargo.toml`.

## Orzeczenia per zarzut

Zarzutów nie było, odpowiedzi nie było. Nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: brak).

## Kryteria końca

Pomiary własne na świeżym worktree tego commita, chyba że napisano „z zapisu”.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela element/pole/akcja/widoczność | Odczyt `tabela-minimapa.md` i porównanie z `git show 07d2fbd72:gra/src/battle/battleScene.ts` (11756-11965) oraz z diffem portu: elementy, dane, akcje i momenty widoczności są, różnice nazwane. AUTO: `disabled`, bez obsługi kliku, podpowiedź „ręczne dowodzenie niedostępne”; test „the button of the manual command does nothing” zielony | spełnione |
| 2. Obraz, położenie i rozmiar | `diff` pin `battleMinimap.ts` ↔ `ui/battleMinimap.ts`: różni się tylko komentarz nagłówka. `node chromium-minimapa.mjs <własny build>`: 9 układów (szerokość 230-1920, DPI 1, 1,5 i 2) po 14/14 zgodnych stanów (DOM, prostokąty, style, piksele), różnice: 0. Test Rust `the_minimap_shows_what_the_web_draws` zielony na prawdziwych szturmach | spełnione |
| 3. Klik, przeciąganie, próg, ograniczenia, prostokąt widoku | Test Rust `clicks_and_drags_of_the_page_work_like_in_the_web`: cel i odległość kamery < 1e-9 od pinu, prostokąt widoku równy, także po klawiszach i kółku. Dane testu odtworzone przeze mnie (szturm w Rust → `gen-battle-minimap.cjs`, który wykonuje kod wycięty z pinu): plik identyczny bajt w bajt. Gesty myszą w Chromium: 3 układy, wszystkie zgodne. Brak ograniczenia celu potwierdzony w pinie (listener nie woła `_clampCamTarget`) | spełnione |
| 4. Pauza, Zwolnij, Przyspiesz | Kod: przycisk pauzy i klawisz P wołają tę samą `BattleOverlay::toggle_pause` (`siege_lead.rs:305`, `runtime.rs:815`); ± i V wchodzą do jednej kolejki i jednej komendy `SetSiegeBattleSpeed`. Test Rust porównuje zegar sceny, silnik i stan przycisków po każdym kroku, w tym V i P w środku. Test jsdom: wygląd dla 10 prędkości × pauza = web | spełnione |
| 5. Mysz i fokus | Własne: przechwycenie wskaźnika i przeciąganie poza panel w Chromium, `preventDefault` w jsdom, `focusable(false)` w `panel_window.rs:496`. Z zapisu (`proba-okien-1/2.txt`): klik w minimapę → `Grab`, `Go`; przeciąganie trwa poza panelem; klik i kółko obok panelu → `map3d`; fokus `PROBA-map3d`, klawisze V i P dochodzą do `map3d` | spełnione (część okienna z zapisu, zob. niżej) |
| 6. Bezpieczeństwo | Testy `inputs_of_the_page_are_a_closed_list` i `inputs_of_the_page_end_with_the_fight` zielone. `lib.rs` i `capabilities/battle-panels.json` bez zmian. Z zapisu: `proba-wlamania.png` pokazuje odmowy `engine_command`, `gpu3d_input`, `emit`, `hide`, wejścia spoza listy i obcej bitwy | spełnione |
| 7. Częstość, koszt, znikanie | Testy: najwyżej jeden stan na klatkę, nigdy dwa równe pod rząd; następny czeka na odpowiedź strony. `perf_battle_panels`: bez zmiany mediana 1,36 µs (p99 1,87; n=16493), ze zmianą 20,96 µs (p99 52,14; n=442), 88 501 B w 442 wiadomościach. Koniec, ekran końca, przerwanie, następna bitwa i nowa gra: panel znika, stare wejście odrzucone (test zielony) | spełnione |
| 8. Testy na prawdziwej drodze, czerwienienie, próba okien | Droga szturm → dane → strona w jsdom i Chromium → `FromPage` → `PanelInbox` → kamera: zielona. Mutacje własne: 5/5 czerwonych we froncie (próg, znak przesunięcia, kraniec, `preventDefault`, `reset`), 3/3 w Rust (znak osi Z, numer bitwy, zatrzymanie na krańcu). Próba okien Xvfb: z zapisu, klik i przeciągnięcie dochodzą do modułu okna, klik obok do `map3d` | spełnione (część okienna z zapisu) |
| 9. Wcześniejsze testy, bramki, Windows | Lista testów Rust baza ↔ HEAD: 5 dodanych, 0 usuniętych. Pliki `*.test.mjs`: tylko jeden dodany. Bramki niżej: zielone. Windows: NIESPRAWDZONE, krok CI `tauri-windows-check.yml` → `cargo check --locked --features gpu3d` (istnieje, linia 103) | spełnione |

### Czego nie zmierzyłem ponownie

- **Próba okien pod Xvfb (części kryteriów 5, 6 i 8).** Powód: polecenie tej roli zakazuje uruchamiania natywnej aplikacji Tauri, a próba jest taką aplikacją. Oceniłem zapisane dzienniki dwóch przebiegów, zrzuty i kod próby (używa prawdziwego `panel_window.rs`). Dzienniki są ze sobą zgodne co do trafień.
- **Kompilacja Windows:** brak środowiska; dispatch dopuszcza NIESPRAWDZONE.

TESTY:

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` (1.100.1) | 293 passed, 0 failed, 9 ignored |
| `cargo clippy --all-targets -D warnings` z `gpu3d` i bez | 0 / 0 |
| `cargo fmt --check` | 0 |
| `node --test` (wszystkie pliki frontu) | 741: 740 pass, 0 fail, 1 skipped |
| `tsc --noEmit`, `npm run check`, `vite build` poza repo | 0 / 0 / 0 |
| `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | 0 / 0 / 0 |
| `check-new-code-en.mjs` | 0 (0 trafień, 6 ostrzeżeń, nie blokują) |
| `bramki-przed-push.mjs --base 79490b82b` | 0 (szybkie zielone; długie zostawione dla CI) |
| `git diff --check` | czysto |
| `bridge_contract` | nie uruchamiano: `lib.rs` bez zmian |

BLOKADY: brak.

## Uwagi (nie wymagają poprawki przed integracją)

1. **Konflikt przy scalaniu.** Próbne scalenie z `claude-wip/d2-mapa-ui` (`4edaf8e8e`) daje konflikt treści w `src-tauri/src/gpu3d/siege_tests.rs`. Kod produkcyjny scala się sam. Z `origin/rust-port-wip/civ3-claude-20261220` i `origin/rust-port-wip/claude-d2-mysz-przewijanie-fc` konfliktu nie ma. Orkiestrator musi zachować testy obu stron i powtórzyć `gpu3d --lib`.
2. **Fokus przy DPI 2 w zapisie próby.** Po kliku w minimapę dziennik pokazuje `FOCUS map3d false`. Skrypt w tej części nie nadaje fokusu oknu `map3d` (w częściach DPI 1 nadaje i tam fokus zostaje), a na serwerze nie ma menedżera okien. Najpewniej to skutek próby, nie kodu; to wniosek z odczytu, nie pomiar. Przy następnej próbie okien warto dodać `focus PROBA-map3d` przed klikiem w części DPI 2.
3. **Windows.** Region okna obejmuje tam także bierne panele „mur” i „siły”, więc zabiorą kliknięcie. Tabela §f to opisuje. Wymaga sprawdzenia na Windows.
4. **Kamera poza polem** po przeciągnięciu minimapy: tak robi web w pinie, port wiernie to powtarza.

RUNDY: 1/5
NASTĘPNY KROK: push na `rust-port-wip/claude-d2-minimapa-tempo-fc` i integracja orkiestratora, z uwagą 1.
DEPLOY/PUSH: NIE WYKONANO

Worktree kontrolny i `.target` usunięte.
