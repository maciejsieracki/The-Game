# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MYSZ-I-PRZEWIJANIE-MAIN-20261224
GOAL: Mysz z kilkoma przyciskami i klawisze kamery w bitwie zachowują się jak w web: puszczenie dowolnego przycisku kończy przeciąganie mapy, a klawisze kamery bitwy nie przewijają okna main.

Oba zachowania działają teraz jak w web, a bramki uruchomione lokalnie są zielone. Uwagi: natywnej aplikacji nie uruchamiałem, a jedna linia w pętli okna 3D nie ma testu jednostkowego (patrz „Do sprawdzenia przez Evaluatora”).

## ZMIANY/COMMIT

Kod: `9b9e823cac`, baza `28eaa2b11a`. Ten raport jest w osobnym, następnym commicie.

**Mysz (D2-63)**

- Przyczyna: mapa web słucha `mousedown` i `mouseup`, które przeglądarka daje dla każdego przycisku. Bitwa słucha `pointerdown` i `pointerup`, które są tylko dla pierwszego i ostatniego. Port przekazywał tylko te drugie.
- `input.js` wysyła dodatkowo `buttonDown` i `buttonUp`, gdy trzymany jest jeszcze inny przycisk. Bierze je z prawdziwych zdarzeń `mousedown` i `mouseup`.
- `camera.rs`: oba działają na mapę, a `buttonUp` kończy przeciąganie. Bitwa ich nie używa, więc jej zachowanie się nie zmieniło.
- `runtime.rs`: `buttonUp` dochodzi do kamery mapy także pod bitwą, bo web słucha na `window` (`camera.ts:228`).
- `map_click.rs`: punkt kliknięcia ustawia każde wciśnięcie, a klik daje każde puszczenie lewego (`main.ts:32213`, `:32352`). Jedno puszczenie daje najwyżej jeden klik.

Skutki uboczne zgodne z web: lewy wciśnięty przy trzymanym prawym teraz przesuwa mapę, a lewy puszczony przy trzymanym prawym jest klikiem. Wcześniej oba przypadki ginęły.

**Klawisze (D2-64)**

- `cameraKeys.ts` blokuje w bitwie akcję domyślną tych samych klawiszy co web: strzałki i WASD po `code` (wciśnięcie i puszczenie), `+` i `-` z odmianami po `key` (tylko wciśnięcie), V, H i P (tylko wciśnięcie).
- W polu tekstowym strzałki i litery działają jak zwykle. `+` i `-` w bitwie przybliżają kamerę i nie wpisują się, bo `_onKeyZoom` w web nie sprawdza celu (`battleScene.ts:10802`).
- Bez bitwy nic nie jest blokowane. Web na samej mapie też nie blokuje (`camera.ts:222-223`).

**Skąd main wie o bitwie**

Nie wiedział. Ekran końca zna tylko koniec, a stan paneli z D2-52A idzie do osobnego okna i znika przed powrotem na mapę. Pętla okna 3D wysyła więc do main zdarzenie `map3d://battle` (`true` / `false`), tylko przy zmianie. Gaśnie po końcu bitwy, po nowej grze, po wczytaniu gry oraz gdy pętla się skończy.

`state_event.rs` jest poza allowlistą, więc sygnał ma własny typ `BattleSignal` w `window_keys.rs` i własne pole w `ThreadArgs`. `main.ts` nie wymagał zmiany: `attachCameraKeys` słucha sam.

