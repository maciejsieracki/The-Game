# 12-obrona-r1 — R-CLAUDE-D5-TESTY-DATA-STREFA-2-20270101

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-DATA-STREFA-2-20270101
GOAL: Poz. 204: wykonać pozostałe 31 z 45 kombinacji data/strefa z poz. 198 i naprawić testy/narzędzia zależne od daty lub strefy. Obrona r1: odpowiedzi na zarzuty Evaluatora 11-evaluator-r1.md i poprawki dokumentacji w 10-operator-r1.md. Bez zmian w kodzie, gra/ nietknięte.
RUNDA: 1/10
BAZA: 3f18254443 (commit Operatora r1), dispatch 2f7d33471e

## Odpowiedzi na zarzuty

Zmieniony plik: `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-DATA-STREFA-2-20270101/10-operator-r1.md`.

1. PRZYJMUJĘ — 14 przebiegów w 14 kombinacjach z poz. 198. Dowód: `tds2-run/extra13.tsv` ma 14 wierszy i 14 różnych kombinacji (`awk` po kolumnach now/tz/lang): 2026-12-01T00:00Z UTC C; 2026-12-31T23:59Z × 9 (UTC, Kiritimati, Adak × C, pl_PL, en_US); 2027-01-01T00:00Z UTC C; 2027-01-01T10:00Z UTC C; 2027-01-28T12:00Z UTC C; 2027-01-01T10:00Z Pacific/Kiritimati C (przerwana). Poprawka w 10-operator-r1.md, sekcja „Pomiar PO”, punkt o `dom-harness-run-helpers.test.mjs` (tekst: „w 14 kombinacjach z poz. 198 … 14 przebiegów, rc 0”) oraz w tabeli K1 („Plus nowy plik w 14 kombinacjach z poz. 198 (`extra13.tsv`): 14 rc 0”). Dodano uwagę, że ostatnia kombinacja jest też w 32 kombinacjach nowego runu, więc plik uruchomiono w niej dwukrotnie.

2. PRZYJMUJĘ — zdanie o pokryciu przepisane. Dowód: 10-operator-r1.md, akapit „Pokrycie: 45 kombinacji = 13 kompletnych z poz. 198 (136 plików z poz. 198 plus nowy plik) + 32 kombinacje w tym runie (137 plików każda; 31 niewykonanych z poz. 198 plus 1 przerwana, 2027-01-01T10:00Z Pacific/Kiritimati C)”. Liczby sprawdzone: `tds2-run/results.tsv` ma 4384 wiersze = 32 × 137 (każda kombinacja `137` wierszy, `uniq -c` po now/tz/lang daje 32 grupy po 137).

3. PRZYJMUJĘ (z korektą cytatu) — siatka 45 kombinacji nie pochodzi z pliku w raporcie FC r3. Sprawdzone: `git show origin/rust-port-wip/claude-d5-tdat-fc:dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/21-final-control-r3.md` nie zawiera ciągu `matrix.sh` (grep: 0 trafień). Operator błędnie napisał, że `matrix.sh` jest „w raporcie FC r3”. Poprawiony cytat w 10-operator-r1.md, sekcja „Definicja 45 kombinacji”: plan z raportu FC r3 linia 20 (lista dat, stref i LANG) i linia 34 („45 planowanych kombinacji”); `fc-r3-run/matrix.sh` wskazany jako plik scratchpadu FC (5 dat × 3 stref × 3 LANG). Zbiór 13 kompletnych kombinacji potwierdzony przez `fc-r3-run/matrix2.sh` (kolejność: 5 × UTC/C, potem 8 kombinacji dla 2026-12-31T23:59Z) oraz `fc-r3-run/matrix2.tsv` = 1902 wiersze = 13 × 136 + 134 (kombinacja przerwana 2027-01-01T10:00Z Kiritimati C). Zgodne z matrix.sh operatora: lista 32 kombinacji (`tds2-run/combos.txt`) = 45 − 13 kompletnych. Pełnej treści raportu FC r3 nie zmieniano.

