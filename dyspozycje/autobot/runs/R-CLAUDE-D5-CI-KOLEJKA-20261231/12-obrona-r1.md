STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-KOLEJKA-20261231
GOAL: Poz. 174: zmierzyć czas oczekiwania jobów w kolejce na gałęzi rust-port-wip/civ3-claude-20261220, ustalić przyczynę i zaproponować skrócenie bez utraty pokrycia. Obrona rundy 1: odpowiedź na zarzuty 11-evaluator-r1.md (pkt 1-4) i naprawa 10-operator-r1.md.
ZMIANY/COMMIT: Zmienione: `10-operator-r1.md` (sekcje Próba/TESTY, tabela K1, Tempo, K2 pkt 3, P1, P3, P4). Dodane: `20-proba-runy-r1.tsv` (40 przebiegów: run_number, run_id, workflow, event, conclusion, created_at), `21-proba-joby-r1.tsv` (32 joby z 14 przebiegów, znaczniki czasu z API), ten raport. Poza katalogiem runu nic nie zmieniono (allowlista zachowana: brak zmian w .github/workflows/**, tools/**, gra/). SHA commita: pole commit w odpowiedzi strukturalnej. Plik `11-evaluator-r1.md` nieśledzony, nie dodawany.
TESTY:
- Weryfikacja próby: każdy z 40 run_id z `20-proba-runy-r1.tsv` istnieje w GitHub API (GET, odczyt), conclusion zgodny w 40/40.
- Ponowne liczenie `21-proba-joby-r1.tsv` (skrypt stats.py, ten sam wzór: kolejka = job_started_at - job_created_at, praca = job_completed_at - job_started_at): Tools tests n=7, mediana kolejki 342 s, max 2153 s, praca 127 s; Fixture generators n=7, kolejka 54 s / 1820 s, praca 219 s. Zgodne z tabelą po korekcie.
- Tempo: przebiegi wszystkich workflow z created_at w oknie 20:16:24-22:33:13 UTC (run 375 .. run 430): 54 przebiegi, okno 136,8 min, ok. 24 na godzinę. Zliczone z listy 1000 przebiegów gałęzi (najstarszy z 2026-12-23).
- Nie uruchamiano actionlint ani tools/**/*.test.mjs: nie zmieniono workflowów ani tools/. Nie uruchamiano cargo ani npm (brak zmian kodu).
- Czas CPU (user) nie jest dostępny z API; nie mierzono.
BLOKADY: Nieustalone (bez logów uruchomień): (a) mechanizm anulowania przebiegów push na gałęzi wip (26 anulowań w próbce, wyrażenie concurrency w pliku daje false dla tej gałęzi); (b) limit równoległych jobów puli runnerów organizacji. Nie są to blokady techniczne tej rundy.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator r2 weryfikuje poprawki w 10-operator-r1.md i 20/21-*.tsv. Następnie P1 wymaga ustalenia źródła anulowań z logów lub historii przebiegów przed jakąkolwiek zmianą workflowów; P3 jako decyzja właściciela.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (11-evaluator-r1.md)

1. PRZYJMUJĘ (lista i plik) / ODRZUCAM (korekta n do 5 i 26 do 27).
   - Dodano pełną listę 40 przebiegów: `20-proba-runy-r1.tsv` (run_number, run_id, workflow, event, conclusion, created_at) i joby: `21-proba-joby-r1.tsv`. Kryterium doboru zapisane w `10-operator-r1.md`, sekcja K1, "Próba:".
   - n=7 dla "Tools tests" i "Fixture generators" jest poprawne dla tej próby: w `21-proba-joby-r1.tsv` jest 7 przebiegów z jobami tych workflow (run 412, 393, 384, 382, 379, 377, 375). Evaluator policzył 5, bo jego próba jest inna (wg API w chwili obrony 40 najnowszych zakończonych przebiegów zawiera już run 432, run_id 53049580233, utworzony 22:37:05, którego nie ma w zamrożonej próbce). Próba musi być zamrożona, więc liczb z innej próby nie przyjmuję.
   - "26 z 40 anulowanych" jest prawdziwe dla zamrożonej próby (`20-proba-runy-r1.tsv`: 26 wierszy conclusion=cancelled). Wartość 27 pochodzi z przesuniętej próby (patrz wyżej).
   - W tabeli "n" oznacza liczbę jobów, nie przebiegów; dopisano to w tekście.

2. PRZYJMUJĘ. P1 przeformułowano jako pytanie diagnostyczne, bez proponowania zmiany wyrażenia.
   - Dowód: `.github/workflows/tools-testy.yml:46-49`: komentarz "# Gałąź rust-port-wip/civ3-claude-20261220: przebieg trwający dobiega do końca (nie jest anulowany przez nowszy push) ... R-CLAUDE-D5-CI-CANCEL-WIP-20261231." oraz `cancel-in-progress: ${{ github.ref != 'refs/heads/rust-port-wip/civ3-claude-20261220' }}`.
   - Dowód: `grep -n cancel-in-progress .github/workflows/*.yml` daje to samo wyrażenie w 12 innych plikach (actionlint, bridge-contract, cargo-locked, dependency-audit, frontend-v2, msrv, rust-engine, rust-lint, rust-renderer, tauri-gpu3d, tauri-windows-check, tauri-windows). Wyjątek: code-language (`github.event_name == 'pull_request'`).
   - Zmieniono też K2 pkt 3: "To wskazuje na concurrency cancel-in-progress" zastąpiono stwierdzeniem, że to tylko zgodność czasowa i mechanizm jest nieustalony.
   - Weryfikacja przed zmianą workflowów: wskazano logi lub historię anulowania przebiegu 430 (run_id 53049109675, updated_at 22:37:06) i 432 (run_id 53049580233, created_at 22:37:05).

3. PRZYJMUJĘ. Dodano szacunki liczbowe:
   - P1: zysk 0 s runnerów. Dowód: 26 anulowanych przebiegów w `20-proba-runy-r1.tsv` nie ma żadnego wpisu w `21-proba-joby-r1.tsv` (przecięcie zbiorów pusty). Koszt zmiany: brak, ale bez ustalenia źródła nie ma uzasadnienia.
   - P3: przebieg 1233 (Rust engine) ma 4 joby, suma pracy 6376 s. Przeniesienie Public parity (2583 s) lub Windows parity (3682 s) zwalnia tyle pracy na push; koszt to utrata pokrycia, nie do wyceny bez decyzji właściciela.
   - P4: zysk 0 przy braku zmiany. Skala: przebieg Tools tests bez anulowania to 323-361 s pracy runnerów (Tools tests + Fixture generators); 7 takich przebiegów = 2368 s.

4. PRZYJMUJĘ. Tempo poprawione:
   - Stara wartość "56 przebiegów w 3 h 19 min" była błędna. 56 to różnica numerów przebiegów (375..430), nie liczba przebiegów; 20:16 do 22:33 to 2 h 17 min, nie 3 h 19 min.
   - Nowa wartość: granice okna to run 375 (run_id 53031833631, created_at 20:16:24) i run 430 (run_id 53049109675, created_at 22:33:13); w oknie włącznie 54 przebiegi wszystkich workflow; 136,8 min; ok. 24 na godzinę.
   - Liczby przebiegów na pojedynczy push nie podano, bo nie zmierzono jej w próbce.

## Inne ustalenia obrony

- Operator podał zakres 19:18-22:37 i numery "395-431, 375-393 oraz 336, 296...". Zastąpiono to pełną listą i zakresem created_at próby 20:16:24-22:33:13 UTC.
- W tabeli K1 dopisano brakujący job "MSRV 1.88 check (rust-port/i18n)" (msrv, n=1, kolejka 3313 s, praca 55 s) i pominięto "Ignored tests (manual)" z powodem (conclusion=skipped, bez pracy runnera).
- Trailery commita: wg atrybucji sesji (Claude Haiku 5.5 i Claude-Session), a nie wariant z dispatchu; treść trailerów nie wpływa na wyniki.
