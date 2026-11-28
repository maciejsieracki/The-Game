STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-MATRIX-Q1 (Evaluator, runda 3/5)
GOAL: niezależna ocena kandydata d14cfce23 (baza 286d594d3); zarzuty ponumerowane, bez werdyktu końcowego.
ZMIERZONE przeze mnie (gra/): tsc 0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; ai-unit-replace-same-rules 45/0; combat 6/6; ai-test 297/0; early-grace-15 33/0; society-breakdown 56/0; ai-city-order-need-wiring 267/0; save-load-ai-cs-absorption 12/0; save-load-podzial-pracy-representation 5/0.
MUTACJA WŁASNA: wycięcie `aiCsWasalSince.set(k, t)` w odtworzeniu (main.ts) -> test absorpcji 11/1 FAIL (T2 restore aiCsWasalSince). Plik przywrócony.
ALLOWLISTA: diff 286d..d14c dotyka wyłącznie gra/src/main.ts (+22, zapis/czyszczenie/odtworzenie 3 map; deklaracje map istnieją, tsc 0), gra/tools/save-load-*, dyspozycje/analizy/ZAPIS-WCZYTANIE-MACIERZ*, runs/<ID>/**. Brak zmian gra/data, cities.ts, WERSJE.md. Brak osłabionych testów.
ZARZUTY:
1. Binarne kryterium A==A' >=10 tur x 2 ziarna niespełnione: max/4242 9 tur, max/7 tylko 6 tur (r3b-AA-porownanie.txt); raport sam to przyznaje.
2. Klik UI >=6 tur niespełniony: 5/5 (4242) i 3/3 (seed 7); hipoteza artefaktu Math.random dla "dirty3" nie rozstrzygnięta (krok 3 dispatchu).
3. Macierz: niezmierzone na maksimum aionly/{4242,7}/t10 i bunt/7/t10 (3-4 komórki); bunt/7 podstawiono t7 (poza macierzą). Komórki bunt/4242/t3,t10, bunt/7/t3, aionly t3 mierzone na buildzie PRZED poprawką main.ts i nie powtórzone po niej (brak dowodu braku regresji po zmianie formatu zapisu).
4. Test czerwony->zielony poprawki jest tylko tekstowy (regex po main.ts); dowód behawioralny to jednorazowe pliki JSON (bunt-7-t7 PRZED/PO), bez bramki w repo powtarzalnej bez przeglądarki; mutacja nie dotyka logiki.
5. Render: render-max-4242-t10-B ma verdict FAIL (artefakt effPP); liczba miast/jednostek w scenie 3D niezmierzona (tylko liczniki stanu) - wymóg kroku 5 spełniony częściowo; PNG pochodzi z komórki z verdictem FAIL.
6. Dokument ZAPIS-WCZYTANIE-MACIERZ: sekcje historyczne zawierają nieaktualne twierdzenia (np. "A==A' nie uruchomiono", "nierozstrzygnięta") obok 0A; oznaczone jako historyczne, ale linia 94 powiela przestarzały "stan wiążący" - ryzyko mylenia.
7. Normalizacja podzialPracy ('inert') jest domyślna w runnerze i ukrywa pole w porównaniu; uzasadnienie jest, lecz równoważność udowodniona tylko testem funkcji, nie 6 turami ekonomii miasta A vs B w komórce bunt/t10 r2 (nieodtworzonej).
UWAGI-DLA-ORKIESTRATORA: sama poprawka main.ts (aiCs*) wygląda poprawnie i minimalnie; zmiana formatu zapisu (opcjonalne pola meta) wsteczne zgodna.
RUNDY: 3/5
NASTĘPNY KROK: Obrona -> Final Control
DEPLOY/PUSH: NIE WYKONANO
