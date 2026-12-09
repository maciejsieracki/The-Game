# R-WEB-NEWGAME-HOTSEAT-SECOND-SEAT-LIVE-MEASURE-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES (pokrycie niepełne; patrz punkt 5 i tabela)
DOMAIN: GAME (pomiar na żywo; zero zmian w gra/)
TEMAT: R-WEB-NEWGAME-HOTSEAT-SECOND-SEAT-LIVE-MEASURE-Q1
GOAL: ustalić na żywo, czy hot-seat daje drugiemu graczowi własną cywilizację, stolicę, tury z przekazaniem fotela, własny widok i bezpieczny zapis/wczytanie.
KANDYDAT BAZOWY: 208e3dc387505ff1fc4bd6477eb29a2f3e23d030 (origin/main); czubek obrony: patrz pole sha w odpowiedzi.
Raport obrony zastępuje 10-operator-claude.md w punktach wskazanych niżej (tamten plik zostaje jako historia rundy 1).

## Odpowiedzi na zarzuty Evaluatora

### Zarzut 1 — wynik-przebieg3.json to nie dowód K-HS2: PRZYJMUJĘ
Sprawdzenie: `pomiary/wynik-przebieg3.json` (teraz `pomiary/wynik-przebieg2.json`) zawiera przebieg B (`log-przebieg2.txt`): K3 start (39,34)/(29,34), Z1 w turze 4 aktywny fotel 0 (granica rundy), T3.2 → tura 4, 12/12 OK, errs 0. Plik był nadpisywany przez każdy przebieg (`measure.cjs` zapisuje `OUT/wynik.json`); po przebiegu C nie powstał żaden JSON, bo przebieg C nie dobiegł do końca (brak linii końcowej `DONE {...}` w `log-przebieg3.txt`).
Korekta: plik przemianowany na `wynik-przebieg2.json` (git mv). Błędne było zdanie „przebieg C doszedł do T6 bez zmian”; przebieg C kończy się na T4.2 BLAD. Dowodem K-HS2 jest wyłącznie `log-przebieg3.txt`.

### Zarzut 2 — K-HS3 „nie odtworzona”: PRZYJMUJĘ
Dane z surowych logów:
- przebieg A (`log-przebieg1.txt`): blokada w T5.1 (pollReady:false po kliknięciu fotela 1, tura 5) i w T5.2 (bramka:false, klik zablokowany), T6.1/T6.2 też zablokowane; po Z1/Z2 (zapis i wczytanie na granicy tury 4).
- przebieg C (`log-przebieg3.txt`): po Z1/Z2 (zapis w turze 3, aktywny fotel 2) i T3.2 (tura 3, aktywny fotel 0), T4.1 → tura 4 ale pollReady:false; T4.2 BLAD: bramka:false, klik zablokowany, gate changed:true, canEnd:false.
- przebieg B (`log-przebieg2.txt`): bez blokady do T6 i dalej (T6.2 → tura 7), po Z1/Z2.
Wniosek: K-HS3 **odtworzona w 2 z 3 przebiegów** (A, C), obie po wczytaniu zapisu. Wszystkie trzy przebiegi miały wczytanie, więc z 3 przebiegów nie da się rozstrzygnąć związku z wczytaniem (2 z 3 z wczytaniem vs 0 z 0 bez wczytania; próba zbyt mała). Przyczyna nieustalona.
Zrzut blokady (przebieg C, pliki `pomiary/C-T4-fotel0-przed.png` i `pomiary/C-T4-fotel0-po.png`, przypisanie po znaczniku czasu 19:48 zgodnym z `log-przebieg3.txt`): po akcji fotela 0 w turze 4 widać otwarte okno zdarzenia „Twoja cywilizacja opanowuje obróbkę drewna” (karta technologii) i w panelu decyzji pozycję „Produkcja: Ateny — wybierz budynek” (WYMAGA DECYZJI). Hipoteza do sprawdzenia (NIE POTWIERDZONA): niezamknięte okno lub oczekująca decyzja blokuje bramkę końca tury. Dowód nie wskazuje przyczyny wprost; `gateSzczegoly` w C pokazuje `blokada:false` przed i po, więc samej bramki nie da się z tego wywnioskować.

