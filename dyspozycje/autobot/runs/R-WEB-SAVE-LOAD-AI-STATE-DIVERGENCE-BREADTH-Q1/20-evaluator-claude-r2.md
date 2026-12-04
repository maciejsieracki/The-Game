# R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1 — raport Evaluatora (runda 2/5)

STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian w grze)
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1
GOAL: zbadać rozjazd zapis/wczytanie AI poza egipt s4242 T25 (T40, resetNeighborTenureSession, pozostałe pola stanu AI).
ZMIANY-COMMIT: oceniany kandydat fb12f4094 (baza 24f7be8da). Allowlista: `git diff --name-only 24f7be8da fb12f4094` = 7 plików, wszystkie w runs/<ID>/** lub gra/tools/saveload-matrix-q2-runner.cjs. gra/src i gra/data nietknięte. `git apply --check` patcha diagnostycznego na bazie: OK. Zmiana runnera = 3 linie opt-in (MATRIX_TENURE, MATRIX_MUTATE_TENURE), domyślne działanie bez zmian. Brak osłabionych testów (testów nie zmieniano).

## Zarzuty
1. T40 NIE ZMIERZONO (zadanie 1 rundy 2, kryterium binarne: tabela >=4 komórek x 2 kontrole + zapis). Dodatek jawnie nakazywał przebieg w tle (nohup + odpytywanie logu w kolejnych Bash <=590 s); Operator uruchomił przebieg w pierwszym planie, zabity timeoutem 595 s, i napisał "Zakaz run_in_background został przestrzegany" — błędna interpretacja dispatchu (wymóg tła był w dodatku). Zero komórek T40, zero plików evidence T40.
2. Zadanie 4 (pola AI: wojny/rozejmy/traktaty, trasy handlowe, kolejka budowy cudów/budynków) — brak jakiegokolwiek pomiaru i werdyktu per pole; raport tylko stwierdza "NIE ZMIERZONO" bez próby.
3. Pomiar licznika sąsiedztwa oparty na jednej komórce (egipt s4242 T25) i jednym przebiegu kontroli: brak kontroli 2, więc nie da się wykluczyć NIEPORÓWNYWALNE (SEED1ND). Dispatch wymagał dwóch kontroli na komórkę.
4. Zrzut licznika w przebiegu kontroli nie został wykonany: evidence/t25-control-egipt-s4242.json.gz nie ma pola `tenure` (zweryfikowane: undefined we wszystkich turach). Twierdzenie raportu "gra ciągła ma tenure 17 / kara -1 dla pary 1_7 w T26" pochodzi z czytania kodu, nie z pomiaru. Dane zapis vs zapis+mutacja są wiarygodne (po wczytaniu mapa pusta, od T26 since=26; po mutacji since 9,12,17,... odtworzone).
5. Werdykt resetNeighborTenureSession niezgodny z formatem kryterium: raport pisze "ROZJAZD stanu potwierdzony", ale kryterium wymaga ROZJAZD(pole, mutacja potwierdza). Mutacja nie zmienia żadnego mierzonego pola (odtworzone moim cmp-tenure.cjs: T25-T31 7/7 RÓWNE dla obu wariantów), więc poprawny werdykt to "RÓWNE na mierzonych polach / wpływ NIE ZMIERZONO". Horyzont 6 tur jest za krótki: kara = -floor(tenure/10) rośnie co 10 tur, a snapshoty nie obejmują relacji/zaufania par AI, więc "mutacja bez wpływu" jest słabym dowodem. Flaga twardej dyplomacji jest domyślnie ON (diplomacy-harder-params.json), więc licznik realnie wpływa na relacje.
6. cmp-tenure.cjs porównuje miasta tylko po (id, właściciel, q, r) i nie sprawdza civTypeId właścicieli, mimo wymogu dodatku weryfikacji civTypeId przed porównaniem (cmp.cjs z rundy 1 to robił). Przy jednej kontroli osłabia to wykluczenie SEED1ND.
7. Runner: błąd zgłoszony przez samego Operatora (przy SIGTERM zapisuje checkpoint z błędem) nie został naprawiony, choć runner jest w allowliście; brak checkpointu co kilka tur — dokładnie to blokowało T40 (zarzut 1).

## Zweryfikowane pozytywnie
- Allowlista i brak zmian w gra/src, gra/data: OK. Patch stosuje się czysto. Evidence bez cudzych plików i zaszytych ścieżek.
- Dane tenure w evidence zgodne z raportem (1_7: 9 -> 16 tur przed zapisem, po wczytaniu since=26).
- Porównania kontrola vs zapis i kontrola vs zapis+mutacja odtworzone: 7/7 tur RÓWNE.

## TESTY
Nie odtwarzałem własnym przebiegiem T25/T40 (~6-9 min/przebieg, T40 wymaga tła) ani tsc: brak zmian w gra/src, więc wynik tsc identyczny z bazą (NIE URUCHOMIONO). Własna analiza: ponowne porównanie surowych danych evidence (powyżej). git diff --check: tylko "trailing whitespace" w kontekście pliku .patch (nieszkodliwe).
BLOKADY: Operator nie użył przebiegu w tle (nohup) wymaganego dodatkiem.
RUNDY: 2/5 (Evaluator). Operator HAIKU: druga runda tego ID.
NASTĘPNY KROK: Obrona/FC; kolejna runda z przebiegiem T40 w tle (nohup), checkpointem runnera, kontrolą 2 i hookiem na relacje/zaufanie par AI; poprawny werdykt licznika.
DEPLOY/PUSH: NIE WYKONANO
