# DISPATCH R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFORMATIONAL
ŚCIEŻKA: B (osobne subagenty; brak zgody na Workflow w tej sesji)
MODEL + EFFORT: Operator opus/low, Evaluator opus/low, Obrona opus/low, Final Control opus/low

## WYZWALACZ
Decyzja właściciela 2026-12-23 o utworzeniu działu D6 i przydział orkiestratora: ZADANIA-DZIALOW.md, sekcja D6, pozycja 1.

## GOAL
Istnieje sprawdzony raport stanu rozgrywki w silniku Rust (rust-port/engine na 5aa0efdb94417e67f092d17a29505f7cdf74b92e) względem webu (pin 07d2fbd72): co jest zrobione, co otwarte i jakie są luki dla pozycji 2-20 działu D6, każda z dowodem plik:linia po obu stronach.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Tabela pozycji 2-20 D6: stan (ZROBIONE / CZĘŚCIOWO / OTWARTE / NIE DOTYCZY / CZEKA), luka, dowód rust plik:linia, dowód web plik:linia (gra/... na pinie), proponowany podział na części, zależności (także od D3/D4).
K2. Tematy historyczne TURA-AI-*, USTAW-*, SESJA-*, DATA-ID-*, TILE-YIELD-*, FIELD-POWER-*, I18N-*: stan scalenia potwierdzony commitem w historii gałęzi wip, nie samym raportem.
K3. Znaczenie numerów pytań Q9, Q9-B, Q18, Q41, Q46, Q64, Q76, G3 ustalone z runs/ albo jawnie oznaczone jako nieznalezione.
K4. Lista osobno: decyzje produktowe (kandydaci na DECISION_REQUIRED) oraz znaleziska spoza przydziału (kandydaci dla orkiestratora).
K5. Brak zmian kodu: diff względem bazy zawiera tylko dyspozycje/autobot/runs/R-CLAUDE-D6-STAN-ROZGRYWKA-20261223/.

## ALLOWLISTA
dyspozycje/autobot/runs/R-CLAUDE-D6-STAN-ROZGRYWKA-20261223/** i nic więcej.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-stan, gałąź claude-wip/d6-stan-rozgrywka, baza 5aa0efdb94417e67f092d17a29505f7cdf74b92e. Web czytany przez git show 07d2fbd72:gra/...

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie uznawaj luki ani zrobienia na podstawie raportu, nazwy funkcji czy komentarza. Funkcja istniejąca w silniku, ale niewołana z produkcyjnej ścieżki sesji (advance_turn, komendy mostu, nowa gra, sejw), to CZĘŚCIOWO, nie ZROBIONE. Czego nie sprawdzono, ma być oznaczone NIE_SPRAWDZONO.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator podaje numerowane zarzuty z miejscem w raporcie i poprawnym dowodem; Obrona poprawia raport na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, bez PR, bez parity-v2, bez deployu.

## BRAMKI
Tylko odczyt: git diff --check, zakres diffu. Cargo niepotrzebne.
