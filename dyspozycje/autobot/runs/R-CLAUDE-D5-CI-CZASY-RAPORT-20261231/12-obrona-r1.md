STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-CI-CZASY-RAPORT-20261231
GOAL: Usunąć z raportu Operatora (10-operator-r1.md) pięć błędów wskazanych przez Evaluatora, bez zmiany liczb pomiaru i bez zmiany workflow.
ZMIANY/COMMIT: allowlista = katalog runu. Zmieniony tylko `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-RAPORT-20261231/10-operator-r1.md`; dodany `12-obrona-r1.md`. Commit tematu na gałęzi claude-wip/d5-ci-czasy (SHA w polu commit wyniku). Brak zmian w gra/, workflow, .github/ i kodzie.
TESTY: (a) `git diff --check` na worktree po poprawkach: rc=0, czysto. (b) Sprawdzenie zarzutów na danych: `runs48h.tsv` (954 wiersze, 12 unikalnych nazw workflow, suma 954 = 79+65+88+81+81+64+81+68+71+82+129+65; zdarzenia 951 push + 3 workflow_dispatch, 0 pull_request; statusy 913 completed, 11 in_progress, 1 pending, 29 queued; 748 na gałęziach -fc). (c) `git cat-file -t fa7f343c53` = commit, ale `git for-each-ref --contains fa7f343c53` = 0 referencji, czyli commit jest nieosiągalny z żadnej gałęzi. (d) `.github/workflows/*.yml`: 13 plików, `tauri-windows.yml` bez przebiegów w danych. (e) `concurrency` obecne w 13 z 13 plików; literalne `cancel-in-progress: true` w 12; `code-language.yml` ma `${{ github.event_name == 'pull_request' }}`. (f) Liczby tabeli K1 (sukces/failure/cancelled) zgodne z danymi dla zakończonych runów, np. Tools tests 92/0/31, Rust renderer 40/21/2. Liczby pomiaru nie zostały przeliczone od nowa, bo zbiór danych jest ten sam.
BLOKADY: brak nowych. Nadal otwarte z raportu Operatora: endpoint runnerów 403, pomiar PO bez przeliczenia statystyk. Hipoteza podwójnego uruchomienia przez PR jest niesprawdzona (próba bez zdarzeń pull_request).
RUNDY: 1/10
NASTĘPNY KROK: Evaluator R1 weryfikuje poprawki (sekcje K1 caption, K2 -fc i concurrency, K3 po usunięciu pozycji, K4 SHA). Po PASS Final Control.
DEPLOY/PUSH: NIE WYKONANO

# Obrona R1: odpowiedzi na zarzuty Evaluatora

## 1. PRZYJMUJĘ: SHA fa7f343c53 nie jest w gałęzi

Zarzut trafny. `git cat-file -t fa7f343c53` zwraca `commit`, ale `git merge-base --is-ancestor fa7f343c53 claude-wip/d5-ci-czasy` daje brak przodka, a `git for-each-ref --contains fa7f343c53` nie zwraca żadnej referencji. Commit jest porzucony (ten sam komunikat, inne SHA niż 08158c87c1).

Poprawki w `10-operator-r1.md`:
- linia 5 (ZMIANY/COMMIT): „Commit tematu na gałęzi claude-wip/d5-ci-czasy (SHA nie jest podany w treści, bo ten plik jest częścią tego commita; bieżący SHA: `git log -1 claude-wip/d5-ci-czasy`).”
- K4, linia 129: „Commit: commit tematu na gałęzi claude-wip/d5-ci-czasy (bieżący SHA: `git log -1 claude-wip/d5-ci-czasy`; ...)”.
- Grep `fa7f343c53` w pliku: brak trafień (rc=1).

## 2. PRZYJMUJĘ: „13 workflow” przy 12 z przebiegami

Zarzut trafny. W `runs48h.tsv` jest 12 unikalnych nazw workflow, a w `.github/workflows/` 13 plików. Pominięty: `tauri-windows.yml` (nazwa „Tauri Windows x64”, wyzwalacze push i workflow_dispatch), bez przebiegów w oknie 48 h.

Poprawka, linia 19 (sekcja „Metoda i próba”): „Przebiegi miały 12 z 13 plików workflow w `.github/workflows/`. Pominięty: `tauri-windows.yml` ... który w oknie 48 h nie miał żadnego przebiegu, więc nie występuje w tabelach.” Liczba 954 zgodna z sumą per workflow.

## 3. PRZYJMUJĘ: K3 pozycja 3 o cancel-in-progress jest błędna

Zarzut trafny. `code-language.yml` ma `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`, czyli celowy warunek. Nie brakuje mu blokady. Pozycja została usunięta z K3 (propozycje przenumerowane 1–4). Doprecyzowanie w K2, linia 107: „13 z 13 workflow ma blok `concurrency`. 12 ma literalnie `cancel-in-progress: true`. `code-language.yml` ma warunek ... To celowe i nie jest brakiem.”
Dowód: `grep -n 'Jeden z 13' 10-operator-r1.md` → brak trafień. Zdanie „Czego nie proponuję” zaktualizowane do nowej numeracji (linia 119).

## 4. PRZYJMUJĘ: hipoteza -fc / PR jest niesprawdzona, nie tylko „brak dowodu”

Zarzut trafny. W `runs48h.tsv` jest 951 zdarzeń `push` i 3 `workflow_dispatch`, zero `pull_request`. Podwójne uruchomienie przez PR nie było mierzalne.

Poprawka, sekcja K2 „Gałęzie -fc”: wprost napisane „Hipoteza podwójnego uruchomienia przez PR jest **NIESPRAWDZONA**”, z liczbami zdarzeń i z informacją, że nie sprawdzono API PR, więc nie wiadomo, czy PR-y na gałęziach -fc istnieją. Usunięte wcześniejsze sformułowanie „sugeruje brak PR-ów”. Dla pushów zostaje stwierdzenie z danych (0 przypadków tego samego commita na >1 gałęzi, 3 przypadki tego samego sha i workflow, wszystkie w gpu3d). Dla PR wniosek: nierozstrzygnięty.

## 5. PRZYJMUJĘ: tabela K1 nie sumuje się do „runy”

Zarzut trafny. Dodany podpis pod nagłówkiem K1: kolumny sukces/failure/cancelled liczą tylko runy `completed`, a różnica do „runy” to runy queued, in_progress lub pending w chwili pobrania.
Dowód z `runs48h.tsv`: Tools tests 129 − (92 + 0 + 31) = 6 = 5 queued + 1 pending. Łącznie 954 − 913 completed = 41 = 29 queued + 11 in_progress + 1 pending. Wartości w tabeli K1 (sukces/failure/cancelled) zgodne z danymi dla wszystkich 12 workflow.

## Podsumowanie

Pięć zarzutów przyjętych i naprawionych. Żadnych zarzutów nietrafnych ani wymagających decyzji człowieka. Liczby pomiaru (954 przebiegi, 2414 jobów, mediany, p90, minuty) nie zmieniły się; zmieniły się tylko opisy metody, podpisy i sformułowania wniosków. Zamknięte pozostają: endpoint runnerów (403) i pomiar PO bez przeliczenia.
