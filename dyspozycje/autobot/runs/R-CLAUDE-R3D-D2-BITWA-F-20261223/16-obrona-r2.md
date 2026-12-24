STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-F-20261223
GOAL: Gdy silnik rozpocznie szturm miasta, okno 3D samo otwiera bitwę, odtwarza ją do końca z akcji i klatek silnika tak jak web i zamyka się po jej zakończeniu, a klawisze bitwy działają jak w web.
ZMIANY/COMMIT: 10a4a83464 (`runtime.rs`, `siege_lead.rs`, `siege_tests.rs`, `tabela-klawisze.md`), na przebazowanych commitach rundy 1 (baza 33fa75ce5); po nim commit z tym raportem

## Odpowiedzi na zarzuty
1. PRZYJMUJĘ. Gałąź stoi na 33fa75ce51589845c94d86b363d4b37ad6775f45 (`git merge-base` zwraca ten commit). Bramki powtórzone, kryteria 11-15 niżej.
2. PRZYJMUJĘ. Numery portu w tabeli sprawdzone z kodem i poprawione, m.in. `next_speed` siege_lead.rs:411, pauza :202 i :211.
3. PRZYJMUJĘ. Wynik zapisany przez okno daje do `main` jedno zdarzenie `map3d://state-changed` (siege_lead.rs:292 i :364, runtime.rs:1095).

## Kryterium 11: konflikty
Oba powstały przy commicie „okno 3D prowadzi szturm miasta”:
- `mod.rs`, lista modułów: zostają `siege_lead`, `siege_tests` i `state_event`.
- `runtime.rs`, importy: zostają `siege_lead::{...}` i `state_event::MainEvent`.

`handle_cmd` scalił się bez konfliktu i ma zmiany obu stron: `siege.session_changed` (:1056), potem `covered` = otwarta bitwa albo otwarte okienko (:1058). Usunięcie `session_changed` nie czerwieniło żadnego testu, bo starą bitwę zamykał też nieudany krok. Dodałem `a_new_session_closes_a_paused_battle`: w pauzie kroków nie ma i zamyka ją tylko ta linia.

## Kryterium 12: szturm przy otwartym okienku wyboru
- Otwarcie bitwy zamyka okienko w obu oknach: `main` dostaje `Close`, a spóźniona odpowiedź `main` nie przełącza okien (runtime.rs:1099).
- Test `a_storm_closes_the_choice_city_or_unit` obejmuje dwie kolejności: okienko przed szturmem oraz klik na miasto po starcie szturmu, zanim okno otworzy bitwę. V, H i P działają w bitwie, 1, 2 i Esc nie idą do `main`, klik w bitwie nic nie otwiera ani nie anuluje, a po bitwie klik na mapie działa.
- Szkic z przerwanej próby sprawdziłem i wykorzystałem: pomocnik `cancel_city_pick` i test, dostosowane do `MainEvent`.

## Kryterium 15: kiedy `main` dostaje zdarzenie

| Komenda | Zdarzenie | Powód |
|---|---|---|
| Finish wysłany z okna | jedno, z generacją z odpowiedzi silnika | jedyna komenda bitwy, która zmienia stan gry |
| Finish wysłany z `main` | brak | `main` odświeża się po własnej komendzie |
| Start, skip, Abort | brak | silnik nie zmienia stanu gry (rust-port/engine/src/bridge.rs, gałąź `is_siege_battle`) |
| krok, prędkość, pauza | brak | jak wyżej; pauza nie wysyła komendy |

- Finish z okna ma dwie drogi, obie z testem: zwykły koniec walki oraz bitwa zakończona, zanim okno zdołało ją otworzyć (`a_finished_battle_that_cannot_open_is_applied_and_told`).
- Finish odrzucony przez silnik nie daje zdarzenia, bo stan gry się nie zmienia.
- `state_event.rs` i `state-event.json` bez zmian: zdarzenie jest to samo co w D2-30, a odświeżanie paneli po nim sprawdza `main.mapState.test.mjs`. Osobnego testu paneli po bitwie nie ma.

## TESTY
| Bramka | Wynik |
|---|---|
| cargo test --features gpu3d --lib | 209 zielonych, 0 czerwonych, 5 pominiętych |
| cargo test --lib bez cechy | 33 zielone |
| clippy --all-targets -D warnings, z cechą gpu3d i bez niej | czyste |
| cargo fmt --check, tsc --noEmit, git diff --check | czyste |
| node --test, lista z dispatchu | 441 zielonych, 1 pominięty (pomiar na żądanie z D2-30) |

- Kryterium 13: testy D2-5, D2-27, D2-28, D2-29, D2-30, D2-34 i D2-43 są w tych dwóch pełnych przebiegach. Diff względem bazy nie usuwa żadnego testu ani asercji.
- Pierwszy clippy z cechą był czerwony (`const` w `take_saved` wymaga nowszego Rusta niż 1.77.2). Usunąłem `const` i powtórzyłem pełny test oraz clippy z cechą. Bramek bez cechy potem nie powtarzałem: zmiany były tylko w module `gpu3d`, którego one nie kompilują.

Cofnięcie poprawki (testy `siege_tests`, `map_click`, `runtime`):

| Co cofnięto lub zepsuto | Czerwone testy |
|---|---|
| brak zdarzenia po Finish z okna | 4 |
| brak zdarzenia po Finish bitwy, która się nie otworzyła | 1 |
| zdarzenie po każdej komendzie okna | 7 |
| zdarzenie także po komendach `main` | 3 |
| bitwa nie zamyka okienka | 1 |
| `handle_cmd` bez `session_changed` | 1 (nowy test z pauzą) |
| `covered` bez okienka | 1 (test D2-43) |

## Próbne scalenie (git merge-tree)
Bez konfliktu z `claude-wip/d2-wyciek-resize` (d8df14c3e) i `claude-wip/d2-wybor-parytet` (1ff092b31).

## UWAGI
- Uwagi z rundy 1 bez zmian, poza uwagą o panelach `main` (zarzut 3) i scaleniem z D2-43 i D2-30, które są załatwione.
- Prawdziwego okna nie uruchamiano: NIE_ZMIERZONO.
- Logi: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-F-20261223/ (pliki `r2-*`). Katalog `.target` usunięty.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
