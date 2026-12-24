# 10-operator-r1: R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224 (D2-52, węzeł A)
GOAL: w trakcie szturmu gracz widzi nad oknem 3D panele „mur” i „siły” takie jak w web, a klawisze i mysz nadal sterują bitwą.

## ZMIANY/COMMIT

Commit z kodem: `22bf4f4ae8` na `claude-wip/d2-warstwa-a`; ten raport jest w następnym commicie. Baza `7559aa25d`.

- `src-tauri/src/gpu3d/panel_window.rs` (nowy): okno `battle-panels`. Powstaje przy pierwszej bitwie, należy do `map3d`, bez ramki i fokusu. Pokazuje się dopiero, gdy strona narysuje stan i poda prostokąty. Tu są też kształt i obszar wejścia, ukrywanie z `map3d` i strażnik komend.
- `src-tauri/src/gpu3d/battle_panels.rs` (nowy): wartości paneli z akcji silnika.
- `mod.rs`, `runtime.rs`, `siege_lead.rs`, `siege_end.rs`, `state_event.rs`: wysłanie stanu po zmianie, zamknięcie paneli z bitwą i z pętlą, wspólna klasyfikacja jednostki.
- `lib.rs`: tylko owinięcie rejestracji komend (`guarded_commands`). Było konieczne, bo Tauri nie sprawdza uprawnień do komend aplikacji, więc nowe okno mogłoby wołać `engine_command`.
- `capabilities/battle-panels.json`: jedno uprawnienie, `core:event:allow-listen`.
- `Cargo.toml` i `Cargo.lock`: `gtk 0.18.2` i `windows 0.61.3`, obie już były w `Cargo.lock`.
- Front: `ui/siegeHud1E.ts` (z pinu; zmiany: teksty i `null`), `battlePanels/page.ts`, `battle-panels.html`, druga strona w `vite.config.ts`, `locales/{pl,en}/battle-panels.ftl`.
- Dowody w katalogu runu: `tabela-warstwa.md`, `proba/`, `chromium-panele.mjs`, `wyniki/`, `zrzuty/`.

## CO ROZSTRZYGNĄŁ WEB (pin 07d2fbd72)

- **Mysz:** panele mają `pointer-events: none` (`siegeHud1E.ts:109, 167`), więc klik, kółko i przeciąganie w panelu idą do bitwy. Obszar wejścia jest dziś pusty. Panel, który bierze mysz, działa już w mechanizmie okna (zmierzone).
- **Znikanie:** dokładnie z końcem walki, razem z ekranem końca (`battleScene.ts:10209-10238, 10631-10672`).
- **Liczby nie są na żywo:** web liczy je przy budowie muru i przy trafieniach muru lub bramy (`:4131, 7331, 7560, 7760`). Budowa muru jest przed ustawieniem oddziałów (`:3480, 3487`), więc do pierwszego trafienia panel pokazuje zera. W zmierzonym szturmie taran trafia pierwszy raz w turze 20. Port robi tak samo zgodnie ze stałą dyspozycją; wygląda to na błąd webu (kandydat K1 w tabeli).

## TESTY

| Bramka | PRZED | PO |
|---|---|---|
| `cargo test --features gpu3d --lib` | 270 zielonych, 7 pominiętych | 280 zielonych, 8 pominiętych (nowy pomiar) |
| testy frontu (`node --test`) | 668 zielonych, 1 pominięty | 674 zielone, 1 pominięty |
| `npm run harness:i18n` | **czerwone** | **czerwone, te same pozycje** (niżej) |

