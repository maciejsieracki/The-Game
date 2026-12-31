# R-CLAUDE-D4-CIV-PM-COUNT-20261230 — raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-CIV-PM-COUNT-20261230
GOAL: dla każdego ustawienia kreatora liczby cywilizacji i miast-państw trafiające do generatora i na start gry w porcie są takie jak w pinie `07d2fbd72`.

Oceniany commit: `97ad0e6f3703f0d5e7769c88319ad0c75583d445`, baza `30fa6560b58c151c753109177ec25ed1dcb7d356`. Pomiary we własnym świeżym worktree (usunięty po pracy).

## Werdykt

Dla wartości, które wysyła kreator, port zgadza się z webem. Jedno ustalenie do poprawy (przypadek brzegowy spoza kreatora, ale w zakresie kryterium 3, z nieprawdziwym komentarzem w kodzie).

## Ustalenia

1. `rust-port/engine/src/domain/playable.rs:279` i `:299`: komentarz „a count above `u16::MAX` is saturated (both consumers cap it far below that)” jest nieprawdziwy dla `civTypesCount` = `"Infinity"`.
   Zmierzone na pełnym starcie (mapa `Malenki`, seed 1234): web daje 8 wiosek, port 85.
   Przyczyna: w webie `types * (1 + states)` = `Infinity`, a `placeVillages` (`map/villages.ts`, `Number.isFinite(opts.targetCount)`) przechodzi wtedy na domyślne `landHexCount / 140`; port po przycięciu do 65535 ma liczbę skończoną.
   Wektory tego nie widzą: `gen_civ_pm_count.mjs:153-154` (`portCount`) przycina wartość webu tak samo jak port, a przypadek `civ-"Infinity"` porównuje tylko liczby na mapie fixture.
   Z lektury kodu (nie zmierzone) to samo dotyczy `"1e400"`, `"+Infinity"` i liczb, przy których iloczyn się przepełnia (np. `1e308`).
   Oczekiwana poprawka: albo odwzorować web, albo (kreator takiej wartości nie wysyła) sprostować komentarz w `playable.rs` i w `10-operator-r1.md` (wiersz 39 tabeli oraz uwaga 1) i wpisać wartości nieskończone do listy nieodwzorowanych.

## Kryteria końca

| # | Kryterium | Ocena |
|---|---|---|
| 1 | Tabela ścieżki web/port | PRAWDA; sprawdzone linie się zgadzają |
| 2 | „Wyłączone” = zero miast-państw, mapa i start z 0 | PRAWDA |
| 3 | Brak pola, 0, poza zakresem, tekst jak w webie | PRAWDA z wyjątkiem ustalenia 1 i jawnie nieodwzorowanych ułamków i tablic |
| 4 | Test przez publiczne wejście mostu (`create_session`) z wektorami pinu | PRAWDA |
| 5 | Mutacja każdej poprawki czerwieni test | PRAWDA |
| 6 | Zielone `p6_d4_genopts_session`, `bridge_contract` | PRAWDA; `p6_d4_wizard_limits` nie istnieje w bazie |

## ZMIANY/COMMIT

Kod Operatora: `bb78e4f36` i raport `97ad0e6f3`. Diff wobec bazy to 16 plików, wszystkie z allowlisty; cały diff przeczytany. `gra/`, frontend, most i `first_city.rs` bez zmian. Evaluator nie zmieniał kodu i nie commitował.

## TESTY (własny przebieg, `RUSTUP_TOOLCHAIN=1.100.1`)

- Wektory wygenerowane od nowa z `git archive` pinu: plik identyczny bajt w bajt (103 przypadki, 9 gier).
- `suite_g04`: 418 passed, 0 failed, 4 ignored (nowy test i genopts w środku).
- `suite_g06`: 325 passed. `suite_guard`: 7 passed. `bridge_contract`: 66 passed.
- `rust-port/client`, `cargo test --locked`: 293 passed, 0 failed.
- `cargo fmt --check` czysto; `cargo clippy --locked --all-targets -- -D warnings` czysto.
- `generate.py`: 0 zapisanych plików (suite aktualne); `test_generate.py`: 7 OK.
- `git diff --check` czysto; `check-new-code-en.mjs --mode error`: 0 trafień.
- Frontend bez zmian, więc bramek npm nie uruchamiano.

Mutacje (cofane z kopii pliku):

| Mutacja | Wynik |
|---|---|
| „off” ignorowane | 5/103 różnic, 2 testy czerwone |
| domyślna liczba typów nie wpisana w `normalized` | 22/103, 2 czerwone |
| domyślna wg epoki startu | 6/103, 1 czerwony |
| tekst miast-państw przez zwykłe `parse` | 4/103, 1 czerwony |
| usunięty atrybut `deserialize_with` dla `civTypesCount` | 24/103, 3 czerwone |
| inna domyślna dla pustego `mapSize` | 1/103, 1 czerwony |
| usunięte odrzucanie ułamków (`capped.fract() != 0.0`) | zielone 5/5 (patrz uwaga 1) |

Dodatkowe wektory z uruchomionego pinu (poza testem Operatora):

- 91 przypadków liczb: 13 różnic, wyłącznie ułamki w `civTypesCount` (`0.5`, `.5`, `1.5`, `2.5`, `1e-7`, `65534.5`) i tablice (`civTypesCount`, `cityStatesCount`, `rivals`). Białe znaki, znaki `+`, zapisy szesnastkowe, ósemkowe i binarne, `rivals` przez `parseInt`, nietypowe etykiety map i domyślne dla epok brązu i żelaza: zgodne.
- 9 pełnych startów (`civTypesCount` 70000, 65535, 1, `true`, `"Infinity"`; „off” na `Standardowy`; brak pól w epoce żelaza; pusty `mapSize`; `"0x3"`): 8 zgodnych, różni się tylko `"Infinity"` (ustalenie 1).

## Uwagi (bez wymogu poprawy)

1. Gałąź odrzucająca ułamki nie ma testu. Zachowuje dawne odrzucenie, nie jest poprawką parytetu.
2. Raport Operatora pisze, że `cityStatesCount` różnił się wcześniej tylko dla `0x`/`0o`/`0b`. Z lektury usuniętej funkcji wynika, że także dla `inf`/`infinity` (Rust `parse` je przyjmował). Dziś jest to zgodne.
3. Nieaktualne komentarze w `playable_map_gen.rs:173` i `frontend-v2/src/main.ts:98-99` są już zgłoszone przez Operatora.

## Domknięcie

BLOKADY: brak.
RUNDY: 1/5.
NASTĘPNY KROK: Obrona (ustalenie 1), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO.

Własny worktree, `CARGO_TARGET_DIR` i pliki pomocnicze usunięte; brak własnych procesów w tle.
