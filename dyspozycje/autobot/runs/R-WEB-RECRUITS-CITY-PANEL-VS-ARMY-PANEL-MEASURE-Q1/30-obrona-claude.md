STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-RECRUITS-CITY-PANEL-VS-ARMY-PANEL-MEASURE-Q1
GOAL: zmierzyć, czy rekruci kupieni dla generała w panelu MIASTA zachowują się inaczej niż w panelu ARMII i co widzi gracz (materiał pod ewentualne pytanie ABC). Zero zmian w gra/src.
ZMIANY/COMMIT: tylko ten raport (30-obrona-claude.md). Kod harnessu i dane z rundy 1 (measure-data.json, screen-end1.png, screen-end2.png, 10-operator-claude.md) nie zmieniane. Brak zmian w gra/src, gra/data, WERSJE.md.
TESTY: w tej rundzie nie uruchamiano ponownie gry ani harnessu. Wszystkie liczby poniżej pochodzą z measure-data.json (odczyt ponowny w tej rundzie, python3 -I): effectiveSettings = {difficulty: "hard", kosztJednostekPace: "wysoki"}; koszt 20 na jednostkę; zakupy accepted=true, queued=1 we wszystkich 6 przypadkach.

RUNDY: 2/5 (runda obrony po werdykcie Evaluatora z commita 1fbf4f1c5)

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ. Zakupy wykonano wywołaniami runtime (queueArmyRallyBatch, buyOrdinary), nie kliknięciami w panel armii i kartę miasta. Nie zweryfikowano, że callbacki UI (main.ts ~5393 i ścieżka miasta) przekazują origin i rallyGeneralId tak jak sonda. Kliknięć nie wykonano w tej rundzie (wymagałoby nowego przebiegu w Chromium i poza zakresem obrony).
2. PRZYJMUJĘ. screen-end1.png pokazuje modal „Odkryłeś nową cywilizację – Rzymianie” na pierwszym planie; screen-end2.png jest analogicznie zasłonięty. Zrzuty nie dokumentują napisów karty miasta, listy armii, komunikatów ani podpowiedzi. Krok zamknięcia modala nie został dodany. Stan: NIE_ZMIERZONO.
3. PRZYJMUJĘ. Różnica zmierzona dotyczy wyłącznie danych silnika (followGeneral, march.generalTargetId, pozycja). Opis tego, co widzi gracz, oraz możliwość ręcznego dołączenia (akcja „general-follow”) są wyprowadzone z kodu, nie zmierzone w grze. Werdykt „widoczna dla gracza” zostaje wycofany (patrz niżej).
4. PRZYJMUJĘ. Scenariusze A i B były w jednej partii, w 6 miastach. Pozycje z measure-data.json: miasta A (army-panel-eot-city-0..2) na 26,4 / 19,7 / 18,8; miasta B (army-panel-eot-city-3..5) na 27,8 / 17,9 / 17,10; generał na 22,9. Odległości od generała są różne między kohortami, więc porównywalna jest tylko flaga followGeneral i obecność marszu, a nie tempo dojścia. Odstępstwo od dispatchu (scenariusze sekwencyjne zamiast jednej partii) jest jawne; przy zmianie wyniki nie są równoważne.
5. PRZYJMUJĘ, z korektami:
   - ID w JSON to army-panel-eot-city-N (w raporcie rundy 1 skrót army-eot-city-N). Mapowanie: N=0..2 to kohorta A, N=3..5 to kohorta B.
   - Na końcu tury 2 jednostki rec_3 na 21,9 i 21,10 (kohorta A, city-1 i city-2) NIE są w armii generała. Mają aktywny marsz (generalTargetId = rec_2_city0_1ptncb3, destQ 22, destR 9) i stoją obok generała, nie na jego heksie. Sformułowanie „w drodze” jest prawdziwe, ale oznacza „marsz w toku, jeszcze nie dotarły”, a nie „w armii”.
   - Rzeki „Dużo” i civTypesCount 14: NIE_ZMIERZONO. Efektywne ustawienia z gry zwracają tylko difficulty i kosztJednostekPace. Helper start(maxLevel=true) deklaruje te wartości, ale odczytu nie ma.
   - Na obecnym zbiorze danych ocena „maksymalnego poziomu” jest niepełna: zmierzono Trudny (hard) i Wysoki (x4) koszt jednostek. Pozostałe elementy poziomu maksymalnego pozostają NIE_ZMIERZONO.
