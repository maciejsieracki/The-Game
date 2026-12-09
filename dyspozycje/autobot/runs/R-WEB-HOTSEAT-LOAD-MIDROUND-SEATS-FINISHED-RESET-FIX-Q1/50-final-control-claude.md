STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-HOTSEAT-LOAD-MIDROUND-SEATS-FINISHED-RESET-FIX-Q1
GOAL: zapis -> wczytanie w polowie rundy hot-seat odtwarza kolejke foteli; fotel, ktory skonczyl ture, nie gra drugi raz; aktywny fotel nie trafia do zbioru skonczonych.
ZMIANY/COMMIT: kandydat 2dc86648663b389939909720e0a996ef515e69e8; baza 8aca5f134625327e9c205b34b8a6cf70bb6f6466 jest przodkiem (merge-base --is-ancestor OK). diff --stat: 6 plikow, +286/-0: human-owners.ts (+25), save.ts (+10), main.ts (+20), hotseat-save-midround-seats-test.cjs (+178), 10-operator i 30-obrona. Zmiany kodu gry wylacznie addytywne, pole opcjonalne (zgodnosc wsteczna).
TESTY (wlasne, surowe wyjscie, z gra/, node_modules z npm ci --ignore-scripts):
- hotseat-save-midround-seats-test: 26 pass, 0 fail
- logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6
- tsc --noEmit (5.9.3): 1 blad, src/ui/eventViewport.ts(38,24) TS2488 (NodeListOf iterator); plik nie jest w diffie kandydata = przedistniejacy; brak bledow w human-owners/save/main.
- Mutacje wlasne (main.ts przywrocony, cmp OK): M-A usuniecie .add(oid) -> 25 pass/1 fail (wykryte); M-B Array.from(seatsFinishedThisRound)->[] -> 25/1 (wykryte); M-C usuniecie przekazania activeId do sanitize -> 25/1 (wykryte).
- hotseat-drugi-fotel-tura-test.cjs: przerwany limitem czasu (200 s i 500 s, bez wyniku) -> NIE ZMIERZONO (nie porownano z baza).
OCENA ZARZUTOW: 1 (test nie wykrywal martwego przywracania) - obrona naprawila; M-A potwierdza wykrycie; ODDALONY po poprawce. 2 (brak pomiaru live) - slusznie, NIE ZMIERZONO; dispatch zabrania buildu w gra/, main.ts nieuruchamialny w node; nota, nie FAIL (zmiana mala, addytywna, pokryta kontraktem zrodlowym i wykonawczym na sanitize/deserialize). 3 (activeId) - naprawiony w kandydacie, asercje + M-C. 4 (human-owners.ts poza dosl. allowlista) - nota; czysta funkcja pomocnicza +25 linii, rozsadna decyzja inzynierska do akceptacji orkiestratora.
BLOKADY: brak behawioralnego testu restoreGameFromSave i pomiaru live (Chromium) scenariusza zapis w polowie rundy -> wczytanie; drugi-fotel-tura-test nie dokonczyl sie w limicie.
RUNDY: FC runda 1/5
NASTEPNY KROK: orkiestrator: akceptacja human-owners.ts poza allowlista; integracja; zalecany pomiar live hot-seat (zapis po turze fotela 1 -> wczytanie -> brak powtorzonej tury) przed deployem; K-HS3 do osobnej diagnozy po naprawie.
UWAGI-DLA-ORKIESTRATORA: tsc ma przedistniejacy blad eventViewport.ts(38,24) (lib DOM.Iterable) - drobny osobny temat. Starsze zapisy bez pola laduja sie jak dotad (pusty zbior).
DEPLOY/PUSH: NIE WYKONANO
