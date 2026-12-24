# FINAL CONTROL, runda 2

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PANELE-20261224
GOAL: Po szturmie gracz widzi ekran końca bitwy jak w web, z wynikiem, stratami i łupem z silnika, i to on wraca z niego na mapę.
ZMIANY/COMMIT: sprawdzony stan 93787395b8946982938f0933eeb809603f56d412, 6 commitów nad bazą 31f10b0000 (merge-base = baza). 22 pliki, wszystkie w allowliście z dopiskiem rundy 2; `gra/`, `rust-port/`, `.github/` i `city-attack.ftl` bez zmian. Final Control nie zmienił kodu.

## Orzeczenia per zarzut

1. ODDAL (naprawione). Gałąź stoi na nowej bazie. Diff zachowuje obie strony w `main.ts`, `state_event.rs` i `siege_tests.rs`; żadna nazwa testu Rust z bazy nie zniknęła (212 → 217). Bramki zielone. Próbne scalenie z `claude-wip/d2-main-pozycja` (10d0d0611c) bez konfliktów.
2. ODDAL (naprawione). Teksty są w `locales/{pl,en}/battle-end.ftl` i idą wspólną funkcją `t`; `tBattle` i `src/i18n/locales` nie istnieją, `src/i18n` bez różnic względem bazy. Usunięcie `bend-routed` z en: 3 testy czerwone, w tym 2 wspólne bramki. Literówka w kluczu w `endScreen1E.ts`: 5 testów czerwonych, w tym „every key used by the front sources exists in pl and en”.
3. ODDAL (naprawione). Testy obu połówek istnieją i korzystają ze wspólnych fixture. Cofnięcie `closeChoices` oraz każdego z dwóch warunków `!siegeEnd.active` w `canUse` (osobno) czerwieni test nacisku mapy.
4. ODDAL (naprawione). Usunięcie `|| desk.closed` w `siege_end.rs`: 2 testy czerwone. Drugi Finish: w mojej mutacji 16 testów czerwonych (odpowiedź podaje 14; mutacja nie musi być ta sama, teza się broni). `tabela-panele.md`: BS:18965 to w pinie `_updateSelectedPanel`.

Do poprawy (NAPRAW): brak. Nowych decyzji człowieka: brak; remis w „Szczegółach” zgłoszono wcześniej i dispatch zostawia go bez zmian.

## Kryteria końca (K1)

„Rust” = `cargo test --features gpu3d --lib`; „front” = `node --test $(find src tools -name '*.test.mjs')`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela paneli | Odczyt `tabela-panele.md`: wszystkie wymienione panele, źródła i stany. `git show 07d2fbd72:…` dla 42 numerów linii BS i sprawdzenie 5 numerów silnika: zgodne z opisem | spełnione |
| 2. Ekran przy każdym zakończeniu, pola i układ jak w web, liczby z silnika | Rust: `the_end_screen_carries_the_result_of_the_engine` (wygrana, przegrana, remis; walka do końca i skip) ok. Front: „victory…”, „defeat and draw”, „the same elements, styles and texts as the panels of the web” (porównanie HTML z pinem) ok. Front tylko formatuje i odejmuje HP do wyświetlenia, jak web | spełnione |
| 3. Brak zmyślonych pól | Test „victory…”: kafel „— / Łupy · brak danych”. W tabeli K1, K2, K3 i K5 wskazują brak w silniku | spełnione |
| 4. Zapis po zamknięciu, Finish raz | Rust: `storm_to_the_map` trzyma pole 600 klatek (60 s) bez zapisu, potem 1 zapis; powtórzone i spóźnione zamknięcia = 1 zapis. Front: potrójny klik = 1 odpowiedź. Usunięcie strażnika w `onFinish`: 4 testy czerwone | spełnione |
| 5. Bitwa nie zostaje porzucona | Rust: `the_window_ends_the_battle_when_main_does_not_show_the_end` (cisza: 5 s, pytanie co 1 s; odmowa: ok. 2 s; niewysłane zdarzenie) i `a_new_session_takes_the_end_screen_away` (0 zapisów w nowej sesji) ok. Limit opisany w nagłówku `siege_end.rs` | spełnione |
| 6. Szczegóły i „Rozegraj ponownie” | Front: HP przed i po, los i liczności z fixture; przycisk nieaktywny z opisem, ok | spełnione |
| 7. Panele w trakcie walki | Tabela, sekcja 3: opis i kandydaci (K9). Okno 3D nie ma warstwy HTML, a jego strona jest poza allowlistą | spełnione |
| 8. Powrót na mapę | Rust: `assert_told(1)`, `raised == [UI, MAP]`, `assert_map_is_back`. Front: jedno `get_state` + `render_session`, potem N i Escape działają; „the choice city or unit? works before and after the screen” ok | spełnione |
| 9. Testy i wygląd | Prawdziwy silnik i prawdziwy `main.ts` na wspólnym `siege-end.json`; mutacje czerwienią. Obejrzane `victory-obok-web.png` i `draw-obok-web.png`: układ jak w web, różnice tylko opisane (łup, powtórka, remis) | spełnione |
| 10. Nowa baza | `git merge-base HEAD 31f10b0000` = baza; konflikty opisane w odpowiedzi 1, obie strony obecne w diffie | spełnione |
| 11. Teksty we wspólnym `locales/` | Zarzut 2: dwie mutacje czerwienią wspólne bramki | spełnione |
| 12. Pełna droga gracza | Rust `from_the_click_on_the_city_to_the_map_through_the_end_screen` ok; front „a click on a foreign city, the storm, the end screen, the map…” ok: jeden szturm, jeden zapis, jedno odświeżenie | spełnione |
| 13. Nacisk mapy i okno ataku pod ekranem | Front „nothing of the map gets through the screen…” ok, 3 mutacje czerwienią; Rust: 100 klików w miasto pod ekranem bez zdarzenia | spełnione |
| 14. Powtórzone zamknięcie, numer linii | Zarzut 4: mutacje 2 i 16 testów czerwonych; BS:18965 zgodne z pinem | spełnione |
| 15. Testy i bramki na nowej bazie | Rust 238 ok, 0 błędów, 6 pominiętych; żaden test nie usunięty, zmienione testy D2-8 dostały dodatkowe asercje; `git merge-tree` z `d2-main-pozycja` bez konfliktów | spełnione |
| Bramki | clippy `--all-targets -D warnings` z gpu3d i bez: 0; `cargo fmt --check`: 0; front 570: 569 ok, 0 błędów, 1 pominięty; `tsc --noEmit`: 0; `npm run check`: bez niezgodności; `git diff --check`: czysto | spełnione |

Niezmierzone:
- Natywne okno Tauri (fokus i kolejność okien w systemie): uruchamianie zabronione w dispatchu. Zmierzono tylko wybór okna przez `siege_end::answer`.
- Zrzutów Chromium nie robiłem ponownie. Oba pochodzą z rundy 1 (b7c9beb031); po niej w panelach zmieniło się tylko źródło tekstów, a zgodność HTML z pinem sprawdza test na obecnym stanie.
- Próbnego scalenia z `d2-szturm-przycisk` i `d2-armia-lista` (wymóg z rundy 1) nie da się powtórzyć: tych gałęzi nie ma już lokalnie, a oba tematy są w nowej bazie.

TESTY: jak w tabeli. Mutacje cofnięte, worktree kontrolny i `.target` usunięte.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