Pełna lista przypadków: `tabela-web.md`.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 284 zielone, 0 czerwonych, 8 pominiętych | 290 zielonych, 0 czerwonych, 8 pominiętych |
| testy frontu (`node --test`) | 731: 730 zielonych, 1 pominięty | 735: 734 zielone, 1 pominięty |
| clippy z `gpu3d` i bez, `--all-targets -D warnings` | nie mierzone | zielone |
| `cargo fmt --check`, `git diff --check` | nie mierzone | zielone |
| `npx tsc --noEmit`, `npm run check` | nie mierzone | zielone |
| `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | nie mierzone | zielone |
| `tools/bramki-przed-push.mjs --base 28eaa2b11a` | nie mierzone | kod 0 |

`bramki-przed-push` uruchomiło tylko szybkie bramki. `bridge-contract-cjs` i części tylko dla CI nie były uruchomione. Istniejących testów nie usunąłem ani nie osłabiłem. Fixture `map-drag`, `battle-mouse` i `map3d-input` po ponownym wygenerowaniu są identyczne.

**Mysz: nagranie z prawdziwej przeglądarki.** `gen-mouse-buttons.cjs` odtwarza w Chromium 159 154 przypadki: jeden, dwa i trzy przyciski w każdej kolejności wciskania i puszczania, na mapie i w bitwie, oraz przejścia między nimi i przycisk boczny. Na tej samej stronie działa prawdziwy `input.js` i kod web z pinu. Dwa kolejne uruchomienia dały identyczny plik. Test Node sprawdza `input.js`, a dwa testy Rust sprawdzają kamerę mapy, kamerę bitwy i kliki, krok po kroku.

**Klawisze: prawdziwy `main.ts`** w jsdom (trzy nowe testy) i pomiar w Chromium (`pomiar-przewijanie.mjs`):

| Strzałka w dół, panel z fokusem | Przesunięcie |
|---|---|
| przed zmianą, w bitwie | 40 px |
| po zmianie, bez bitwy | 40 px |
| po zmianie, w bitwie | 0 px |
| po zmianie, po bitwie | 40 px |

**Mutacje (cofane przez kopię pliku), wszystkie czerwone:**

| Mutacja | Czerwone testy |
|---|---|
| `input.js` sprzed zmiany | 1 |
| `cameraKeys.ts` sprzed zmiany | 3 |
| bez blokady przy puszczeniu klawisza | 1 |
| sygnał bitwy nigdy nie gaśnie | 3 |
| `buttonUp` zatrzymany pod bitwą | 1 |
| `buttonUp` kasuje punkt kliknięcia | 1 |

**Próbne scalenie (`git merge-tree`):** bez konfliktów z `claude-wip/d2-paski` (`31f3f16aaa`) i `claude-wip/d2-mapa-ui` (`3ba3f3bba4`). Scalonego kodu nie kompilowałem.

## Kryteria końca

| Nr | Wynik |
|---|---|
| 1 | PRAWDA: `tabela-web.md` |
| 2 | PRAWDA |
| 3 | PRAWDA: dotychczasowe testy klika, progu i `pointercancel` zielone |
| 4 | PRAWDA: testy panelu miasta (D2-40) zielone |
| 5 | PRAWDA: osobne sprawdzenie końca bitwy, nowej gry i wczytania, na prawdziwym szturmie |
| 6 | PRAWDA |
| 7 | PRAWDA dla bramek z dispatchu |

## Do sprawdzenia przez Evaluatora

- Wywołanie `battle_signal.tell(...)` w `thread_main` i `emit_to` w `mod.rs` nie mają testu jednostkowego, bo ta pętla wymaga prawdziwego okna. Testy sygnału odtwarzają kroki pętli tymi samymi funkcjami.
- NIE_ZMIERZONO: natywna aplikacja (WebView2, WebKitGTK) i fizyczna mysz. Nagranie używa zdarzeń wejścia Chromium.
- W widoku 2D w trakcie bitwy klawisze przewijają stronę jak dotąd, bo nie sterują wtedy bitwą. Web nie ma takiego stanu.
- Zmiana samego `mouse-buttons.json` nie uruchomi `frontend-v2.yml`: workflow wymienia pliki testdata z nazwy, a `.github/` jest poza allowlistą. Tak samo jest dziś z `map-drag.json` i `battle-mouse.json`.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
