STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1
GOAL: niezalezna ocena kandydata dfd5e1b24 (baza 3c9f209c8) - czy pomiar luki wzrostu gracz aktywny vs AI jest rzetelny i czy wnioski wynikaja z danych.
ZMIANY/COMMIT: tylko ten raport (20-evaluator-claude.md). Kandydat: `git diff --name-only 3c9f209c8..dfd5e1b24` = 27 plikow, WSZYSTKIE pod dyspozycje/autobot/runs/R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1/ (10-operator-claude.md, pomiary-r3/**). gra/src, gra/data, gra/tools: 0 zmian. Brak testow w diffie (nic oslabionego).
TESTY:
- tsc / 5 bramek referencyjnych: nie uruchamiane osobno - diff nie dotyka gra/, wiec drzewo gra/ kandydata jest rowne bazie (wynik bramek = wynik bazy). Brak node_modules w worktree - NIE ZMIERZONO, bez znaczenia dla pomiaru.
- Testy dowodowe/mutacja: temat to pomiar, brak testow do mutowania - nie dotyczy.
- ODTWORZENIE LICZB z surowych .json.gz (analyze3.py z kandydata, na moich kopiach danych): B 144/16053 +12,93 (med 13,99), C 358/15907 +8,25 (med 8,14; ziarna 123 +7,31, 42 +9,11, 4242 +9,57, 7 +7,13), N 186/3897 +5,74 (med 4,92), L 271/12059 +8,99; skladniki (racje 3,76/1,13/1,13; szczescie 2,27/1,31/1,52; trudnoscGracza 2,00/2,00/0; pace 4,31/2,74/1,91; sumy skladnikow = total) - ZGODNE z raportem operatora co do setnej. Okresy T5-16/T17-40 w C: +4,37/+9,36 (racje -0,46/+1,78) zgodne. Utrata miasta ziarno 7 T37 zgodna (fakty-przebiegow). Allowlista OK, brak zmian logiki gry.
BLOKADY: brak.
RUNDY: ocena Evaluatora do rundy 3/5.
NASTEPNY KROK: Obrona -> Final Control; werdykt koncowy nie nalezy do Evaluatora.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (numerowane)
1. 10-operator-claude.md, P2 i rozbicie (ii): kultura/religia przypisane liczbowo (1,5 pp po tempie na linie, 3,0 lacznie, "ok. 18 % pozostalej luki") z NACHYLENIA 0,097 pp/pkt, nie z rozbicia. Dowod: caly skladnik szczescia luki w C = +1,31 przed tempem (+1,97 po tempie, analiza-glowna-B-C-N.md), a deklarowane obie linie daja 3,0 po tempie - wiecej niz caly skladnik; niezgodnosc nieuzgodniona (przeciwwagi: Zaopatrzenie obywateli i wyzsze podatki gracza po stronie AI, Religia 50% -5 u AI w ok. 1/3 obserwacji - szczescie-kultura.md). "18 %" = 1,5/8,25 to udzial CALEJ luki, nie "pozostalej" (5,25 -> ok. 29 %). P2 powinien byc oznaczony jako oszacowanie gorne.
2. P1: "ok. 1/3 roznicy B->C bierze sie z samego zapasu". Racja B->C = -2,63 przed tempem (ok. -3,95 po tempie) z calkowitego zamkniecia 4,68 pp = 84 % zamkniecia (31 % luki B) - mianownik opisany blednie. B->C zmienia naraz: zapas ON, budynki (spichlerz +0,34 -> -0,25), 2-3 miasta, garnizon, brak klampu ctrl; serii izolujacej sam zapas NIE MA - przypisanie "samemu zapasowi" niedowiedzione i nie wymienione w NIE ZMIERZONO.
3. P3 / (iii): skok skladnika racji -0,46 -> +1,78 (T5-16 -> T17-40) przypisany do konca "okna darmowego utrzymania", lecz w tym samym oknie gracz rozwiazuje 4-5 jednostek (T16-18 w kazdym przebiegu), zapas imperium gracza ~4,7 vs AI ~347 (srednia C), 100 % obserwacji gracza ma Racje <6 mimo ustawienia Racja 6. Wyczerpanie zapasu i rozwiazanie armii to konkurencyjne wyjasnienia nierozdzielone; raport nazywa to "gornym ograniczeniem", ale zdanie P3 brzmi jak przypisanie - zlagodzic.
4. Sekcja "Pozostala luka": "ok. +1,7 racja po T16" - 1,70 to racja dla CALEGO T5-40 po tempie (1,13x1,5); dla T17-40 jest +1,78 przed tempem (ok. +2,7 po tempie). Mylaca etykieta, mieszanie okresow i przed/po tempie.
5. Naglowek "zostaje ok. 64 %" porownuje B (1 miasto, 144 par) z C (3 miasta, 358 par, 45 % par to pop 1) przy wagach rozmiaru gracza, bez rozbicia faz; luka zalezy od fazy (moje przeliczenie: C +4,4 -> +9,4; B +8,0 -> +15,4; N -2,9 -> +7,2, tj. w N gracz rosnie szybciej niz AI do T16). Proporcje fazowe C/B (55 % i 61 %) zblizone do 64 %, wiec wniosek ogolnie trzyma, ale nie jest podany per faza. Niepewnosc = rozstep 4 ziaren (7,13-9,57); pary w obrebie ziarna nie sa niezalezne (3 miasta jednej gry) - n 358 nie jest efektywnym n.
6. Seria C niejednorodna: ziarno 4242 = lista "lean", pozostale pelna (opisane jawnie), ziarno 42 = powtorka po zawieszeniu. Roznica lean vs pelna ok. 1,4-1,6 pp (seria L) = rzad wielkosci rozstepu miedzy ziarnami.
7. Odstepstwa od zasady maksimum (koszt jednostek `normalny` zamiast `wysoki`; garnizon bez kosztu werbunku; rozwiazywanie jednostek i odrzucanie ofert przez harness) opisane uczciwie, lecz kierunek wplywu na luke niezmierzony (NIE ZMIERZONO pkt 2); przy maksymalnym koszcie jednostek wynik moze byc inny.

## Co sprawdzone i OK
- Liczby tabeli glownej, mediany, srednie, n par, skladniki, okresy: odtworzone niezaleznie (zgodne co do 0,01).
- Wniosek r2 ("67 %", "luka zanika") usuniety; hak puli 1 000 000 / pop>=10 usuniety (patch-clean.py); 2./3. miasto zalozone realna sciezka (fakty-przebiegow.md).
- Brak rekomendacji decyzji w P1-P3; NIE ZMIERZONO wymienione (6 punktow).
- Brak zmian poza allowlista; surowe dane male.

## UWAGI-DLA-ORKIESTRATORA
- Zarzuty 1-4 to korekty sformulowan (liczby w tabelach poprawne); przed zbudowaniem pytan P1-P3 nie uzywac "1/3", "18 %" ani przypisania skoku T17 wylacznie wojsku AI.
- Wiarygodne dla pytan: luka AI-gracz aktywny ok. 8,25 pp/ture (hard; rozstep 7,1-9,6), ok. 5,7 (normal, 2 ziarna); premia trudnosci = +3,0 po tempie; kultura/religia i racja po T16 to gorne oszacowania.
