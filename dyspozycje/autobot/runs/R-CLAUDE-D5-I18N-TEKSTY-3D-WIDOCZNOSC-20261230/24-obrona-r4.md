STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230
GOAL: Obrona rundy 4 wobec czterech zarzutów Evaluatora (ocena r3): poprawka plik:linia w WERDYKTY i CZESC-D*, sekcje WIDOCZNE w CZESC-D*, naprawa nagłówka WERDYKTY-R3, odpowiedź na krok 3(a)-(c) dispatchu r3. Bez zmian w kodzie, `gra/`, SPIS.md, WERSJE.md i cudzych sekcjach rejestru.
ZMIANY/COMMIT: Allowlista: katalog runu. Zmienione pliki: `WERDYKTY-R2.md`, `WERDYKTY-R3.md`, `CZESC-D1.md`, `CZESC-D2.md`, `CZESC-D3.md`, `CZESC-D4.md`, `CZESC-D6.md`, nowy `24-obrona-r4.md`. Nie dodano `19-evaluator-r3.md` (plik Evaluatora, nieśledzony, poza zakresem tej rundy). Commit w `claude-wip/d5-widocznosc`; SHA w polu commit odpowiedzi strukturalnej. Zakres wierszy: WERDYKTY-R2 52 wiersze poprawione + 2 oznaczone; CZESC-D6 46 wierszy poprawionych; CZESC-D3 3 wiersze poprawione + 2 oznaczone; WERDYKTY-R3 tylko nagłówek.
TESTY:
- Metoda sprawdzenia (skrypt `scratchpad/r4/relinia.py`, poza repo): dla każdego wiersza z plik:linia w WERDYKTY-R2/R3 i CZESC-D* sprawdzano, czy 20 pierwszych znaków treści PL (po zdjęciu `\|`) występuje w oknie −6..+5 linii od cytowanej linii w `rust-port/<plik>`. Wiersze niespełniające warunku: poprawiano na najbliższe wystąpienie tekstu w pliku.
- Wynik przed poprawką: 1818 wierszy (liczone z powtórzeniami między WERDYKTY-R2 i CZESC-D*), 1713 zgodnych, 101 do poprawki, 4 bez tekstu w pliku. Po poprawce: 1814 zgodnych, 0 do poprawki, 4 nierozstrzygnięte (2 wiersze w WERDYKTY-R2, 2 w CZESC-D3, wszystkie `bridge.rs:2145` i `bridge.rs:2426`).
- Wiersze nowo wskazane (WERDYKTY-R2, 52): playable.rs 49 (m.in. Średnia 452/454/456, Łatwy/Normalny/Trudny w bridge.rs 1232/1234/1235). Dla tekstów występujących w pliku wielokrotnie (np. `Średnia`, `Sesja {} · {} · mapa {}`) wybrano najbliższe wystąpienie; to jedyne miejsce, gdzie wskazanie jest z natury niejednoznaczne.
- CZESC-D6: 46 wierszy poprawionych (wszystkie playable.rs). CZESC-D3: 3 wiersze bridge.rs poprawione (1188→1232, 1190→1234, 1191→1235).
- Różnica względem liczby zarzutu: moja reguła wskazuje 54 wiersze WERDYKTY-R2 do poprawy (49 playable + 5 bridge), zarzut podaje 51 (46 + 5). Różnicy 3 wierszy playable nie odtworzyłem; wszystkie 52 zmienione wiersze mają w nowej linii cytowany tekst.
- Liczby K4 po zmianach: WERDYKTY-R2 `NIE DA SIĘ USTALIĆ` 839, `NIEWIDOCZNY` 140, łącznie 979 (9 pól po podziale escape-aware, 7 właściwych); WERDYKTY-R3 `NIEWIDOCZNY` 74; po rundzie 3: ND 765 (D1 87, D3 40, D4 29, D6 609), NIEW 214. CZESC-D1 87, D2 0, D3 40, D4 29, D6 609 wierszy; `WIDOCZNY` w CZESC-D* = 0.
- Escape `\|` w WERDYKTY-R2 wiersz 605 (`masks.rs:275`) i CZESC-D4: obecny (poprawka z e07bc3c); wszystkie wiersze WERDYKTY-R2/R3 i CZESC-D* mają po podziale escape-aware właściwą liczbę pól.
- `git diff --check`: czysto (rc=0) przed commitem.
- Nie uruchamiano cargo, npm ani build. Brak zmian kodu, więc bramki kodu nie dotyczą.

