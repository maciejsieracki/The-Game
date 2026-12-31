# R-CLAUDE-D4-CIV-PM-COUNT-20261230 — raport Obrony, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-CIV-PM-COUNT-20261230
GOAL: dla każdego ustawienia kreatora liczby cywilizacji i miast-państw trafiające do generatora i na start gry w porcie są takie jak w pinie `07d2fbd72`.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — komentarz był nieprawdziwy. Sprostowany w `rust-port/engine/src/domain/playable.rs:279-285`, raport Operatora poprawiony (wiersz tabeli rozdzielony na wartości skończone i nieskończone, uwaga 1), dopisek przy `portCount` w `gen_civ_pm_count.mjs`. Zachowanie gry bez zmian. Wybrany wariant „sprostować”, bo kreator wartości nieskończonej nie wysyła: `gra/src/ui/newGameFlow.ts:2177-2180` i `src-tauri/frontend-v2/src/ui/newGameFlow.ts:2344-2347` dają `Math.min(Number.isFinite(civTypesCount) ? civTypesCount : typesDefault, epochCivMax)`.

### Pomiar (pin uruchomiony wobec portu przez `create_session`; `Malenki`, `kontynenty`, seed 1234, 2 miasta-państwa, „Normalny”)

| `civTypesCount` | Wioski web | Wioski port | Inne pola startu |
|---|---|---|---|
| `"Infinity"` | 8 | 85 | zgodne |
| `"+Infinity"` | 8 | 85 | zgodne |
| `"1e400"` | 8 | 85 | zgodne |
| `1e308` | 8 | 85 | zgodne |
| `1e306` | 85 | 85 | zgodne |
| `1e12` | 85 | 85 | zgodne |
| `65536` | 85 | 85 | zgodne |

Trzy pozycje, które Evaluator wywiódł z lektury kodu (`"1e400"`, `"+Infinity"`, `1e308`), są tym pomiarem potwierdzone. Sondy były tymczasowe (kopia generatora w scratchpadzie, test dopisany i przywrócony z kopii pliku).

## Uwaga dla Final Control

Po tej rundzie port nadal różni się od webu dla wartości z tabeli (start gry się udaje, różni się liczba wiosek). Dotyczy to kryterium 3 („wartości poza zakresem i tekstowe”) tylko dla wejść spoza kreatora. Jest to jawne odstępstwo, obok ułamków, tablic i obiektów. Odwzorowanie wymagałoby przeniesienia w stanie sesji informacji, której pole `u16` nie niesie (wartość 65535 z wejścia i „nieskończoność” są w nim nieodróżnialne), czyli zmiany formatu zapisu dla wartości, której gracz nie może wybrać.

## ZMIANY/COMMIT

Poprawka: `2c786ae44194327d738c4b7439d4553f9080ed10` (`playable.rs` — tylko komentarz, `gen_civ_pm_count.mjs` — tylko komentarz, `10-operator-r1.md`, dołączony `11-evaluator-r1.md`). Ten raport w osobnym commicie. Wektory JSON i testy bez zmian.

## TESTY (`RUSTUP_TOOLCHAIN=1.100.1`, na treści commita poprawki)

- `suite_g04`: 418 passed, 0 failed, 4 ignored (nowy test 5/5, `p6_d4_genopts_session` 11/11).
- `suite_g06` (`p6_m00_skeleton`): 325 passed. `suite_guard`: 7 passed. `bridge_contract`: 66 passed.
- `rust-port/client`, `cargo test --locked`: 293 passed, 0 failed (pierwszy przebieg przerwał limit czasu narzędzia po 144 testach; powtórzony w całości).
- `cargo fmt --check` czysto; `cargo clippy --locked --all-targets -- -D warnings` czysto.
- `generate.py`: 0 zapisanych plików; `test_generate.py`: 7 OK.
- `git diff --check` czysto; `check-new-code-en.mjs --mode error`: 0 trafień.
- Mutacji nie powtarzano: zmiana nie dotyka kodu wykonywanego. Frontend bez zmian, bramek npm nie uruchamiano (`npm ci` posłużył tylko do `esbuild` dla sondy).

## Domknięcie

BLOKADY: brak.
RUNDY: 1/5.
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO.

`.target`, `node_modules` frontendu w worktree i katalog sondy usunięte; brak własnych procesów w tle.
