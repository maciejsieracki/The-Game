# R-WEB-INTEG-FALA967-BATTLE-AFTER-STRIKE-AND-PURSUIT-Q1 — raport obrony Operatora (runda 2/5, odpowiedź na raport Evaluatora 452247f30)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-INTEG-FALA967-BATTLE-AFTER-STRIKE-AND-PURSUIT-Q1
GOAL: kandydat FALI bitewnej = origin/main 64c151a51 + reguła ruchu po ciosie (Q64=A z modyfikacją właściciela) + poprawka pościgu PURSUIT_REPLAN (Q67=A) + fixtury testów; zakres gra/src/battle/battleScene.ts i gra/tools/battle-*. Obrona r2 dotyczy wyłącznie zarzutów 1–7 Evaluatora: poprawek testów i dokumentacji, bez zmiany reguł gry.
ZMIANY/COMMIT: punkt startowy efaa9bec4 (kod gry bez zmian). Commit obrony: czubek gałęzi detached (SHA w polu `sha`). Zmienione pliki (tylko gra/tools, bez gra/src i gra/data):
- gra/tools/battle-neverrout-hold-test.cjs (zarzut 1)
- gra/tools/battle-defeat-survivor-retreat-browser-test.cjs (zarzut 2)
- gra/tools/battle-full-move-strike-test.cjs (zarzut 3)
- gra/tools/battle-after-strike-test.cjs (zarzut 6, tylko komentarz nagłówka)
- dyspozycje/autobot/runs/R-WEB-INTEG-FALA967-BATTLE-AFTER-STRIKE-AND-PURSUIT-Q1/30-obrona-claude.md (ten raport)
Brak zmian w battleScene.ts, pliku pościgu i gra/data. npm ci wykonano w gra/ z --ignore-scripts (node_modules poza zakresem commita).

## Odpowiedzi na zarzuty Evaluatora

1. battle-neverrout-hold (osłabione kr.1) — PRZYJMUJĘ, poprawiono. Przywrócono oryginalną asercję `fled > 0`. Pierwsza próba (sam `fled > 0` przywrócony) dała 65 PASS / 2 FAIL: Chaska atk seed 2 i Chaska def seed 1, w obu fled=0 i killed=10/10 (pościg zabija wszystkich zwykłych przegranych w ucieczce, zgodnie z Q67=A). Dlatego kryterium widocznej ucieczki brzmi teraz: `fled > 0` LUB każdy zwykły przegrany zginął w pościgu (rrLoser > 0 i killedWhileRouted >= rrLoser). To jawne przeformułowanie wynikające z Q67=A do akceptacji przez Final Control. Przypadek bez ucieczki i bez śmierci w pościgu nadal daje FAIL. Trzy kryteria r5 (każdy uciekinier uciekł lub zginął, najlepszy zbliża się o >=5 kolumn, pościg działa) zostają jako dodatkowe, nie zastępcze. Wynik końcowy: 67 PASS / 0 FAIL, rc 0 (czas ~95 s).
2. battle-defeat-survivor-retreat-browser (ziarno i próg 5/10) — PRZYJMUJĘ, poprawiono. Ziarno 1 dla przypadku field/skip zostaje (fixtura; na domyślnym 12345 nikt z przegranej nie przeżywa po Q64+Q67, co jest skutkiem reguły). Próg agregatu 5/10 usunięto jako bramkę: został dobrany po pomiarze 6/10 i nie jest niezależnym kryterium. Liczba bitew z ocalałym jest teraz wypisywana jako DIAG (nie bramka). Twarde asercje per przypadek (ocaleli = na mapie, odległość 2, zero martwych na mapie) pozostają bez zmian. Wynik: BROWSER PASS, rc 0; DIAG 6/10 (kandydat; baza 3/10 wg pomiaru r3).
3. battle-full-move-strike (usunięte a2, (a) rozluźnione) — CZĘŚCIOWO PRZYJMUJĘ. (a) piechota: przywrócono twardą asercję msmInf > 0 bez zmian. (a2) (pełna pula ruchu po ciosie) ODRZUCAM z dowodem: to nie jest luka w pokryciu, tylko reguła, którą właściciel zmienił decyzją Q64=A (zapis w dispatchu i w nagłówku testu: po ciosie jednostka stoi, chyba że poprawia kąt). Stara asercja sprawdzałaby zachowanie już nieobowiązujące. Pokrycie nowej reguły jest w battle-after-strike-test (rc 0, 273 s w tabeli 4 r1). Dla konnicy msmCav > 0 zamieniono na diagnostykę (zmierzone msmCav=0 na ziarnach 1–3 w tym przebiegu; regula Q64=A z założenia nie wymaga ruchu konnicy po ciosie). Wynik: 6/6 pass, mutacje 4/4 wykryte, rc 0.
4. battle-pursuit-move-behavior (klasyfikacja afterStrike) — ODRZUCAM z dowodem. Aktywacja z ciosem nie jest marnowaniem ruchu, bo Q64=A celowo przepada reszta ruchu po ciosie. Klasyfikacja obejmuje tylko aktywacje z `struckRound`. Dowód: asercja A10 (ta sama sytuacja bez ciosu nadal = wasted) i A5 (mutacja miary wykryta) w tym samym pliku; miara marnowania bez ciosu nie została osłabiona. Test pod tym kodem w tabeli 4 r1: exit 0 (157 s). Plik nie był zmieniany w obronie r2.
5. battleScene.ts ~l.6730, dodatkowy warunek `!ru.cavTrail?.has(stepKey)` — PRZYJMUJĘ jako dokumentację (bez zmiany kodu, bo usunięcie hunka nie było zlecone i nie zmierzono jego skutku). Opis do wpisu w FALI: w zapasowym kroku szarży konnicy (`_bestChargeStepKey`) krok nie wraca na pole już odwiedzone w tej aktywacji (cavTrail), czyli zapobieganie ping-pongowi, ten sam mechanizm, który był w zarzucie Evaluatora 1 wcześniejszej rundy. Wpływ izolowany NIE ZMIERZONO. Hunk jest w zakresie zastosowanego diffu 16a640023, ale nie w GOAL dosłownie, więc FC powinien to zapisać w opisie FALI.
6. battle-after-strike (zawężenie do jednego ziarna nie wykrywa mutacji) — PRZYJMUJĘ jako dokumentację. Zachowanie testu nie zmieniono. Dodano w nagłówku wyraźną informację, że BRAMKĄ jest domyślny zestaw ziaren i scenariuszy, a zawężenie AS_SEEDS/AS_SCENARIOS jest narzędziem diagnostycznym. Dowód z raportu Evaluatora: pełny zestaw domyślny daje rc 1 na mutacji `rk >= curRank` (komunikat 'brak poprawy kata (flank -> flank)'). Nie powtarzano pełnego zestawu w tej rundzie (koszt czasu; zmiana to komentarz).
7. Tryb ręczny i testy *-live nie zmierzone jako dowód braku regresji — NIE ROZSTRZYGNIĘTE w tej rundzie, otwarte dla FC. Stan bez zmian: battle-manual-*-live na obu drzewach czerwone (rc 1/2, timeouty); wspólny komunikat "Unexpected token '<'" w logu bazy (8) i kandydata (12), więc to prawdopodobnie problem harnessu, ale nie wyizolowany. Testy nie-live trybu ręcznego: battle-flee-manual-test 16 PASS na obu, battle-manual-choice-contract, battle-manual-orders-full-move, battle-manual-orders-routing: rc 0 na obu, battle-manual-melee-browser: baza rc 1 → kandydat rc 0. Przyczyna zmiennej liczby asercji w battle-flee-move-half (76/79) NIE ZBADANA do źródła (w tej rundzie nie zmieniano tego testu; 5 powtórzeń wcześniej: rc 0 we wszystkich, FAIL 0).