4. PRZYJMUJĘ (luka potwierdzona, dane częściowe) — łączny user-time całego runu nie został zebrany i nie da się go odtworzyć retrospektywnie (brak pomiaru w `progress.log`, `results.tsv`). Zmierzono próbkę po runie w tych samych warunkach, co kombinacja przerwana: 2027-01-01T10:00Z Pacific/Kiritimati C, 137 plików, `xargs -P 3`, wynik w `tds2-run/cpu-sample.tsv` (137 wierszy, 0 rc != 0): real 221.0 s, user 311.7 s, sys 56.5 s. Zaznaczono, że to jedna kombinacja zmierzona później, przy innym obciążeniu, i nie jest sumą runu. Wpis w 10-operator-r1.md, sekcja „Czas”.

5. DO DECYZJI CZŁOWIEKA — trzy punkty są sprawami poza kodem i poza zakresem Obrony:
   - (a) Locale pl_PL.UTF-8 i en_US.UTF-8: teza potwierdzona. `locale -a` zwraca `C`, `C.utf8`, `POSIX`. Instalacja locale (`locale-gen`) to zmiana hosta poza allowlistą tematu. Decyzja: właściciel lub orkiestrator.
   - (b) Dodatnia kontrola czułości harnessu: dispatch nie wymaga jej wprost. Kryterium K2 mówi „brak różnic = raport z dowodem bez zmian kodu”. Czy mutacja kontrolna ma być wymagana, to intencja właściciela, której dispatch nie rozstrzyga. Propozycja (nie wykonana): wersja bazowa `perf-report-pl-en.test.mjs` przy 2027-01-05 w locale wymuszającym dzień. Decyzja: właściciel.
   - (c) Flake `src-tauri/frontend-v2/src/main.mapState.test.mjs` z poz. 198: nie odtworzony w 32 kombinacjach (rc 0) ani w 1902 przebiegach FC r3. Wpisu w rejestrze nie ma: `git show 3f18254443:dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md | grep -ci 'flake\|mapState'` = 0 (tak samo w gałęzi FC). Rejestracja to decyzja orkiestratora.

## Zmiany

- `10-operator-r1.md`: poprawki punktów 1–4 (opis wyżej), bez zmian w kodzie, testach ani gra/.
- `12-obrona-r1.md`: ten raport (nowy).
- Nie dodawano `11-evaluator-r1.md` (plik Evaluatora, nieśledzony, poza zakresem commita Obrony).

## TESTY

- `git diff --check` (worktree, przed commitem): czysto, rc 0.
- Bramka języka `node tools/i18n/check-new-code-en.mjs --base e699bf931b --head HEAD`: 0 trafień, 0 ostrzeżeń, rc 0 (0 plików kodu w zakresie, 2 własne commity). Wynik: `tds2-run/gate-r1.txt`.
- Próbka czasu (punkt 4): 2027-01-01T10:00Z Pacific/Kiritimati C, 137/137 rc 0, real 221.0 s, user 311.7 s, sys 56.5 s.
- Nie uruchamiano cargo, `npm run build`/`dev`, natywnej aplikacji Tauri. Katalog `.target` nie powstał; nic do usunięcia. Zegar systemowy nie był zmieniany.

## BLOKADY

1. Locale pl_PL.UTF-8 i en_US.UTF-8 niezainstalowane (`locale -a`): wymiar locale nieprzetestowany w sensie libc. Decyzja właściciela (punkt 5a).
2. Brak dodatniej kontroli czułości harnessu (punkt 5b). Decyzja właściciela.
3. Flake `main.mapState.test.mjs` niezarejestrowany jako temat (punkt 5c). Decyzja orkiestratora.

## RUNDY

1/10. Zarzuty 1–4 przyjęte i naprawione w dokumentacji; zarzut 5 wymaga decyzji człowieka. Bez zmian kodu, więc brak rundy dla K2.

## NASTĘPNY KROK

Decyzje właściciela/orkiestratora dla 5a, 5b, 5c. Po nich Final Control r1 (sprawdzenie poprawek w 10-operator-r1.md i dowodów z `tds2-run/`). Integracja i ewentualna rejestracja flake'a przez orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO
