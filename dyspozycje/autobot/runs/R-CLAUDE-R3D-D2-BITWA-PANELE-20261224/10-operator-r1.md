# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PANELE-20261224
GOAL: Po zakończonym szturmie gracz widzi ekran końca bitwy taki jak w web, z prawdziwym wynikiem, stratami i łupem z silnika, i to on wraca z niego na mapę.

Cel jest spełniony z wyjątkiem łupu. Silnik nie liczy łupu po szturmie, więc kafel pokazuje „— / Łupy · brak danych”.

## ZMIANY/COMMIT

Commit kodu: `df1f0b99ecd477204c933ad4d3531f910dd7804a` (19 plików względem dispatchu `eaaa7cf119`; ten raport jest w następnym commicie).

### Jak to działa

1. Koniec walki: `gpu3d/siege_end.rs` składa wynik i okno 3D wysyła go do `main` zdarzeniem `map3d://siege-end` (`open`).
2. `controller/siegeEnd.ts` pokazuje `ui/endScreen1E.ts`, a po kliknięciu `ui/endDetails1E.ts`. Odpowiada `siegeEndShown` i okno `main` wychodzi na wierzch.
3. „Powrót na mapę” wysyła `siegeEndClosed`. Dopiero wtedy okno 3D wysyła `FinishSiegeBattle`, raz, a `main` dostaje jedno zdarzenie D2-8. Fokus wraca do okna 3D (w widoku 2D nie).
4. Dopóki ekran jest otwarty, okno 3D co 1 s pyta, czy nadal jest (`ask`).

### Skąd są dane

- zwycięzca: akcja `End`; tura i czas: ramki; HP, `dead` i `routed`: ostatnia ramka i `setup.units`;
- sumy stron: funkcja silnika `side_end_stats`; klasa oddziału: klasyfikacja silnika `SetupUnit`;
- nazwy stron: `params.civ_id` z `civs.json` dla gracza, `owner_labels` dla pozostałych.

Odpowiedź mostu nie niesie wyniku przed `Finish`: `SiegeBattleResultDto` przychodzi dopiero po zapisie. Dlatego wynik składa strona Rust okna 3D. Front liczy tylko to, co panele z webu (różnicę HP i procenty paska).

### Bitwa nie zostaje porzucona

| Co robi `main` | Kiedy okno 3D samo wysyła Finish |
|---|---|
| milczy albo jest przeładowywane | 5 s od ostatniej odpowiedzi (`SILENCE_MS`) |
| odmawia: inna sesja, błąd rysowania, strona po przeładowaniu | 2 s od końca walki, jak dotąd |
| zdarzenia nie dało się wysłać | jak przy odmowie |
| nowa lub wczytana sesja | wcale: ekran znika, nowa sesja bez zmian |

Limit liczy czas klatek okna, najwyżej 100 ms na klatkę, więc zacięcie programu go nie skraca.

### Kryteria

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `tabela-panele.md` |
| 2 | PRAWDA | wygrana, przegrana i remis z prawdziwego silnika (`testdata/siege-end.json`), walka do końca i skip; DOM równy webowi z pinu poza różnicami z listy niżej |
| 3 | PRAWDA | łup i powtórzenie bitwy opisane jako niedostępne; kandydaci K1–K10 w tabeli |
| 4 | PRAWDA | 60 s otwartego ekranu bez zapisu; podwójny i spóźniony klik daje jeden `Applied` |
| 5 | PRAWDA | `the_window_ends_the_battle_when_main_does_not_show_the_end`, `a_new_session_takes_the_end_screen_away` |
| 6 | PRAWDA | „Szczegóły bitwy” działają; „Rozegraj ponownie” nieaktywne z opisem |
| 7 | PRAWDA | bez paneli w trakcie walki: okno 3D nie ma warstwy HTML, a jego strona jest poza allowlistą; wszystkie opisane w tabeli |
| 8 | PRAWDA | odświeżenie to jedno `get_state` i `render_session`; klawisze i okno wyboru D2-43/D2-46 działają przed ekranem i po nim. Prawdziwe przejście fokusu między oknami: NIE_ZMIERZONO |
| 9 | PRAWDA | testy i mutacje niżej, zrzuty `victory-obok-web.png` i `draw-obok-web.png` |

### Różnice wobec webu

