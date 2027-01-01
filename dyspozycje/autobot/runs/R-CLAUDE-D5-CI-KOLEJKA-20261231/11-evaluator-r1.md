STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-KOLEJKA-20261231
GOAL: Poz. 174: zmierzyć czas oczekiwania jobów w kolejce na gałęzi rust-port-wip/civ3-claude-20261220, ustalić przyczynę i zaproponować skrócenie bez utraty pokrycia (ocena rundy 1, commit 559a6dbdf6).
ZMIANY/COMMIT: Ocena bez zmian w kodzie. Diff 4d028de011..559a6dbdf6 = wyłącznie katalog runu (00-dispatch.md, 10-operator-r1.md). Allowlista zachowana, brak zmian w .github/workflows/**, tools/**, gra/. Brak commita z mojej strony.
TESTY:
- Zakres diffu: OK (tylko katalog runu).
- K1 (ponowny pomiar, gh api GET): 40 ostatnich zakończonych przebiegów na gałęzi (ostatnie: runy 53049580233 / nr 432, 53049109675 / nr 430). Medianę i maksimum czasu w kolejce (started_at - created_at joba) i czasu pracy potwierdziłem dla większości jobów z raportu: civ-desktop MSRV 3642 s, MSRV checks 3456-3505 s, Declaration guard 3093 s, Public parity kolejka 1808 s / praca 2583 s, Native Windows parity kolejka 434 s / praca 3682 s, Lint Polish 1825 s, Shared deps 1989 s. Wyniki zgodne z raportem.
- Różnice w zestawieniu: Tools tests n=5 w mojej próbce (raport: n=7), Fixture generators n=5 (raport: n=7), anulowane Tools tests 27 z 40 (raport: 26 z 40). Próba nie jest odtwarzalna z raportu (różny dobór przebiegów).
- K2 (sprawdzone): brak `needs:` w .github/workflows (grep: 0 trafień); brak `max-parallel` w workflows; rust-engine.yml:36 timeout-minutes: 90 OK; msrv.yml:183 fail-fast: false OK; tools-testy.yml ubuntu-24.04 w job Fixture generators (linia 196) OK.
- Anulowania (sprawdzone): tools-testy.yml:47-49 na commicie 559a6dbdf6 (i na 4d028de011, 47488929d0, 5c4de4b83b) ma `cancel-in-progress: ${{ github.ref != 'refs/heads/rust-port-wip/civ3-claude-20261220' }}` z komentarzem w linii 46 odwołującym się do R-CLAUDE-D5-CI-CANCEL-WIP-20261231. Dla pushu na tę gałąź wyrażenie daje false. Przebieg nr 430 (run 53049109675, head_sha 4d028de011, event push, head_branch = wip) jest jednak conclusion=cancelled, a przebieg nr 432 (53049580233) powstał 1 s wcześniej (22:37:05 vs 22:37:06). Zgodność czasowa potwierdzona, mechanizm nie wynika z pliku workflow.
- Nie uruchamiałem cargo ani npm (zmian kodu brak, zgodnie z dispatchem).
BLOKADY: Brak blokad technicznych. Źródło anulowań Tools tests pozostaje nieustalone (poza concurrency z pliku).
RUNDY: 1/10
NASTĘPNY KROK: Runda 2 wg poprawek poniżej (Operator), potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. [K1, zgodność z kryterium] 10-operator-r1.md, sekcja "K1" (linia "Próba:"): kryterium wymaga numerów przebiegów w raporcie, a raport podaje listę "numery 395-431, 375-393 oraz 336, 296, 307, 369, 391, 398 itd." z ucięciem "itd.". Dane surowe (runs.tsv, jobs.tsv, toolsruns.tsv, stats.py) leżą poza repo w /tmp/claude-0/s/978716030049/scratchpad/kolejka/, więc nie są odtwarzalne. Poprawka: dopisać pełną listę 40 przebiegów (numer run_number, id, nazwa workflow, event, conclusion, created_at) i kryteria doboru próby, najlepiej jako plik tsv w katalogu runu (allowlista to katalog runu), oraz zgodnie z tym poprawić liczby n w tabeli (Tools tests, Fixture generators, 26 vs 27 anulowań).

2. [K3 i K2, P1 nieaktualne] 10-operator-r1.md, sekcja "K3", propozycja P1 ("wyjaśnić przyczynę anulowań", "zmiana tylko wyrażenia concurrency"). Wyrażenie concurrency, które P1 proponuje, już jest w tools-testy.yml:47-49 (i w actionlint.yml:30, msrv.yml:40, rust-engine.yml:28, łącznie 16 linii cancel-in-progress w .github/workflows). Raport nie odnotowuje tego komentarza w tools-testy.yml:46. Poprawka: P1 przeformułować: stwierdzić, że wyrażenie już wyłącza anulowanie dla gałęzi wip, a pytanie brzmi, kto/co anuluje przebiegi z event=push na tej gałęzi (np. ręczne gh run cancel z innych sesji tematów D5, czy inny mechanizm); zaproponować weryfikację tego przed jakąkolwiek zmianą w workflowach. Nie proponować ponownej zmiany wyrażenia.

3. [K3, brak szacunku zysku/kosztu] 10-operator-r1.md, sekcja "K3": kryterium wymaga szacowanego zysku i kosztu dla każdej propozycji. P1 ma "Nie oszacowano liczbowo", P4 nie ma żadnego szacunku. Poprawka: dla P1 podać zysk jako sumę czasu kolejki z anulowanych przebiegów (wyliczalne z danych z pkt 1), dla P4 podać liczbę przebiegów i sekundy pracy runnerów na tydzień lub je wyraźnie oznaczyć jako "niemierzalne" z uzasadnieniem.

4. [K1, tempo] 10-operator-r1.md, sekcja "Tempo": "56 przebiegów w 3 h 19 min" i "ok. 17 przebiegów na godzinę" nie są podparte listą przebiegów. Poprawka: wskazać numery graniczne (375 i 430) i sposób liczenia, lub usunąć liczbę.

Uwagi nietrywialne (bez wymogu poprawki): zakres czasu w raporcie (19:18-22:37 UTC) jest zgodny z moją obserwacją ostatnich przebiegów; ustalenia K2 pkt 1 (limit puli runnerów) oraz K2 pkt 3 (przyczyna anulowań) są prawidłowo oznaczone jako nieustalone.

Ocena końcowa: FAIL z powodu pkt 1 (K1 kryterium numerów przebiegów) i pkt 2 (P1 oparta na nieaktualnym założeniu). Pkt 3 i 4 to zgodność z kryteriami K3 i K1. Zmiany w workflowach nie są wymagane w tej rundzie.
