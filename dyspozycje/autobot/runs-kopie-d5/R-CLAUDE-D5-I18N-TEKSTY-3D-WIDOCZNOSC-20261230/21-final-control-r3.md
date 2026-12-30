STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230
GOAL: Każdy wpis NIEROZSTRZYGNIĘTY z SPIS.md ma werdykt WIDOCZNY / NIEWIDOCZNY / NIE DA SIĘ USTALIĆ z dowodem; widoczne w CZESC-D1..D6.
ZMIANY/COMMIT: Stan badany: 5448424f1c065c18e2c823da676f6633c5c8a053 (gałąź claude-wip/d5-widocznosc). Zakres d0c741083a..HEAD: 15 plików, wszystkie w katalogu runu; poza katalogiem 0 plików. Kod nie zmieniany. Brak commitu przez FC.
TESTY:
Weryfikacja zarzutów (faktyczny stan):
- Zarzut 1 (escape `|`): POTWIERDZONY. Wiersz 605 (masks.rs:275) w WERDYKTY-R2.md:627 i CZESC-D4.md:17 ma niezescapowane `\|` w treści; dzielenie po każdym `|` daje 9 pól zamiast 7 (wszystkie pozostałe wiersze tabel: spójne). Liczby oczekiwane w zarzucie (839 ND / 140 NIEWIDOCZNY) są stanem sprzed rundy 3; po R3 poprawny wynik to 765 ND / 214 NIEWIDOCZNY (patrz tabela K4).
- Zarzut 2 (krok 3(a) tylko częściowo): POTWIERDZONY. TABELA-DTO-DOM-CZESC-1.md pokrywa 33 sinki z 5 plików, sama deklaruje, że nie jest pełna; 10 sinków ma źródło wartości nieprzeczytane („?”). Jedyna rozstrzygnięta grupa to diplomacja (commit 1faeeb7be7, 74 wpisy), metoda od strony Rust.
- Zarzut 3 (tempo): POTWIERDZONY. Po 3 rundach WIDOCZNY = 0 (grep werdyktów: 0 wierszy o wartości „WIDOCZNY”), ND = 765. Przy 7 pozostałych rundach wymagane średnio ok. 110 wpisów na rundę.
- Odpowiedzi na zarzuty: brak (każdy zarzut liczony jako PRZYJMUJĘ).

Tabela K1–K5 i dopisków (pomiar na 5448424f1c):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 metoda powtarzalna | `python3 -m py_compile graf-osiagalnosci-r2.py` → OK; pełne ponowne uruchomienie grafu nie wykonane (nie zmierzono w całości) | częściowo: skrypt istnieje i kompiluje się; wynik grafu nie zreplikowany |
| K2 WIDOCZNY z łańcuchem | `grep -c` werdyktu „WIDOCZNY” w WERDYKTY-R2/R3 → 0 | spełnione (wymóg pusty) |
| K2 NIEWIDOCZNY ze wskazaniem końca łańcucha | `grep -c 'nieosiągalne'`: WERDYKTY-R2 140 linii, WERDYKTY-R3 74 linie; NIEWIDOCZNY łącznie 214 | spełnione (formalnie) |
| K3 CZESC: tylko widoczne | `grep -c 'NIEWIDOCZNY'` w CZESC-D* (wiersze danych) = 0; wszystkie wiersze CZESC to ND (D1 87, D3 40, D4 29, D6 609) | niespełnione dosłownie: 0 widocznych; pliki zawierają wyłącznie „nie da się ustalić” (dopuszczone przez K3 osobno, wymaga decyzji o formie) |
| K4 suma = nierozstrzygnięte w SPIS | SPIS.md (z gałęzi/commitu b8e3e3430f, dz. A+B): NIEROZSTRZYGNIĘTE 979 (A 124, B 855). Werdykty efektywne: 765 ND + 214 NIEWIDOCZNY = 979; 979 unikalnych kluczy (grupa, id, lokalizacja, tekst) | spełnione |
| K4 suma CZESC = ND | 87+0+40+29+609 = 765 | spełnione |
| K5 diff --check | `git diff --check d0c741083a..HEAD` → czysto | spełnione |
| K5 allowlista | `git diff --name-only d0c741083a..HEAD` poza katalogiem runu → 0 plików | spełnione |
| Dopisek r2: postęp per grupa, zakończenie | commity per runda; grupa diplomacji rozstrzygnięta; pozostałe grupy (765 ND) nie | niespełnione (nie zakończono grup) |
| Dopisek r3 krok 3(a): tabela DTO→DOM, frontend | 33 sinki z 5 plików, 10 „?” | niespełnione (niepełne) |
| Dopisek r3 krok 3(b)/(c): przypisanie wpisów do pól i rozstrzygnięcie | 74 wpisy (diplomacja) przypisane; 765 ND | niespełnione dla pozostałych grup |
| Próbka Evaluatora (10 łańcuchów na werdykt i dział) | nie leży w zakresie FC | nie zmierzono (poza zakresem FC) |

Pozostałe kryteria: nie zmierzono w pełni: pełne przeliczenie łańcuchów K2 po grafie (wymaga ponownego biegu skryptu na worktree).

BLOKADY: Brak blokad technicznych. Dwie wady merytoryczne blokują PASS: (a) wiersz 605 zepsuty dla narzędzi czytających po `|`; (b) brak pokrycia 765 wpisów tempem 1 grupa/runda. Tabela K3 wymaga decyzji o formie plików CZESC (tylko widoczne vs. ND osobno).

RUNDY: 3/10. Zużyte: 3. Ostatni werdykt: FAIL (ta runda). Decyzja wymagana: nie; zmiana metody w rundzie 4 wynika z ustaleń, nie z decyzji właściciela (chyba że orkiestrator uzna zmianę formy CZESC za decyzję: pkt 4).

NASTĘPNY KROK: Runda 4 (Operator), zgodnie z dispatchem: 
1. Escape wiersza 605 w WERDYKTY-R2.md:627 i CZESC-D4.md:17 (`\|` w treści tak, by dzielenie po nieescapowanym `|` dawało 7 pól). Po poprawce: liczenie daje 765 ND / 214 NIEWIDOCZNY (nie 839/140).
2. Krok 3(a): dokończyć tabelę DTO→DOM dla całego frontend-v2/src (sinki i pola), rozstrzygnąć 10 „?”, zanim ruszy kolejna grupa.
3. Zmiana metody (zarzut 3): rozstrzygać po polach DTO z tabeli 3(a) zamiast po jednej grupie metodą od Rust; cel: ponad 110 wpisów na rundę, z zapisem postępu per grupa.
4. Forma CZESC: doprecyzować w dispatchu, czy CZESC zawierają wyłącznie widoczne (K3 dosłownie) czy ND osobno; bez tego K3 nie da się zaliczyć.
5. Po rundzie 4: ponowny pomiar K1–K5 tą samą tabelą.

DEPLOY/PUSH: NIE WYKONANO

Werdykty zarzutów:
1. NAPRAW (escape `|` w wierszu 605 w dwóch plikach; korekta oczekiwanych liczb do 765/214).
2. NAPRAW (dokończyć krok 3(a) przed kolejną grupą w rundzie 4).
3. NAPRAW (zmiana metody i tempa w rundzie 4; fakty potwierdzone).
Żaden zarzut nie wymaga decyzji człowieka.

Usunięto: worktree FC /tmp/claude-0/s/978716030049/scratchpad/fc-Y-3D-WIDOCZNOSC-20261230-r3. Brak zmian w gra/. Brak pushu, merge, PR. Nie uruchomiono cargo ani natywnej aplikacji.
