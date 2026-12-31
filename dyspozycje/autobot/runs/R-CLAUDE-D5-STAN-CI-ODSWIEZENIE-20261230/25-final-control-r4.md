# 25-final-control-r4 — R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230
GOAL: STAN-CI.md pokazuje aktualne czasy, czerwone przebiegi i koszt CI, z datą odczytu i numerami przebiegów (dispatch, GOAL).
BAZA/STAN: baza ede6ee32 (ancestor sprawdzony); badany stan a2198870d09222365b3fa9ed9ae8e377a420c526 (claude-wip/d5-stan-ci). Worktree FC: detached, usunięty po weryfikacji.

ZMIANY/COMMIT: brak zmian w kodzie i dokumentach. Diff ede6ee32..a2198870: 10 plików, wszystkie w allowliście (dyspozycje/autobot/workflow/STAN-CI.md oraz katalog runu: 00-dispatch.md, 10..24). gra/ nietknięte. Ten raport jest jedynym nowym plikiem.

TESTY:
- git diff --check ede6ee32 a2198870: czysto.
- Odczyt wyłącznie gh api (GET): lista 818 przebiegów gałęzi (paginacja); joby 280 przebiegów zbioru (d); joby zielonych przebiegów (a1) i logi 4 czerwonych przebiegów (c).
- Przeliczenie kosztu (d) skryptem z jednego zbioru (280 przebiegów success+failure, 689 jobów): Linux 3113,6 min, Windows 761,9 min, per workflow zgodnie z tabelą.
- node --test nie uruchamiano (brak zmian w tools/).

PORÓWNANIE Z ZAŁOŻENIAMI KRYTERIÓW (K1). Pomiar na a2198870:

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
| --- | --- | --- |
| Y1: każdy z workflow w .github/workflows ma wiersz w (a1) | ls .github/workflows: 13 plików; (a1) ma 13 wierszy workflow | spełnione |
| Y1: czasy jobów z 3 ostatnich zielonych przebiegów (numery przebiegów) | gh api runs?branch=...&status=success, 3 najnowsze na workflow (created ≤18:48Z); porównanie 111 wpisów (a1) z jobami z API: 111 zgodnych, 0 rozbieżnych (wpisy dodatkowe 4-te przebiegi też zgodne) | spełnione dla 12 z 13 workflow |
| Y1: tauri-windows.yml ma 3 zielone przebiegi | gh api actions/workflows/tauri-windows.yml/runs na gałęzi: 1 przebieg (nr 3, id 50624195667, success, 2026-12-20T12:19:05Z) | niespełnione; opisane jawnie w STAN-CI.md:77 |
| Y2: czerwone od 2026-12-24T05:43:08Z z przyczyną z logu albo „nie ustalono” | gh api: 14 przebiegów failure od 05:43:08Z (10 w próbie 15:07:11Z..18:11:08Z, 4 w luce: 51524394013, 51524394030 przy 06:12:13Z, 51536482600 07:30:33Z, 51610314403 15:01:39Z); plus 52810260896 po odczycie (18:11:50Z). Wszystkie 15 wymienione w (c) lub historii z przyczyną/„nie ustalono” | spełnione |
| Y2: przyczyny z logów (spot-check) | logi jobów 163142986599 (N1: „Tauri handler list differs”, save_slots::*), 163142986149 (N2: „read outside paths: src-tauri/src/lib.rs”), 159560806595 (N3: „manually filling a slice”) zgodne z (c) | spełnione |
| Y2: anulowane jako jedna zbiorcza pozycja z liczbą, sposobem i „nie ustalono” | gh api: 84 przebiegi cancelled created od 2026-12-24T05:43:08Z do 18:18:00Z (21 w luce + 63 w oknie próby); pozycja w (c) podaje 84 | spełnione |
| Y3: koszt jawnie, z jednego zbioru, nie poprawiany ręcznie | zbiór: 337 = 269 success + 11 failure + 57 cancelled (created ≤18:18:00Z, sort created desc, run_number desc); koszt na 280 (success+failure); przeliczenie zgodne z tabelą w (d) (Linux 3113,6; Windows 761,9; 13 wierszy). Jedyna różnica zaokrąglenia: Bridge contract 279,450 zapisane jako 279,5 | spełnione |
| Y3: porównanie z poprzednim odczytem | arytmetyka: 5669/60 = 94,48; 3207/60 = 53,45; 167,4 i 59,2 nowy szacunek (tools/ci-raport.mjs:314-318, format min = sek/60). Różne okna zadeklarowane | spełnione w formie; wartości źródłowe — patrz „nie zweryfikowano” |
| Y4: zmiany tylko w STAN-CI.md i katalogu runu | git diff --name-only ede6ee32 a2198870: 10 plików, wszystkie dozwolone | spełnione |
| Y4: git diff --check zielone | git diff --check ede6ee32 a2198870: brak wyjścia | spełnione |
| Dopisek: Y2 zbiorcza pozycja dla anulowanych | jak wyżej | spełnione |
| Dopisek: Y3 jeden zapisany zbiór, liczby ze skryptu | jak wyżej (280/337, identyczne z dokumentem) | spełnione |
| Dopisek: RUNDA 4/10 w dispatchu | 00-dispatch.md:4 w a2198870 | spełnione |
| Dopisek: prostota (usunąć powtórzone i nieaktualne objaśnienia) | podsekcja „Anulowane przebiegi (60…)” i zdanie 266/10/61 vs 267/10/60 usunięte (grep: brak). Pozostają: sekcja „Historia” (ok. 140 linii, kody C1–C11, N4) i (e) z danymi 2026-12-24, oznaczone jako historyczne | częściowo spełnione (nit, nie blokuje) |
| Dopisek: czas CPU (user) przy porównaniach czasu | r4 nie podaje nowego pomiaru czasu uruchomienia; jedyny pomiar (3 min 42,7 s, r1) bez user time | nie dotyczy w r4 |
| Reguła: żadnej liczby bez numeru przebiegu | (a1), (c) z numerami przebiegów; sumy (d) bez numerów pojedynczych przebiegów, ale zbiór jednoznacznie zdefiniowany listą | częściowo spełnione (nit) |

