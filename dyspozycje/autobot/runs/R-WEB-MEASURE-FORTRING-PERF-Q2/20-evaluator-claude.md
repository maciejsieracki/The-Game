STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian gra/src i gra/data)
TEMAT: R-WEB-MEASURE-FORTRING-PERF-Q2
GOAL: zmierzyc wplyw pierscienia fortow na czas tury i determinizm przy fortCount > 0; round-trip zapisu t30.
ZMIANY/COMMIT: oceniany kandydat 8e3210f1a (baza 108246343). Allowlista OK: git diff --name-only = 10-operator-claude.md, dane/* (6 plikow), gra/tools/fortring-perf-run.cjs. Brak zmian gra/src, gra/data, WERSJE.md, testow.
TESTY (wlasne, z surowego wyjscia): sha256sum -c SHA256SUMS = 5/5 OK; node --check gra/tools/fortring-perf-run.cjs = OK; summary JSON zgodne z raportem operatora (mediany ON 713,9/659,6/700,7/1559; OFF 693,7; p95, hashe t30/t60 i identical=false t30 / true t60 sprawdzone w plikach). tsc/5 bramek referencyjnych: nie uruchamiano, bo diff nie dotyka TypeScriptu ani danych (uzasadnione). Mutacja testu dowodowego: n/d (brak nowego testu, tylko runner pomiarowy). Chromium NIE uruchamiano przez evaluatora (NIE_ODTWORZONO; ocena na podstawie artefaktow i ich spojnosci).
ZARZUTY:
1. Kryterium min. 3 powtorzen kazdego wariantu niespelnione: OFF ma n=1 (off-run1). Brak mediany/p95 z powtorzen i niepewnosci dla OFF; wniosek o czasie tury niemozliwy (operator sam to przyznaje).
2. Kryterium "min. 3 seedy probowano" niespelnione: tylko seed 4242; seedy 7, 1337, 778899 i scenariusze wojny granicznej bez prob. Fort wymuszony hakiem forceFortLive (setup), nie naturalny; brak tabeli prob (seed, tury, fortCount) dla szukania naturalnych fortow, a dispatch wymagal albo fortow naturalnych, albo NIE_ODTWORZONO z taka tabela.
3. Brak porownania ON vs OFF stanu z tego samego nieprzerwanego biegu; hashe t30/t60 roznia sie miedzy 4 biegami ON (eb09.., 4379.., 57c5.., 17cf..) - niedeterminizm harnessu nieroztrzygniety, wiec cel "determinizm" niezrealizowany.
4. Interwencje w stan gry w harnessie (gateBypass: skarbiec 5000, spichlerz 999; przymusowy pokoj; odrzucanie ofert) zmieniaja stan i moga maskowac/zaburzac wplyw pierscienia; zastosowane rowno w ON i OFF, ale w summary on-run0 itd. counters.gateBypass=1 - brak oceny wplywu na wynik.
5. Ustawienia maksymalne niepelnie zweryfikowane: civTypesCount=14 i barbariansLevel nie odczytane z getSettings (zalozenie); mapSize Maly i rivals 2 (nie maksimum) - sprzeczne z ZASADA TESTOWANIA (maksymalny poziom), tylko uzasadnione w raporcie, nie rozstrzygniete.
6. Tylko 5 z ~15 prob doszlo do 60 tur (turnsDone=59 we wszystkich summary, nie 60); powtarzalna utrata miasta gracza w t23-33 (awaitingFirstPlayerCity) nie zdiagnozowana - scenariusz nie jest reprezentatywny (kandydat BLAD-GRY, poprawnie zgloszony w UWAGACH).
7. Dowody niepelne w repo: pelne *.jsonl.gz tur zostaly w scratch (poza repo), wiec per-turowe czasy nie sa weryfikowalne z commita; summary dla pelnych 4 biegow tylko z mediana/p95/max. Brak summary nieudanych prob (tabela prob w raporcie bez JSON).
8. Drobne: raport podaje 'ok = 60 tur' a dane 59 endTurnow; po rep7 pozostawiono procesy Chromium w /tmp/wf-wl-diag (nie moje wg operatora) i katalogi scratch - sprzatanie nieudokumentowane do konca.
Pozytyw: uczciwe oznaczenie NIE_ZMIERZONO, brak zmian poza allowlista, dane spojne z raportem, round-trip t60 identyczny 5/5, roznica round-trip t30 ograniczona do pola podzialPracy (kandydat R-WEB).
BLOKADY: brak infrastrukturalnych po stronie evaluatora.
RUNDY: evaluator rundy 1/5
NASTEPNY KROK: runda 2 Operatora: >=3 pelne biegi OFF, proby >=3 seedow (naturalne forty lub tabela NIE_ODTWORZONO), diagnoza utraty miasta, ustalenie zrodla niedeterminizmu.
DEPLOY/PUSH: NIE WYKONANO
