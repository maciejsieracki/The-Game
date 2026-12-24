STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-ZLOZA-ROZKLAD-20261224
GOAL: Rozkład złóż w porcie jest taki sam jak w webie na wielu seedach i na trzech poziomach zasobów, a strzeże tego szybki test ze statystyką z uruchomionego pinu.

## Wynik

Kryteria 1-7 są spełnione. Nie mam ustaleń do naprawy, Obrona nie jest potrzebna. Uwagi na końcu służą tylko do wiadomości.

Oceniany commit: 072ab52ad8a34d674b8613ffcfebc30d9f7df863, we własnym świeżym worktree (usunięty po ocenie).

## ZMIANY/COMMIT

Nie zmieniałem kodu i nie commitowałem. Diff wobec bazy 826b1c77b to 19 plików, wszystkie z allowlisty: nowy test, jego wektory, `Cargo.toml` i `tests/suites/README.md` jako wynik `generate.py`, katalog tematu. Brak zmian w `src/`, `gra/` i `playable*.rs`. `git diff --check` czysto.

## Kryteria

| Nr | Werdykt | Co sprawdziłem |
|---|---|---|
| 1 | spełnione | `web-sweep.json` ma 75 map w wymaganym układzie: 5 seedów Normalnie, po 2 Mało i Dużo, dla Malenki i Mały; Standardowy 3 z 4. Czwarta mapa jest jawnie NIE_ZMIERZONO z powodem, co dispatch dopuszcza. |
| 2 | spełnione | Pole i nakładka są liczone osobno według terenu, do tego epoki, pokrycie siatki, skróty 9 części i całej mapy. |
| 3 | spełnione | 0 rozbieżności, więc nie ma fazy do ustalenia. Generator portu bez zmian. |
| 4 | spełnione | 16 map, po 3 seedy na typ świata, trzy poziomy zasobów, bez `#[ignore]`. Czas 22-69 s wobec limitu 3 min. Komunikat podaje złoże i teren. |
| 5 | spełnione | Tabela w raporcie zgadza się z `pomiar/tabela.txt`. Ze źródłowych danych przeliczyłem osobno jedną wartość tabeli, złoża na wodzie, złoża poza regułą i pokrycie siatki. |
| 6 | spełnione | Trzy własne mutacje, inne niż Operatora, dały po 4 czerwone testy z 4 typów świata. |
| 7 | spełnione | Wszystkie wskazane testy zielone, wyniki niżej. |

## Pomiar własny

- **Wektory testu:** uruchomiłem generator na kodzie pinu 07d2fbd72. Wynik jest identyczny z zatwierdzonym `web-deposit-stats.json` (16 z 16 map).
- **Port na 75 mapach Operatora:** 75 równych, 0 różnych. Strony web tych map nie liczyłem od nowa poza 16 mapami testu; te 16 map w `web-sweep.json` jest takie samo jak w wektorach.
- **6 nowych map z moich seedów** (918273 i 918281; Malenki dla czterech typów, Mały dla Ziemi i Kontynentów, różne zasoby), policzone w webie i w porcie: 6 równych.
- **Ustawienia:** `genOpts` pochodzą z nagrania kreatora. Udział lądu, liczba cywilizacji 5 / 6 / 7 i poziomy gęstości zgadzają się z kodem `newGameFlow.ts` w pinie.
- **Liczby z raportu Operatora potwierdzone:** glina poza regułą na Ziemi 1669 z 4675, sól 86 z 834, pełny pakiet 2605 z 2606 komórek, złoża na wodzie 0, na pozostałych typach świata 0 złóż poza regułą.
- **Przyczyna gliny bez rzeki:** skrypt faz uruchomiony ponownie daje 0, potem 8 po pierwszym `ensureRiverOutlets` i 56 po drugim. To zachowanie webu.

## TESTY

- `p6_d4_deposit_stats`: 5 passed (69 s przy równoległym liczeniu webu, 22 s bez niego).
- `suite_guard`: 7 passed.
- `p6_d4_golden_maps` (trzy rozmiary) i `p6_d4_genopts_session`: 27 passed, 175 s.
- `p6_m02_deposit_river`: 7 passed.
- `cargo fmt --check`: czysto. `cargo clippy --locked --all-targets -- -D warnings`: czysto. `generate.py --check`: OK.
- Wszystkie te testy i clippy biegły na końcowym stanie commita. Zamyka to zastrzeżenie Operatora, że część bramek uruchomił przed podmianą wektorów.

Mutacje (cofnięte przez kopię pliku, `src/` bez różnic po każdej):

| Mutacja | Czerwone testy (z 4 typów świata) |
|---|---|
| rzadkość soli × 1,02 | 4 |
| sól bez warunku lądu przy wodzie | 4 |
| cyna wyjęta z domykania siatki złóż | 4 |

## Uwagi do wiadomości (bez poprawki w tym temacie)

- Standardowy / Wyspy ze statystyką złóż pozostaje NIE_ZMIERZONO. Przekroczenia limitu 10 min nie powtarzałem, opieram się na logu Operatora. Równość całej mapy dla tego układu strzeże `p6_d4_golden_maps_168x120` na innych seedach.
- W danych webu są nieliczne osierocone epoki: `zelazo:2` 8 razy, `cyna:2` 13, `cyna:3` 1 oraz epoka 2 bez złoża 4 razy, łącznie na 75 mapach. Port ma to samo. Raport Operatora podaje je tylko w `pomiar/tabela.txt`. Mogą mieć znaczenie dla pozycji 22 (`ensureDepositEraMeta`).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
