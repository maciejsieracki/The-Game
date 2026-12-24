# Evaluator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MAIN-POZYCJA-PO-DOJSCIU-20261224
GOAL: minimapa i panele main pokazują nowe pole jednostki w tej samej chwili marszu co w web, a nie przed dojściem figurki w oknie 3D.

## ZMIANY/COMMIT

Oceniony commit: `10d0d0611cc238980e6ed82c03aa7efc00592e32`, baza `924a482fc`. Kodu nie zmieniałem.
Zakres: 12 plików, wszystkie na allowliście. `runtime.rs` ma 18 dodanych i 6 usuniętych linii, `mod.rs` tylko deklarację modułu. Kod produkcyjny frontu bez zmian.

GOAL jest osiągnięty w zwykłej grze. Do naprawy zostają dwie rzeczy: zdarzenie ginie, gdy wątek okna 3D padnie w trakcie marszu, a w tabeli brakuje jednego wiersza.

## KRYTERIA

| Nr | Wynik | Podstawa |
|---|---|---|
| 1 | CZĘŚCIOWO | Reguła web zgadza się z pinem: rozkaz nie zmienia `u.q`, `u.r` (31284-31293, 31373-31429), wszystko zmienia się w ostatniej klatce (44084-44196), koniec tury przenosi figurkę od razu (43616-43666). Brakuje automatycznego wyboru następnej armii po marszu (ustalenie 2). |
| 2 | PRAWDA | `World::click` i `Arrival::order`; test sześciu marszów; rozkazy bez ruchu wychodzą od razu. |
| 3 | CZĘŚCIOWO | Przypadki sprawdzone testem albo z kodu pętli kończą się od razu lub po limicie. Wyjątek: awaria wątku okna (ustalenie 1). |
| 4 | PRAWDA | Jedno zdarzenie na rozkaz; numer sesji pochodzi z marszu; `main` czyta stan dopiero po zdarzeniu. |
| 5 | PRAWDA | Różnice są opisane, żadna komenda nie jest wstrzymana. |
| 6 | PRAWDA | Front nie dostał własnych pozycji. |
| 7 | PRAWDA | Zmieniona jest tylko chwila zdarzenia marszu w `state-event.json` i `map-press.json`. Testy sprawdzają teraz także koniec przejazdu, więc są ostrzejsze. Żaden nie został usunięty. |
| 8 | PRAWDA | Test od `WindowInput` z prawdziwym silnikiem i `tick_frame`; ta sama fixtura w teście prawdziwego `main.ts`. Cofnięcie poprawki daje 5 czerwonych testów. |

## USTALENIA

1. `src-tauri/src/gpu3d/runtime.rs`, `thread_main`, i `arrival.rs`: gdy wątek okna 3D zakończy się paniką w trakcie marszu, czekające zdarzenie ginie razem z `World`. Przed zmianą wychodziło zaraz po kliknięciu, więc to pogorszenie, a kryterium 3 mówi „nigdy nie ginie”. Operator sam zapisał je jako niespełnione (uwaga 3).
   Oczekiwane: czekające zdarzenia wychodzą także przy wyjściu z pętli i przy odwijaniu stosu po panice, np. przez strażnika z `Drop`. Profil nie ustawia `panic = "abort"`, więc `Drop` zadziała. Do tego test: panika w trakcie przejazdu daje jedno zdarzenie. Wątek zawieszony w sterowniku może zostać opisanym ograniczeniem.
2. `tabela-dojscie.md`, wiersz „Zaznaczenie na liście” (tabela rzeczy widocznych): podaje tylko klik zaznaczający i wynik ZROBIONE. W web marsz, który wyczerpał ruch i nie ma dalszego planu, na końcu zaznacza następną armię (`gra/src/main.ts:44197-44203`). W porcie zaznaczenie zostaje na jednostce po marszu: `arrival.json` „a long way” ma `movement` 0 i `selectedUnitId` 1, choć druga armia ma jeszcze ruch.
   Oczekiwane: osobny wiersz RÓŻNICA albo BRAK ŹRÓDŁA z odesłaniem do D2-25. Kodu nie zmieniać.

## UWAGI (bez naprawy w tym temacie)

- Poniżej ok. 3 klatek na sekundę `main` może pokazać pole przed figurką. To opisany skutek limitu z kryterium 3.
- Otwarcie listy armii w trakcie marszu pokazuje nowe pole od razu, ale odznaczenie przenosi wtedy też figurkę do celu, więc oba okna są zgodne.
- Ukryte okno i widok 2D: ocena z kodu (`apply_view` tylko chowa okno, pętla nie zależy od widoczności). Natywnie NIE_ZMIERZONO.
- Stopka commitów operatora zawiera nazwę modelu, wbrew dispatchowi. Operator to zgłosił; decyzja należy do orkiestratora.

## TESTY

Własny świeży worktree na ocenianym commicie.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 235 ok, 0 błędów, 6 pominiętych |
| clippy `-D warnings`, `--all-targets`, z gpu3d i bez | 0 / 0 |
| `cargo fmt --check`, `git diff --check` | czyste |
| `node --test` (src, tools) | 543 testy: 542 ok, 0 błędów, 1 pominięty |
| `npx tsc --noEmit`, `npm run check` | 0 / 0 |

Wyniki zgadzają się z raportem operatora. Liczb „przed” nie mierzyłem ponownie.

Własne mutacje (testy `map_click` i `arrival`, cofnięte przez kopię pliku):

| Mutacja | Czerwone testy |
|---|---|
| zdarzenie marszu od razu (cofnięta poprawka) | 5 |
| brak limitu | 2 |
| stałe opóźnienie 0,9 długości animacji zamiast dojścia | 2, w tym `main_hears_of_a_march_when_the_figure_arrives` |

Próbne scalenie (`git merge-tree`) z `claude-wip/d2-bitwa-panele` (`93787395b`, nowszy niż u operatora): bez konfliktów. Wyniku scalenia nie kompilowałem.

Panika wątku (ustalenie 1): wniosek z kodu, bez testu.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
