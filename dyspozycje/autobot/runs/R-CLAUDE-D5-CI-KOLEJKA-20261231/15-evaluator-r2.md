STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-KOLEJKA-20261231
GOAL: Poz. 174: zmierzyć czas oczekiwania jobów w kolejce na gałęzi rust-port-wip/civ3-claude-20261220, ustalić przyczynę i zaproponować skrócenie bez utraty pokrycia. Ocena rundy 2 (commit 6ac821ccf6).
ZMIANY/COMMIT: Ocena bez zmian w repo. Zakres diffu 4d028de011..6ac821ccf6 (wszystkie commity tematu): tylko katalog runu `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-KOLEJKA-20261231/` (14-operator-r2.md, 22-okno-api-r2.tsv oraz wcześniejsze pliki rundy 1). Brak zmian w `.github/workflows/**`, `tools/**`, `gra/`. Allowlista zachowana. `git show --check` czysty. Plik 11-evaluator-r1.md pozostaje nieśledzony (jak w rundzie 1, nie dodawany do commita). Świeży worktree oceny (detached 6ac821ccf6) usunięty.
TESTY:
- K1, liczność próby: wyciąg 22-okno-api-r2.tsv (59 wierszy) po przeliczeniu skryptem Python (-I): 54 przebiegi wszystkich workflow z created_at w [20:16:24Z, 22:33:13Z]; 41 zakończonych do chwili pomiaru (22:37:54Z) włącznie z przebiegiem Rust lint nr 371 (run_id 53037643920); po wykluczeniu tego przebiegu 40, zgodnie z 14-operator-r2.md. Tools tests w próbie: 33 (26 cancelled, 7 success). Zgodne z raportem.
- K1, statystyki per job: przeliczone z 21-proba-joby-r1.tsv (32 wiersze, 14 przebiegów). Tools tests n=7 mediana kolejki 342 s, max 2153 s, praca 127/132 s; Fixture generators n=7 kolejka 54/1820 s, praca 219/232 s; pozostałe joby n=1. Zgodne z tabelą K1 w 10-operator-r1.md.
- K1, dane API na teraz (GET, gh api, paginacja 1000 przebiegów, najstarszy 2026-12-23): Tools tests anulowane od 14:20Z = 53 (zgodne z "53 z 53"); w oknie 20:16:24Z-22:33:13Z = 26 anulowanych (zgodne). Liczba przebiegów w oknie = 54 (zgodne).
- K2, mechanizm anulowań: w wyciągu 29 z 29 anulowanych przebiegów Tools tests ma updated_at 1-2 s po created_at następnego przebiegu tej samej grupy (zgodne z opisem "pending replacement"). Wyrażenie concurrency zweryfikowane w worktree 6ac821ccf6: tools-testy.yml:47-49 daje false dla gałęzi wip; tauri-gpu3d.yml:128-133 zawiera komentarz o jednym przebiegu oczekującym. Brak `needs:` w jakimkolwiek pliku .github/workflows (grep: pusto). rust-engine.yml:36 timeout-minutes 90, rust-engine.yml:173 windows-latest. msrv.yml:182-183 fail-fast false (w raporcie r1 wskazanie 182-183 zgodne z plikiem). Wszystkie 12 plików z identycznym wyrażeniem cancel-in-progress oraz wyjątek code-language.yml:28 zweryfikowane.
- P3: suma pracy przebiegu 1233 = 54+2583+57+3682 = 6376 s, zgodnie z raportem.
- P4: suma pracy 7 przebiegów Tools tests + Fixture generators z TSV = 2368 s, zgodnie z raportem.
- Nie uruchamiano cargo ani npm (brak zmian kodu). actionlint i tools/**/*.test.mjs nie były wymagane (brak zmian w workflowach).
BLOKADY: Brak blokad technicznych. Nieustalone (nazwane w raporcie): limit równoległych jobów organizacji, czas CPU, przyczyna długiej kolejki poza anulowaniami (brak logów).
RUNDY: 2/10
NASTĘPNY KROK: Obrona rundy 2 usuwa niescisłości z findings 1-3 poniżej (drobne, bez zmiany wniosków). Następnie Final Control. Decyzje właściciela bez zmian: P1 (grupa współbieżności wip), P3 (rust-engine.yml).
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (findings)

