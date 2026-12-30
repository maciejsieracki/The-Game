# EVALUATOR, runda 2/5

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224
GOAL: pusta plansza bitwy (bez oddziałów) z kamerą bitwy weba wygląda w porcie tak jak w webie, i pilnują tego stałe sceny web_compare. Runda 2 ocenia tylko poprawkę testu strażnika listy high i stan po scaleniu z wip.

Wynik: poprawka działa, a wszystkie pięć kryteriów rundy 2 jest spełnione. Nie mam ustaleń do naprawy.

## KRYTERIA RUNDY 2

| kryterium | wynik | dowód |
|---|---|---|
| R2-1. miejsce sceny w wierszu | spełnione | niżej, tabela mutacji; jeden wyjątek w Uwagach 1 |
| R2-2. test wykrywa zepsutego strażnika | spełnione | 5 mutacji strażnika, każda daje czerwony test tematu |
| R2-3. testy narzędzi | spełnione | `node --test tools/*.test.mjs tools/**/*.test.mjs` (z globstar): 483 zdane, 0 niezdanych, 0 pominiętych; `node tools/check-web-compare-high.mjs`: rc 0, 61 scen w SCENES, 61 w high, 0 wyjątków |
| R2-4. zakres | spełnione | `git diff e5fad4d3f HEAD`: 18 plików poza `dyspozycje/`: 17 z allowlisty rundy 1 i `tools/check-web-compare-high.test.mjs`. W `gra/`, `src-tauri`, `engine`, `view-model` i `client` 0 plików. `gpu/context.rs` ma uzasadnienie z rundy 1 (liczba próbek leży w kontekście) |
| R2-5. bramki | spełnione | `cargo +1.100.1 fmt --check` rc 0; `clippy --locked --all-targets --features gpu -- -D warnings` rc 0; `node tools/bramki-przed-push.mjs` rc 0, 17 szybkich bramek zielonych, 0 czerwonych, 0 niesprawdzonych (z actionlint i shellcheck) |

Scalenie nie zmieniło treści tematu: wiersze dodane i usunięte w `rust-port/` i `.github/` są takie same w diffie rundy 1 (6303c652a..af41d9140) i w obecnym (e5fad4d3f..HEAD). Plik strażnika `check-web-compare-high.mjs` jest bez zmian względem wip.

## MUTACJE

Uruchomione na kopii pięciu plików poza worktree, za każdym razem cały plik testów. „Test” to test zmieniony w tej rundzie.

| wariant | test |
|---|---|
| stan oceniany | zielony |
| test w wersji z wip na tym samym yml | czerwony (potwierdza wyzwalacz) |
| `owner_colors` na końcu, w środku, na drugim miejscu, na końcu ze spacją za nią | zielony |
| dodatkowy wiersz komentarza z `WEB_COMPARE_SCENES: x owner_colors` | zielony, komentarz nie jest liczony |
| zero wierszy z tą sceną | czerwony |
| zero wierszy, scena tylko w komentarzu | czerwony |
| dwa wiersze ze sceną | czerwony |
| scena dwa razy w jednym wierszu | czerwony |
| tylko nazwa z dopiskiem `owner_colors_far` | czerwony |
| `owner_colors` jako pierwsza scena w wierszu | czerwony, patrz Uwagi 1 |
| strażnik nie zgłasza brakującej sceny | czerwony |
| strażnik zgłasza, ale kończy z rc 0 | czerwony |
| strażnik pomija tylko `owner_colors` | czerwony, i jest to jedyny czerwony test w pliku |
| strażnik ignoruje `--workflow` | czerwony, i jest to jedyny czerwony test w pliku |
| strażnik nie podaje nazwy sceny | czerwony |

## UWAGI (bez żądania poprawki)

1. `tools/check-web-compare-high.test.mjs:183`: gdyby `owner_colors` stało zaraz po `WEB_COMPARE_SCENES: `, wyrażenie go nie znajdzie, bo spację zużywa wcześniejsza część wzorca. Test będzie wtedy czerwony z jasnym komunikatem, nigdy fałszywie zielony. Dispatch wymienia początek dopisków, środek i koniec, a pierwsza na liście jest `terrain`; nowe sceny dopisuje się na końcu. Dlatego nie uznaję tego za wadę.
2. Wip poszedł dalej od e5fad4d3f. Próbne scalenie z origin/rust-port-wip/civ3-claude-20261220 (`git merge-tree`, bez zapisu gałęzi) nie ma konfliktów. Na wyniku scalenia strażnik daje rc 0, a jego testy 21 zdanych i 0 niezdanych.

TESTY: jak w tabelach; dodatkowo `git diff --check e5fad4d3f HEAD` czysto. Nie uruchamiałem scen web_compare (dispatch rundy 2 wyklucza ponowny pomiar obrazu), cargo test renderera, src-tauri, client, cargo 1.88 ani clippy bez cech; dispatch rundy 2 ich nie wymaga.
ZMIANY/COMMIT: oceniany 8215e071d5b9ea45c34a642537440d6bd7ab683f; Evaluator nie zmieniał kodu i nie commitował. Worktree oceny, `.target` i pliki robocze usunięte.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
