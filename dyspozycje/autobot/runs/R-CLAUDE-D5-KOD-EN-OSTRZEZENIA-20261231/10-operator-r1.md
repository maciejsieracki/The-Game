STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-OSTRZEZENIA-20261231
GOAL: Ustalić, które ostrzeżenia check-new-code-en to fałszywe alarmy; fałszywe usunąć z reguł, prawdziwe zostawić.
ZMIANY/COMMIT: Brak zmian w regułach ani słowniku. Nie znaleziono żadnego fałszywego alarmu, więc tools/i18n/ nie zmieniano. Zapisany jest tylko ten raport (commit w worktree tematu, gałąź claude-wip/d5-kod-en-ostrz). Allowlista: tools/i18n/ (bez zmian), katalog runu (raport).

## Pomiar PRZED

Baza: 38e8e9e9 (zgodnie z dispatchem). Uruchomione na kilku rewizjach głowy:

| Głowa | Trafienia (block) | Ostrzeżenia (warn) |
|---|---|---|
| HEAD worktree (d192d85bae, dispatch) | 0 | 0 |
| origin/rust-port-wip/civ3-claude-20261220 (6910d8b4) | 0 | 0 |
| origin/rust-port-wip/claude-d5-kod-en-luki-fc (ddfbeb6e0d) | 0 | 4 |
| origin/rust-port-wip/claude-d5-kod-en-wip-fc | 0 | 1 |
| origin/rust-port-wip/claude-d5-ignorowane-3d-fc (625e500a8d) | 0 | 42 |

Liczba 42 z rejestru (poz. 110, „od bazy sprzed wip”, przy gałęzi poz. 84) odtwarza się tylko na gałęzi origin/rust-port-wip/claude-d5-ignorowane-3d-fc. Na bieżącym HEAD worktree i na wip dispatchu wynik to 0 ostrzeżeń. Dlatego 42 ostrzeżenia dotyczą kodu tej gałęzi, a nie stanu wip.

Pomiar na gałęzi ignorowane-3d (base 38e8e9e9): 0 trafień, 42 ostrzeżenia, 43 wpisy dopuszczeń (allowed) w zakresie, 25310 dodanych linii w zakresie w 182 plikach, własnych commitów 31, mode=warn. Ostrzeżenia nie blokują: tryb error też kończy się kodem 0.

## K1: spis 42 ostrzeżeń (plik:linia, słowo, klasyfikacja)

Wszystkie 42 to niezakodowane polskie rdzenie słów (słownik UNACCENTED_POLISH), trafione w kodzie, komunikatach, literałach i nazwach testów. Każde jest prawdziwe: to polski kod, identyfikator albo tekst komunikatu w nowym kodzie, który wg reguły ma być po angielsku.

tools/ignorowane-testy.mjs (22):

| Linia | Rodzaj | Słowo | Klasyfikacja i uzasadnienie |
|---|---|---|---|
| 124 | code | zamknij | PRAWDZIWE: identyfikator funkcji po polsku (`const zamknij`) |
| 134 | code | zamknij | PRAWDZIWE: wywołanie `zamknij(null)` |
| 141 | code | zamknij | PRAWDZIWE: wywołanie `zamknij(...)` |
| 144 | code | zamknij | PRAWDZIWE: wywołanie `zamknij(null)` |
| 149 | code | sprawdz | PRAWDZIWE: eksport `sprawdzListe` (nazwa polska) |
| 157 | literal | brak | PRAWDZIWE: komunikat `brak id` |
| 161 | literal | brak | PRAWDZIWE: komunikat `brak pola` |
| 174 | literal | zmien | PRAWDZIWE: komunikat `zmienne srodowiskowe...` |
| 201 | literal | brak | PRAWDZIWE: komunikat `brak powodu` |
| 220 | literal | usun | PRAWDZIWE: komunikat `usuniety` |
| 241 | literal | brak | PRAWDZIWE: tekst `brak adaptera GPU` |
| 246 | literal | brak | PRAWDZIWE: tekst `brak wyniku` |
| 362 | literal | nie ma | PRAWDZIWE: komunikat `nie ma takiego id` |
| 416 | literal | wiersz | PRAWDZIWE: tekst `wiersze libtest` |
| 419 | literal | brak | PRAWDZIWE: tekst `brak wierszy` |
| 434 | literal | brak | PRAWDZIWE: tekst `brak linii pomiaru` |
| 491 | code | wczytaj | PRAWDZIWE: funkcja `wczytajListe` |
| 494 | message | brak | PRAWDZIWE: komunikat `brak tablicy` |
| 501 | code | wczytaj | PRAWDZIWE: wywołanie `wczytajListe` |
| 505 | code | sprawdz | PRAWDZIWE: wywołanie `sprawdzListe` |
| 591 | code | wczytaj | PRAWDZIWE: wywołanie `wczytajListe` |
| 596 | code | sprawdz | PRAWDZIWE: wywołanie `sprawdzListe` |

