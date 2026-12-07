# R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1 — Final Control (Sonnet 5.5), runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w kodzie gry)
TEMAT: R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1
GOAL: ustalić pomiarem, czy samo tempo wzrostu ludności tłumaczy wolniejszy rozwój gracza względem AI przy Normalnym, z rozbiciem przyczyn.
ZMIANY/COMMIT: kandydat c22448e873753430e1df65d6465063f48619355b; baza 973664889b3be5d53e3e89ca4a09b9aa8ce35f92 jest jego przodkiem (git merge-base --is-ancestor: OK). git diff --name-only względem bazy: wszystkie 30 plików pod runs/R-WEB-GROWTH-PACE-PLAYER-VS-AI-DEVELOPMENT-MEASURE-Q1/**; zmian w gra/, rust-port/, WERSJE.md: 0. Allowlista spełniona.

TESTY (własne, z surowych danych):
- Odtworzenie: rozpakowałem out-r3-normal i out-r3-hard (8 plików .json.gz) i uruchomiłem pomiary/analyze-r3.py; wynik jest IDENTYCZNY z tabela-r3.md (diff pusty). Wszystkie 8 przebiegów done=true, 40 snapshotów.
- Data utraty jedynego miasta w Trudnej, liczona niezależnie z dump.cities (ownerKind=gracz): seed 7 T21, seed 123 T22, seed 4242 T22, seed 42 brak. Zgadza się z obroną (korekta T25 -> T21-T22 poprawna).
- tsc i 5 bramek referencyjnych: NIE URUCHOMIONO. Powód: różnica względem bazy to wyłącznie artefakty pomiarowe w runs/**, kod gry jak w bazie (0 plików poza allowlistą), więc bramki kodu nie mają czego wykryć; w worktree brak gra/node_modules.

OCENA ZARZUTÓW EVALUATORA (bez etykiet ról):
1. Praca gracza w tabeli: zamknięte. Kolumna "gracz Praca" jest w tabela-r3.md (T40: 380/592/382/483). Praca AI NIE ZMIERZONO z uzasadnieniem (slot owners[*].praca = 0 dla AI), uczciwie oznaczone.
2. Badania AI i irygacja w zrzucie: zamknięte. Kolumny "AI zbadane (śr.)" (12-13,8) i "irygacja (łącznie)" są w tabeli; podział irygacji per właściciel NIE ZMIERZONO (pole wlasciciel null) — dopuszczalne.
3. Rozbicie trudność vs reszta: zamknięte. Tabela Normalna vs Trudna per rozmiar miasta (przyrost przez Trudną +1,0...+1,8 pp).
4. Zakłócenie 26 vs 13 miast AI: zamknięte. Wyjaśnione parametrem trudnosc_poziom3_startowe_miasta=1; suma miast na T1 56 w obu wariantach (zweryfikowane w danych: Hard 1+26+29). Mechanizm przesunięcia miast-państw do AI niezbadany, jawnie oznaczony.
5. Data utraty miasta: zamknięte, zweryfikowane (patrz wyżej). Przyczyna utraty NIE ZMIERZONO — dopuszczalne.
6. Rozkład przyczyn z liczbami: zamknięte. Normalna: tempo 0 pp, trudność 0 pp, liczba miast 0 pp, rozmiar miasta -0,17 pp (-3 %), ten sam rozmiar +5,56 pp (+103 %) z różnicy 5,39 pp (gracz 5,49 % vs AI 10,88 %). Wniosek jednoznaczny: samo tempo wzrostu NIE tłumaczy różnicy (0 %).
7. Odstępstwo koszt jednostek "niski"/Hard: ODDAL jako uwaga. Normalna jest poziomem z GOAL, Hard zmierzony jako kontrola i maksimum trudności; wpływ kosztu jednostek na wzrost NIE ZMIERZONO (jawnie).
8. Ścieżki zaszyte: zamknięte dla r3 (matrix-r3.sh i analyze-r3.py parametryzowane); skrypty r2 zostają jako historia, wpływ na wynik zerowy.

UWAGI (nie blokują):
- Ok. 100 % różnicy wzrostu przy tym samym rozmiarze miasta pozostaje NIEWYJAŚNIONE przyczynowo; kandydaci (irygacja, Praca AI, administrator, poziom racji: gracz 1,1-2,5 vs AI 2,8-3,3) bez dowodu przyczynowego. To rzetelne NIE ZMIERZONO, nie błąd pomiaru.
- Próba gracza jest mała (3-36 obserwacji na rozmiar miasta wobec setek-tysięcy AI; jedno miasto gracza na partię).
- "AI wzr%" w T30+ miesza miasta własne AI i zdobyte miasta-państwa (AI miast 73-131 wobec 13 w T20); stratyfikacja po rozmiarze miasta częściowo to kontroluje.

BLOKADY: brak.
RUNDY: FC po rundzie 2/5.
NASTĘPNY KROK: orkiestrator — integracja artefaktów pomiarowych (tylko runs/**), rejestr; kandydaci pytań do właściciela w języku gry przez turniej C-018 (np. czy gracz ma rosnąć tak szybko jak AI przy tym samym rozmiarze miasta); ewentualny temat pomiarowy przyczyny różnicy przy tym samym rozmiarze (Praca AI, racje, irygacja).
UWAGI-DLA-ORKIESTRATORA: brak nowych znalezisk poza zakresem.
DEPLOY/PUSH: NIE WYKONANO
