STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-LIMITY-KREATORA-20261224
GOAL: na mapach Malenki i Mały (kontynenty i wyspy) nie da się wybrać ani uruchomić pary cywilizacje x miasta-państwa, która w pomiarze mieści się na mniej niż 90% map; pozostałe rozmiary i typy jak w webie.
ZMIANY/COMMIT: oceniany stan 51dab091fd14812438f2f1e63294322ab1fec2ac; Final Control nie zmieniał kodu i nie commitował.
RUNDY: 6/10
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

Brak zarzutów i odpowiedzi do rozstrzygnięcia. Ustalenie F1 pochodzi z pomiaru kryteriów końca.

## F1. Epoki brązu i żelaza: kreator oferuje pary poniżej zapasu 0,90

Pomiar na prawdziwym silniku (`GetNewGameCatalog`, Kontynenty, 20% lądu; tymczasowy test w jednorazowym worktree):

| Mapa, epoka | Menu cywilizacji | Domyślna | Limity silnika | Para w CSV (gen=2) |
|---|---|---|---|---|
| Malenki, brąz i żelazo | 3, 4 | 4 | civTypesMax=4, cityStatesMax=2, cityStatesEffective=3 | (4,3) share_fits = 0,75 |
| Mały, brąz i żelazo | 4, 5, 7 | 5 | brak civTypesMax, civTypesEffective=7, cityStatesEffective=4 | (7,4) share_fits = 0,75 |

- Obie epoki są w kreatorze dostępne (`src-tauri/frontend-v2/src/ui/newGameFlow.ts:714-715`, `avail: true`).
- Na mapie Malenki para (4,3) powstaje z wartości domyślnej, bez żadnej akcji gracza poza wyborem epoki i lądu 20%.
- Przyczyna: `rust-port/engine/src/domain/new_game_limits.rs:251-254` i `279-294` liczą limit cywilizacji tylko po menu epoki kamienia. Dla Malenkich kamień oferuje 2, 3, 5, więc „pierwsza niezaliczona = 5” daje limit 4, choć 4 nigdy nie sprawdzono. Dla Małej kamień oferuje 3, 4, 6, więc 7 nie jest sprawdzane wcale.
- `tests/p6_d4_new_game_limits.rs:178-214` (`d4_limits_every_offered_pair_has_margin`) przechodzi tylko po `Some("kamien")`, więc tego nie widzi. `d4_limits_bronze_epoch_same_limits` wprost asertuje menu 3, 4.
- Reguła 7 („te same limity”) nie znosi GOAL ani reguły 3 („każda para, którą da się wybrać, mieści się w zapasie”). Da się spełnić oba bez decyzji właściciela (niżej).

Niezależny przelicznik w Pythonie (wszystkie epoki x 2 rozmiary x 2 typy x 7 udziałów lądu): kamień 0 par poniżej 0,90; brąz i żelazo po jednej parze na rozmiar (dwie wyżej).

Oczekiwana poprawka: liczyć `civ_types_max` po sumie wartości oferowanych we wszystkich epokach (Malenki 2,3,4,5,6; Mały 3,4,5,6,7). Jedna tabela dla wszystkich epok zostaje. Wynik dla Kontynentów 20%: Malenki 3 (było 4), Mały 6 (było: bez limitu). Menu epoki kamienia się nie zmienia; z brązu i żelaza znikają tylko pary 0,75.

## Kryteria końca (pomiar na 51dab091f)

| # | Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|---|
| K1 | Tabela skryptem z CSV; test porównuje z CSV | `generate.py --check` kod 0; `d4_limits_json_measurement_matches_csv` i `_table_matches_generator` zielone w pełnym `cargo test`; mutacja progu czerwieni test tabeli | spełnione |
| K2 | Regułę liczy silnik; most addytywny | diff `bridge.rs`, `main.ts`, `newGameCatalog.ts`: front tylko pyta i stosuje; `p6_d4_wizard_limits` (żądanie bez pola: brak `limits`, menu 2,3,5) zielony | spełnione |
| K3 | Test silnika po WSZYSTKICH oferowanych parach, share_fits >= 0,90 | test obejmuje tylko kamień; sonda silnika: pary (4,3) i (7,4) = 0,75 oferowane w brązie i żelazie (F1) | NIESPEŁNIONE |
| K4 | Menu bez zmian od Standardowego oraz Pangea i Ziemia | `d4_limits_outside_measurement_menu_unchanged` zielony | spełnione |
| K5 | Test frontendu: rozmiar, typ, ląd, liczba cyw., preferencje, buildParams | `main.newgame-limits.test.mjs`: 7/7; mutacja klucza pamięci podręcznej: 5 z 7 czerwonych | spełnione (w epoce kamienia) |
| K6 | DOM w Chromium: Malenki, wyspy, 20%, menu skrócone | `run-newgame-rust-path.mjs --pin-dir <edb8fb56>`: 33 przypadki, 0 niespełnionych; odczyt `limitsIslands`: civ ["2","3"], MP ["3","4"], domyślna 3 (atrapa silnika liczy z tabeli) | spełnione |
| K7 | Harness web vs port: tylko różnice od limitów | `npm run harness:newgame` kod 0: oczekiwane=139, known_bug=6, nieoczekiwane=0, nieaktualne=0; `expected-newgame-diffs.json` bez zmian w diffie | spełnione (brak nowych różnic) |
| K8 | Co najmniej 3 mutacje czerwienią testy; cofnięte kopią | M1 próg 0,50: 3 testy FAILED; M2 bez zależności MP od liczby cyw.: 4 FAILED; M3 `value_under_cap` bez obniżania: 2 FAILED; klucz cache: 5 FAILED. Samo usunięcie `Math.min` w `buildParams` zostaje zielone (7/7), przyjęte w rundzie 4 jako obrona w głąb | spełnione |
| R2-4 | KOD-EN 0 błędów | `check-new-code-en.mjs --mode error ... --push` kod 0, 0 `::error`, 3 ostrzeżenia nieblokujące | spełnione |
| R2-5 | fmt, clippy, frontend | `cargo fmt --check` 0; `cargo clippy --locked --all-targets -- -D warnings` czysto (1.100.1); `npm ci`, `npm run check` 0 (check obejmuje strażników; osobnego `typecheck` nie uruchamiałem) | spełnione w zakresie zmierzonym |
| R6 | Plik danych w loaderze i testach; pełny `cargo test --locked` | 5875 passed, 0 failed, 8 ignored, kod 0 | spełnione |

Niezmierzone: `npm run typecheck` osobno (nieuruchomiony); `bramki-przed-push --pelne` (z dopisku należy do kierownika); natywna aplikacja Tauri (zakaz).

## TESTY dodatkowe

- Merge-base z `origin/rust-port-wip/civ3-claude-20261220`: 93e2e7736 (czubek wip to już 539e8fcf9). `git diff --check` kod 0.
- Zakres diffu wobec merge-base: w allowliście z dopiskami rund.
- Zmiany rundy 6 (`loader.rs`, `data_compliance.rs`, `data_loader.rs`): tylko dopisanie pliku i liczniki 29 na 30, asercje nieosłabione.
- Wszystkie `*.test.mjs`: 822 testy, 816 pass, 5 skipped, 1 fail pliku `main.newgame-error.test.mjs` (SIGKILL, OOM cgroup przy równoległym cargo). Uruchomiony sam: 21/21.

## Werdykt

FAIL. Do naprawy F1. Zarzutów zewnętrznych brak.

BLOKADY: brak (poza F1).
NASTĘPNY KROK: runda 7, poprawka F1, potem Evaluator i Final Control.
