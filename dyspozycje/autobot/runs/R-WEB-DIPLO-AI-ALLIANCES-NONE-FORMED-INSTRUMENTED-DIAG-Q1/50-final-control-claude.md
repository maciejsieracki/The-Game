# R-WEB-DIPLO-AI-ALLIANCES-NONE-FORMED-INSTRUMENTED-DIAG-Q1 (ALLYDIAG) — Final Control

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza pomiarowa; zmian kodu gry w repo: brak)
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-NONE-FORMED-INSTRUMENTED-DIAG-Q1
GOAL: ustalić na żywo, dlaczego zero sojuszy AI↔AI i zero wspólnych wojen, z liczbami; bez rekomendacji zmian reguł.
ZMIANY/COMMIT: kandydat ce8aaecbfef9022970f8f1ced53fee13efcd9482; baza cb96d2799864346d894112376b663f0748dbce0e jest jego przodkiem (git merge-base --is-ancestor: TAK). `git diff --name-only cb96d27..ce8aaecbf` poza katalogiem runu: 0 plików; w `gra/`: 0 plików. Allowlista zachowana.

## Weryfikacja własna
- Skrypt `pomiary/rozklad-zaufania-tabela.py` uruchomiony ponownie na surowych `dane/kand-*/seed*.jsonl.gz`: wynik identyczny z `rozklad-zaufania-tabela.txt` (diff pusty, 50 wierszy). Tabela z obrony jest odtwarzalna.
- Parametry z `gra/data/diplomacy.json`: startZaufanie 20, startRespekt 30, progSojuszZaufanie 90, progSojuszRelacja 130, progSojuszWillingnessMin 0,54 — zgodne z obroną.
- Przeliczone tempo maksimum Zaufania T10→T60: ziarno 4242 (30,74−27,52)/50 = +0,064/turę; 1337 (33,50−23,01)/50 = +0,21/turę; zgodne z obroną. Mediany T20 (2,13 / 9,43 / 7,45 / 7,93) i zera mediany dopiero od T30–T50 zgodne z tabelą.
- tsc i 5 bramek referencyjnych: NIE URUCHAMIANO — `gra/` jest identyczne z bazą (0 plików różnicy), więc wynik bramek jest ten sam co dla bazy.

## Ocena zarzutów Evaluatora i obrony
1. Fałszywa mediana „0 po T13": obrona PRZYJĘTA i poprawnie skorygowana liczbami. Wniosek główny (maks. ≤ 33,5, próg 90 poza zasięgiem) trwały.
2. Brak tabeli rozkładu: NAPRAWIONE (0 par ≥90, 0 par ≥130 we wszystkich turach).
3. Horyzont osiągalności progu: NAPRAWIONE liczbami (rzędu 270–900 tur dla dwóch ziaren; w dwóch pozostałych maksimum nie rośnie).
4. Brak liczników per powód (wspólna wojna, Zaufanie vs Relacja): ODDAL — luka niedomknięta, uczciwie oznaczona NIE ZMIERZONO; wymaga nowego buildu z nakładką. Dla toru sojuszu zmierzony jest jeden powód (gotowość <0,54, 100 % odmów).
5. Mechanizm limitu wojen: obrona obniża go do hipotezy z kodu (obrońca X); typ wojny A↔X niezmierzony. ODDAL jako uwaga.
6, 7. Zastrzeżenie o sumach wywołań i usunięcie nieistniejących plików: przyjęte w obronie.

## Notatki (powód PASS-WITH-NOTES, nie PASS)
- `10-operator-claude.md` nie został przepisany; zawiera nadal błędne zdania (mediana „po T13 na 0", wzmianka o events.log/run.log, „tempo netto ujemne" jako ogólne). Obowiązującą wersją jest `30-obrona-claude.md`; czytać oba razem.
- Przyczyna główna (zmierzona na 407–687 próbkach na partię): gotowość = 0 w 100 % prób toru AI→AI; próg sojuszu (Zaufanie 90 / Relacja 130) niedostępny — maks. Zaufania 33,5, maks. Relacji 63,5. Tak samo w 6 partiach (4 niezależne ziarna + 2 przedłużenia).
- Niezmierzone: rozbicie Zaufanie vs Relacja w odrzuceniach, powód 100 % blokady deklaracji wspólnej wojny (hipoteza: limit wojen naturalnych po stronie obrońcy), źródło spadku −3/turę, stały respekt 30, 15 cywilizacji / inne mapy.
- Maksimum ustawień: trudny, dyplomacja trudna, tempo kosztów wysokie, 8 cywilizacji — przyjęte z raportu Operatora (więcej cywilizacji poza dispatchem).

BLOKADY: brak
RUNDY: 2/5 (FC po obronie r1)
NASTĘPNY KROK: integracja orkiestratora (tylko dokumentacja runu); osobny temat z licznikami per powód, jeśli właściciel chce rozstrzygnąć mechanizm deklaracji wspólnej wojny.
UWAGI-DLA-ORKIESTRATORA: wniosek dla właściciela: zero sojuszy, bo próg Zaufania/Relacji jest daleko poza zasięgiem w 60–100 turach; decyzje o regułach wyłącznie przez ABC.
DEPLOY/PUSH: NIE WYKONANO