6. PRZYJMUJĘ. Status PASS-WITH-NOTES był zawyżony, bo cel „co widzi gracz” nie został zmierzony. Status zmieniono na BLOCK (częściowo: dane silnika zmierzone; UI nie).

TABELA A vs B (dane silnika, JSON; wiersze = końce tury 1 i 2):
| Jednostka | Panel | Koniec tury 1 (pozycja, marsz) | Koniec tury 2 (pozycja, marsz) | followGeneral |
|---|---|---|---|---|
| rec_3 / army-panel-eot-city-0 | ARMIA (A) | 26,4, marsz do 22,9 (generalTargetId rec_2) | 23,7, marsz w toku | true |
| rec_3 / army-panel-eot-city-1 | ARMIA (A) | 19,7, marsz do 22,9 | 21,9, marsz w toku (obok generała, nie w armii) | true |
| rec_3 / army-panel-eot-city-2 | ARMIA (A) | 18,8, marsz do 22,9 | 21,10, marsz w toku (obok generała, nie w armii) | true |
| rec_3 / army-panel-eot-city-3 | MIASTO (B) | 27,8, brak marszu | 27,8, brak marszu | false |
| rec_3 / army-panel-eot-city-4 | MIASTO (B) | 17,9, brak marszu | 17,9, brak marszu | false |
| rec_3 / army-panel-eot-city-5 | MIASTO (B) | 17,10, brak marszu | 17,10, brak marszu | false |

Wniosek z danych (tylko silnik): ścieżka ARMII ustawia followGeneral=true i marsz do generała; ścieżka MIASTA ustawia followGeneral=false i nie ma marszu. Na tym poziomie różnica jest potwierdzona.

OPIS DLA GRACZA: NIE_ZMIERZONO. Nie wiadomo, co gracz widzi na karcie miasta, liście armii i w komunikatach w obu ścieżkach, ani czy przełącznik „Idź do wodza” istnieje w panelu miasta (wcześniejszy zapis wskazywał na brak; nie zweryfikowano w UI). Ręczne dołączenie przez akcję „general-follow” jest wyprowadzone z kodu gra/src/main.ts ~28920–28975 i nie zostało kliknięte.

WERDYKT (skorygowany):
- Potwierdzone w danych silnika: panel MIASTA nie ustawia followGeneral i nie tworzy marszu do wodza; panel ARMII ustawia oba.
- NIE potwierdzone: czy gracz to widzi, jak wygląda UI, czy ręczne dołączenie działa klikiem.
- Kandydat pytania ABC pozostaje wyłącznie jako różnica silnika. Pytanie o skutek dla gracza wymaga osobnego pomiaru UI (zamknięcie modala, kliknięcie w kartę miasta i listę armii) przed turniejem C-018. Warianty do rozważenia (skutki, nie wykonanie): (A) zostawić; (B) rekruci miejscy idą do wodza domyślnie; (C) panel miasta dostaje przełącznik „Idź do wodza” domyślnie wyłączony.

BLOKADY:
- NIE_ZMIERZONO: kliknięcia UI w panelu armii i na karcie miasta (zarzut 1).
- NIE_ZMIERZONO: napisy karty miasta, listy armii, komunikatów, podpowiedzi (zarzut 2). Zrzuty zasłonięte modalem.
- NIE_ZMIERZONO: obecność przełącznika „Idź do wodza” w panelu miasta i ręczne dołączenie klikiem (zarzut 3).
- NIE_ZMIERZONO: rzeki „Dużo” i civTypesCount 14 (zarzut 5).
- Uwaga o porównywalności kohort (zarzut 4): różne odległości od generała, jedna partia zamiast sekwencji.

NASTĘPNY KROK: orkiestrator decyduje, czy otworzyć osobny temat pomiaru UI (klik w panelu armii i na karcie miasta, zamknięcie modala „Odkryłeś nową cywilizację”, zrzuty z odczytem napisów) przed jakimkolwiek pytaniem ABC. Ten temat nie jest gotowy do Final Control w obecnym stanie.
DEPLOY/PUSH: NIE WYKONANO
