# 00-dispatch — R-CLAUDE-D5-WF-SCIEZKI-20261223

TEMAT: R-CLAUDE-D5-WF-SCIEZKI-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: PROCESS
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (DZIALY.md, sekcja „Modele”)

## WYZWALACZ
Dodatkowy przydział orkiestratora 2026-12-23 (zgłoszenia D1, D2, D4): skrypt nie działa poza kontenerem orkiestratora.

## STAN PRZED
Baza 1ca8bc36b1f346c96cbcb0f2c00eb6849b27e459. dyspozycje/autobot/workflow/autobot-temat-wf.js:
- stałe ścieżki /tmp/claude-0/s/652261097068/ (node_modules, worktree Evaluatora i FC);
- stały trailer Claude-Session orkiestratora, brak Co-Authored-By;
- opModel/evalModel domyślnie 'sonnet', niezgodnie z sekcją „Modele”;
- po Obronie pętla wraca do Evaluatora i zwiększa rundę. Norma R-PROC-AUTOBOT §3, §3c, §16b pkt 5: Operator → Evaluator → Obrona → Final Control, Obrona należy do tej samej rundy, FAIL z FC wraca do Operatora w następnej rundzie;
- w CI-ODCZYT-STAN Evaluator (5 razy) i FC nie zapisali pliku raportu, bo instrukcja systemowa subagenta odradza pliki .md.
Web pin 07d2fbd72: nie dotyczy zachowania gry.

## GOAL
autobot-temat-wf.js działa bez edycji w dowolnym kontenerze i sesji, prowadzi pętlę w kolejności z R-PROC-AUTOBOT §3c, a README opisuje jego argumenty.

## KRYTERIA KOŃCA — binarne
K1. W skrypcie brak stałych: 652261097068, /tmp/claude-0, session_, /home/user/The-Game, 07d2fbd72 (grep = 0). Każda ścieżka pochodzi z args albo jest wyliczona z args (repo, worktree, runDir, katalog roboczy na worktree kontrolne, node_modules, katalog/pin web).
K2. Argumenty wymagane są sprawdzane na początku; brak → czytelny błąd z nazwą argumentu, przed uruchomieniem agenta. args przekazane jako napis JSON też działa albo daje czytelny błąd.
K3. Trailery: args dla Claude-Session i Co-Authored-By; użyte dosłownie w instrukcji commita; brak wartości = brak danego trailera, nigdy wartość innej sesji.
K4. Modele: opModel, evalModel, effort z args; wartość domyślna wynika z args (np. rodzaj pracy: 3d → opus/low, inaczej haiku/high, zgodnie z DZIALY.md). opts.model i opts.effort przekazane w KAŻDYM wywołaniu agent().
K5. Kolejność: Operator → Evaluator → (Obrona, gdy ustalenia) → Final Control w JEDNEJ rundzie; FC FAIL → następna runda od poprawki Operatora, potem znów Evaluator; najwyżej 5 rund, potem LIMIT-5-EXCEEDED. Start od evaluator i od obrona nadal działa. FC dostaje ustalenia i odpowiedzi ponumerowane, bez etykiet ról.
K6. Raport każdej roli powstaje jako plik: prompt mówi wprost, że to zamówiony artefakt; dodatkowo pełna treść raportu wraca w wyniku, żeby dział mógł ją zapisać, gdy plik nie powstał.
K7. Role i pozostałe pola schematów bez zmian; każda zmiana schematu uzasadniona w raporcie.
K8. README.md w dyspozycje/autobot/workflow/: tabela argumentów (wymagany/domyślny), kompletny przykład args dla tematu nie-3D i 3D, kolejność etapów, wznawianie.
K9. NOWY test dyspozycje/autobot/workflow/autobot-temat-wf.test.mjs (node --test, bez zależności; atrapa agent()): ścieżka PASS, ustalenia → Obrona → FC bez dodatkowej rundy, FC FAIL → runda 2 z Evaluatorem, limit 5, brak argumentu, trailery, modele w każdym wywołaniu, brak obcych ścieżek w promptach. Dowód nietautologiczności: co najmniej 2 mutacje skryptu czerwienią test (cofane przez kopię pliku).
K10. (dział D5, po FC, przed pushem) prawdziwy przebieg Workflow nowego skryptu startuje i pierwszy agent rusza bez błędu ścieżki. Wynik negatywny → kolejna runda.

