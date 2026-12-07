STATUS: BLOCK
DOMAIN: GAME (diagnoza; zero zmian kodu gry)
TEMAT: R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1
GOAL: ustalić przyczynę różnicy wzrostu %/turę miasta gracza vs miasta AI tej samej wielkości.
BAZA: 42218903689c0ad2d8d994e8655dd8759a10d4b6 (origin/main, = refs/keep/GROWTHDIAG-r1-cand). Runda 2/5. Worktree --detach z tej bazy.

## Streszczenie skutku dla gracza
Miasto gracza rośnie wolniej niż miasto komputera tej samej wielkości. W istniejących pomiarach (4 ziarna, 40 tur, Normalna) przy identycznej wielkości i identycznej Racji gracz traci średnio 2,2 pkt % wzrostu na turę (w miastach 3–5 mieszkańców: około 3,3–4 pkt %; w miastach 1–2 mieszkańców: około 2 pkt % lub brak różnicy). Część różnicy wynika z tego, że gracz trzyma Racją na niższym poziomie (bilans z przepływu, reguła z 2026-08-10); ta część jest zamierzona. Reszty (ok. 2–4 pkt %) nie udało się przypisać do składnika: potrzebny jest pomiar, którego jeszcze nie ma.

## Co zrobiono w rundzie 2
Dispatch zawierał dopisek „DOPISEK RUNDA 2” na końcu 00-dispatch.md (plik 00-dispatch-DODATEK-claude.md nie istnieje na gałęzi; wykonano wg dopisku). Eksperyment E3 w grze na kopii NIE został przeprowadzony (patrz BLOKADY). Wykonano analizę istniejących przebiegów pomiarowych r3 (refs/keep/GROWTH-r2-fc = 062e6913c, katalog pomiary/out-r3-normal, 4 pliki run-egipt-{42,7,123,4242}-normalny.json.gz, 40 tur każdy). Ustawienia tych przebiegów: poziom Racji 6 (maksimum), Praca 100% (maksimum), koszt jednostek wysoki, barbarzyńcy trudni, poziom trudności gry Normalna (zgodnie z GOAL). Skrypty analizy: pomiary/e3-existing.py, pomiary/e3-matched.py; wyniki: pomiary/e3-existing-wynik.txt, pomiary/e3-matched-wynik.txt.

## Tabela: wejście | gracz | AI | różnica (stan dowodowy)
| Wejście wzrostu | Gracz (dane pomiarowe) | AI (dane pomiarowe) | Różnica / status |
|---|---|---|---|
| Wielkość miasta (pop 2–4) | średnio 5,03 %/turę (n=99) | średnio 11,22 %/turę (n=2503) | różnica surowa; NIE jest porównaniem tej samej wielkości bez korekty Racji |
| Wielkość miasta (pop 5+) | średnio 2,05 %/turę (n=22) | średnio 8,39 %/turę (n=2724) | j.w. |
| Racja (poziom, średnio, pop 2–4 / 5+) | 1,42 / 1,11 | 3,08 / 2,50 | ZMIERZONE; AI ma wyższą Racją; w pomiarze magazyn żywności był 0 dla obu stron (brak użycia zapasów) |
| Racja przy tym samym poziomie i wielkości | — | — | Patrz tabela dopasowana niżej |
| Nakarmienie (flaga) | 100% wierszy nakarmione | 96–98% nakarmione | ZMIERZONE; nie jest czynnikiem różnicy w tych przebiegach (obie strony żywione) |
| Zapas żywności (magazyn) | 0 we wszystkich wierszach | 0 we wszystkich wierszach | ZMIERZONE; w tych przebiegach nie działa, więc nie tłumaczy różnicy |
| Administrator | brak u gracza | 47% (pop 2–4), 94% (pop 5+) | ZMIERZONE jako korelacja; w kodzie wzrostu administrator NIE jest wejściem (r1, potwierdzone) |
| Premia cywilizacji/epoki | NIE ZMIERZONO w danych (brak pola w dumpie) | NIE ZMIERZONO | kod: populationGrowthCivEraBonus; dla gracza egipt [2,3,4] |
| Premia trudności | +1 dla gracza (Normalna) | 0 | kod (r1); faworyzuje gracza |
| Zaopatrzenie (kara za brakujący surowiec) | NIE ZMIERZONO (brak pola) | NIE ZMIERZONO | kod: −1 pkt % za brakujący surowiec obywateli |
| Szczęście netto / Porządek | NIE ZMIERZONO (brak pola) | NIE ZMIERZONO | kod: floor(szczęście/10) + mnożnik Porządku |
| Zdrowie | NIE ZMIERZONO (brak pola) | NIE ZMIERZONO | kod: floor(zdrowie/10) × mnożnik matrycy |
| Spichlerz | NIE ZMIERZONO (brak pola) | NIE ZMIERZONO | kod: spichlerzGrowthBonusPercent |
| Tempo wzrostu | ×1 | ×1 | wspólne; zero różnicy (r2) |
| Irygacja | łącznie 30–35 pól na koniec gry (suma wszystkich właścicieli, bez podziału) | j.w. | NIE ROZSTRZYGNIĘTE: w dumpie klucz właściciela pusty (`poWlascicielu: {"null": 30}`), więc nie da się oddzielić gracza od AI |

