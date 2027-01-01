STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ANUL-POMIAR-20261231
GOAL: Poz. 173 (D5-163): potwierdzić liczbami z gh api, czy po wejściu grupy concurrency per SHA na rust-port-wip/civ3-claude-20261220 przebiegi na wip przestały być anulowane; każde anulowanie wyjaśnić albo nazwać niewyjaśnionym. Tylko odczyt.
ZMIANY/COMMIT: ocenia commit 612ee456de (gałąź claude-wip/d5-apom). Zakres diffu względem bazy d4782530dc = 5 plików wyłącznie w katalogu runu (00-dispatch.md, 10-operator-r1.md, 20-pomiar-przebiegi-wip.tsv, 21-tabela-przebiegi-okno-workflow.tsv, 22-anulowania-joby.tsv), 1320 wstawień, 0 usunięć. Zmian w workflowach i w gra/ brak. git diff --check czysty. Allowlista zachowana. Ten raport (11-evaluator-r1.md) zapisany w worktree tematu, niezacommitowany.
TESTY:
- Brak bramek kodu (pomiar). Cargo i npm nie uruchamiane, .target nie powstał.
- Świeży worktree eval--CI-ANUL-POMIAR-20261231-r1 @ 612ee456de: potwierdzono konfigurację msrv.yml:41-43 (group z github.sha dla wip, cancel-in-progress = ref != wip). Worktree usunięty.
- Historia: 1a0a5c76d2^ msrv.yml:37-39 = group per ref, cancel-in-progress true; 1a0a5c76d2 msrv.yml:38-40 = cancel-in-progress ref!=wip; 97d1dee059 msrv.yml:38-40 = group per SHA dla wip. 97d1dee059 to ancestor 7605f5f776 (rc=0). Granica 23:29:42Z zgodna z operatorem.
- 13 z 14 plików workflow ma github.sha w grupie w 97d1dee059; code-language.yml ma inną grupę (pr per ref / push per run_id) i nie jest w liczbie 13. Liczba 13 jest zgodna.
- Liczby w 20-pomiar-przebiegi-wip.tsv (1000 wierszy danych) przeliczone awk: okno A = 760 (570 success, 23 failure, 167 cancelled), okno B = 184 (105/13/66), okno C = 56 (37 success, 3 failure, 0 cancelled, 15 queued, 1 in_progress). Zgodne z raportem.
- Rozbicie per workflow z 21-tabela-przebiegi-okno-workflow.tsv zgodne z przeliczeniem z 20-tsv; sumy cancelled okna A = 167 (13+2+6+10+7+8+4+5+4+20+86+2), okna B = 66 (1+1+2+2+2+1+57).
- Live gh api (read-only, 10 stron per_page=100, 1000 najnowszych; total_count teraz 1271, snapshot 1269 = dryf, oczekiwany): z 233 anulowanych w snapshot 232 nadal anulowane, 0 nowych anulowanych spoza snapshotu, 0 anulowanych w oknie C (od 23:29:42Z).
- Próbka jobów (read-only gh api .../runs/{id}/jobs): okno A 9 przebiegów, każdy ma >=1 zanulowany job (zgodne z "167/167"); okno B 4 przebiegi, 0 jobów (zgodne z "66/66 bez jobów"); okno C 5 przebiegów, 0 zanulowanych jobów.
- Nie sprawdzono pełnego przeliczenia jobów dla 233 anulowanych (tylko próbka), ani cancel-in-progress dla 12 pozostałych workflowów w każdym commicie okna A (operator to deklaruje jako ograniczenie).
BLOKADY: brak blokad technicznych. Brakujące pole kontraktu: patrz ustalenie 1.
RUNDY: 1/10
NASTĘPNY KROK: Operator r2 (ten sam ID, ta sama gałąź): poprawić ustalenia 1-2; następnie Evaluator r2 i Final Control. Nie integrować, nie pushować.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. dyspozycje/autobot/runs/R-CLAUDE-D5-CI-ANUL-POMIAR-20261231/10-operator-r1.md (brak linii) — kontrakt raportu z CLAUDE.md wymaga pola BLOKADY:, którego w raporcie operatora nie ma. Poprawka: dodać linię "BLOKADY: brak blokad technicznych; ograniczenia pomiaru w sekcji Ograniczenia" (między TESTY i RUNDY).

2. 10-operator-r1.md:6 (pole TESTY) — "dla 234 anulowanych przebiegów". Poprawna liczba to 233 (167 okno A + 66 okno B; 22-anulowania-joby.tsv ma 233 wierszy danych + nagłówek = 234 linie). Poprawka: zmienić "234" na "233" w tym miejscu. Sprawdzić też, czy w innych miejscach raportu nie pojawia się 234 (grep "234" w 10-operator-r1.md zwraca tylko to jedno miejsce).

3. 10-operator-r1.md:6 — surowe dane wskazane jako /tmp/claude-0/s/978716030049/scratchpad/apom-runs-raw.tsv, czyli poza katalogiem runu i poza allowlistą. Pełne per-run dane są już w 20-pomiar-przebiegi-wip.tsv (1000 wierszy), więc to nie blokuje. Nota: w raporcie wystarczy dopisać, że surowy zrzut jest poza repo i że 20-tsv jest jego odpowiednikiem w katalogu runu (nit).

## Ocena według kryteriów
- K1: spełnione. Liczby per okno, per workflow i per conclusion z numerami przebiegów są w tsv; przeliczenie zgodne.
- K2: spełnione na tyle, na ile API pozwala. Okno C: 0 anulowań. Okno B: mechanizm (grupa per ref, cancel-in-progress false, zastąpienie oczekującego przebiegu) zgodny z konfiguracją i jobami (0 jobów). Okno A: mechanizm cancel-in-progress true na msrv.yml potwierdzony; dla pozostałych workflow niepotwierdzone commit po commicie, co operator nazwał jako ograniczenie. Aktor anulowania nieznany z API, co też nazwano.
- K3: propozycja bez zmian w workflowach, zgodnie z GOAL.
- Dodatkowa uwaga, nie ustalenie: próbka 1000 z 1269 pomija najstarsze 269 przebiegów, więc okno A jest niepełne (operator to nazwał).
