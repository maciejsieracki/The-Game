STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-KOLEJKA-20261231
GOAL: Poz. 174: zmierzyć czas oczekiwania jobów w kolejce na gałęzi rust-port-wip/civ3-claude-20261220, ustalić przyczynę i zaproponować skrócenie bez utraty pokrycia. Obrona rundy 2: odpowiedź na zarzuty 15-evaluator-r2.md (pkt 1-4) i naprawa 14-operator-r2.md.
ZMIANY/COMMIT: Zmienione: `14-operator-r2.md` (nagłówek, sekcja Poprawka 1, pkt Wynik i BLOKADY, P3, P4, Ograniczenia pomiaru), `21-proba-joby-r1.tsv` (wiersz 12: oznaczenie POMINIĘTY). Dodany: ten raport `16-obrona-r2.md`. Nie zmieniano `12-obrona-r1.md`, `10-operator-r1.md`, `.github/workflows/**`, `tools/**`, `gra/`. Pliki nieśledzone `11-evaluator-r1.md` i `15-evaluator-r2.md` nie są częścią commita. SHA commita: pole commit w odpowiedzi strukturalnej.
TESTY:
- Brak zmian kodu, workflowów ani tools/: nie uruchamiano cargo, npm, actionlint ani tools/**/*.test.mjs. Brak katalogu CARGO_TARGET_DIR do usunięcia.
- Pkt 1 (sprawdzenie liczby): skrypt Python (-I) `stats.py` na 21-proba-joby-r1.tsv. Suma pracy na przebieg (Tools tests + Fixture generators): run 375 = 129+232 = 361 s; 377 = 128+204 = 332; 379 = 119+204 = 323; 382 = 117+221 = 338; 384 = 114+231 = 345; 393 = 132+191 = 323; 412 = 127+219 = 346. Zakres 323-361 s, suma 2368 s. Statystyki per job przeliczone i zgodne z tabelą K1: Tools tests n=7, mediana pracy 127 s, max 132 s (min 114 s); Fixture generators n=7, mediana pracy 219 s, max 232 s (min 191 s). Zarzut sugerował 346-364 s, co składa mediany i maksima z różnych przebiegów.
- Pkt 2: sprawdzono w 22-okno-api-r2.tsv: Rust lint nr 371 = run_id 53037643920 (created 21:01:14Z); Tools tests nr 371 = run_id 53031446654 (created 20:13:35Z, przed początkiem okna). Okno numeracji Tools tests 375-430: 26 anulowanych (sprawdzone ręcznie z wierszy TSV), 27 po dołączeniu nr 432.
- Pkt 4: w 21-proba-joby-r1.tsv jest 32 wiersze z 14 przebiegów; jeden (369, Ignored tests) ma conclusion=skipped. Po przeliczeniu: 31 jobów z pracą runnera (7 Tools tests + 7 Fixture generators + 17 jobów z n=1).
- Pkt 3: sprawdzono nagłówek 14-operator-r2.md i brak tabeli K1, K2, K3 w tym pliku; zob. poniżej decyzja.
- `git diff --check`: czysty.
BLOKADY: Brak blokad technicznych. Bez zmian decyzji: P1 (grupa współbieżności dla gałęzi wip; koszt równoległości nie zmierzony) i P3 (rust-engine.yml; 6376 s pracy na przebiegu Rust engine nr 1233, run_id 53037643924) pozostają decyzjami właściciela. Nieustalone bez logów: limit równoległych jobów organizacji, czas CPU.
RUNDY: 2/10
NASTĘPNY KROK: Final Control (runda 2) sprawdza poprawki 1-4 w 14-operator-r2.md, 21-proba-joby-r1.tsv i tym raporcie. Decyzje właściciela bez zmian: P1, P3.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (15-evaluator-r2.md)

1. PRZYJMUJĘ, z korektą wartości. Zapis w `14-operator-r2.md` (sekcja P4, pkt "Każdy zbędny push") zmieniono z "ok. 330-360 s" na "323-361 s", z podaniem przebiegów granicznych (min 323 s: run 379 i 393; max 361 s: run 375) i sumy 2368 s. Proponowanej wartości "346-364 s" NIE przyjmuję: to mediana Tools tests (127 s) + mediana Fixture generators (219 s) = 346 s oraz maksima (132 s + 232 s) = 364 s, czyli sumy z różnych przebiegów. Dowód: skrypt na 21-proba-joby-r1.tsv, tabela sum na przebieg w sekcji TESTY. Zarzut o `12-obrona-r1.md` pkt 3 ("323-361 s") ODRZUCAM: ta wartość jest zgodna z danymi (min 323, max 361), więc plik nie został zmieniony.

2. PRZYJMUJĘ. Dopisano workflow albo run_id przy każdym numerze w `14-operator-r2.md`:
   - pkt "Chwila pomiaru" (linia 19): "Rust lint nr 371 (run_id 53037643920)"; Tools tests nr 371 (run_id 53031446654) oznaczono jako poza przedziałem created_at;
   - linie 20, 23, 33, 34: "Tools tests nr 429/430/432" z run_id i zakresem "run_number 375-430, run_id 53031833631-53049109675";
   - linia 21: 7 przebiegów innych workflow opisano jako "run_number 296, 307, 336, 369, 398, 431 i Rust engine 1233; run_id w 20-proba-runy-r1.tsv";
   - linie 7, 25, 60: "Rust engine nr 1233, run_id 53037643924";
   - w sekcji "Ograniczenia pomiaru" dopisano konwencję: numer bez nazwy workflow to run_number danego workflow.

3. DO DECYZJI CZŁOWIEKA (wybór formy poprawki). Przyjęto drugi wariant z zarzutu: nagłówek `14-operator-r2.md` (linia 4) zmieniono z "pełna, poprawiona wersja raportu" na "poprawka do rundy 1; nie zastępuje 10-operator-r1.md, w którym są tabela K1 per job, pełna lista K2 i propozycje K3". Nie skopiowano tabeli K1 ani sekcji K2/K3, bo wytwór rundy 2 nie wymaga ich do poprawek 1-4. Czy kopia tych sekcji w 14 jest wymagana przez kryteria, rozstrzyga właściciel lub Final Control; w pliku nie ma wzmianki o tym, że tabela została usunięta, a rozdział między rundami jest jawny.

4. PRZYJMUJĘ. Wiersz 369 "Ignored tests ${{ matrix.grupa }} (manual)" w `21-proba-joby-r1.tsv` (wiersz 12) ma w polu job dopisek "[POMINIĘTY: conclusion=skipped, bez pracy runnera; poza statystykami]"; dane z API (conclusion, czasy) nie zostały zmienione. W `14-operator-r2.md`, sekcja "Ograniczenia pomiaru", podano liczbę: 32 wiersze, 1 pominięty, 31 jobów z pracą runnera. Liczba "32 joby" w nagłówku `12-obrona-r1.md` pozostaje jako historyczna, z tą korektą w 14.