## Tabela dopasowana: ta sama wielkość i ta sama Racja (scripts: pomiary/e3-matched.py)
Wiersze gracza (n=99) porównano ze średnią AI o tej samej wielkości i Racji. Gracz ma jedno miasto w każdym ziarnie, więc wiersze są silnie skorelowane; efektywnie to 4 niezależne trajektorie.

| Wielkość | Racja | Gracz %/turę | AI %/turę (średnia) | Różnica AI−gracz (pkt %) |
|---|---|---|---|---|
| 1 | 3 | 10,5 | 12,43 | +1,9 |
| 1 | 2,5 | 13 | 12,52 | −0,5 |
| 1 | 1,5 | 10 | 9,14 | −0,9 |
| 2 | 2 | 7,5 | 9,47 | +2,0 |
| 2 | 2 (ziarno 7) | 10,5 | 9,47 | −1,0 |
| 2 | 1,5 | 6 | 7,67 | +1,7 |
| 2 | 1 | 7 | 7,75 | +0,8 |
| 3 | 1,5 | 4–8 | 7,61 | ok. +3,6 |
| 3 | 2 | 5,5 | 8,76 | +3,3 |
| 4 | 1,5 | 3 | 6,97 | +4,0 |
| 5 | 1,5 | 2 | 5,84 | +3,8 |
| Średnio ważona (99 wierszy) | | | | +2,18 |

Wniosek z tabeli: przy identycznej Racji różnica jest mała dla miast 1–2 mieszkańców (ok. 0–2 pkt %), a wyraźna dla miast 3–5 mieszkańców (ok. 3,3–4 pkt %). Ta różnica jest NIEWYJAŚNIONA: żaden z zmierzonych składników (nakarmienie, zapas, administrator) jej nie tłumaczy, bo nie różnią się w sposób zgodny z kierunkiem. Składniki kodowe, których nie zmierzono (zaopatrzenie, szczęście, zdrowie, spichlerz, premia cywilizacji), są jedynymi kandydatami.

Racja: w pomiarach AI schodzi do poziomu 1,5 w 1068 wierszach miast 5+ (średnio 6,49 %/turę), a przy Racji 6 osiąga 13,5 %/turę. Przy poziomie 1,5 gracz ma 2,2 %/turę (n=5, wynik mały). Więc poziom Racji tłumaczy większość różnicy surowej, ale nie całość przy identycznym poziomie.

