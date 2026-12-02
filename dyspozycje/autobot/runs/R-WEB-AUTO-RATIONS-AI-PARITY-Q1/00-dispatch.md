# R-WEB-AUTO-RATIONS-AI-PARITY-Q1 — korzystanie z zapasów

Data 2026-12-02. GAME, ścieżka B. Wyzwalacz: priorytet właściciela, ECHO 0d827eba. Runda 1/5 kwalifikacji według tego dispatchu; wcześniejsze próby utrwalone w 10/11/20. Operator, Evaluator, Final Control gpt-6-luna/high.

## GOAL

Gracz może pozwolić Auto-Żywieniu utrzymać lub podnieść racje przy pokryciu niedoboru z zapasów. Domyślnie opcja wyłączona, ustawienie osobne dla każdego fotela, zachowane reguły AI i ręczne racje.

## Kryteria

PRAWDA po potwierdzeniu bilansu miasta i armii, korekty przy niewystarczającym zapasie, zgodności podglądu z końcem tury, hot-seat i zapisu/wczytania, z domyślnym off dla starych zapisów. Wykonać TypeScript oraz celowane testy 304 asercji z raportu 10, test ścieżki pełnej gry i zapis z menu. Oddzielić dowody komponentowe od próby pełnej. Potem niezależne role, integracja i zweryfikowana ROBOCZA.

## Allowlista i izolacja

Pliki z diff a0639978..0aed883a, testy celowane, raporty runu i wpis rejestru. Gałąź codex/auto-rations-stockpile-choice, /dev/shm/ration-choice-wip, baza main a0639978 potwierdzana przed zapisem. Granice §9 R-PROC-AUTOBOT; bez artefaktów wydania do końca ról.

## Wznowienie przy FAIL

Ponumerowane zarzuty dotyczące konkretnego zachowania, kwalifikacja w tej samej gałęzi, limit pięciu rund. Kolejność Operator → Evaluator → ewentualna Obrona → Final Control → integracja → osobna bramka ROBOCZEJ i readback.