## ALLOWLISTA
dyspozycje/autobot/workflow/autobot-temat-wf.js, autobot-temat-wf.test.mjs, README.md (ten sam katalog); dyspozycje/autobot/runs/R-CLAUDE-D5-WF-SCIEZKI-20261223/**. DZIALY.md i ZADANIA-DZIALOW.md należą do orkiestratora — nie zmieniać.

## BRAMKI
Składnia: skrypt ma export const meta oraz return/await na najwyższym poziomie, więc zwykłe node --check go odrzuca; sprawdzać po opakowaniu w funkcję async (zamiana „export const meta” na „const meta”) i zapisać to w README. node --test testu z K9; git diff --check; zakres = allowlista. Cargo i npm: nie dotyczy.

## IZOLACJA
Worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wf-sciezki, gałąź claude-wip/d5-wf-sciezki, baza jak wyżej.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz uznania przebiegu na atrapie za dowód prawdziwego przebiegu. Zakaz zmiany kolejności etapów bez cytatu z normy. Zakaz testu, który kopiuje logikę skryptu zamiast wykonywać sam plik.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują.

## UWAGA O PRZEBIEGU
Ten temat prowadzi robocza kopia skryptu działu z kolejnością wg §3c (Obrona → Final Control w tej samej rundzie).

## DOPISEK — RUNDA 2/5 (2026-12-23, po FC r1 DECISION_REQUIRED na edb28be07)
Rozstrzygnięcie działu: ustalenie 3 nie jest decyzją produktową. K5 tego dispatchu i R-PROC-AUTOBOT §3c pkt 3 wymagają, żeby FC nie znał autorstwa, więc jest to poprawka.
R2-1. Prompt FC nie wskazuje katalogu ani nazw raportów innych ról; zawiera zarzuty, odpowiedzi i ścieżkę własnego raportu. Test: prompt FC nie zawiera „*.md” z runDir ani nazw operator/evaluator/obrona.
R2-2. FC FAIL z pustymi findings → BLOCK, nie runda „wykonaj dispatch w całości”. Test.
R2-3. Wznowienie nie może zerować licznika (§3a): argument startRound (domyślnie 1, zakres 1–5, walidowany); pętla, etykiety i nazwy raportów liczą od niego, a limit 5 obejmuje rundy zużyte wcześniej. Przekazanie ustaleń przy start=operator (runda 2+) musi działać. Numery plików raportów nie mogą nadpisywać raportów z poprzednich przebiegów. Testy.
R2-4. numbered(): ustalenie wielolinijkowe nie może się rozpaść na kilka numerów; istniejąca numeracja zachowana, żeby numer odpowiedzi = numer zarzutu. Test na ustaleniach wielolinijkowych.
R2-5. README zaktualizowane o R2-1…R2-4.
Korekta sekcji BRAMKI: zwykłe node --check na pliku .js w Node 22.24 przechodzi (fałszywie), a nie odrzuca; bramką jest wariant po opakowaniu.
Trailery w tym repo: „Co-Authored-By: Claude <noreply@anthropic.com>” (bez nazwy modelu, dyspozycja orkiestratora) i Claude-Session.
Pozostałe kryteria K1–K10 bez zmian. Prowadzi je ta sama gałąź i to samo ID; to runda 2, licznik nie jest zerowany.

## DOPISEK — RUNDA 3/5 (2026-12-23, przyjęty od orkiestratora)
Operator r2 oddał c817a5084; przebieg zatrzymał dział przed oceną Evaluatora, żeby dołączyć zgłoszenia D2/D5/D6. Każda uruchomiona próba Operatora zużywa rundę (§3), więc to runda 3. Orkiestrator zaakceptował rozstrzygnięcie R2-1.
R3-1. FC PASS-WITH-NOTES z defenseNeeded=true NIE kończy się jako READY_FOR_INTEGRATION (§3b): READY tylko przy PASS albo PASS-WITH-NOTES z defenseNeeded=false. W przeciwnym razie, jak przy FAIL z FC, następna runda zaczyna się od poprawki (te same ustalenia FC w prompcie), potem Evaluator. PASS z defenseNeeded=true oraz defenseNeeded=true bez ustaleń → BLOCK. Testy.
R3-2. Brak raportu roli to błąd etapu, dla każdej roli, w tym Evaluatora i FC: reportPath różny od zleconej ścieżki albo puste pole report → wynik z czytelną nazwą błędu, rolą i rundą, bez READY_FOR_INTEGRATION; treść z pola report (jeśli jest) zostaje w history. Skrypt nie ma dostępu do dysku, więc README podaje działowi komendę sprawdzającą istnienie plików przed pushem -fc. Testy.
R3-3. README i komentarze zgodne z R3-1 i R3-2.
R2-1…R2-5 oraz K1–K10 nadal obowiązują i podlegają ocenie Evaluatora.