## Sprawdzenie zgodności z r1
- Administrator NIE jest wejściem wzrostu: potwierdzone (kod r1), pomiar nie zmienia tego.
- Tempo wspólne: potwierdzone.
- Reguła „gracz bilansuje turę z przepływu, komputer może brać na Racje z zapasu”: w pomiarze r3 zapas magazynu wynosi 0 dla obu stron, więc efekt „zapasu” z E2 (przy zapasie 200) NIE pojawia się w tych przebiegach. E2 pozostaje ważne tylko dla stanu z zapasem.
- Zgodność z r1: tabela racji i wnioski o racji są zgodne (gracz Racja 1,1–2,5; AI 2,8–3,3 w średniej).

## Wpływ Q95 (GROWTHAI, cand 7231e192a)
Sprawdzono git: baza 42218903 NIE zawiera kandydata Q95 (7231e192a nie jest jej przodkiem), czyli baza jest PRZED Q95, tak jak wskazuje dispatch dla rundy 1 (032cc1cc jest przodkiem bazy). Premia AI w ai-difficulty-bonus nie jest wejściem computeGrowthPercentV85, więc Q95 nie zmienia wzoru wzrostu miasta AI. Skutek Q95 na wzrost: NIE ZMIERZONO.

## Werdykt przyczyn (stan dowodowy, bez zmian kodu)
- Tempo: zamierzone, wspólne, bez wkładu.
- Administrator: NIE jest przyczyną (kod).
- Racja (poziom gracza): zamierzone (reguła bilansu z przepływu, 2026-08-10); tłumaczy ok. 3 pkt % z ok. 5,5 pkt % różnicy surowej (wg tabeli dopasowanej i wcześniejszych danych). Wymaga decyzji właściciela, czy gracz ma tak jak komputer korzystać z zapasów.
- Różnica przy identycznej Racji (ok. 2–4 pkt %): NIEUSTALONE. Kandydaci: zaopatrzenie, szczęście/Porządek, zdrowie, spichlerz, premia cywilizacji. Brak pomiaru składników — patrz BLOKADY.
- Irygacja: NIEUSTALONE (brak podziału na właścicieli).

## Eksperyment E3 — stan
1. Rozszerzenie zrzutu per miasto (zaopatrzenie, szczęście netto, zdrowie, spichlerz, Racja po klampie, żywność brutto/netto, dla gracza i AI): NIE WYKONANO. Hak zrzutu __growthAudit NIE istnieje w bazie 42218903 (sprawdzono git grep); był dodany przez łańcuch PATCH-R2 / PATCH-R3 na kopii r2, której w bazie nie ma. Odtworzenie łańcucha to osobny krok.
2. Rozbicie różnicy na składniki w pp: NIE WYKONANO (wymaga pkt 1). Przypisanie tylko Racji wykonano wyżej dla dopasowanych komórek.
3. Kontrola (kryterium zapasowe dla gracza, zmiana tylko w kopii): NIE WYKONANO (wymaga kopii buildu).
4. Bramka „nakarmione”: WYKONANO na istniejących danych: gracz 100% nakarmiony (144 wiersze), AI 96–98%. Nie jest czynnikiem.
5. Tor pośredni premii AI (irygacja/budynki/żywność na tej samej wielkości): NIE WYKONANO (klucz właściciela irygacji pusty; wymaga poprawki zrzutu).
6. Werdykt i pytania: wykonano (poniżej).

## Pytania do właściciela (warianty, język skutku, nie implementowano)
Pytania przechodzą turniej C-018 przed pokazaniem właścicielowi. Propozycje robocze:

A. Czy miasto gracza ma przy ustalaniu racji korzystać z zapasów żywności tak jak miasto komputera?
   - A (tak): gracz może trzymać racje z zapasu, jak komputer. Zmieni się wzrost miast gracza przy pełnym magazynie żywności. Za: wyrównuje grę z komputerem; przeciw: osłabia regułę bilansu z przepływu.
   - B (nie, zostaje bilans z przepływu): za: zgodne z bieżącą regułą; przeciw: gracz wolniej rośnie przy tej samej wielkości.
   - Konsekwencja implementacyjna: zmiana kryterium Racji dla gracza (reguła bilansu, klamp dla człowieka); konsekwencja testowa: testy bilansu racji i zapisów.