tools/ignorowane-testy.test.mjs (20):

| Linia | Rodzaj | Słowo | Klasyfikacja i uzasadnienie |
|---|---|---|---|
| 27 | code | sprawdz | PRAWDZIWE: import `sprawdzListe` |
| 120 | test-name | sprawdz | PRAWDZIWE: tytuł testu `sprawdzListe: ...` |
| 121 | code | sprawdz | PRAWDZIWE: wywołanie `sprawdzListe` |
| 122 | code | sprawdz | PRAWDZIWE: wywołanie `sprawdzListe` |
| 123 | literal | brak | PRAWDZIWE: asercja na tekst `brak id` |
| 124 | literal | brak | PRAWDZIWE: asercja na tekst `brak pola powod` |
| 129 | code | sprawdz | PRAWDZIWE: wywołanie `sprawdzListe` |
| 130 | code | sprawdz | PRAWDZIWE: wywołanie `sprawdzListe` |
| 133 | test-name | sprawdz | PRAWDZIWE: tytuł testu `sprawdzListe: ...` |
| 136 | code | sprawdz | PRAWDZIWE: wywołanie `sprawdzListe` |
| 180 | literal | brak | PRAWDZIWE: oczekiwany tekst `brak powodu` |
| 325 | code | nie ma | PRAWDZIWE: oczekiwany tekst `nie ma takiego id` |
| 353 | code | brak | PRAWDZIWE: wzorzec `brak wierszy` |
| 375 | code | sprawdz | PRAWDZIWE: wywołanie `sprawdzListe` |
| 415 | test-name | sprawdz | PRAWDZIWE: tytuł testu `sprawdzListe: ...` |
| 418 | code | sprawdz | PRAWDZIWE: wywołanie `sprawdzListe` |
| 419 | code | sprawdz | PRAWDZIWE: wywołanie `sprawdzListe` |
| 420 | code | sprawdz | PRAWDZIWE: wywołanie `sprawdzListe` |
| 421 | code | sprawdz | PRAWDZIWE: wywołanie `sprawdzListe` |
| 438 | code | brak | PRAWDZIWE: wzorzec `brak wierszy` |

Podsumowanie K1: fałszywych alarmów 0, prawdziwych 42. Wynik nie zależy od reguł słownika, tylko od polskiego kodu i tekstów w pliku.

## K2: poprawka reguł

Nie wykonano, bo nie ma fałszywego alarmu do naprawy. Wyłączanie lub zawężanie słów z UNACCENTED_POLISH w tym przypadku ukryłoby prawdziwe trafienia (samooszukiwanie, które dispatch wyklucza). Nie dodano testów dla naprawionych fałszywych alarmów, bo nie ma takich. Mutacji nie wykonano, bo nie zmieniono reguły.

Dodatkowa uwaga: ostrzeżenia są w tools/ignorowane-testy.mjs i jego teście. To pliki poza tools/i18n/, czyli poza allowlistą tego tematu. Ich usunięcie to zmiana kodu innego działu (poz. 84 TESTY-IGNOROWANE-3D), więc nie wykonano jej tutaj.

## K3: bramki

- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 715/715 zielone, 0 niepowodzeń.
- KOD-EN --base bd30c7278d65c8fee92e973652be08d5d09b6dd9 --mode error: 0 trafień, 0 ostrzeżeń, kod wyjścia 0.
- KOD-EN --base 38e8e9e9 --head origin/rust-port-wip/claude-d5-ignorowane-3d-fc --mode error: kod wyjścia 0 (ostrzeżenia nie blokują).
- git diff --check: zielone.
- git status przed commitem: tylko raport.

## Pomiar PO

Liczby po zmianach są takie same jak przed, bo reguły i kod się nie zmieniły: 0 trafień i 0 ostrzeżeń na HEAD, 42 ostrzeżenia na gałęzi ignorowane-3d.

## Ograniczenia

- Dispatch zakłada, że 42 ostrzeżenia są fałszywymi alarmami. Pomiar tego nie potwierdza: wszystkie są prawdziwe.
- Te 42 ostrzeżenia znikną dopiero po przepisaniu tools/ignorowane-testy.mjs i jego testu na angielski. To robota tematu poz. 84, nie tego tematu.
- Worktree nie usunięto, bo dispatch tego zakazuje. Nie uruchamiano natywnej aplikacji Tauri. Nie tworzono katalogu target cargo, bo bramki nie wymagały cargo.

BLOKADY: brak blokad. Ostrzeżenia z gałęzi ignorowane-3d są prawdziwe i pozostają otwarte dla tematu poz. 84.
RUNDY: 1/10
NASTĘPNY KROK: Zamknąć temat jako wykonany bez zmian reguł. Ostrzeżenia z ignorowane-3d przekazać do tematu TESTY-IGNOROWANE-3D (poz. 84), który przepisze tools/ignorowane-testy.mjs na angielski.
DEPLOY/PUSH: NIE WYKONANO