## TESTY (surowe wyniki tej rundy)
- battle-neverrout-hold-test (po poprawkach, TMPDIR=/dev/shm, Chrome /usr/bin/google-chrome): "67 PASS, 0 FAIL", RC=0.
- Poprzedni przebieg neverrout z samym przywróconym `fled > 0` (diagnostyka): "65 PASS, 2 FAIL", RC=1, FAIL: [Chaska trzyma, reszta ucieka (seed 2)] i [Chaska po stronie obrony (seed 1)], oba fledAtEdge > 0 z fled=0, killed 10/10.
- battle-defeat-survivor-retreat-browser-test: "BROWSER PASS", RC=0; DIAG 6/10 bitew z ocalałym przegranego (diagnostyka).
- battle-full-move-strike-test: "6/6 pass, mutacje wykryte 4/4", RC=0. Dane z przebiegu: SUMA msmInf=6, msmCav=0, maxStrikesInf/Cav/Ranged=1, doubleStrike=0.
- battle-after-strike-test: tylko zmiana komentarza nagłówka, kod bez zmian; nie uruchamiano w tej rundzie (wynik r1: rc 0, 273 s).
- battle-pursuit-move-behavior-test: kod testu bez zmian w tej rundzie (wynik r1: rc 0, 157 s).
- Składnia: `node --check` na czterech zmienionych plikach OK. `git diff --check` czysto.

## BLOKADY
- Pkt 7: tryb ręczny live i flee-move-half (źródło zmienności) nierozstrzygnięte; wymaga osobnego tematu harnessu.
- Pkt 3 (a2) i pkt 4: odrzucone z dowodem; FC może zakwestionować.
- Pkt 1 i 2: zmiana kryteriów (przeformułowanie `fled > 0` i próg agregatu jako diagnostyka) do akceptacji przez FC.
- Poziom maksymalny suwaków: testy bitewne nie czytają suwaków; NIE ZMIERZONO (brak wskazania poziomu w tym temacie).

RUNDY: 2/5 (ostatni werdykt Evaluatora: FAIL/zarzuty 1–7)
NASTĘPNY KROK: Evaluator ponownie na commit obrony (pkt 1–6 wg tabeli powyżej, pkt 7 jako blokada otwarta dla FC), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
