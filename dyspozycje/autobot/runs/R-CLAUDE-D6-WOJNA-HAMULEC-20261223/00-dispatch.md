# DISPATCH R-CLAUDE-D6-WOJNA-HAMULEC-20261223
TEMAT: R-CLAUDE-D6-WOJNA-HAMULEC-20261223 (pozycja 2 D6, część B4-A)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: wszystkie role haiku/high

## WYZWALACZ
Przydział orkiestratora: ZADANIA-DZIALOW.md, D6 poz. 2 (reszta „B4” po TURA-AI-D-B3). Pomiar w R-CLAUDE-D6-STAN-ROZGRYWKA-20261223: nowa gra, ziarno 42, 40 tur, hamulec wypowiedział 4 wojny, relacji War było 0.

## GOAL
Wojna wypowiedziana z hamulca dyplomatycznego w advance_turn ma te same skutki w stanie sesji co web: relacja obu stron przechodzi w wojnę, a skutki dla traktatów, sojuszy i metadanych pary są jak w processDiploCrisisQueue.

## KONTEKST (sprawdź, zanim zaczniesz)
Web: gra/src/main.ts, processDiploCrisisQueue (ok. 11650-11727 na pinie 07d2fbd72): wojnaOdTury, breakTreatiesOnWar z bezKary, applyAllianceObligationsOnWar, setDiploRelation po zdarzeniu 'wojna_wypowiedziana', zarejestrujWypowiedzenie(..., 'hamulec'), pruneTributeNegotiationsBetween, recordWarDeclarationEvent, pruneInvalidNegotiations, kasowanie licznika kryzysu; brak flagi agresora i kary Wiarygodności; pary w pokoju z blokadą i gracz jako silniejszy pomijane.
Rust: rust-port/engine/src/domain/ai_diplomacy_turn.rs (ok. 254) zapisuje tylko at_war. Gotowe klocki, prawdopodobnie do użycia: turn_war_pipeline, turn_war_dipl_steps, alliance_war_obligation, war_turn_declare, diplomacy.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Nowy test w rust-port/engine/tests/p6_wojna_hamulec.rs: po wojnie z hamulca w advance_turn relacja obu stron to wojna; czerwony na kodzie bazy.
K2. Osobne asercje dla każdego skutku z listy web wyżej, który ma pole w stanie Rust; skutki bez odpowiednika wypisane w raporcie z linią web, nie pominięte po cichu.
K3. Zasady wyłączające jak web: gracz nigdy nie wypowiada automatycznie, blokada pokoju, bramka R1/R2, para już w wojnie; każda ma asercję. Jeśli web i dotychczasowy Rust różnią się zakresem par, obowiązuje web.
K4. Pomiar przed/po: nowa gra, ziarno 42, 40 tur: liczba deklaracji hamulca i liczba relacji War. Dwa przebiegi po zmianie dają identyczny stan.
K5. Zapis i odczyt sejwu w trakcie takiej wojny zachowuje stan; kolejna tura po odczycie jest taka sama jak bez zapisu.
K6. Jeden stan wojny: jeśli zostają dwa źródła (relacja i at_war), test pokazuje, że się nie rozjeżdżają, także po pokoju.

## ALLOWLISTA
rust-port/engine/src/domain/ (tylko pliki potrzebne do tego skutku, bez DTO/render i mapgen), rust-port/engine/tests/p6_wojna_hamulec.rs, istniejące testy silnika wyłącznie wtedy, gdy utrwalały błąd (uzasadnienie z linią web w raporcie), dyspozycje/autobot/runs/R-CLAUDE-D6-WOJNA-HAMULEC-20261223/**.
Poza zakresem (kolejne tematy): zdobycie AI-AI (D-ZMA-7), szturm na obronione miasto, forcedWar, kontakt dyplomatyczny, decideAIDiplomacy, DeclareWar gracza, end_map_siege. Nie dotykaj work_tax.rs (osobny temat).

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-wojna, gałąź claude-wip/d6-wojna-hamulec, baza 20d43dc10c92113721cf0ddbc8bdb1a827bd5f28.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Funkcja, która działa w teście jednostkowym, nie dowodzi niczego, dopóki nie woła jej advance_turn. Test ma iść przez advance_turn, a nie wstrzykiwać relację War. Nie zmieniaj istniejącej asercji tylko dlatego, że przeszkadza: najpierw linia web.

## PROCEDURA NAPRAWCZA PRZY FAIL
Zarzut wskazuje miejsce, linię web i oczekiwaną poprawkę; kolejna runda na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9 (szczególnie poz. 11, parytet gracz-AI); bez zmian gra/, bez merge do wip, PR, parity-v2, deployu.

## BRAMKI
Pełny cargo test engine (--no-fail-fast) porównany z bazą, clippy --all-targets -D warnings, fmt --check, git diff --check. Znany stan zastany bazy na stable z CI: edge_tax_for_work_amount_bitexact (temat WORK-TAX-ZERO).