- Zielone po zmianie: clippy `-D warnings` z cechą `gpu3d` i bez niej, `cargo fmt --check`, `tsc`, `npm run check`, `typecheck:harness`, `vite build` poza repo (powstają `index.html` i `battle-panels.html`), `git diff --check`, `bridge_contract` (66).
- `tools/bramki-przed-push.mjs --base 7559aa25d`: kod 0, 8 szybkich bramek zielonych. Nie uruchamia długich. Z nich clippy i `i18n-testy` (6) przeszły osobno; `bridge-contract-cjs` NIESPRAWDZONE, zrobi je CI.
- **Wartości:** `testdata/battle-panels.json` to dwa prawdziwe szturmy. Oczekiwane stany liczy prawdziwe `_updateSiegeHud` wycięte z pinu; Rust daje ten sam ciąg.
- **Wygląd w Chromium obok webu:** 5 rozmiarów × 11 stanów, 55/55 zgodnych co do DOM, prostokątów, stylów i pikseli.
- **Próba okien pod Xvfb** (prawdziwy moduł okna i zbudowana strona, dwa przebiegi z tym samym wynikiem):
  - z kompozytorem i bez niego panele widać razem z obrazem 3D (zrzuty całego ekranu);
  - klik obok i w panel trafia do `map3d`, klawisz V działa po kliku w panel;
  - ukrycie i minimalizacja `map3d` chowają panele, zamknięcie `main` kończy proces;
  - cztery próby wydania komend przez stronę paneli dostały odmowę.
- **Mutacje:** front 9/9 czerwonych; Rust 10/11. Jedenasta pokazała zbędny warunek (`finished`), który usunąłem; pełne testy powtórzone po tej zmianie.
- **Koszt** (Intel Xeon 2,30 GHz, 4 rdzenie, obciążony kontener): klatka bez zmiany 0,05 us (p99 0,22), ze zmianą 14 us (p99 276); wysłanie do okna z wątku renderera, tylko po zmianie: mediana 81 us, 5 z 42 prób dłużej niż 0,4 ms, najdłużej 3,5 ms. Pierwsze pokazanie okna: 353 i 623 ms. Wersja nieoptymalizowana.

## BLOKADY

Brak blokad. Uwagi:

1. **`harness:i18n` jest czerwone już na bazie.** Siedem pozycji: `hud-bottom-bar`, `city-section-title`, `city-build-list`, `city-build-list-rival`, `stock-resource-labels`, `stock-resource-k05a` i `stock-resource-building-card`. Każda mówi to samo: widok jest już montowany, więc trzeba usunąć wyjątki „stale” i ustawić `appWiring`. Sprawdziłem to na czystym worktree bazy. Pliki nie są częścią tego tematu, więc ich nie ruszałem.
2. **Windows: kompilacja NIESPRAWDZONA, zachowanie NIE_ZMIERZONO.** W kontenerze nie ma celu Windows. Sprawdzi to `tauri-windows-check.yml`, krok `cargo check --locked --features gpu3d`. Lokalnie sprawdziłem tylko typy wywołań GDI na atrapie o sygnaturach z `windows 0.61.3`. Warunki przejścia na wgpu są w tabeli, część c.
3. **Nie uruchomiono aplikacji gry** (zakaz). Wywołania w `mod.rs` (przełączenie na 2D, zamknięcie `map3d`, język po `set_language_setting`) są sprawdzone z kodu; te same funkcje okna są zmierzone w próbie.
4. **Wayland i prawdziwy menedżer okien: NIE_ZMIERZONO.** Na Wayland paneli nie ma, jest jeden wpis w dzienniku. Minimalizację zmierzono przez ustawienie stanu okna, bez menedżera.
5. **Bez kompozytora X11** panele mają czarne rogi i nie mają cienia.
6. **Stopka commita** ma `Claude Opus 5.6` zamiast samego `Claude` z dispatchu: ustawienia tej sesji podają dokładnie taki wiersz i dopuszczają zmianę tylko na polecenie użytkownika. Wiersz sesji bez zmian.

Próbne scalenie (`git merge-tree`) z `claude-wip/d2-lista-dyplomacji` (`5071899771`) i `claude-wip/d2-nowa-gra-blad` (`7326f5754c`): bez konfliktów.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