- Łup: „—” zamiast liczby. Powtórzenie bitwy: przycisk nieaktywny i inna stopka.
- Remis w „Szczegółach”: web pisze „zwycięstwo <wróg>” i oznacza wroga jako zwycięzcę. Port pisze „remis”.
- Oddział, który uciekł z pola, jest w „Szczegółach” jako „Zniszczone, 0%”, choć wraca na mapę z HP. Tak samo robi web (`battleScene.ts:9913`, `:10408`), więc zostało bez zmian. To kandydat K6 do decyzji właściciela.
- Wódz armii ma w „Szczegółach” nazwę typu zamiast tytułu: DTO nie niesie `nazwa`.
- Za ekranem widać okno `main`, a nie pole bitwy. Pole zostaje w oknie 3D.
- Podsumowanie na mapie, komunikat o wyniku i muzyka końca nie są pokazywane (K4, K7, K8).

### Uwagi do sprawdzenia

1. **Teksty poza wspólnym `locales/`.** Allowlista wymienia `src/i18n/**`, a klucze portu leżą w `locales/` w korzeniu repo. Nie wyszedłem poza listę: teksty są w `src/i18n/locales/{pl,en}/battle-end.ftl`, dostęp przez `tBattle` (`src/i18n/battleEnd.ts`). Skutek: wspólne bramki kluczy (`i18n.test.mjs`, `i18n-parity.test.mjs`) ich nie widzą. Zgodność kluczy, zmiennych i użycia sprawdza `siegeEnd.test.mjs`. Zalecam rozszerzyć allowlistę o `locales/{pl,en}/battle-end.ftl` i przenieść pliki.
2. **Brak wpisu w manifestach `tools/*.json`.** `npm run check` go nie wymaga, bo w web te pliki są w `battle/`, a nie w `ui/`. Zgodność z pinem pilnuje test DOM.
3. **Testy D2-8.** Domyślne `main` w `siege_tests.rs` odmawia pokazania ekranu, więc dotychczasowe asercje czasu (2 s) zostały bez zmian. Szturm od startu do mapy i test okna wyboru idą teraz przez otwarty ekran i jego zamknięcie.
4. **Zrzuty.** Strona web to prawdziwe panele z pinu na tych samych danych, z łupem 0. Cała scena bitwy webu nie była uruchamiana.

## TESTY

| Bramka | PRZED | PO |
|---|---|---|
| `cargo test --features gpu3d --lib` | 221 ok, 0 błędów, 5 pominiętych | 225 ok, 0 błędów, 5 pominiętych |
| `cargo clippy --all-targets -D warnings` z cechą gpu3d | nie mierzone | czysto |
| `cargo clippy --all-targets -D warnings` bez cechy | nie mierzone | czysto |
| `cargo fmt --check` | nie mierzone | czysto |
| `node --test` (src i tools) | 517: 516 ok, 1 pominięty | 528: 527 ok, 1 pominięty |
| `npx tsc --noEmit` | nie mierzone | czysto |
| `npm run check` | czysto | czysto |
| `git diff --check` | – | czysto |

Clippy bez cechy i fmt mierzone przed poprawką dwóch numerów linii w komentarzach `siege_end.rs`; test i clippy z gpu3d powtórzone po niej.

Mutacje Rust (każda czerwieni co najmniej jeden test): Finish po 2 s mimo otwartego ekranu; brak limitu ciszy; brak końca po odmowie; odpowiedź ze starym numerem; ponowne wysuwanie okna przy każdej odpowiedzi; ekran zostaje po zmianie sesji; zły zwycięzca; zgubione zdarzenie.

Mutacje frontu: 11 z 12 czerwieni od razu lub po uzupełnieniu testu (kolor remisu dostał asercję). Dwunasta pokazała zbędny warunek (`saveLoad.busy`), który usunąłem.

NIE_ZMIERZONO: natywna aplikacja Tauri, w tym prawdziwe wysuwanie okien i zachowanie WebView2 przy zminimalizowanym `main`.

### Próbne scalenie (`git merge-tree`)

Gałęzie lokalne obu tematów już nie istnieją, więc użyłem ich wersji `-fc` z `origin`.

| Z gałęzią | Konflikty |
|---|---|
| `claude-d2-szturm-przycisk-fc` (`1280c5ae35`) | `main.ts` (4 miejsca), `state_event.rs` (2) |
| `claude-d2-armia-lista-fc` (`f2db4031e8`) | `main.ts` (1), `state_event.rs` (2), `siege_tests.rs` (1) |
| lokalny wip `017eafde09` | brak |

Każdy konflikt to dwa dopiski w tym samym miejscu: trzeba zachować oba. Testów po scaleniu nie uruchamiałem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
