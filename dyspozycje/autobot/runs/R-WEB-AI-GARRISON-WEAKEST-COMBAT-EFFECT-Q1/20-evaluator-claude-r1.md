# R-WEB-AI-GARRISON-WEAKEST-COMBAT-EFFECT-Q1 — Evaluator (Claude, runda 1/5)

STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-AI-GARRISON-WEAKEST-COMBAT-EFFECT-Q1
GOAL: niezależna ocena kandydata 0711da7ef (baza dc4149b70) względem kryterium binarnego dispatchu.
ZMIANY/COMMIT: ocena; commit tylko tego pliku. Kandydat: allowlista OK (git diff --name-only dc4149b70..0711da7ef = 10-operator-claude.md, evidence/{combat-effect-cases.jsonl.gz, combat-effect-summary.json/.txt, input-garrison-table-s1337/s4242.json.gz}, gra/tools/ai-garrison-combat-effect.cjs); zero zmian w gra/src i gra/data (git diff --stat dc4149b70 0711da7ef -- src data = puste); testów nie dotknięto, brak osłabionych.

## Odtworzenie
- `npm ci --ignore-scripts` w gra/: OK. `npx tsc --noEmit` w gra/ na 0711da7ef: wyjście puste (0 błędów).
- Narzędzie uruchomione przeze mnie (--trials 400, te same wejścia): przypadków=1100, par_walk=256; `diff` mojego combat-effect-summary.txt z kandydatem = identyczne. Wynik odtwarzalny.
- `resolveCombat` (combat.ts:867) i `aiUnitCombatStrength` (ai.ts:3794): numery linii zgodne z raportem. Mnożnik muru: combat.ts:1028-1030 (structMult = 1 + pct/100) — poprawnie rozpoznany.
- Pięć bramek referencyjnych: dispatch ich nie wylicza (odsyła do R-PROC-AUTOBOT §Bramki); temat pomiarowy, diff gra/src i gra/data pusty — bramek NIE URUCHAMIANO z tego powodu.
- Mutacja własna: narzędzie analityczne nie ma testów dowodowych; zastępuje je pełne odtworzenie wyniku (diff = identyczny). NIE DOTYCZY.

## Zarzuty
1. Krok 3 dispatchu (kontrola wiarygodności na żywo) NIE podjęty: raport 10-operator przyznaje „Nie podjęto próby”. Dispatch dopuszcza NIE ZMIERZONO tylko „po realnej próbie”; kryterium wymaga „próba na żywo albo uzasadnione NIE ZMIERZONO”. Dowód: 10-operator-claude.md, sekcja „Kontrola wiarygodności na żywo”.
2. Naruszenie ZASADY TESTOWANIA (maksimum): mnożnik trudności obrońcy AI pominięty (raport, ograniczenie 3: „nie zweryfikowano”). Da się ustalić z kodu: ai.ts:691 (bonusWalka poziom 3 = +0,05) → ai-difficulty-bonus.ts:26 mnożnik 1,05 dla major AI; narzędzie nie przekazuje defenderDifficultyCombatMult (ai-garrison-combat-effect.cjs:110), więc =1. „Trudny” = max, obrona AI zaniżona o 5% w Atak/Obrona.
3. Mur: tylko 0 i 200; battleScene.ts:21385 wymienia 0/200/300/400 (Cytadela/Baszta). Maksimum (400) niepomierzone, brak uzasadnienia, który poziom uznano za maksymalny. Brak też bonusu terenu/miasta (ograniczenie 3 raportu), więc wariant „bez muru” to zaniżona obrona.
4. Profil atakującego: dispatch wymagał profili 1/2/4 jednostek lub ekwiwalentu siły; zrealizowano jedną jednostkę o typie „najbliższym K × onHexMax” (cjs:129), bez filtru dostępności w erze/turze i bez sprawdzenia, że to jednostka walcząca (isGarrisonEligibleUnit importowane w cjs:46, nigdy nieużyte). „Standardowa siła gracza” jest więc nieugruntowana.
5. Typ hipotetycznego najsilniejszego garnizonu (strongType, cjs:128) dopasowany po sile (nearestType), nie odczytany z danych; może wskazywać typ niekwalifikujący się lub nieobecny na heksie. Dispatch: „wywołaj funkcję, nie przybliżaj”; raport przyznaje to (ograniczenie 2), a wniosek (b) opiera się na przybliżeniu.
6. Wnioski słowami gry: pierwszy punkt („szansa z najsłabszym zwykle >50%, z najsilniejszym <50%”) jest prawdziwy tylko dla muru 200; bez muru a>0,5 i b>0,5 pokrywają się w 71–88% przypadków (tabela). Mur nie jest znany per miasto (ograniczenie 4), więc ogólne stwierdzenie o „zmierzonych miastach” jest nadinterpretacją.
7. Kryterium „definicja siły atakującej i funkcja walki z numerami linii”: raport podaje resolveCombat:867 i ai.ts:3794, ale nie linii definicji siły atakującej (cjs:129), konfiguracji opts (cjs:110) ani muru (combat.ts:1028).

## Poprawne
Dane surowe (cases.jsonl.gz, 1100 wierszy) zgodne z podsumowaniem; 4242 t51-60 uczciwie NZ; liczby w tabeli raportu zgodne z wyjściem narzędzia (sprawdzone wiersze 1337 21-30 i 4242 31-40); allowlista czysta.

TESTY: tsc 0 błędów; odtworzenie narzędzia = identyczne; bramek referencyjnych nie uruchamiano (brak zmian src/data).
BLOKADY: brak
RUNDY: 1/5 (ocena Evaluatora). Nie wydaję werdyktu końcowego.
NASTĘPNY KROK: Operator: (a) próba live albo udokumentowana nieudana próba, (b) mnożnik 1,05 i mur 400, (c) typ najsilniejszego z danych lub uzasadnienie.
DEPLOY/PUSH: NIE WYKONANO
