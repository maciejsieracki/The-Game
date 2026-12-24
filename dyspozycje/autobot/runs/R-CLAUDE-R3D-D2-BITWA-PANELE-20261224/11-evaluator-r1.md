# Raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PANELE-20261224
GOAL: Po zakończonym szturmie gracz widzi ekran końca bitwy taki jak w web, z prawdziwym wynikiem, stratami i łupem z silnika, i to on wraca z niego na mapę.

Cel jest spełniony poza łupem, którego silnik nie liczy (ekran mówi „brak danych”). Nie znalazłem wady wymagającej Obrony. Niżej są uwagi dla Final Control i orkiestratora.

## ZMIANY/COMMIT

Oceniany commit: `68335640f5f8abde30af19f6c5d3e00c37dbd3f8`, baza `d4df7c63b4`. 21 plików, wszystkie na allowliście. Bez zmian w `gra/`, `rust-port/`, `.github/`. Kodu nie zmieniałem.

## KRYTERIA

| Nr | Wynik | Co sprawdziłem |
|---|---|---|
| 1 | PRAWDA | Tabela obejmuje wszystkie panele z dispatchu. Wyrywkowo porównałem numery linii z pinem (m.in. tryb ręczny, pasek trybu, panele oblężenia, zakończenia, ucieczka z pola): zgodne |
| 2 | PRAWDA | Wygrana, przegrana i remis z prawdziwego silnika; walka do końca i skip. Różnice względem pinu w obu plikach `ui/` to teksty, źródła danych i świadoma różnica przy remisie |
| 3 | PRAWDA | Silnik ma tylko parametr `BattleLoot`; `ai_turn_attack.rs:22` sam podaje łup i awans jako nieportowane. Kafel pokazuje „—” i „Łupy · brak danych” |
| 4 | PRAWDA | Test trzyma ekran 60 s bez zapisu; dwa zamknięcia dają jeden `Applied` |
| 5 | PRAWDA | Cisza: 5 s; odmowa i niewysłane zdarzenie: 2 s; nowa sesja: bez Finish i bez zmiany jej stanu |
| 6 | PRAWDA | „Szczegóły bitwy” działają; „Rozegraj ponownie” nieaktywne z wyjaśnieniem |
| 7 | PRAWDA z uwagą 1 | Żaden panel walki nie jest pokazany; wszystkie są opisane |
| 8 | PRAWDA | Jedno odświeżenie main; klawisze i okno wyboru działają przed ekranem i po nim. Fokus między prawdziwymi oknami: NIE_ZMIERZONO |
| 9 | PRAWDA z uwagą 2 | Wspólny fixture dla Rust i frontu; zrzuty obejrzane, przegraną wykonałem dodatkowo sam |

## TESTY

Własny świeży worktree (usunięty po pracy, `.target` też).

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 225 ok, 0 błędów, 5 pominiętych |
| `cargo clippy --all-targets -D warnings`, z gpu3d i bez | czysto |
| `cargo fmt --check` | czysto |
| `node --test` (src i tools) | 528: 527 ok, 1 pominięty |
| `npx tsc --noEmit`, `npm run check` | czysto |
| `git diff --check` | czysto |

Liczby zgadzają się z raportem Operatora.

Mutacje frontu: 7 z 8 czerwieni testy (Spacja, N i Escape pod ekranem, zamknięcie przy nowej i wczytanej grze, podwójny klik, łup jako 0). Przeszła zmiana oceny wygranej dla gracza broniącego się. Dziś to nieosiągalne: silnik zawsze podaje gracza jako atakującego (`siege_battle_apply.rs:1478`).

Mutacje Rust: z trzech, które coś mówią, czerwieni jedna (HP zniszczonego oddziału). Przeszły dwie: brak strażnika powtórnego zamknięcia (uwaga 2) i czas liczony bez odjęcia początku bitwy. Tej drugiej nie rozstrzygałem; prawdopodobnie bitwa zaczyna się od czasu 0. Dwie kolejne moje mutacje nie zmieniały zachowania, więc ich nie liczę.

Zrzuty: skrypt Operatora uruchomiony na moim worktree (prawdziwy `main.ts`, Chromium). Układ, liczby i kolory zgodne z webem. Strona web to panele z pinu na tych samych danych, nie cała scena bitwy.

Próbne scalenie: gałęzi lokalnych z dispatchu już nie ma. Z `claude-d2-szturm-przycisk-fc` konflikt w `main.ts` i `state_event.rs`; z `claude-d2-armia-lista-fc` w tych samych plikach i w `siege_tests.rs`. Zgodne z raportem. Z aktualnym zdalnym wip (`30b9e64dff`): bez konfliktów, ale nie ma w nim jeszcze tych dwóch gałęzi w ich wersjach `-fc`.

## UWAGI (bez Obrony)

1. Panele, które web pokazuje w szturmie bez ręcznego dowodzenia (boki oblężenia, pasek górny, minimapa, dziennik), mają dane w silniku, ale nie mają miejsca w porcie: strona okna 3D jest poza allowlistą. Potrzebna decyzja K9.
2. `siege_end.rs:199`: komentarz mówi, że powtórzona odpowiedź nie wysuwa okna. Kod to robi, ale test tego nie pilnuje. Przy okazji następnej zmiany wystarczy w `the_end_screen_carries_the_result_of_the_engine` po podwójnym `close_screen()` sprawdzić `w.raised == [UI_WINDOW_LABEL, WINDOW_LABEL]`. Zapis wyniku jest i tak jeden.
3. Remis w „Szczegółach”: web pisze „zwycięstwo <wróg>”, port pisze „remis”. To zgodne z wynikiem silnika, ale jest odejściem od 1:1. Właściciel powinien o nim wiedzieć (K6).
4. Teksty leżą w `src/i18n/locales/`, poza wspólnym `locales/`, więc wspólne bramki kluczy ich nie widzą. Wynika to z allowlisty; przeniesienie to K10.
5. Po scaleniu z D2-44 i D2-47 trzeba powtórzyć bramki; po scaleniu nikt ich nie uruchamiał.

NIE_ZMIERZONO: natywna aplikacja Tauri, prawdziwe wysuwanie okien.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
