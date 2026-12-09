STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-HOTSEAT-LOAD-MIDROUND-SEATS-FINISHED-RESET-FIX-Q1
GOAL: zapis -> wczytanie w polowie rundy hot-seat odtwarza kolejke foteli (kto juz skonczyl ture w tej rundzie i kto jest aktywny); fotel, ktory skonczyl ture, nie gra jej drugi raz.
ZMIANY/COMMIT: baza 8aca5f134 (origin/main). Allowlista: gra/src/main.ts, gra/src/game/save.ts, gra/src/game/human-owners.ts (dodana pomocnicza funkcja walidacji, zamiast duplikowac logike w main.ts), gra/tools/hotseat-save-midround-seats-test.cjs (nowy), dyspozycje/autobot/runs/R-WEB-HOTSEAT-LOAD-MIDROUND-SEATS-FINISHED-RESET-FIX-Q1/10-operator-claude.md.
  Zmiany:
  - save.ts: opcjonalne pole `hotSeatFinishedOwnerIds?: number[]` w SaveGame + czytanie w deserializeGame (bez bumpu SAVE_VERSION).
  - human-owners.ts: `sanitizeFinishedHumanSeats(raw, humanOwnerIds)` - tylko id z humanOwnerIds, bez duplikatow, nie-liczby ignorowane; brak/nie-tablica = [].
  - main.ts buildSaveGameSnapshot: pole dopisywane TYLKO gdy seatsFinishedThisRound niepusty (granica rundy / single-player = bez zmiany zapisu).
  - main.ts restoreGameFromSave: po przypisaniu humanSeats z zapisu odtwarza seatsFinishedThisRound (clear + walidacja). Dziala PO prepareSessionForLoad (ktore czysci zbior w resetEndTurnBlockers), wiec reset nie kasuje odtworzonego zbioru.
  - main.ts komentarz przy resetEndTurnBlockers zaktualizowany do nowego stanu.
  Wersja zapisu bez zmiany (SAVE_VERSION nie tknieta).
  Commit: 08c13d7a0 (kod + test + raport; branch detached 8aca5f134 -> 08c13d7a0). Podpis commitu: standardowy, bez obejsc.
TESTY:
  - Nowa bramka: node tools/hotseat-save-midround-seats-test.cjs -> 21 pass, 0 fail (esbuild: human-owners.ts + save.ts round-trip; kontrakt zrodlowy main.ts).
    (a) zapis w polowie rundy -> wczytanie: zbior [0], aktywny 1 nie w zbiorze, kolejka poprawna. (b) granica rundy: pusty. (c) stary zapis bez pola: undefined -> [], bez wyjatku. (d) id spoza foteli odrzucone, duplikaty usuniete. (e) kontrakt zrodlowy.
  - Mutacje (test musi byc czerwony):
    M1 usuniete przywracanie w restoreGameFromSave -> 2 FAIL (19 pass / 2 fail).
    M2 usuniety zapis w buildSaveGameSnapshot -> 1 FAIL (20 pass / 1 fail).
    Po przywroceniu pliku main.ts: 21 pass / 0 fail.
  - Regresje (zielone): hotseat-etap1-ownerid-test 14/0; hotseat-human-owners-test 29/0; hotseat-etap7-saveload-test 59/0; hotseat-drugi-fotel-tura-test PASS; logic-test LOGIC OK 213/213; tech-tree-test 20/0; research-test ALL GREEN; unit-replace-test 21/21; combat-test "All sanity checks passed."; ambush-save-roundtrip-test 7 OK / 0 FAIL.
  - tsc --noEmit: 1 blad TS2488 w src/ui/eventViewport.ts:38 - plik nie zmieniany w tym temacie, blad poza zakresem (przedistniejacy). Zadnego bledu w save.ts, human-owners.ts, main.ts.
  - git diff --check: czysto.
  - NIE ZMIERZONO: pomiar headless Chromium (hot-seat zapis po turze fotela 1, wczytanie, aktywny fotel, brak powtorzonej tury) - nie wykonano w tej rundzie (czas/zakres); bramka jest kontraktowo-wykonawcza, nie live.
BLOKADY: brak blokad technicznych. Pomiar live (Chromium) NIE ZMIERZONO.
RUNDY: 1/5
NASTEPNY KROK: FC (Final Control) na commicie operatora; pomiar live hot-seat w Chromium jesli wymagany przez FC.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- K-HS3 (diagnoza blokady konca tury po wczytaniu): NIE badano. Zwiazek mozliwy: w starym kodzie po wczytaniu zbior byl pusty przy aktywnym fotelu 2, wiec `advanceSeat` z fotela 2 zamykal runde bez ustawienia fotela 1 jako skonczonego - przy poprawce zbior niesie {0}. Czy K-HS3 znika - do weryfikacji na zywo.
- K-HS1 (zaslona przekazania) - poza zakresem, nie ruszane.
- Konflikt ALLY1A (wf_68b54ef1-e80) dotyka main.ts i save.ts: moje zmiany sa w innych blokach (buildSaveGameSnapshot obok activeHumanOwnerId, restoreGameFromSave obok humanSeats, import z human-owners, komentarz przy resetEndTurnBlockers). Integracja orkiestratora scali.
- Dla "maksymalnego poziomu" testow: bramka nie zalezy od poziomu trudnosci/suwakow (test czysto strukturalny).
