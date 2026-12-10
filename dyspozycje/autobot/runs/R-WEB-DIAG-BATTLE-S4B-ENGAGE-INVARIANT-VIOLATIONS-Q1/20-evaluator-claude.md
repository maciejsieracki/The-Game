# R-WEB-DIAG-BATTLE-S4B-ENGAGE-INVARIANT-VIOLATIONS-Q1 — raport Evaluatora r1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/ i w repo)
TEMAT: R-WEB-DIAG-BATTLE-S4B-ENGAGE-INVARIANT-VIOLATIONS-Q1
GOAL: niezależnie ocenić kandydata 3f02df2b9 (raport Operatora r1; baza 1cadf007d): czy wniosek „(b) błąd gry, mechanizm: fala auto-batch omija pierwszeństwo wiążącego" jest prawdziwy i czy dispatch został wykonany.
ZMIANY/COMMIT: ten plik (20-evaluator-claude.md). Kandydat 3f02df2b9 zmienia dokładnie 1 plik (runs/<ID>/10-operator-claude.md); `git diff --name-only 1cadf007d..3f02df2b9` = tylko ten plik, `git diff --check` czyste; zero zmian gra/ ani testów. Podpis commitu: nagłówek gpgsig (SSH) obecny; `git log %G?` = N tylko dlatego, że w środowisku brak gpg.ssh.allowedSignersFile (nie weryfikowalne tutaj, nie zarzut).

## Co sprawdziłem sam (niezależnie od Operatora)

Środowisko: `git archive ed46bfefe gra` do /home/user/vb-s4b-eval (poza repo), `npm ci --ignore-scripts`, runner `tools/battle-engagement-lock-run.cjs` (Chromium /usr/bin/google-chrome, 1 przeglądarka naraz, ponawianie przy znanym SIGSEGV harnessu), scenariusz S4b: `Rydwan egipski:4` vs `Wojownik tyrreński:14`, tryb AUTO, poziom maksymalny jak w sondzie (max=300000, trudność x1,05 symetrycznie, teren Równina).

1. Odtworzenie (ed46bfefe, surowe wyjście sondy):
   - ziarno 2: `def0->atk0 (pierwszy atk2)`, rundy 15
   - ziarno 4: `def9->atk2 (pierwszy atk1)`, rundy 16
   - ziarno 8: `def4->atk0 (pierwszy atk2)`, rundy 19
   - ziarno 10: `def10->atk1 (pierwszy atk3)`, rundy 16
   - ziarno 11: `def10->atk1 (pierwszy atk3)`, rundy 16
   - ziarno 14: `def0->atk0 (pierwszy atk2)`, rundy 17
   - ziarna 1 i 3: 0 naruszeń. Wszędzie `chariotBound=0`, atakujący (rydwany) 4/4 żywe, obrońcy 0 żywych, bez błędów strony.
   - Zgodne z tabelą Operatora (naruszenia 2,4,8 oraz 10,11,14). Czyli ZIARNA 10/11/14 — których Operator NIE zbadał — też dają naruszenie, i też u obrońcy (`def*`, zwykły Wojownik), nie u rydwana.
2. Mechanizm (stos wywołań z mojej instrumentacji sondy w kopii, ziarna 4 i 8): `_doMeleeAttack ← _doAttack ← _resolveAutoBatchAttack ← _resolveAutoBatchMovement ← krok planu auto-batch`, `planning=null`, ENG=`atk1,atk2` (ziarno 4, runda 4) i `atk2,atk0` (ziarno 8, runda 5). To potwierdza tezę Operatora: cios idzie w zamrożony cel z planu, nie przez `_engagedLockStep`.
3. Kod (ed46bfefe, battleScene.ts): `_resolveAutoBatchAttack` l. 6223–6245 sprawdza tylko życie/wroga/zasięg; `_engagedLockStep` l. 9491–9504 bije `adjacent[0]` (komentarz Q100=A) i jest wołany tylko z LOCK_STEP l. 6451. Numery linii Operatora zgadzają się z plikiem.
4. Baza: w 1cadf007d `git grep` po gra/src na `engagedWith|_engageMelee|_engagedLockStep|_liveEngagers` = 0 trafień. Wniosek Operatora „baza nie ma mechanizmu zwarcia, więc (c) wykluczone, pomiar bazy bez sensu" jest poprawny.
5. Dowód skuteczności proponowanej poprawki (moja własna mutacja w pamięci przez mutPlugin runnera, plik nietknięty): w `_resolveAutoBatchAttack` przed `_doAttack` podmiana celu na `_liveEngagers(attacker).filter(_canStrikeTargetFrom)[0]`, gdy lista niepusta. Wynik: ziarna 2, 4, 8, 10, 11, 14 → wrongTarget 0 / violations 0 (rundy 14, 14, 19, 16, 15, 18; rydwany nadal 4/4 żywe, obrońcy 0). Operator tej poprawki nie testował; teraz jest zmierzona.
6. Reguły: z USTALENIA-WLASCICIELA.md (gałąź dispatchów) — Z7 (Q100=A): „bije tego, z którym zwarła się PIERWSZA…"; Z6 (Q99=A) dotyczy bitwy ręcznej gracza; Z10: wyjątek „uderz i odskocz" obejmuje rydwany (ruch rydwanu), nie zmienia celu piechoty. Wniosek (b) odstępstwo od Z7 jest uzasadniony.

## Zarzuty (każde niespełnienie osobno)

