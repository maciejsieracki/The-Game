# Evaluator r6 — R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
GOAL: Ocenić commit 4fe62ba86 (runda 6): trzy punkty dopisku rundy 6 (poprawka liczby seedów w raporcie 14, komentarze i komunikaty po angielsku bez zmiany logiki i bajt w bajt agregatu, liczby zapasu w podsumowaniu TABELA-LIMITOW.md) oraz bramki i allowlista. Nowych pomiarów i zmian w kodzie nie wykonywano.
ZMIANY/COMMIT: Ocenione 4fe62ba86 (rodzic c9a68de70, merge bazy 8eb11b5a6). Zmiany rundy 6 vs 8eb11b5a6: 16 plików, wszystkie w allowliście: runs/R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223/ (00-dispatch.md, 14-operator-r2.md, 30-operator-r6.md, TABELA-LIMITOW.md), tests/p6_d4_civ_capacity.rs, tests/p6_d4_civ_capacity_data/agregat.py, tests/suites/README.md i g04–g12.rs (przez generate.py). Względem wip 4b47c471d: 0 plików poza allowlistą; gra/ nietknięte; pliki CSV danych bez zmian (0 zmienionych w rundzie 6). Commity tematu 8ed5fe885…4cea771b8 też nie wychodzą poza allowlistę.
TESTY:
- Niezależny worktree: --detach 4fe62ba86 (usunięty po ocenie), własny CARGO_TARGET_DIR (usunięty).
- Logika kodu: usunięto komentarze i porównano strukturę. Rust: lista literałów różni się wyłącznie komunikatami assert/expect/panic/eprintln/#[ignore]; kod, identyfikatory, wartości i kolejność bez zmian. agregat.py: AST identyczny po usunięciu docstringów; różnice tylko w stałych komunikatach print/sys.exit.
- Agregat bajt w bajt: agregat.py przed r6 (8eb11b5a6) i po r6 uruchomione na kopii CSV: agregat-pomiar.csv, tabela (wypisana część) i mapy-czas identyczne bajt w bajt. Przeliczony agregat zgodny z zapisanym agregat-pomiar.csv (cmp). Wywołanie bez argumentów: exit 2.
- Niezależne przeliczenie z surowych CSV (własny skrypt, nie agregat.py): 1512 agregatów share_fits i liczby seedów zgodne z danymi; kolumna fits zgodna z regułą (0 niezgodności). Wszystkie 42 wiersze pełnych tabel (6 sekcji × 7 udziałów, w tym kolumny seedów i przerwanych) zgodne znak po znaku z TABELA-LIMITOW.md.
- Podsumowanie TABELA (linie 10–20, 11 komórek × 4 liczby zapasu): zgodne z przeliczeniem z surowych CSV, 11/11. Zapas przy 0 miast-państw w tych komórkach = 8 (pula), zgodnie z tekstem.
- Teza „maksimum razem” (5×5 Malenki, 6×6 Mały): share < 0,90 w MK20 (0,05), MK30 (0,75), MK50 (0,75), MK60 (0,875), MW20 (0,20), MW30 (0,30), MW40 (0,50), MaK20 (0,60), MaW20 (0,45), MaW30 (0,80); MW50 = 0,90 (granica). Zgodne z listą w TABELA.
- Teza niemonotoniczna (Malenki kontynenty 50%, c=4): k=6 → 1,0; k=5 → 0,9. Zgodne.
- Teza „887 par w 28 komórkach” (Malenki i Mały, share ≥ 0,90, wszystkie pary łącznie z c=0): zgodne.
- Pozycja 1 (14-operator-r2.md:125): Mały kontynenty 70% = 19 zmierzonych + 1 LIMIT; 80% = 17 + 3. Zgodne z CSV i mapy-czas-generacji.csv. Uwaga do ustalenia 1 poniżej.
- Mapy przerwane (mapy-czas-generacji.csv, 630 map): 34 z 560 map Malenki i Mały (MK 60/70/80: 4/13/10; MaK 70/80: 1/3; MaW 60/70: 1/2). Zgodne z akapitem „Przerwane mapy” w TABELA (linia 121).
- Kod: fmt --check (rust-port/engine): exit 0.
- cargo test --release --locked --test suite_g04 p6_d4_civ_capacity:: : 2 passed (d4_capacity_control_cells, d4_capacity_wizard_levels_match_table), 4 ignored, exit 0.
- cargo test --release --locked --test suite_guard: 7 passed, exit 0.
- cargo clippy --locked --all-targets -- -D warnings: exit 0.
- git diff --check (zakres rundy 6 i vs wip 4b47c471d): czysto.
- tests/suites/generate.py uruchomione ponownie: 0 plików zapisanych, czyli wygenerowane pliki zgodne z commitem.
- Pomiarów nie wykonywano (zgodnie z dispatchem). Kryterium 7 i nity 4–6 z raportu 29 poza zakresem, nie oceniane.
BLOKADY: brak blokad technicznych. Dwa ustalenia tekstowe (1–2) do poprawy przez Obronę przed Final Control.
RUNDY: 6/6 (ostatnia runda wg dispatchu; po niej decyzja właściciela).
NASTĘPNY KROK: Obrona: poprawki ustaleń 1 i 2 (ustalenie 3 opcjonalne), potem Final Control na 4fe62ba86 lub kolejnym commicie tej gałęzi. Bez integracji, push i PR tu.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (numerowane, plik:linia, poprawka)

