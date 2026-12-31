# Evaluator, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.

Zakres rundy 2 jest wykonany, a liczby z raportu Operatora potwierdziły się w moich pomiarach. Nie ma ustaleń dla Obrony. Pełny silnik ma jeden czerwony test, `tauri_shell_wires_the_same_command_and_event_contract`; pochodzi z wip, nie z tego tematu.

ZMIANY/COMMIT: oceniany 79f2e90608aa964707d5623629458c8c19be7732, własny świeży worktree (usunięty). Zakres liczony wobec wip 09ee50f8a. Kodu nie zmieniałem.

## Punkty rundy 2

| Punkt | Pomiar | Wynik |
|---|---|---|
| 1. Kompilacja po scaleniu | silnik, client i src-tauri kompilują się i przechodzą testy; wariantu `Forest` nie używa już żaden kod stanu sesji | spełniony |
| 2. Podświetlenie budowy | generator uruchomiony na pinie dał `web.json` identyczny bajt w bajt; rzutowania terenu już w nim nie ma | spełniony |
| 3. Nowy kod z wip | przeczytany cały diff `rust-port/engine/src` wobec wip, miejsca z terenem w client i src-tauri przeszukane przez grep: brak założenia o 4 terenach; opis luki w `render_frame.rs:344` poprawiony; scalenie `improvement_build_state` z `build_terrain(tile)` prawidłowe | spełniony |
| 4. Kontrakt mostu | `r3d_ruch_sciezka_kontrakt` zielony, `RESPONSE_KEYS` bez zmian; jedyna zmiana w pliku to `forest: false` w literale kafla | spełniony |
| 5. Bramki | tabela w sekcji TESTY | spełniony poza porażką z wip |

Podświetlenie: różnica port–web dotyczy tylko glinianki, stadniny i owiec i wynika ze złóż w nakładce (pozycja 21). Na mapie Standardowej web wskazuje 99, 3 i 12 heksów, a bez nakładek złóż 65, 0 i 15, czyli tyle co port. Luka jest jawna: `web.json` zachowuje prawdziwy wynik webu, a osobny test pilnuje, że różnice leżą wyłącznie na heksach ze złożem w nakładce. Operator słusznie sprostował dispatch: 118 to web, 72 to port. Tak samo podawał opis luki w wip.

Tabeli „te same miasta co w starym wektorze” z raportu Operatora nie odtwarzałem poza kolumną „Przed”, która zgadza się ze starym `web.json`.

## Kryteria końca po scaleniu

| Kryterium | Wynik |
|---|---|
| 1. 8 terenów, osobny las, rzutowanie bezstratne | spełnione: `p6_d4_terrain8_state` 13/13, a nowy test porównuje też teren i las każdego kafla dwóch map z uruchomionym webem |
| 2. Ruch jak w webie | spełnione: wektory wygenerowane od nowa z pinu są identyczne bajt w bajt |
| 3. Tabela konsumentów | spełnione: raporty 10 i 12 razem obejmują wszystkie miejsca z diffu; w kodzie produkcyjnym nowy użytkownik terenu z wip to `improvement_build_state`, opisany w raporcie 14 |
| 4. Zapis | spełnione: round-trip i prawdziwy stary zapis zielone; utrata informacji opisana w raporcie 10 |
| 5. Nietautologiczność | spełnione: trzy mutacje niżej |
| 6. Znaczniki generatora 0, 1, 2 | spełnione: `p6_d4_genopts_session` zielony, `mapgen/` bez zmian |
| 7. Rozmiar `render_session` 168x120 | spełnione: 340 199 B po scaleniu, tyle samo co w rundzie 1 (przed tematem 329 652 B) |
| 8. Testy | spełnione; jedyna porażka istnieje na wip |

Mapa „wyspy” ma 578 474 B. Przekraczała limit już przed tematem (566 300 B według raportu 10), więc to osobna sprawa, opisana w rundzie 1.

Mutacje, każda osobno, plik przywrócony z kopii:

| Mutacja | Czerwone testy |
|---|---|
| Góry jako Wzgórza w `build_terrain` | 2 w `r3d_podswietlenie_budowy` |
| migracja „Forest” bez lasu | `save_from_before_the_change...` |
| rzutowanie Gór na Wzgórza | `session_map_keeps...` i 3 w `r3d_podswietlenie_budowy` |

TESTY

| Bramka | Wynik |
|---|---|
| Silnik, pełny | 617 zestawów, 5342 zielone, 1 porażka, 4 ignorowane; dwie części, bo pierwszą zatrzymał limit 2 godzin |
| Client | 239 zielonych, 0 porażek |
| src-tauri `--lib` | 44/44 |
| src-tauri `--lib --features gpu3d` | 221 zielonych, 5 ignorowanych |
| `cargo fmt --check` | czysty w silniku, client i src-tauri |
| Clippy silnika `--all-targets -D warnings` | czysty |
| `git diff --check` | czysty |

NIE_ZMIERZONO: clippy client i src-tauri, testy crate'a renderer, testy frontendu (temat nie zmienia jego plików).

Porażka `bridge_contract`: test szuka `.handle(` w treści `engine_command`, a wip przeniosło to wywołanie do osobnej funkcji (`src-tauri/src/lib.rs:207`). Test czyta tekst tego pliku. `lib.rs` i ta asercja są identyczne w 09ee50f8a i w ocenianym commicie, więc wynik na wip musi być ten sam. Na samym 09ee50f8a testu nie uruchamiałem, zrobił to Operator.

## Zakres

- Bez zmian w `gra/`, `mapgen/` i frontendzie; brak nowych `#[ignore]`.
- Pliki spoza listy nazwanej w dispatchu są wymienione w raporcie 14 i potrzebne: testy client, `session_map_features.rs`, `gpu3d/scene.rs`, `gpu3d/map_click.rs`, `testdata/state-event.json`. W `src-tauri` zmieniły się wyłącznie testy i dane testowe.
- Zmiana celu marszu z (128, 62) na (127, 62) wynika z kosztu pustyni 2, zgodnego z wektorami pinu.

## Uwagi, bez potrzeby poprawki przed Final Control

1. `src-tauri/src/gpu3d/scene.rs:3529`: asercja „brak lasu na heksie miasta” nie może już paść z powodu błędu ukrywania dekoru, bo silnik usuwa ten las przy wczytaniu. Operator to zgłosił. Las pod miastem nie występuje też w webie, a samą regułę ukrywania sprawdza `renderer/tests/decor_placement_scene.rs`.
2. `src-tauri/src/gpu3d/map_click.rs:605-607`: po zmianie zostały dwa pierwsze zdania opisu funkcji `save` o tym samym. Kosmetyka.
3. `bridge_contract.rs:1623` wymaga osobnej poprawki poza tym tematem. Do tego czasu pełny silnik nie będzie zielony, więc kierownik działu powinien to rozstrzygnąć przed integracją.

BLOKADY: brak po stronie tematu
RUNDY: 2/5
NASTĘPNY KROK: Final Control r2
DEPLOY/PUSH: NIE WYKONANO
