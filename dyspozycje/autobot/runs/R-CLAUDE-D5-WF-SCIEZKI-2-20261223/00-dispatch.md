# 00-dispatch — R-CLAUDE-D5-WF-SCIEZKI-2-20261223

TEMAT: R-CLAUDE-D5-WF-SCIEZKI-2-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 5e9b36688168d247b3e2dd24641fac02a2f7de88
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wf-sciezki-2, gałąź claude-wip/d5-wf-sciezki-2

## WYZWALACZ
Orkiestrator 2026-12-23 08:49 UTC: D5-21 WF-SCIEZKI-2, zakres (a) i (b), przed resztą kolejki.

## STAN PRZED
Skrypt z R-CLAUDE-D5-WF-SCIEZKI-20261223 (d1ec17fb2), test 44/44. Obserwacje z prawdziwych przebiegów:
- D5 poz. 4 (wf_c74ffef7-a2c): FC rozstrzygnął zarzuty, ale nie zmierzył ponownie K1, K3 i K4 i nie przeczytał raportu, który w temacie odczytowym jest samym wytworem.
- D5 poz. 3 (wf_3ed8654a-3f9, wf_8cc87a95-ff0): Evaluator r2 i Obrona r2 oddali pełną treść w polu report, ale nie zapisali pliku .md; skrypt dwa razy przerwał przebieg jako REPORT-MISSING.
- Nie da się wznowić przebiegu od samego Final Control.

## GOAL
Final Control mierzy każde kryterium końca na wytworze, a brak samego pliku raportu przy pełnej treści nie przerywa pętli i jest jawnie widoczny w wyniku.

## KRYTERIA KOŃCA — binarne
K1. Prompt FC: obowiązek ponownego zmierzenia KAŻDEGO kryterium końca z dispatchu i dopisków, z tabelą kryterium → pomiar → wynik; kryterium niezmierzone wymienione z powodem. PASS bez takiej tabeli jest zakazany w treści promptu.
K2. Argument artifactPath (opcjonalny; ścieżka lub lista ścieżek wytworu względem worktree). Podany → FC dostaje go jako „wytwór do oceny”, bez wskazania roli ani autora (§3c pkt 3). README: w temacie odczytowym wytworem jest raport z ustaleniami; zalecana neutralna nazwa pliku (np. RAPORT.md). Skrypt ostrzega (log), gdy nazwa wytworu zawiera nazwę roli.
K3. Pole report pełne, a reportPath niezgodny lub brak pliku → pętla idzie dalej; wynik zawiera missingReports: lista {rola, runda, zlecona ścieżka}, a treść zostaje w history. Puste report → nadal REPORT-MISSING.
K4. start: "final-control" (wymaga opCommit; opcjonalnie zarzuty i odpowiedzi jako args), z zachowaniem startRound i numeracji plików.
K5. Role, modele, liczenie rund, READY i BLOCK bez zmian (dotychczasowe 44 testy zielone, poza testami R3-2, których oczekiwanie zmienia K3 — wymienić je w raporcie).
K6. Testy dla K1–K4, każdy czerwienieje po mutacji.
K7. README: nowe argumenty, wynik missingReports, komenda lub krótki skrypt zapisujący brakujące raporty z history do runDir, przykład startu od FC.
K8. (dział, po FC, przed pushem) prawdziwy przebieg nowego skryptu.

## ALLOWLISTA
dyspozycje/autobot/workflow/autobot-temat-wf.js, autobot-temat-wf.test.mjs, README.md, opcjonalnie zapisz-raporty.mjs w tym samym katalogu; katalog runs/ tematu. DZIALY.md i ZADANIA-DZIALOW.md nietykalne. Cargo i npm: nie dotyczy.

## BRAMKI
node --test, składnia po opakowaniu wg README, git diff --check, brak stałych ścieżek i identyfikatorów sesji w skrypcie, zakres = allowlista.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Przebieg na atrapie nie jest dowodem prawdziwego przebiegu. Zakaz ukrywania brakującego raportu: ma być w wyniku.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
