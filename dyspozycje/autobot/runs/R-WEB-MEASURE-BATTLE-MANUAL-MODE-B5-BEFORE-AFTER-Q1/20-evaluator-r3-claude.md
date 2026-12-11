STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1
GOAL: niezalezna ocena kandydata f12ffbf9c (baza f346e6166) — pomiar bitwy recznej B5 przed/po, rozstrzygniecie anomalii "obronca bez strat".
ZMIANY/COMMIT: tylko ten raport. Kandydat zmienia 43 pliki, WSZYSTKIE w runs/R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1/** (git diff --name-only f346e6166..f12ffbf9c; `git diff --quiet ... -- gra` = bez zmian w gra/). Allowlista spelniona; zadnych testow w repo nie oslabiono (nie ruszono).
TESTY (wlasne, z surowego wyjscia):
- Kod: batleScene `gra/src/battle/battleScene.ts` — potwierdzono mechanizm z raportu: _manualOrderStrike (l.~19785) ustawia struckRound=roundNo przed _doAttack; _doAttack (l.~9425-9427) przy _fullMoveRuleActive konczy bez ciosu gdy struckRound==roundNo; _fullMoveRuleActive (l.9511) wylacza regule tylko gdy !_isUnitDoctrineAuto; _isUnitDoctrineAuto (l.18932-18941) zwraca true dla jednostki bez doktryny i grupy. Tekst raportu zgodny z kodem.
- Odtworzenie wlasne: kopia ed46bfefe (git archive, npm ci --ignore-scripts, poza repo), skrypt bm3-stepA3 (ziarno 1, lustro Hastati, move, cap 4, speedIdx 9, diff 1,05), plain vs nofmr: plain blowsAtk=21 (strikesAtk 22), dmgAtk=21, dmgDef=65; nofmr blowsAtk=55, dmgAtk=71, strikesAtk=35, errors=[] w obu. Plain zgadza sie co do liczby z dowody/r3-A3-cand-plain.json (21/36/21/65/22) i z r3-A2-seq-wynik.txt (ciosy gracza 21 -> 55). Wlasna mutacja: ta sama co operatora (nofmr w harnessie); to jedyna zmiana, po ktorej ciosy gracza 21 -> 55, wiec dowod mechanizmu odtworzony.
- tsc/5 bramek referencyjnych: nie uruchamiano — kandydat nie zmienia gra/ ani narzedzi (tozsamosc drzewa gra/ z baza), wiec bramki sa identyczne z baza; NIE ZMIERZONO osobno.
BLOKADY: brak (kopie usuniete).
ZARZUTY (nieblokujace):
1. Werdykt "BLAD GRY" jest mocniejszy niz dowod: harness tworzy jednostki bez groupId/doktryny (bm3 entry), a w prawdziwej grze jednostki gracza moga miec grupe z doktryna 'manual'/autoPlay=false, dla ktorej _isUnitDoctrineAuto zwraca false i regula jest wylaczona (l.18934, 18938). Raport sam zapisuje "NIE ZMIERZONO na zywo w UI", ale naglowek WNIOSEK (pkt 1-3) i UWAGA 1 ("wplywa na kazda reczna bitwe") brzmia jak pewnik. Powinno byc: pewny blad w scenie bez grup; w grze wymaga potwierdzenia (domyslna doktryna 'steady', autoPlay=true => blad prawdopodobny).
2. Glowny cel dispatchu (reczna bitwa PRZED vs PO wzgledem bazy 1a571aee1) nie zmierzony na poziomie maksymalnym (raport: "NIE ZMIERZONO"); efekt B5 wyodrebniono tylko para ebfb05805/ce03de1b3. Dla orkiestratora to luka, nie klamstwo.
3. Rozbieznosc w K1-harness.md: l.33 mowi, ze trudnosc AI x1,05 NIE jest w harnessie ustawiana, a l.64-69 i raport mowia, ze wszystkie pomiary r3 uzywaja diff 1,05 (BM_DIFF). Do ujednolicenia dokumentu.
4. Powtarzalnosc: bm3-stepA*.sh kopiuja bm3c-entry.ts / bm3b-entry.ts na bm3-entry.ts w katalogu pomiary/ (nadpisanie zacommitowanego pliku), wiec zacommitowany bm3-entry.ts zalezy od ostatniego kroku. Dowody nie sa przez to bledne, ale odtworzenie kroku wymaga swiadomosci kolejnosci.
5. Wniosek o wynikach ("gracz wygrywa 0 z 12", "po poprawce 3/1/2") opiera sie na 6 ziarnach i jednej mutacji w kopii; raport slusznie zaznacza, ze to nie poprawka — nie weryfikowano wlasnymi przebiegami poza ziarnem 1 (A3). NIE ZMIERZONO przeze mnie dla pozostalych ziaren/skladu mieszanego/AUTO/B5-pary.
RUNDY: ocena Evaluator dla r3
NASTEPNY KROK: Obrona -> Final Control; po FC temat naprawczy bledu (z potwierdzeniem w prawdziwym UI/z grupa autoPlay).
DEPLOY/PUSH: NIE WYKONANO
