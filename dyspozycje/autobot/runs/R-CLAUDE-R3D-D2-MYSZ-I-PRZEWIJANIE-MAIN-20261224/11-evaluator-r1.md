# Raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MYSZ-I-PRZEWIJANIE-MAIN-20261224
GOAL: Mysz z kilkoma przyciskami i klawisze kamery w bitwie zachowują się jak w web: puszczenie dowolnego przycisku kończy przeciąganie mapy, a klawisze kamery bitwy nie przewijają okna main.

Cel jest osiągnięty, wady w kodzie nie znalazłem. Jedyne ustalenie to nieścisły wiersz w `tabela-web.md`, bez wpływu na działanie gry. Obrona nie jest potrzebna.

## ZMIANY/COMMIT

Oceniany commit: `f7a18cd62c` (kod w `9b9e823cac`), baza `78b1f39d8e`. Przeczytałem cały diff kodu i testów poza danymi `mouse-buttons.json`; te sprawdziłem ponownym wygenerowaniem. 16 plików, wszystkie z allowlisty; `gra/`, `rust-port/` i `.github/` bez zmian. W `runtime.rs` i `mod.rs` jest tylko droga wejścia i sygnał o bitwie. Niczego nie poprawiałem ani nie commitowałem.

## Kryteria końca

| Nr | Wynik | Dowód własny |
|---|---|---|
| 1 | PRAWDA, z ustaleniem 1 | Odnośniki do `camera.ts`, `battleScene.ts` i `main.ts` porównane z pinem dla zdarzeń myszy, klawiszy i kliku |
| 2 | PRAWDA | Nagranie z Chromium odtworzone w Rust; mutacje w obie strony czerwone |
| 3 | PRAWDA | Dotychczasowe testy zielone; nowy test sprawdza najwyżej jeden klik na krok i `mouseUp` z `pointercancel` |
| 4 | PRAWDA | Test przez prawdziwy `main.ts` i pomiar przewijania w Chromium |
| 5 | PRAWDA | Testy końca bitwy, nowej gry, wczytania i końca pętli; mutacja „nigdy nie gaśnie” daje 3 czerwone |
| 6 | PRAWDA | Fixture wygenerowany ponownie jest identyczny co do bajtu: Chromium 159, 154 przypadki, zdarzenia `isTrusted` |
| 7 | PRAWDA | Tabela niżej |

## TESTY

Wszystko we własnym świeżym worktree na ocenianym commicie.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 290 zielonych, 0 czerwonych, 8 pominiętych |
| clippy z `gpu3d` i bez, `--all-targets -D warnings` | kod 0, kod 0 |
| `cargo fmt --check`, `git diff --check` | czyste |
| testy frontu (`node --test`, jawna lista) | 735: 734 zielone, 1 pominięty |
| `npx tsc --noEmit`, `npm run check` | kod 0 |
| `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | kod 0 |
| `tools/bramki-przed-push.mjs --base 28eaa2b11a` | kod 0; uruchamia tylko szybkie bramki, kroki tylko dla CI nie były uruchomione |

Liczby zgadzają się z raportem Operatora. Stanu PRZED nie mierzyłem ponownie.

**Mutacje własne:**

| Mutacja | Czerwone testy |
|---|---|
| `input.js` z bazy | 1 |
| `cameraKeys.ts` z bazy | 3 |
| bez blokady przy puszczeniu klawisza | 1 |
| front nie przyjmuje końca bitwy | 3 |
| sygnał w Rust nigdy nie gaśnie | 3 |
| `buttonUp` zatrzymany pod bitwą | 1 |
| `buttonUp` nie kończy przeciągania mapy | 2 |
| `buttonUp` kończy przeciąganie w bitwie | 1 |

**Pomiar przewijania w Chromium** (skrypt Operatora, uruchomiony samodzielnie): każda strzałka przewija panel o 40 px bez bitwy, 0 px w bitwie i znów 40 px po bitwie. Liczba wiadomości do okna 3D jest taka sama w każdym stanie.

**Próbne scalenie:** bez konfliktów z `claude-wip/d2-paski` (`31f3f16aaa`) i `claude-wip/d2-mapa-ui` (`3ba3f3bba4`). Scalonego kodu nie kompilowałem.

## Ustalenia

1. `tabela-web.md`, tabela klawiszy, wiersz „PageUp/PageDown, Home, Tab, reszta | nie”: „reszta” jest nieścisła. Web w bitwie blokuje też I (`battleScene.ts:10901-10907`) i M (`:10936-10940`), oba poza polem tekstowym i bez Ctrl/Meta/Alt, a w trybie ręcznym także Spację (`:17423-17428`). Oczekiwana poprawka: wymienić je osobno jako RÓŻNICA bez skutku (I i M niczego nie przewijają) oraz BRAK ŹRÓDŁA (tryb ręczny). Kryterium 4 dotyczy tylko strzałek, WASD oraz `+` i `-`, więc zachowanie portu jest poprawne.

## Uwagi bez poprawki

- `runtime.rs`, `battle_signal.tell(...)` w `thread_main`, oraz `emit_to` w `mod.rs` nie mają testu, bo pętla wymaga prawdziwego okna. Sprawdziłem je przez czytanie: wywołanie leży po przeładowaniu sesji, przed rysowaniem, wykonuje się w każdym obiegu, a przy wyjściu z pętli i panice działa `Drop`.
- NIE_ZMIERZONO: natywna aplikacja (WebView2, WebKitGTK) i fizyczna mysz.
- Krótkie puszczenie prawego przycisku w web odznacza jednostkę (`main.ts:32354-32357`), w porcie nie. Różnica sprzed tematu, poza GOAL, wpisana do tabeli przez Operatora.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
