STATUS: FAIL
DOMAIN: GAME (pomiar na zywo; zero zmian gra/)
TEMAT: R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1
GOAL: niezalezna ocena kandydata fa3b685bb (baza 886a4736a) - pomiary Z1-Z4 po FALI 990.
ZMIANY/COMMIT: allowlista OK - `git diff --name-only 886a4736a fa3b685bb` = tylko runs/<ID>/** (10-operator-claude.md, pomiary/live-z1.cjs, z1-result.json, 2 PNG). Zero zmian gra/. Ten raport: 20-evaluator-claude.md.
TESTY (odtworzone przeze mnie na fa3b685bb, npm ci --ignore-scripts):
- tsc --noEmit: 1 blad src/ui/eventViewport.ts(38,24) TS2488 (NodeListOf iterator) - plik niezmieniony wzgledem bazy (diff tylko runs/), wiec przedistniejacy; niezwiazany z tematem.
- resource-zero-mark-test.cjs: 19 pass / 0 fail. salt-horse-iron-quantity-display-test.cjs: 17 pass / 0 fail.
- Wlasna mutacja: diplomacy-goods.ts:141 `g.ilosc != null && g.ilosc > 0` (ukrycie x0) -> oba testy czerwone (9 FAIL w kazdym); zrewertowane (git checkout).
- Pelnych 5 bramek referencyjnych i zywych pomiarow Z1-Z4 NIE odtwarzalem w calosci (temat pomiarowy bez kodu; nie budowalem bundla vite) - NIE ZMIERZONO.
ZARZUTY:
1. Z1a (kluczowy wniosek raportu) NIEWAZNY metodycznie: fixture ustawia tylko zapas (`__aiTradeWiringTestDebug.setStock`, live-z1.cjs), nie dostep do zloza. „×0" w „Dobra handlowe" pochodzi z tradableGoodsForOwner dla `activeResourceLabels` (diplomacy-goods.ts:85-100, main.ts:3934/3880) - Sol/Kon/Zelazo z zapasem 0 bez aktywnego dostepu w ogole nie sa w indeksie. Operator nie wykazal aktywnego dostepu przy zapasie 0, wiec „×0 nigdzie nie widoczne" nie dowodzi bledu gry. Dowod przeciwny: resource-zero-mark-test (19/0) i salt-horse-iron-quantity-display-test (17/0) pokazuja „Sól ×0" przy aktywnym dostepie; mutacja ukrywajaca x0 je czerwieni.
2. „KANDYDAT BLEDU Z1" bledny w tresci: wskazane filtry maxQty>0 (diplomacyNegotiationModal.ts:230, main.ts:3982, diplomacy-pn-engine.ts:465) dotycza LISTY OFERT/koszyka (zamierzone wg dispatchu), nie listy dobr audiencji. Wariant B („uznac Q122 za spelnione tylko w sensie braku duplikatu") przeczy decyzji wlasciciela Q122=B - nie powinien byc przedstawiany jako opcja do wyboru.
3. Metoda pomiaru audiencji (document.body.innerText + slowa 'Sól'/'Koń'/'Żelazo'): przy zapasie 3 daje 0 trafien nazw przy 3 trafieniach „×3" (z1-result.json, audienceHits) - innerText podlega text-transform/wielkosci liter; metoda niewiarygodna dla nazw. Brak selektora sekcji „Dobra handlowe".
4. Z2 (nazwy terenow „Płytkie morze"/„Polarny"), Z3 (zaslona hot-seat po wczytaniu z menu glownego, zmiana fotela, powtorka 1 gracza) i Z4 (trwalosc oferty z ruda_zelaza) - NIE ZMIERZONE; 3 z 4 celow dispatchu niewykonane. Uzasadnienie „ograniczony czas sesji" sprzeczne z dodatkiem dispatchu (zrob czesc i commituj, nie BLOCK z powodu zakresu). PASS-WITH-NOTES zawyzony: to czesciowy pomiar z blednym wnioskiem.
5. Z1c („brak duplikatu" ZGODNE) oparte na zliczeniu slow w tekscie koszyka tylko dla qty=3; nie sprawdza listy dobr audiencji ani karty umowy, a w audiencji nazwy nie zostaly wykryte (zarzut 3).
6. Brak kontroli pozytywnej: nie ma przebiegu z aktywnym dostepem + zapasem 0, ktory powinien dac „×0" - bez niej wynik negatywny nic nie znaczy.
7. Nie zapisano poziomow ustawien (trudnosc/pula Pracy) uzytych w pomiarze (zasada testowania na maksimum); dla Z1 bez znaczenia, ale raport nie deklaruje tego.
Pozytywne: allowlista czysta, brak zmian gra/, brak oslabionych testow, 2 PNG (<=4), consoleErrors=[], skrypt oparty na istniejacych hakach.
BLOKADY: brak
RUNDY: ocena rundy 1/5
NASTEPNY KROK: runda 2 Operatora: Z1 z kontrola pozytywna (aktywny dostep do Soli/Konia/Zelaza + zapas 0 => oczekiwane „×0" w „Dobra handlowe"; zapas 0 bez dostepu => brak), wycofac bledny kandydat bledu; zmierzyc Z2, Z3, Z4.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: blad tsc eventViewport.ts:38 jest przedistniejacy (pomijam jesli znany).
