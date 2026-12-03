STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AI-DEVELOPMENT-GROWTH-WORK-IRRIGATION-AUDIT-Q1
GOAL: tura po turze gracz vs AI przy maksymalnych ustawieniach, pierwszy odtwarzalny rozjazd albo uczciwe NIE_ODTWORZONO; irygacja (wlasciciel, tura, badanie).
ZMIANY/COMMIT: oceniany kandydat 9927a84b99944a5fc6f0253336a76264970e0be8 (baza 554a62e45d8f2d41fdd8ac4fc901e5391205a88b). Ten raport: jedyny plik dodany przez Evaluatora.

## Sprawdzenie niezalezne
- Allowlista: `git diff --name-status 554a62e..9927a84` = 6 plikow, wszystkie dodane (A): gra/tools/ai-growth-audit-run.cjs, runs/<ID>/10-operator-claude.md, 3x evidence/live-q1/*.json.gz, scratch-main-hook.diff. Zero zmian gra/src i gra/data. Zgodne z allowlista.
- tsc / 5 bramek referencyjnych / testy tematu: NIE DOTYCZY (brak zmian gra/src i gra/data, brak nowych testow, tylko harness pomiarowy). `node --check gra/tools/ai-growth-audit-run.cjs`: OK. Nie osłabiono zadnego testu (brak zmian w testach).
- Wlasna mutacja dla "testow dowodowych": brak testow do zmutowania; zamiast tego niezalezne ODTWORZENIE pomiaru: `npm ci --ignore-scripts` w worktree, kopia gra/ poza repo, `patch` hakiem ze scratch-main-hook.diff, `vite build --outDir <scratch>` (14,09 s, OK), `node tools/ai-growth-audit-run.cjs --seed 4242 --turns 30` (Chromium headless, DONE 30 snapshotow, errors []). Porownanie z evidence/live-q1/run-4242.trim.json.gz: miasta (id, pop, poziomRacji, wzrostUlamkowy do 4 miejsc), pula Pracy gracza i `placed` T30: **0 z 30 tur roznych** — pomiar deterministyczny i odtwarzalny.
- Tabela z raportu Operatora (T1..T28, oba seedy) zweryfikowana wobec JSON: zgodna (4242: AI-1 = Xi'an; 1337: AI-1 = Ateny). Irygacja: 0 w `placed` w obu seedach i wariancie auto (potwierdzone); 'Gospodarka wodna' w `zbadane` w T1 (12 technologii, bez zmian przez 30 tur) — potwierdzone.
- Ustawienia maksymalne: racja 6, pracaAutoPercent 100 (policyAfter z mojego przebiegu: tryb reczny, 100); trudnosc 'Trudny' — zapis wyboru obecny.

## Zarzuty (numerowane)
1. [Przyczynowosc niepoparta] 10-operator-claude.md, "Pierwszy odtwarzalny rozjazd" pkt 2: "racja jest obnizana przez gre do limitu bezpieczenstwa zywnosci" — ani JSON (gracz `magazyn`=0, AI `magazyn`=null, brak limitu Spichlerza/produkcji/zuzycia/Szczescia/Porzadku/prognozy), ani cytat z kodu tego nie dowodza. Racja spada 6->2/2,5 u OBU stron juz w T4. Dispatch wymagal danych krok 2 (produkcja/zuzycie/doplata/limit/Szczescie/Porzadek/prognoza UI) — NIE zmierzone, a lancuch Praca->ulepszenia->zywnosc->wzrost jest przedstawiony jako ustalony. Dowod: pola `dump.cities[*]` = tylko pop, poziomRacji, wzrostUlamkowy, magazyn.
2. [Wniosek sprzeczny z wlasnymi danymi] pkt 1 "Praca -> ulepszenia" jako najwczesniejszy rozjazd: w seedzie 1337 gracz (pop 6) przewyzsza AI-1 (Ateny pop 3 w T19, 4 w T25) mimo 0 ulepszen w promieniu miasta; Operator sam to zauwaza, ale nie wycofuje zarzutu "brak ulepszen = przyczyna". Dodatkowo porownanie jest nie 1:1 (gracz 1 bierne miasto vs AI 9-15 miast) — stwierdzone przez Operatora, ale wnioski o "rozjezdzie" nalezy czytac jako NIE_ODTWORZONO przewagi AI wzgledem rownego gracza, nie jako ustalony rozjazd.
3. [Pominiete anomalie w danych] seed 4242: Xi'an pop 10 od T26 z `wzrostUlamkowy`=1,4425 zamrozonym T26-T30 (>=1, brak domkniecia progu — Pekin 1,2198 od T28); Xi'an pop 5 (T17) -> 4 (T18) oraz 10 (T29) -> 9 (T30). To bezposrednio odpowiada zgloszeniu (miasta AI na poziomie 10, wzrost wielokrotny) i nie jest wspomniane w raporcie. Do rozstrzygniecia: czy 10 to limit poziomu/Spichlerza (bufor >1 nie spada) i skad spadek populacji.
4. [Luki wzgledem dispatchu/dodatku, przyznane przez Operatora] NIE ZMIERZONO: Egipt vs gracz (symetryczne ustawienia; osobny punkt dodatku), prognoza UI vs rzeczywisty przyrost, ksiega Pracy (wplywy/premie/podzial/zwroty/utrzymanie), zestaw technologii i daty odblokowania AI (hipoteza "AI legalnie odkrylo irygacje wczesniej" nie rozstrzygnieta: irygacji 0 w 30 turach, Nauka AI nie zrzucana), miasta-panstwa, porownanie obecnej vs wczesniejszej wersji na tym samym ziarnie (dispatch rozszerzenie), wielokrotne naliczanie wzrostu. Kryterium binarne spelnione tylko czesciowo (tabela jest; "pierwszy rozjazd" nieudowodniony, patrz 1-2). Wymaga rundy 2.
5. [Dowody przyciete] evidence/live-q1/*.trim.json.gz nie zawieraja `humanTryb`, `policyAfter`, `startDump` ani dziennika decyzji (klucze: seed,turns,difficulty,mapSize,settings,owners,errors,startedAt,finishedAt,perTurn,decisionCountsByScopeReason). Wariant "auto" jest bajtowo identyczny w liczbach z domyslnym — z samego pliku nie da sie wykazac, ze tryb auto zostal zastosowany (potwierdzony tylko w kodzie harnessu; wniosek o braku administratora jest hipoteza z odczytu main.ts, bez uruchomienia wariantu z administratorem). Pelne JSON (~52 MB) poza repo.
6. [Drobne nieścisłosci] "Pula AI rosnie i jest wydawana" — pule AI w T5/T10/T20/T30 skacza (np. AI-1: 2,25 / 23,5 / 3 / 3,75); wydatek nie jest zmierzony (brak ksiegi). Przegląd potwierdza wydawanie jedynie posrednio (farm 90 na mapie).

## Zakres poza-zakresowy
Zero zmian logiki gry; hak odczytu tylko w kopii poza repo (diff dolaczony). Brak naruszenia zakazow (WERSJE.md, gra-robocza, npm run build/dev, git add -A) w diffie.

BLOKADY: brak.
RUNDY: ocena rundy 1/5 (Evaluator).
NASTEPNY KROK: Obrona (zarzuty 1-6), potem Final Control; zalecana runda 2: rozszerzony dump (produkcja/zuzycie zywnosci, limit, Szczescie, Porzadek, prognoza, zbadane AI), 2. miasto gracza lub porownanie AI-1 z miastem AI w identycznym wieku, Egipt, anomalie T26+.
DEPLOY/PUSH: NIE WYKONANO