Nie zmierzono / nie zweryfikowano osobno (z powodem):
- Tabela (a) (mediany, rozrzut, najdłuższy krok) z narzędzia o 2026-12-30T18:11:22Z: nie odtworzono, bo okno próby się przesunęło (nowsze przebiegi); sprawdzono tylko czasy z (a1).
- Szacunek per push 167,4 / 59,2 min (STAN-CI.md, (d)): nie odtworzono, bo wymaga ponownego uruchomienia narzędzia na innym oknie.
- Wartości 5669 s / 3207 s z ci-raport-koszt-push-odczyt-2.json: nie sprawdzono; plik leży w katalogu raportów, którego FC nie czyta. Sprawdzono tylko przeliczenie na minuty.
- Przyczyny 84 anulowanych przebiegów: nie ustalono (zgodnie z pozycją zbiorczą).

ODPOWIEDŹ PER ZARZUT:
1. NAPRAW. Zarzut trafny. gh api potwierdza jeden przebieg tauri-windows.yml na gałęzi (nr 3, id 50624195667). STAN-CI.md:77 zawiera „tylko 1 zielony przebieg na gałęzi; wymagane 3 - niespełnione”. Kryterium Y1 dla tego workflow pozostaje niespełnione z przyczyny danych; zamknięcie wymaga decyzji działu (kolejny przebieg), nie poprawki dokumentu.
2. NAPRAW. Porównanie na tej samej metryce (szacunek per push, ci-raport.mjs). Korekta jednostki (sekundy, nie minuty) zgodna z arytmetyką. Okna rozłączne i deklarowane. Źródło JSON nie sprawdzone (patrz wyżej).
3. NAPRAW. Nagłówek sekcji (d) to „Czas jobów w minutach”; podpis tabeli zawiera: nie minuty rozliczeniowe, bez mnożników runnera, anulowane pominięte. Przeliczenie zgodne z tabelą.
4. NAPRAW. Podsekcja 60 anulowanych z hipotezą i zdanie o rozbieżności 266/10/61 vs 267/10/60 usunięte. Zakres (c) = 10 czerwonych; tabela (c) ma 10 wierszy z tego zbioru i 2 oznaczone poza zbiorem. Spójność 266/10/60 sprawdzona: 336 zakończonych + 1 w toku (52810139383) w oknie 337 po odjęciu 5 remisów z 15:07:11Z (3 success, 2 cancelled).
5. NAPRAW. 00-dispatch.md:4: „RUNDA: 4/10”.

NOWE USTALENIE (poza zarzutami 1–5):
6. STAN-CI.md:16 (legenda „Jak czytać”): „Odczyt tabel (a), (c) i (d): 2026-12-30T18:11:22.076Z”. Sprzeczne z nagłówkiem (d) (:307) i z :18 (odczyt kosztu 2026-12-30T18:53:58Z). Poprawka: w :16 zostawić „Odczyt tabel (a) i (c)” z 18:11:22.076Z, a (d) przypisać do 18:53:58Z (szacunek per push w (d) zostaje z 18:11:22Z).

NIE-BLOKUJĄCE UWAGI:
7. Sekcja „Historia” (ok. 140 linii, kody C1–C11, N4) i (e) z danymi 2026-12-24 są historyczne i opisane jako takie. Dopisek działu wymaga usunięcia nieaktualnych objaśnień; można je przenieść do pliku pomocniczego w runie. Nie blokuje Y1–Y4.
8. Bridge contract: 279,450 min zapisane jako 279,5 (zaokrąglenie); bez wpływu na wynik.

WERDYKT: PASS-WITH-NOTES. defenseNeeded=true: jedna poprawka (ustalenie 6, STAN-CI.md:16). Kryterium Y1 dla tauri-windows.yml pozostaje niespełnione i jest jawnie opisane w dokumencie.

BLOKADY: tauri-windows.yml ma 1 przebieg na gałęzi (Y1 niespełnione, dane nie istnieją; zamknięcie to decyzja działu). Nie zmierzono pozycji wymienionych wyżej.
RUNDY: 4/10 (runda FC wg dispatchu).
NASTĘPNY KROK: Obrona/Operator: poprawka STAN-CI.md:16 (ustalenie 6). Potem ponowny FC lub integracja wg decyzji orkiestratora. Dział decyduje o przebiegu tauri-windows.yml.
DEPLOY/PUSH: NIE WYKONANO.
