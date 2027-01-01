# 16-obrona-r2 — R-CLAUDE-D5-HARNESS-REPIN-CI-RESZTA-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-REPIN-CI-RESZTA-20270101
GOAL: Obrona po ocenie Evaluatora r2 (15-evaluator-r2, PASS-WITH-NOTES, jeden zarzut: PNG report-only w pięciu harnessach). Odpowiedź na zarzut 1 z dowodem. Kod nie zmieniony w tej rundzie, bo zarzut rozstrzyga decyzja właściciela, a nie poprawka kodu.
ZMIANY/COMMIT: Bez zmian w kodzie, w mapie bramek i w allowliście. Jedyny dodany plik: `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-REPIN-CI-RESZTA-20270101/16-obrona-r2.md`. Baza: 8b177301f0bdf65ab92d253c7669da54548150c1 (gałąź claude-wip/d5-repr). SHA commita obrony: w polu `commit` odpowiedzi strukturalnej.
TESTY: Nie uruchamiano ponownie bramek, bo od 8b177301f0 nie zmienił się żaden plik kodu. Wyniki Evaluatora r2 (15-evaluator-r2) przyjęte jako dowód: bramka harnesy-repin EXIT 0 (real 2m54s, user 16,2 s); node --test 5/0, 29/0, 11/0, 87/0, 126/0; actionlint rc=0; git diff --check rc=0; bramka języka 0 trafień.
BLOKADY: Zarzut 1 wymaga decyzji właściciela (PNG report-only vs. bramkowane PNG w harnessach ui2e, ui2g, ui3a, ui3e). Do czasu decyzji zostaje stan z commita 8b177301f0. Push, PR, merge i deploy nie były wykonywane.
RUNDY: 2/10 (runda 1: 12-obrona-r1; runda 2: ta obrona).
NASTĘPNY KROK: Decyzja właściciela w sprawie PNG (zarzut 1). Potem Final Control r2. Ewentualnie po pierwszym przebiegu CI: odczyt artefaktu `repin-pix-<run>` i korekta pix_reason.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedź na zarzut

1. DO DECYZJI CZŁOWIEKA — zarzut dotyczy intencji właściciela (czy PNG ma być bramkowane w harnessach repin wpiętych w CI). Wytwór tego nie rozstrzyga, a web nie rozstrzyga tego pytania: web nie ma własnej reguły bramkowania PNG w CI, a lokalnie PIX jest identyczny z webem na pinie. Spór dotyczy runnera CI, nie weba. Nie podaję w tym raporcie decyzji właściciela, bo jej nie ma w materiale tematu.

   Stan faktyczny w commicie 8b177301f0 (zweryfikowane w worktree):
   - `.github/workflows/frontend-v2.yml:459` — nowy krok „Harnesy repin (ui2a, ui2e, ui2g na 86d510c; ui3a, ui3e na 9b019a7d; Chromium)”. Evaluator podał zakres 466–486; treść kroku to linie 459–488, wynik merytoryczny jest ten sam.
   - Flaga `--pix-report-only` w pięciu harnessach: ui2a (linia 480), ui2e (482), ui2g (484), ui3a (486), ui3e (488). ui2a nie ma `--png-dir`, więc nie zapisuje PNG.
   - `.github/workflows/frontend-v2.yml:412` — cytat z komentarza: „Gating PNG again for any of them is an owner decision once the cause is established.”
   - `.github/workflows/frontend-v2.yml:401-404` — pomiar na runnerze: ui3b, run 52827421726, PIX_differing=10, unexpected=10 (lokalnie 9 różnic, wszystkie w bazie). Ta sama ścieżka PNG i ten sam pin 9b019a7d co w ui3a i ui3e. Pomiar na runnerze dla pinu 86d510c (ui2a, ui2e, ui2g) nie istnieje.
   - `.github/workflows/frontend-v2.yml:437` — `pix_reason` opisuje przyczynę jako hipotezę („hypothesis, not established”).
   - `tools/bramki-przed-push.map.json`, pozycja `frontend-v2-harnesy-repin` — opis potwierdza `--pix-report-only` z tym samym argv co krok CI.

   Dlaczego nie przywracam bramki PNG samodzielnie: dowód z runnera mówi, że na pinie 9b019a7d PNG różni się na CI mimo zgodności lokalnej. Bramka PNG w ui3a i ui3e dałaby więc czerwony krok CI. Dispatch (K2) zabrania dodawania czerwonych harnessów bez naprawy, a naprawa przyczyny nie jest ustalona. Przywrócenie bramki oznacza więc świadomie czerwony krok albo zmianę progu, a obie decyzje należą do właściciela.

   Opcje do wyboru przez właściciela:
   - A. Zostawić PNG report-only w pięciu harnessach (stan obecny). Dowód: komentarz 401–412, pomiar runnera na ui3b, artefakt `repin-pix-<run>` dla następnego przebiegu CI.
   - B. Przywrócić bramkę PNG w ui2e, ui2g, ui3a, ui3e (ui2a bez PNG). Ryzyko: czerwony krok CI na pinie 9b019a7d, zgodnie z pomiarem runnera dla ui3b.
   - C. Najpierw ustalić przyczynę na podstawie artefaktu pierwszego przebiegu CI, a potem zdecydować o bramkowaniu. Wymaga push i autoryzacji, których ten temat nie ma.

   Rekomendacja orkiestratora (nie decyzja): A do czasu odczytu artefaktu z pierwszego przebiegu CI, bo to jedyne dane z runnera dla tej ścieżki PNG. Komentarz w workflow (linie 405–412) już zapisuje tę sprawę jako decyzję właściciela, więc nie dopisuję własnej decyzji do kodu.

   Uwaga korygująca (nie wada): Evaluator wskazał linie 466–486, a krok zaczyna się od linii 459. Numery w tej odpowiedzi są zweryfikowane na commicie 8b177301f0.
