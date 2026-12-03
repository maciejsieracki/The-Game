# 50-final-control-claude — R-WEB-AI-DEVELOPMENT-GROWTH-WORK-IRRIGATION-AUDIT-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AI-DEVELOPMENT-GROWTH-WORK-IRRIGATION-AUDIT-Q1 (audyt pomiarowy; bez zmian gra/src i gra/data)
GOAL: tabela tura po turze gracz vs AI z pierwszym odtwarzalnym rozjazdem albo uczciwe NIE_ODTWORZONO z danymi; bez naprawiania balansu.

## ZMIANY/COMMIT
- Kandydat: df59e9dcc39286c5813995861e9e5be440dd6be8; baza 554a62e45d8f2d41fdd8ac4fc901e5391205a88b.
- Rodowód: `git log` kandydata pokazuje df59e9dcc -> 9927a84b9 -> 554a62e45 (baza jest przodkiem kandydata; bezpośrednie `merge-base --is-ancestor` zablokowało środowisko, sprawdzone łańcuchem logu).
- `git diff --stat` baza..kandydat: 7 plików, +371: 10-operator-claude.md, 30-obrona-claude.md, 3x evidence/live-q1/*.trim.json.gz, scratch-main-hook.diff, gra/tools/ai-growth-audit-run.cjs. Wszystko w allowliście (nowe gra/tools/ai-growth-audit-*.cjs + runs/<ID>/**). Zero zmian w gra/src, gra/data, WERSJE.md, gra-robocza, rust-port.
- tsc / 5 bramek referencyjnych: NIE URUCHOMIONO — kandydat nie zmienia żadnego pliku kodu gry ani danych (tylko narzędzie .cjs poza buildem i dokumenty), więc wynik bramek jest identyczny jak w bazie; nie dopisuję liczb, których nie zmierzyłem.

## WŁASNA WERYFIKACJA DANYCH (surowe JSON, gunzip + JSON.parse)
- run-4242: 30 tur, klucze perTurn: turn/praca/dump; run-human-auto-4242 ma humanTryb="auto" i policyAfter {"focus":"zrownowazone","tryb":"auto","pracaAutoPercent":100} (zarzut 5 odrzucony słusznie).
- porównanie perTurn[].praca + dump.cities run-4242 vs run-human-auto-4242: identyczne (true) — potwierdzone.
- Pula Pracy gracza seed 4242: T10 39, T20 (patrz tabela operatora), T30 196 — T10=39, T30=196 potwierdzone; gracz pop 3 w T16–T29, 4 w T30; racja 1,0 od T17.
- Xi'an: pop 5 (T17) -> 4 (T18); 10 (T29) -> 9 (T30); wzrostUlamkowy 1,4425 stały T26–T30. Pekin: 1,21975 stały od T28 do T30. Anomalia potwierdzona.
- aiPraca owner 1: T4 12, T7 24, T10 31, T13 0 (skok 31 -> 0), T16 25, T19 31, T22 16 — pula AI zmienia się niemonotonicznie; wydatek niezmierzony (zgodnie z obroną).
- DROBNA NIEŚCISŁOŚĆ OBRONY (nie zmienia wniosków): obrona twierdzi, że `magazyn` jest null dla wszystkich miast w każdej turze. Nieprawda: w zrzucie niezerowe `magazyn` ma 1 miasto w T1, 3 w T10, 14 w T16, 34 w T30 (głównie miasta AI; miasto gracza ma magazyn 0 w T1). Pole nie jest limitem Spichlerza (nie ma nazwy limitu/produkcji/zużycia), więc przyczynowość „limit bezpieczeństwa żywności” nadal NIE jest dowiedziona; jednak sformułowanie obrony należy czytać jako „brak pola limitu Spichlerza, produkcji i zużycia”, nie „magazyn null”.

## OCENA ZARZUTÓW (bez etykiet ról)
1. Przyczynowość racji/limitu: zarzut słuszny, obrona usunęła wniosek -> zamknięte (hipoteza).
2. Seed 1337 (G4/AI3 T19, G5/AI4 T25): słuszny; wniosek zredukowany do NIE_ODTWORZONO przewagi AI -> zamknięte.
3. Anomalie Xi'an/Pekin: słuszne i zweryfikowane; dodane jako kandydat BŁĄD-GRY, bez naprawy w tym temacie -> zamknięte jako ODDAL (osobny temat).
4. Luki NIE_ZMIERZONO (Egipt, prognoza UI, księga Pracy, nauka AI, miasta-państwa, wersje): jawnie oznaczone; kryterium binarne dispatchu dopuszcza „NIE_ODTWORZONO z listą brakujących danych” -> ODDAL do kolejnej rundy pomiarowej, nie FAIL.
5. Przycięte dowody: obrona częściowo słuszna (humanTryb/policyAfter są); brak startDump/dziennika/pełnych JSON zostaje jako ograniczenie -> ODDAL.
6. „AI wydaje pulę”: zdanie wycofane -> zamknięte.
Żaden zarzut nie wymaga NAPRAW (FAIL): raport nie zawiera już wniosków przyczynowych bez danych; praca nie wprowadza regresji (brak zmian gry).

## WERDYKT I OGRANICZENIA
- Cel dispatchu spełniony w wariancie uczciwym: NIE_ODTWORZONO przewagi AI jako rozjazdu mechaniki; odtwarzalnie ustalone tylko: gracz bierny (1 miasto, brak administratora ulepszeń w harnessie) gromadzi Pracę bez wydatku, zero irygacji u wszystkich, „Gospodarka wodna” w zestawie startowym gracza od T1, anomalia wzrostu Xi'an/Pekin.
- Uwaga procesowa: 10-operator-claude.md nadal zawiera wycofane sformułowania („limit bezpieczeństwa żywności”, „AI wydaje pulę”, „Pierwszy odtwarzalny rozjazd”). Obowiązujący wniosek jest w 30-obrona-claude.md (sekcja „Skorygowany wniosek”); orkiestrator powinien przy integracji wskazywać obrona jako nadrzędną albo dopisać notę w 10-operator.
- Poziomy maksymalne (zasada 2026-11-26): suwak żywności 6, pula Pracy na ulepszenia 100%, trudność „Trudny” (najwyższa nazwana; Łatwy daje +2 pp wzrostu gracza, czyli „Trudny” uznano za maksimum trudności) — zgodnie z raportem operatora; nie powtarzałem przebiegów Chromium.

## BLOKADY
Brak technicznych.

## RUNDY
Final Control po rundach Operator 1/5 i Obrona 2/5; bez dalszych rund wymaganych.

## UWAGI-DLA-ORKIESTRATORA
1. BŁĄD-GRY kandydat (osobny temat R-WEB-*): Xi'an pop 10, wzrostUlamkowy 1,4425 zamrożony T26–T30 i spadki pop (T17->T18, T29->T30); Pekin 1,21975 zamrożony od T28. Dane: evidence/live-q1/run-4242.trim.json.gz.
2. Pytanie ABC do właściciela (język gry): czy gracz ma widzieć „Budżet niewydany”, gdy ma Pracę na ulepszenia, a nie zatrudnił administratora, tak by nie gromadzić jej bez efektu.
3. Pytanie do właściciela: czy zestaw startowy gracza w epoce Brązu ma zawierać Gospodarkę wodną (irygacja dostępna od T1).
4. Kolejna runda pomiarowa (opcjonalnie): zatrudniony administrator gracza + drugie miasto gracza (porównanie 1:1), zapis pól Spichlerza/produkcji/zużycia, Nauka AI w zrzucie, Egipt symetrycznie.
5. Pliki dowodowe są przycięte; pełne JSON (~52 MB) poza repo.

## NASTĘPNY KROK
Integracja orkiestratora (dokumentacja/dowody; bez deployu, bo brak zmian gra/src); zlecić osobny temat anomalii wzrostu.

## DEPLOY/PUSH
NIE WYKONANO
