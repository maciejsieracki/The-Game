STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-MEMORY-Q1
GOAL: pamięć wspólnej wojny (towarzysze broni): po zakończonej wspólnej wojnie para dostaje zanikającą premię Zaufania; poprawki po zarzutach Evaluatora r2.
ZMIANY/COMMIT: baza kandydat c9bc7cd24 (r2 Operatora). Zmienione pliki: gra/src/game/shared-war-memory.ts, gra/tools/shared-war-memory-test.cjs, gra/tools/wiki-rules-text-guard-test.cjs, docs/PORADNIK-GRACZA-SPIS-TRESCI.md, ten raport. Commit: patrz sekcja NASTĘPNY KROK (SHA w polu sha wyniku).

ODPOWIEDZI NA ZARZUTY
1. PRZYJĘTE. Błąd potwierdzony: recordSharedWarMemory zerował applied przy nadpisaniu wpisu, więc już naliczona premia zostawała w Zaufaniu bez cofnięcia. Poprawka: applied zachowane przy ponownym zapisie (gra/src/game/shared-war-memory.ts, recordSharedWarMemory). Dowód: test nowy "C: ponowny koniec zachowuje już naliczoną premię" PASS; test "C: dwie wojny pary w pełnym zaniku wracają do bazy Zaufania" (baza 40, dwie wojny, zanik do 0) daje 40 PASS. Mutacja starego kodu (HEAD c9bc7cd24 jako MEM_TS): wynik 40 -> 59, FAIL. Evaluator podał 60; w naszym symulatorze po starym kodzie 59 (różnica wynika z ticku przed drugą wojną; wniosek ten sam: zawyżenie).
2. PRZYJĘTE CZĘŚCIOWO. Dodany test: "C: suma naliczeń pary nigdy nie przekracza min(maks, premia) przy kilku wojnach" (wojny w tur 0,3,7,40). Stary kod: FAIL (suma 40 > cap 20). Nowy kod: PASS. Uwaga: maks=40 jest NIE WIĄŻĄCY przy premia=20 (min(maks,premia)=20 zawsze); parametr maks nie ogranicza niczego w obecnym mechanizmie (brak kumulacji). DECYZJA DLA ORKIESTRATORA: czy wojny mają się kumulować do maks (zmiana zasad, pytanie o balans), czy usunąć maks. Nie zmieniano wartości parametrów.
3. NIE ZMIERZONO (pomiar K). Powód: wolne miejsce na / = 2,2 GB (df -h, 95% zajęte); dispatch wymaga ok. 6 GB na npm ci i dwa buildy (baza f9d97307d i kandydat), a worktree nie ma node_modules. Harness K6 (runs/R-WEB-DIPLO-AI-SHARED-WAR-BYPASS-WAR-LIMIT-Q1/pomiary-k6/) nie występuje w tym worktree. Nie uruchamiano pomiaru, nie podaję liczb. Do wykonania po zwolnieniu dysku: pomiar K (Trudny, 8 AI, t60 i t100, ziarno 4242, maks. poziom).
4. NIE ZMIERZONO (round-trip przez serializer silnika). Pokryte tylko na poziomie modułu (test F: eksport -> JSON -> import, śmieci odfiltrowane) i okablowania regexem (test H: save.ts, main.ts). Pełny zapis/wczytanie w silniku nie było uruchamiane.
5. ODRZUCONE Z ZAŁOŻENIEM (decyzja orkiestratora). Premia dotyczy wyłącznie Zaufania (applySharedWarMemoryTrust), zgodnie z encyklopedią wspolna-wojna.md i poradnikiem §74.5. Dispatch wspomina Zaufanie/Relację; Relacja nie jest zmieniana, bo progi sojuszu (Zaufanie>=90, Relacja>=130) są wrażliwe. Założenie: Zaufanie-only. Do potwierdzenia.
6. CZĘŚCIOWO ZWERYFIKOWANE (czytanie kodu, bez testu runtime). Hak końca epizodu (main.ts ok. l. 14679) filtruje tylko barbarzyńców i miasta-państwa, więc pary z graczem (isHuman) są zapisywane. Epizody są przycinane tylko w runAiAiSharedWarProposals, za bramką isWarRulesMultiwarEnabled (main.ts l. 14692). Przy fladze OFF nie powstają epizody i nie powstaje pamięć. Dodatkowo: gdy flaga zostanie wyłączona w trakcie gry, zanik się zatrzymuje (tick jest za tą samą bramką). Uznane za spójne z mechanizmem wspólnej wojny, ale do decyzji. NIE ZWERYFIKOWANO w grze.
7. PRZYJĘTE (dokumentacja). Dodany punkt 74.5 "Towarzysze broni" w docs/PORADNIK-GRACZA-SPIS-TRESCI.md (poradnik §74). Strażnik gra/tools/wiki-rules-text-guard-test.cjs ma nową frazę TOC_WYMAGANE. Wynik: GREEN 18 fraz, 0 FAIL. Plik SPIS nie jest w wikiBundle, więc bundle nie wymagał regeneracji.

ZMIANY KODU (skrót)
- shared-war-memory.ts: recordSharedWarMemory zachowuje applied (komentarz i zmiana 4 linie).
- shared-war-memory-test.cjs: 3 nowe testy w warstwie C (applied, pełny zanik do bazy, sufit sumy). Razem 674 PASS / 0 FAIL.

TESTY
- node gra/tools/shared-war-memory-test.cjs: WYNIK 674 PASS / 0 FAIL.
- Mutacja (stary kod): 670 PASS / 3 FAIL (applied, zaufanie po zaniku, suma > cap) — nowe testy wykrywają błąd Evaluatora.
- node gra/tools/wiki-rules-text-guard-test.cjs: GREEN 18 fraz, 0 FAIL.
- tsc na module shared-war-memory.ts (strict, bez tsconfig, --ignoreDeprecations 6.0): exit 0. Pełnego tsc projektu NIE ZMIERZONO (brak node_modules, dysk 2,2 GB).
- Pomiar K: NIE ZMIERZONO (patrz punkt 3).
- Round-trip silnika: NIE ZMIERZONO (patrz punkt 4).

BLOKADY
- Dysk 2,2 GB wolnego; pomiar K i pełny tsc wymagają ok. 6 GB.
- Decyzje: maks nie wiąże (punkt 2); Zaufanie vs Relacja (punkt 5); flaga OFF zatrzymuje zanik (punkt 6).

RUNDY: 2/5 (runda 2 obrony; poprzednie: Operator r2 i obrona r1).
NASTĘPNY KROK: FC (Final Control) na commicie tej rundy; przed integracją: zwolnić dysk i wykonać pomiar K oraz pełny tsc; decyzja o maks i o Relacji.
DEPLOY/PUSH: NIE WYKONANO
