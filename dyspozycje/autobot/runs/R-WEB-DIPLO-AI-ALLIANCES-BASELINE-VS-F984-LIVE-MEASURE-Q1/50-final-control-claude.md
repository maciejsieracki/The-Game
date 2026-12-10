# R-WEB-DIPLO-AI-ALLIANCES-BASELINE-VS-F984-LIVE-MEASURE-Q1 — Final Control (Claude)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na zywo, zero zmian w gra/)
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-BASELINE-VS-F984-LIVE-MEASURE-Q1
GOAL: pomiar sojuszy i wojen AI-AI, baza 208e3dc38 vs kandydat b2317acf5, maksimum ustawien, 4 ziarna x 60 tur.
ZMIANY/COMMIT: kandydat 9ea07fdc3ca01bd13cb608de1e57215502887669; baza b2317acf574aae5a71c0527bb59efd19083965ab jest przodkiem (merge-base --is-ancestor: TAK). git diff --name-only: 0 plikow poza dyspozycje/autobot/runs/R-WEB-DIPLO-AI-ALLIANCES-BASELINE-VS-F984-LIVE-MEASURE-Q1/** (65 plikow, same dane/pomiary/raporty). gra/ bez zmian.
TESTY:
- Weryfikacja read-back we wszystkich 9 analiza.json (8 partii + determinizm): diplomacyWarLevel=trudna, kosztJednostekPace=wysoki, difficulty=hard, civTypes=8 (7 AI), 59 probek T2-T60, stop=null.
- Spojnosc raportu obrony z tabela wynikow i danymi: zgodna (sojusze AI-AI 0/8 partii; wojny AI-AI 3-6; blok max 1 cywilizacja = 13%, prog DECISION_REQUIRED nieprzekroczony).
- Wlasne bramki (tsc, 5 referencyjnych, testy tematu): NIE URUCHOMIONO - kandydat nie zmienia zadnego pliku poza dyspozycje/, wiec kod gry jest bit-w-bit kodem bazy b2317acf5; bramki nie maja czego weryfikowac.
- Pomiarow na zywo nie powtarzano (8 partii x ~7-10 min); dowod = surowe dane w repo.
OCENA ZARZUTOW EVALUATORA:
1 (poziom dyplomacji latwa) - NAPRAWIONY, read-back trudna 9/9.
2 (tempo kosztow) - NAPRAWIONY, read-back wysoki 9/9.
3 (liczba cywilizacji) - ODDAL (uwaga): 8 = max Standardowy/Braz wg e-start-params.json (deklaracja obrony, nie weryfikowana osobno); 15 cyw. nie zmierzono - osobny temat opcjonalny.
4 (wspolne wojny/wejscia sojusznikow) - ODDAL (uwaga): ograniczenie metody, jawnie NIE ZMIERZONO; wniosek ograniczony do "brak zawartych sojuszy AI-AI w 60 turach".
5 (stateHash rozny 59/59 przy identycznych zapisanych polach) - ODDAL (uwaga): wniosek "identyczne" dotyczy tylko zapisanych pol; determinizm tej samej wersji 0/59 roznic; przyczyna niezbadana.
6 (horyzont 60 tur) - ODDAL (uwaga): zero sojuszy do T60, pozniejsze nie mierzone.
7 (sprzatanie) - ODDAL: wykonane wg raportu obrony.
BLOKADY: brak.
RUNDY: FC 1/5.
UWAGI-DLA-ORKIESTRATORA: wniosek uprawniony: przy maksimum ustawien dla Standardowego FALA 984 nie zawarla zadnego sojuszu AI-AI do T60 i zapisane wyniki diplomacji = baza; wniosku "pakiet nie zmienil dyplomacji" nie wolno rozszerzac na wspolne wojny/wejscia sojusznikow ani T>60. Opcjonalne tematy: 15 cywilizacji, horyzont >60 tur, hooki zdarzen dyplomatycznych, badanie przyczyny roznicy stateHash.
NASTEPNY KROK: orkiestrator zamyka temat (PASS-WITH-NOTES); integracja tylko dokumentacyjna.
DEPLOY/PUSH: NIE WYKONANO