B. Czy miasto gracza ma rosnąć tak szybko jak miasto komputera tej samej wielkości i przy tej samej racji?
   - A (tak): gracz dostaje te same składniki wzrostu co komputer (wymaga najpierw wyjaśnienia 2–4 pkt %).
   - B (nie): różnica zostaje jako świadoma przewaga komputera lub kara gracza.
   - Konsekwencja implementacyjna: zależna od wyniku pomiaru składników; konsekwencja testowa: testy wzoru wzrostu i porównania gracz/AI.
   - Uwaga: pytania B wstrzymać do wykonania E3 (rozbicie składników), inaczej właściciel decyduje w ciemno.

C. Czy premia trudności +1 pkt % dla gracza ma zostać? Konsekwencja: zmiana w bonusach cywilizacji i testach trudności. (Bez pomiaru; propozycja do turnieju.)

## TESTY
NIE URUCHAMIANO (brak zmian kodu gry; analiza istniejących danych w skryptach Python).
Wynik skryptów: pomiary/e3-existing-wynik.txt (11353 wiersze miast, 4 ziarna), pomiary/e3-matched-wynik.txt (99 dopasowanych wierszy gracza, średnia różnica +2,18 pkt %).

## ZMIANY/COMMIT
Tylko pliki w allowliście: runs/R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1/** (10-operator-claude.md, pomiary/e3-existing.py, pomiary/e3-matched.py, pomiary/e3-existing-wynik.txt, pomiary/e3-matched-wynik.txt). Zero zmian w gra/, WERSJE.md, rust-port/.

## BLOKADY
1. E3 w grze na kopii NIE wykonany: brak haka zrzutu __growthAudit w bazie 42218903; odtworzenie łańcucha PATCH-R2/R3 wymaga pracy poza zakresem tej rundy; dysk 3,3 GB wolnego przy progu ≥3 GB (zostaje ~0,3 GB na build kopii i npm).
2. Składniki zaopatrzenia, szczęścia, zdrowia, spichlerza, premii cywilizacji po stronie gracza i AI: NIE ZMIERZONO.
3. Irygacja per właściciel: NIE ZMIERZONO (błąd klucza w zrzucie: null).
4. Dane r3 pochodzą z kopii r2 (refs/keep/GROWTH-r2-fc = 062e6913c, który NIE jest przodkiem bazy 42218903). Zgodność kodu tej kopii z bazą 42218903 NIE ZWERYFIKOWANA; wnioski dotyczą stanu kopii r2, nie bazy.
5. Gracz ma jedno miasto na ziarno: n efektywne = 4 trajektorie; wnioski ilościowe mają małą wiarygodność.

## RUNDY
2/5. Runda 1 (BLOCK, FC BLOCK 985f01e3b, brak E3). Runda 2: analiza istniejących danych + kompletny raport; E3 nie wykonany.

## NASTĘPNY KROK
Runda 3 (jeśli orkiestrator ją zleci): odtworzyć hak zrzutu na kopii bazy 42218903 (PATCH-R2/R3 jako źródło, __growthAudit: zaopatrzenie, szczęście netto, zdrowie, spichlerz, Racja po klampie, irygacja per właściciel z poprawnym kluczem), potem E3 pkt 1–5 na 4 ziarnach × 40 tur, Normalna, maksimum Racji i Pracy; kontrola w kopii (kryterium zapasowe dla gracza). Przed rundą: zwolnić dysk do ≥ 6 GB (obecnie 3,3 GB).

## UWAGI-DLA-ORKIESTRATORA
- Brak pliku 00-dispatch-DODATEK-claude.md na gałęzi dispatchu; wykonano wg dopisku RUNDA 2 w 00-dispatch.md.
- Wnioski dla właściciela (pytania A/B/C) mają trafić przez turniej C-018; pytanie B wstrzymać do E3.
- Dysk / : 3,3 GB wolnego. /tmp zajęte przez inne procesy (7,7 GB); nie czyszczono cudzych plików.

DEPLOY/PUSH: NIE WYKONANO