1. runs/R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223/14-operator-r2.md:125 — nieprawdziwe zdanie o zakresie: „Malenki i Mały: ... 20 seedów na komórkę, z wyjątkiem Mały kontynenty 70% i 80% (19 i 17 ...)”. Dane pokazują, że poza tymi dwiema komórkami także Malenki kontynenty 60% (16 zmierzonych, 4 przerwane), 70% (7, 13 przerwanych), 80% (10, 10 przerwanych) oraz Mały wyspy 60% (19, 1 przerwana) i 70% (18, 2 przerwane) mają mapy przerwane limitem 120 s, więc nie mają 20 seedów. Linia zapewnia też „stan zweryfikowany ... w rundzie 6”, co nie obejmuje tych komórek. Poprawka: rozszerzyć nawias o te komórki z liczbami zmierzonych seedów, albo zastąpić „z wyjątkiem ...” odesłaniem do sekcji „Przerwane mapy” w TABELA-LIMITOW.md (linia 121), która podaje pełną listę (34 mapy).

2. tests/p6_d4_civ_capacity.rs:768, 791, 829 — komunikaty konsoli nadal po polsku, wbrew punktowi 2 dispatchu rundy 6 („komunikaty ... po angielsku”). Są to: `czas_seeda_s` (linia 768), `d4-czas` i `generacja_ms` (linia 791), `d4-dowod` (linia 829, reszta zdania już po angielsku). Raport 30 zalicza je do „znaczników w logach” zachowanych celowo, ale dispatch nie przewiduje takiego wyjątku; wyjątki dotyczą etykiet map, nazw plików, kolumn, zmiennych środowiskowych i statusów w danych. Poprawka: `czas_seeda_s` → `time_per_seed_s`, `d4-czas` → `d4-time`, `generacja_ms` → `generation_ms`, `d4-dowod` → `d4-proof`. Zmiana nie dotyka logiki ani plików CSV. Wartości zapisywane do CSV (`LIMIT_CZASU:generacja przekroczyla limit`, `panika w rozmieszczeniu klastrow (patrz stderr)`) zostają bez zmian, bo są danymi.

3. (nit, poza punktami rundy 6, obecne wcześniej) dyspozycje/.../TABELA-LIMITOW.md:1 — nagłówek „Tabela limitów kreatora — pomiar D4 (epoka kamień), runda 5” przy zawartości po rundzie 6. Poprawka: „runda 6”. Nie blokuje.

## Uwagi (bez zarzutu)

- Wyjście `println!("sesja,...")` w d4_capacity_session_check (rs:994) to prefiks wiersza danych, więc zostawienie po polsku jest zgodne z dispatchem.
- Komórki Malenki kontynenty 70–80% mają połowę map przerwanych (7 i 10 z 20 zmierzonych). TABELA oznacza je jako obciążone, więc nie traktuję tego jako wady.
- Commit 4fe62ba86 ma w raporcie 30 wzmiankę o atrybucji „Claude Opus 5.6”; nie weryfikowano, bo nie dotyczy zakresu oceny.