ZARZUT 1 (plik:linia): PRZYJMUJĘ, z wyjątkiem 2 wierszy opisanych w BLOKADY.
ZARZUT 2 (sekcja WIDOCZNE): PRZYJMUJĘ. Dodano `## WIDOCZNE (liczba: 0)` przed tabelą w CZESC-D1, CZESC-D2, CZESC-D3, CZESC-D4, CZESC-D6, oraz `## NIE DA SIĘ USTALIĆ (liczba: N)` z N = 87, 0, 40, 29, 609. Dowód: `grep -n 'WIDOCZNE' CZESC-D6.md` → wiersz 8 `## WIDOCZNE (liczba: 0)`.
ZARZUT 3 (krok 3(a)-(c) poza częścią 1): DO DECYZJI CZŁOWIEKA. Stan bez zmian w tej rundzie: WIDOCZNY = 0, ND = 765. Liczba 167 z 22-operator-r4.md nie została potwierdzona: moje zliczenie `grep -rlE 'textContent|innerHTML|innerText|title=|fillText' --include=*.ts` w `src-tauri/frontend-v2/src` daje 145 plików (wzorzec Evaluatora `textContent|innerHTML|title=` daje 145 też w moim zliczeniu, nie 134); plików `.ts` ogółem 295. Wybór metody (pola DTO czy pliki frontendu) należy do właściciela; w tej rundzie nie wykonano kroku 3(a) dalej.
ZARZUT 4 (nagłówek WERDYKTY-R3): PRZYJMUJĘ. Nagłówek ma teraz `| # | tabela | plik:linia | treść PL | werdykt | łańcuch / koniec łańcucha | dział |` (7 pól), separator `|---|---|---|---|---|---|---|`. Wszystkie 74 wiersze mają 7 pól. Dowód: `sed -n 7,8p WERDYKTY-R3.md`.

BLOKADY:
- Wiersze WERDYKTY-R2 `bridge.rs:2145` i `bridge.rs:2426` oraz CZESC-D3 te same wiersze (372 i 373 w SPIS.md) cytują tekst `declare_war: wiring stanu dyplomacji poza zakresem tematu CRED-HAK-WYPOWIEDZENIE-IMPL-Q1`, którego nie ma w bieżącym commicie: `git grep 'declare_war: wiring' e07bc3c7fa -- rust-port` → 0 trafień; w `bridge.rs:2145` i `:2426` jest inny kod. Historia: `git log -S'declare_war: wiring' -- rust-port` → ff63923360 (WIP r1), 3770adc9e0, eb158d047a (ostatnia zmiana liczby wystąpień). Nie da się wskazać właściwego plik:linia z bieżącego commita. Dopisano adnotację UWAGA r4 w tych czterech wierszach; werdykt NIE DA SIĘ USTALIĆ pozostawiono, bo zmiana werdyktu zmienia K4. Decyzja: DO DECYZJI CZŁOWIEKA (właściciel D5 / korekta SPIS.md, poza allowlistą tej rundy).
- Zarzut 3: tempo i metoda kroku 3(a)-(c), patrz wyżej.
- Brak BLOCK technicznego.

RUNDY: 4/10 (obrona rundy 4; zużyte 4 z 10; ostatni werdykt Evaluatora: PASS-WITH-NOTES r3)
NASTĘPNY KROK: Final Control rundy 4 (sprawdzenie: `relinia.py` dry-run daje 0 poprawek i 4 nierozstrzygnięte; liczby K4 839/140/74). Przed rundą 5 właściciel rozstrzyga metodę kroku 3(a) (pola DTO czy pliki frontendu) i korektę wpisów `bridge.rs:2145/2426`.
DEPLOY/PUSH: NIE WYKONANO
