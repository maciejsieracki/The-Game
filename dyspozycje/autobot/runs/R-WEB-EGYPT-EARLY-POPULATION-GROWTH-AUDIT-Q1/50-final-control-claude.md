# R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1 — Final Control (Claude)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; bez zmian w gra/src i gra/data)
TEMAT: R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1
GOAL: niezalezny werdykt dla kandydata a412e0485b221f72efba463d9ab4fce3b636cd56 (baza 108246343613a9e4519b89226d21f4dd3304b286).
ZMIANY/COMMIT: kandydat a412e0485; `git merge-base --is-ancestor 10824634 a412e0485` = TAK; 18 plikow, +994 linii, wylacznie gra/tools/egypt-growth-audit-{patch,run,compare}.cjs i runs/R-WEB-EGYPT-.../**; zero plikow poza allowlista; zero zmian w gra/src i gra/data; `git diff --check` czysty.

## Bramki (wlasne, gra/, worktree na a412e0485, npm ci --ignore-scripts)
- npx tsc --noEmit: 0 bledow (puste wyjscie).
- logic-test 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6 pass/0 fail. Zgodne z punktami odniesienia.
- Testy tematu: brak (brak zmian w kodzie gry; pomiar harnessem).

## Ocena zarzutow 1-5 i odpowiedzi obrony
1. Miasta-panstwa: ZASADNY, obrona przyjela. Weryfikacja JSON: seed 4242 T30 (baza) miasta 9/10/11 to Teby/Heliopolis/Abydos (egipt) vs Sparta/Korynt/Teby (grecy) - nazwy rozne, wiec ownerId nie oznacza tej samej cywilizacji (ograniczenie obrony potwierdzone). Przy max seed 4242 identycznie (suma 16 vs 16), seed 1337 kierunek zalezny od seeda. Przyczyna nierozstrzygnieta - uczciwie zadeklarowana. ODDAL jako uwaga (osobny temat).
2. Brak kolumn: ZASADNY; obrona deklaruje NIE ZMIERZONO (Spichlerz, Szczescie, Porzadek, tabela 45/45) z dowodem przeszukania kluczy. Akceptowalne (deklaracja zamiast ciszy).
3. Falszywa blokada max: ZASADNY, NAPRAWIONY. JSON max/*.json zapisuja settings: koszt wysoki, barbarzyncy trudny, kultura+religia trudny (gracz i AI), civTypes 14, trudnosc hard, racja 6, praca 100%, tempo wysoki. Rivers 9 i dyplomacja Trudna: NIE ZMIERZONO (brak parametru) - zadeklarowane.
4. Niescislosci: NAPRAWIONE. Racja 6->2.5 juz w T2 potwierdzona w compare-output; sekcja WIEK usunieta; tabela tura po turze; czynnik 1,5 = population-growth-tempo.ts `wysoki: 1.5` (sprawdzone). Drobna niescislosc obrony: "6->2 w T2" dotyczy bazy, przy max 6->2.5; "racja 0 od T17 w obu wariantach" dotyczy seeda 4242 (1337 egipt: 0.5). Nieistotne dla wniosku.
5. Kultura: NAPRAWIONE; ustawienia kultury zapisane w JSON max, symetria gracza (kultura 0) odnotowana.

## Zakres pomiaru
Max: 3 przebiegi do T20, 1 do T14 (egipt 4242: blokada skarbca T19, podatek 90%, T20 nadal; grecy 1337 T14: zdarzenie WYKONAJ). 30 tur przy max nieosiagalne harnessem - zadeklarowane jako blokada. Baza (koszt niski) 30 tur, seedy 4242 i 1337.
Wniosek obrony zgodny z danymi: dla miasta gracza Egipt ma +1,5 p.p. (1 p.p. x tempo 1,5), rozjazdu 10 vs 1-3 nie odtworzono; miasta-panstwa - asymetria w bazie, przyczyna nieznana.

## UWAGI-DLA-ORKIESTRATORA
- Osobny temat: przypisanie cywilizacji miast-panstw zalezy od cywilizacji gracza (zrodlo asymetrii pop 22 vs 16 w bazie).
- Harness: hak __cityStateStartUnitsTestDebug.startNewGame ma sztywne opcje; brak obslugi zdarzenia WYKONAJ.
- Decyzja balansowa (ABC wg zasad, nie inzynierska): blokada skarbca T19-T20 przy max koszcie jednostek tylko w wariancie Egipt/4242; glod gracza od T17.

BLOKADY: brak blokujacych werdykt; luki pomiarowe zadeklarowane (NIE ZMIERZONO: Spichlerz, Szczescie, Porzadek, 45/45, rivers 9, dyplomacja Trudna; NIE ROZSTRZYGNIETE: przyczyna asymetrii miast-panstw).
RUNDY: 1/5 (FC po obronie). Decyzja wlasciciela: nie wymagana.
NASTEPNY KROK: integracja orkiestratora (tylko dokumentacja/dowody, bez gra/src; deploy nie dotyczy), rejestr, push, sprzatanie dysku, start kolejnego tematu.
DEPLOY/PUSH: NIE WYKONANO