1. P4 - zakres pracy na pojedynczy push jest błędny. 14-operator-r2.md:65 podaje "ok. 330-360 s". Z 21-proba-joby-r1.tsv: Tools tests (127-132 s) + Fixture generators (219-232 s) = 346-364 s na przebieg. Oczekiwana poprawka: "ok. 346-364 s" (suma 7 przebiegów 2368 s jest poprawna). Ta sama pomyłka w obronie rundy 1 (12-obrona-r1.md, sekcja "Odpowiedzi", pkt 3: "323-361 s").

2. Niejednoznaczne numery przebiegów. `run_number` w GitHub jest liczony osobno dla każdego workflow. W 22-okno-api-r2.tsv istnieją dwa wiersze z numerem 371: Tools tests (run_id 53031446654, created 20:13:35Z, cancelled) i Rust lint (run_id 53037643920, created 21:01:14Z, success). 14-operator-r2.md:19 i :22 używa "nr 371" dla Rust lint, a "nr 375-430", "nr 429", "nr 432" dla Tools tests, bez oznaczenia workflow. Oczekiwana poprawka: w 14-operator-r2.md przy każdym numerze podać workflow albo run_id (np. "Tools tests nr 430, run_id 53049109675"), a w zdaniu o wykluczeniu 371 podać run_id 53037643920. Liczby nie są błędne, jest tylko ryzyko pomylenia przebiegów przez czytelnika.

3. Raport rundy 2 nie jest samodzielny, mimo nagłówka "pełna, poprawiona wersja raportu" (14-operator-r2.md:4). Tabela K1 (per job, mediana i maksimum), pełna lista K2 i propozycje K3 (P2) znajdują się wyłącznie w 10-operator-r1.md i w 14-operator-r2.md są tylko przywołane ("bez zmian"). Oczekiwana poprawka: albo dopisać do 14-operator-r2.md tabelę K1 i sekcje K2/K3 (skopiowane, z korektą n: "n = liczba jobów z przebiegów, n=1 dla większości"), albo zmienić nagłówek na "poprawka do rundy 1 (uzupełnia 10-operator-r1.md)".

4. Dane higieniczne w 21-proba-joby-r1.tsv: wiersz "Ignored tests ${{ matrix.grupa }} (manual)" (przebieg 369) ma conclusion=skipped, job_started_at równy job_created_at, a job_completed_at o 1 s wcześniejszy. Ten wiersz nie wchodzi do tabeli K1 (zgodnie z obroną), ale w pliku nie jest oznaczony jako pominięty, a liczba "32 joby" obejmuje go. Oczekiwana poprawka: dopisać kolumnę lub komentarz "pominięty: skipped, bez pracy runnera" albo usunąć wiersz z TSV i zaktualizować liczbę jobów w opisie.

## Ocena kryteriów końca

- K1 (liczby z gh api, >=30 przebiegów, mediana i maksimum per job, numery przebiegów): spełnione. Próba 40 przebiegów, liczby zweryfikowane z TSV i z ponownego odczytu API (tylko GET). Zastrzeżenie: n=1 dla większości jobów, co raport oznacza jako orientacyjne.
- K2 (przyczyna z dowodem plik:linia, nienazwane wskazane): spełnione dla anulowań (mechanizm potwierdzony timingiem 29/29 i konfiguracją). Limit równoległych jobów organizacji i przyczyna długiej kolejki poza anulowaniami nazwane jako nieustalone.
- K3 (propozycje z zyskiem i kosztem, bez zmian w workflowach bez pokrycia): spełnione. Brak zmian w .github/workflows. P1 i P3 oddane właścicielowi zgodnie z dispatchem.

## Werdykt

Wnioski rundy 2 są zgodne z danymi (K1, K2, K3). Wady są redakcyjne (findings 1-4): jedna pomyłka arytmetyczna w zakresie pracy (P4), niejednoznaczne numery przebiegów, niesamodzielny raport i nieoznaczony wiersz pominięty w TSV. Nie wpływają na wniosek o braku potrzeby zmian w workflowach. Stąd PASS-WITH-NOTES z defenseNeeded=true.
