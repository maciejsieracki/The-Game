# R-WEB-SAVE-LOAD-AI-WONDER-STUCK-COUNTER-MEASURE-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar)
TEMAT: R-WEB-SAVE-LOAD-AI-WONDER-STUCK-COUNTER-MEASURE-Q1
GOAL: ocena kandydata a6489cd0bc87250c7f7b61e72867ce8b52ae133d (baza 91be0e0ea9bcd2040cd5ec6fd9a5754ed89600d5); zarzuty numerowane, bez werdyktu końcowego.
ZMIANY-COMMIT: tylko ten plik raportu.

## Sprawdzone (własnym wykonaniem)
- Allowlista: `git diff --name-status 91be0e0..a6489cd` = 9 plików A (runs/** + gra/tools/ai-wonder-stuck-measure.cjs). Zero zmian w gra/src, gra/data, WERSJE.md. OK.
- Kod w bazie: aiWonderStuckTurnsByOwner zapisywany (main.ts 43171) i odtwarzany po clear() (53476-53479). Pozostałe clear() (11900, 51673) to resety nowej gry. Teza operatora, że opis dispatchu o zerowaniu przy wczytaniu jest nieaktualny w bazie, jest POTWIERDZONA.
- Dowody: rozpakowałem 4 pliki .json.gz i niezależnie uruchomiłem cmp-licznik.cjs: kontrola vs kontrola2 ZGODNE (tury 2-9); kontrola vs zapis ZGODNE; kontrola vs mutacja-zero rozjazd tylko w polu licznik (tury 3-9). pre.stuck == post.stuck (13 właścicieli, wartość 2, T3). Liczby w raporcie Operatora zgodne z surowym JSON.
- Zmierzone ustawienia (z JSON): difficulty=hard, kosztJednostekPace=wysoki, kulturaReligiaLevel=trudny, diplomacyWarLevel=trudna.
- Nie odtwarzałem pomiaru na żywo (build vite + Chromium; maszyna obciążona, load ~7 na 4 rdzeniach, ten sam powód, dla którego Operator nie przeszedł N=15); ocena opiera się na ponownej analizie surowych dowodów i kodu. tsc i 5 bramek referencyjnych: NIE ZMIERZONO (kandydat nie zmienia gra/src, więc nie mają czego wykryć).

## Zarzuty
1. KRYTERIUM NIESPEŁNIONE (zakres): dispatch wymaga ziaren 4242 i 1337; zmierzono wyłącznie 4242, jedną turę zapisu (T=3), jedną cywilizację. Ziarno 1337 i inne T: NIE ZMIERZONO (Operator to przyznaje, pkt 5). Dowód: evidence/ zawiera tylko pliki *-s4242-T3.
2. WNIOSEK O SKUTKU LICZNIKA NIEROZSTRZYGNIĘTY: w oknie tur 1-9 żadna kolejka nie zawiera cudu (jedynie palac/stolarnia/garncarnia), więc „decyzja o cudzie kontrola vs zapis” nie istnieje; mutacja „licznik=0” zmienia wyłącznie sam licznik. Werdykt „RÓWNE” dotyczy tylko wartości licznika po wczytaniu, nie skutku dla gry; skutek = NIE ZMIERZONO (uczciwie nazwane w raporcie). Brak próby doprowadzenia do decyzji o cudzie (dłuższy horyzont, T zapisu bliżej progu rozluźnienia); wartość loadAiWonderStuckRelaxTurMax nie podana.
3. MUTACJA ODWROTNA DO ZADANIA (3): dispatch każe „odtworzyć licznik po wczytaniu”; Operator zrobił zerowanie po wczytaniu i słusznie odnotował, że w bazie licznik już jest odtwarzany. Nie pokazano więc „znikania rozjazdu” na polu o skutku dla gry (patrz 2). Plus: mutacja dowodzi, że test wykrywa różnicę samego licznika.
4. MAKSIMUM USTAWIEŃ NIEUDOWODNIONE: Operator sam pisze, że nie potwierdził maksimum; w settings z JSON jest kosztJednostekPace=wysoki, a raport mówi „koszt budynków wysoki” — niezgodność opisu z evidence.
5. BRAK JAWNEJ WERYFIKACJI civTypeId właścicieli AI (wymóg dodatku SEED1ND): kontrola vs kontrola2 zgodne, co pośrednio wyklucza SEED1ND w tej jednej komórce, ale tabeli civTypeId brak.
6. (drobne) Raport nie ma tabeli „ziarno × tura zapisu × właściciel” z decyzją o cudzie w formie z kryterium binarnego (zbiorczo „13 właścicieli, 2”); wiersze per właściciel są w surowym JSON. Próg rozluźnienia nie podany.
7. (informacyjne, poza zakresem) Uwaga operatora o nieistniejących hakach __aiStateDiagTest/__aiDivSettings w runnerze — nie weryfikowałem; do UWAG-DLA-ORKIESTRATORA.

## Czego NIE znaleziono
Brak zmian logiki gry, brak osłabionych testów, brak naruszenia allowlisty, hak tylko jako .patch.

## Podsumowanie
Pomiar rzetelny i powtarzalny w zmierzonej komórce (licznik zapisywany i odtwarzany, RÓWNE), ale pełne kryterium niespełnione (jedno ziarno, brak decyzji o cudzie w oknie). Zalecenie dla Final Control: zamknąć jako RÓWNE dla wartości licznika ze skutkiem NIE ZMIERZONO albo runda 2 z dłuższym horyzontem.

RUNDY: 1/5
NASTĘPNY KROK: Obrona / Final Control
DEPLOY-PUSH: NIE WYKONANO