1. (Zakres dispatchu, krok 3) Operator zostawił „NIE ZBADANO" typ i ścieżkę dla ziaren 10, 11, 14, mimo bezwzględnego zakazu odkładania zakresu i wymogu „JAKIEGO TYPU jest ta jednostka". Luka była do domknięcia jedną sondą; ja ją domknąłem: wszystkie 3 to broniący `def*` (Wojownik), te same naruszenie, ta sama klasa. Dowód: sekcja „Co sprawdziłem", pkt 1 (ziarna 10/11/14).
2. (Zakres dispatchu, krok 3) Brak ≥8 ziaren z podziałem na typ dla KAŻDEGO naruszenia: Operator podał typ tylko słownie („piechota broniąca") dla 2/4/8, bez tabeli ziarno × (kto kogo, runda, ENG, typ). Dodatkowo brak rozróżnienia „kolejność wiążących" w rundzie (ja: ziarno 4 runda 4 ENG=atk1,atk2; ziarno 8 runda 5 ENG=atk2,atk0).
3. (Krok 1 dispatchu) Sekwencje zdarzeń „kto kogo wiąże" dla ziaren 2/4/8 podane skrótowo i bez rundy oraz bez informacji, czy atakujący miał status „odskok" (wymóg dispatchu); raport nie mówi o „odskoku" w ogóle poza ogólnym `chariotBound=0`. Częściowo spełnione.
4. (Cytowanie) Operator pisze „Z6 (Q99=A) i Q100=A: zablokowana jednostka bije wiążącego, z którym zwarła się pierwsza". Reguła pierwszeństwa to Z7 (Q100=A); Z6 (Q99=A) dotyczy bitwy ręcznej (brak rozkazu ataku na innego wroga). Błędna numeracja punktu USTALEŃ (treść wniosku poprawna).
5. (Sformułowanie skutku) „Nie zmienia wyniku walki w mierzonych przypadkach" jest prawdziwe tylko dla zwycięzcy; poprawka zmienia długość walki (moja mutacja: ziarno 2 15→14, ziarno 4 16→14, ziarno 11 16→15, ziarno 14 17→18 rund) i kto ginie. Operator sam to zauważa częściowo („zmienia kto ginie i kiedy"), ale wniosek „błąd reguły, nie bilansu" nie jest poparty pomiarem skutku bilansowego; dla właściciela przed poprawką potrzebny jest pomiar skutku (NIE ZMIERZONO ani przez Operatora, ani w pełni przeze mnie, 8 ziaren, tylko S4b).
6. (Proces dispatchu) Wymóg „commit po każdym kroku; pierwszy commit w 30 min" niespełniony: jeden commit końcowy 3f02df2b9 z 1 plikiem.
7. (Baza, krok 2–3 dispatchu) Brak pomiaru bazy uzasadniony prawidłowo (zero mechanizmu zwarcia), ALE raport nie podaje dowodu (komendy/liczby grep) — „0 trafień" jest tylko twierdzeniem; ja je zweryfikowałem (pkt 4 wyżej). Notka dokumentacyjna, nie błąd treści.
8. (Zakres wniosku) Tylko S4b (rydwany); inne scenariusze (S1–S4a, S3) i inne typy atakujących (np. konnica zwarciowa Z9/Q108) nie sprawdzone — Operator to deklaruje. Ja również nie rozszerzałem; zakres poza dispatchem.

Zarzuty 1–3 i 6 to niedociągnięcia wykonania/procesu, nie fałszywość wniosków; zarzut 4 to drobna pomyłka cytowania; zarzuty 5, 7, 8 to zastrzeżenia. Merytoryczny wniosek (b) BŁĄD GRY — fala auto-batch omija pierwszeństwo wiążącego (Z7/Q100=A), nie wyjątek Z10, nie przedistniejące na bazie — POTWIERDZONY moimi niezależnymi pomiarami i mutacją.

## Wynik w języku gry

W automatycznej bitwie zwykły wojownik broniący, związany walką przez dwa rydwany, czasem bije drugi rydwan zamiast pierwszego, z którym zwarł się pierwszy. Dotyczy 6 z 8 sprawdzonych bitew S4b (ziarna 2, 4, 8, 10, 11, 14). To odstępstwo od reguły właściciela (Z7), nie wyjątek rydwanów. Minimalna poprawka (jedno miejsce, `_resolveAutoBatchAttack`) usuwa wszystkie 6 przypadków; zmienia długość walki o 0–2 rundy.

## TESTY

- Sonda S4b na kandydacie ed46bfefe, ziarna 1,2,3,4,8,10,11,14 (poziom maks.): 6 naruszeń (2,4,8,10,11,14), 0 dla 1 i 3.
- Ta sama sonda z mutacją (podmiana celu w `_resolveAutoBatchAttack`), ziarna 2,4,8,10,11,14: 0 naruszeń.
- tsc / pełne bramki referencyjne: NIE URUCHAMIANO — kandydat 3f02df2b9 zmienia wyłącznie plik .md, bez zmian w gra/; bramki kodu nie mają przedmiotu. Testy dowodowe w repo: brak (zakaz zmian w repo).
- NIE ZMIERZONO: S1–S4a, S3; ziarna 9, 12, 13, 15, 16 (Operator podaje 9–16: 3 naruszenia); skutek bilansowy poprawki.

BLOKADY: brak. Znany SIGSEGV Chromium przy 8 ziarnach w jednym procesie rozwiązany uruchamianiem po 1 ziarnie.
RUNDY: Evaluator 1/5
NASTĘPNY KROK: Obrona (HAIKU) odpiera/akceptuje zarzuty 1–6; po FC temat naprawy `_resolveAutoBatchAttack` do kolejki jako błąd gry (zgodność z Z7, bez pytania ABC); test dowodowy: asercja wrongTarget=0 dla ziaren 2,4,8,10,11,14 S4b na bazie z mechanizmem zwarcia.
DEPLOY/PUSH: NIE WYKONANO