### Zarzut 3 — współrzędne startu: ODRZUCAM część dotyczącą log3 (z dowodem), PRZYJMUJĘ część dotyczącą mieszania danych
Dowód: `log-przebieg3.txt`, linia K3: `"startHex":{"0":{"q":39,"r":34},"49":{"q":28,"r":41}}` — NIE (29,34). Linia K3 w `log-przebieg2.txt`: `"49":{"q":29,"r":34}`. Linia K3 w `log-przebieg1.txt`: `"0":{"q":122,"r":60},"49":{"q":129,"r":66}`.
Zatem trzy przebiegi pod tym samym ziarnem 4242 dały trzy różne pary startów: A (122,60)/(129,66); B (39,34)/(29,34); C (39,34)/(28,41). Raport rundy 1 podawał parę z A i przypisywał ją do wyniku JSON z B — to był błąd mieszania danych i został wykryty słusznie.
Korekta: w tabeli K3 poniżej każdy przebieg ma własne współrzędne. Przyczyna różnic między przebiegami przy tym samym ziarnie NIE ZBADANA (być może generator nie jest deterministyczny w tej ścieżce — tematy #312 WORKERDIFF i #308 NONDET dotyczą podobnej klasy problemu; nie rozstrzygam).

### Zarzut 4 — etykieta Z1 „zapis w środku tury (fotel 2, tura 3)”: PRZYJMUJĘ
Dowód: `log-przebieg1.txt` i `log-przebieg2.txt`, krok Z1: `turn:4, active:0` (granica rundy, po zakończeniu fotela 2). Tylko `log-przebieg3.txt`: `turn:3, active:49` (w środku rundy, po zakończeniu fotela 1). Etykieta w skrypcie była stałym tekstem i była błędna dla A i B. Korekta: w tej obronie etykieta opisuje stan faktyczny, nie tekst skryptu. Skrypt `measure.cjs` nie został zmieniony (zostaje jako dowód tego, co uruchomiono).

### Zarzut 5 — niezmierzone elementy zadania: PRZYJMUJĘ (uczciwy status)
Nie zmierzono w tej rundzie: mgła i dane per fotel (punkt 2 dispatchu), zapis i wczytanie przez UI menu zamiast haka (punkt 3), panel miasta rywala `configureCityPanel` z `humanOwnerIds` (punkt 5), poziom maksymalny (zasada testowania — hot-seat nie ma suwaka; użyto domyślnych ustawień kreatora, co zapisano w tabeli). Zasłonę przekazania zmierzono wyłącznie przez brak overlaya `.hot-seat-handoff-overlay`. Status zostaje PASS-WITH-NOTES, ale cel tematu NIE jest w pełni spełniony; orkiestrator decyduje, czy temat domknąć, czy zlecić rundę pokrycia punktów 2, 3, 5.

### Zarzut 6 — brak zrzutów kroków i blokady: PRZYJMUJĘ z częściowym uzupełnieniem
Stan `/tmp/hs-q1/out/` (katalog skryptu, nie repo): 24 PNG z trzech przebiegów nadpisywanych nawzajem; po znacznikach czasu część plików należy do A (19:29), część do B (19:30–19:32), para T4-fotel0 do C (19:48). Przypisanie innych plików do przebiegów byłoby zgadywaniem, więc do repo dodano tylko parę przypisaną C (`pomiary/C-T4-fotel0-przed.png`, `pomiary/C-T4-fotel0-po.png`). Pozostałe zrzuty NIE są w repo i nie są przypisane do konkretnego przebiegu. Zrzutu K-HS3 z przebiegu A nie ma.

## Tabela ustaleń (korekta tabeli rundy 1)

| Krok | Przebieg A (log1) | Przebieg B (log2, wynik-przebieg2.json) | Przebieg C (log3) |
|---|---|---|---|
| K3 start (fotel 0 / fotel 2) | (122,60) / (129,66) | (39,34) / (29,34) | (39,34) / (28,41) |
| K1–K4 kreator, stolice | OK | OK | OK |
| T1–T3 przejścia 12 | OK | OK | OK (T1–T3.1) |
| Z1 zapis | granica tury 4, aktywny fotel 0 | granica tury 4, aktywny fotel 0 | środek tury 3, aktywny fotel 2 |
| Z2 wczytanie | OK | OK | OK (tura 3, fotel 2 zachowane) |
| Po wczytaniu | T4 OK, T5.1 BLAD (pollReady false), T5.2 BLAD (bramka false), T6 zablokowane | T4–T6 OK, T7 dalej | T3.2 OK, ale fotel 0 ponownie w turze 3 (K-HS2); T4.1 BLAD, T4.2 BLAD (bramka false, klik zablokowany) |
| Konsola: errs | 0 / 0 (linia DONE jest) | 0 / 0 (linia DONE jest) | brak linii DONE (przebieg przerwany na T4.2) |
| Zasłona przekazania | brak overlaya (12/12 przejść) | brak overlaya | brak overlaya |

Ustalenia (zastępują tabelę rundy 1):

| Obszar | Status | Uwaga |
|---|---|---|
| Ustawienie hot-seat w kreatorze | OK | przełącznik i ekran fotela 2 działają (przebiegi A–C) |
| Własna cywilizacja i stolica fotela 2 | OK | `civIdByOwner` grecy/rzymianie, różne startHex (per przebieg, patrz tabela) |
| Przekazanie tury między fotelami | OK | przebieg B: 12/12 przejść zgodnych; przebieg A do T4; przebieg C do T3.2 |
| Zasłona przekazania | BŁĄD (K-HS1) | nie wywoływana w produkcji; overlay nie pojawił się w żadnym przejściu |
| Zapis/wczytanie na granicy rundy | OK | przebiegi A i B (tura 4, fotel 0) |
| Zapis/wczytanie między fotelami | BŁĄD (K-HS2) | przebieg C: fotel 0 ponownie w turze 3; dowód tylko `log-przebieg3.txt` |
| Blokada końca tury po wczytaniu | BŁĄD, odtworzona 2/3 (K-HS3) | A (po T4, tura 5), C (tura 4); przyczyna nieustalona; zrzut C z oknem zdarzenia i decyzją |
| Błędy konsoli / wyjątki strony | OK | 0 / 0 w A i B; C bez linii końcowej |
| Panel miasta i dane per fotel (zasoby, HUD) | NIE ZMIERZONO | tylko zrzut HUD fotela 2 (T3-fotel49-przed.png) |
| Mgła wojny per fotel | NIE ZMIERZONO | |
| `configureCityPanel` z `humanOwnerIds` (punkt 5) | NIE ZMIERZONO | |
| Zapis/wczytanie przez UI menu (punkt 3) | NIE ZMIERZONO | zapis i wczytanie szły przez hak `__truceTestDebug` |
| Poziom maksymalny (zasada testowania) | NIE ZMIERZONO | hot-seat nie ma suwaka; domyślne ustawienia kreatora |

## Kandydaci błędów gry (bez zmian kodu)

- K-HS1 (wysoki): zasłona przekazania fotela nie pojawia się w produkcji. Pomiar: 0 z 12 przejść w przebiegu B, 0 w A i C do miejsca przerwania. Dowód kodu z rundy 1 (`showHotSeatHandoff` wołane tylko z haka, `gra/src/main.ts:34531–34532`) — nieponownie sprawdzone w tej obronie; traktować jako zgłoszone, nie zweryfikowane.
- K-HS2 (wysoki): zapis między fotelami i wczytanie powoduje drugi przebieg fotela 0 w tej samej turze (przebieg C). Dowód: `log-przebieg3.txt`, T3.2 → `turn:3, active:0`. Mechanizm z rundy 1 (`prepareSessionForLoad` czyści `seatsFinishedThisRound`, `save.ts` tego zbioru nie zapisuje) — niezweryfikowany w tej obronie.
- K-HS3 (wysoki, odtworzony 2/3): blokada końca tury po wczytaniu. Przyczyna nieustalona; kandydat hipotetyczny: oczekująca decyzja lub okno zdarzenia (zrzut C), do sprawdzenia w osobnym temacie.

## Blokady i zakazy

- Zero zmian w `gra/`. Kod gry nie był modyfikowany w tej rundzie.
- Zmiany w repo: `pomiary/wynik-przebieg3.json` przemianowany na `pomiary/wynik-przebieg2.json`; dodane `pomiary/C-T4-fotel0-przed.png` i `pomiary/C-T4-fotel0-po.png`; ten plik `30-obrona-claude.md`.
- Build poza repo (`/tmp/hs-q1/build`), nie w repo; `npm run build/dev` nie uruchamiano.

RUNDY: 2/5 (runda 1: 10-operator-claude.md; ostatni werdykt Evaluatora: FAIL z sześcioma zarzutami)
NASTĘPNY KROK: (1) decyzja orkiestratora: domknąć temat ze statusem PASS-WITH-NOTES (pokrycie punktów 2, 3, 5 jako osobny temat) czy zlecić rundę 3; (2) temat diagnostyczny K-HS3 (zrzut z pełnym stanem `endTurnBlockers` i listą otwartych okien/decyzji w chwili blokady); (3) K-HS1 i K-HS2 jako kandydaci błędu gry — pytania ABC wg zasad (K-HS1 dotyczy prywatności widoku, wymaga decyzji właściciela).
UWAGI-DLA-ORKIESTRATORA: różne pary startów przy tym samym ziarnie 4242 w trzech przebiegach (A, B, C) — osobny kandydat do sprawdzenia determinizmu generatora (powiązać z #312 WORKERDIFF / #308 NONDET); nie rozstrzygnięte tutaj.
DEPLOY/PUSH: NIE WYKONANO
