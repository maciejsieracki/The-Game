# R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1 — Evaluator (Claude), runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; bez zmian w gra/src i gra/data)
TEMAT: R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1
GOAL: porownac Egipt z graczem Grekami przy symetrycznych ustawieniach w zywej grze; rozstrzygnac, czy przewaga wzrostu Egiptu wykracza poza +1 p.p. i skad obserwacja „~10 mieszkancow”.
ZMIANY/COMMIT: oceniany kandydat 8e447ab5acef6a028a5a161324263e30358649ff (baza 108246343613a9e4519b89226d21f4dd3304b286). Evaluator dopisuje wylacznie ten raport.

## Sprawdzenia niezalezne

1. Allowlista: `git diff --name-only baza..kandydat` = 10-operator-claude.md, 6 plikow evidence/, 3 pliki gra/tools/egypt-growth-audit-{compare,patch,run}.cjs. Zero zmian w gra/src, gra/data, package*.json, WERSJE.md. SPELNIONA.
2. Bramki (gra/, `npm ci --ignore-scripts`, kandydat detached; src identyczne z baza): tsc --noEmit exit 0; logic 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6 (wszystkie exit 0). Testow tematu brak (temat pomiarowy).
3. Odtworzenie pomiaru: wlasna kopia (egypt-growth-audit-patch.cjs) w /tmp, build vite poza repo (16,7 s), Chromium headless, egipt/4242 i grecy/4242, 30 tur, bez bledow strony. Miasto gracza: 0 z 30 tur roznych od evidence w (populacja, wzrostProcent, poziomRacji, wzrostUlamkowy); populacje wszystkich 34 miast na T30 identyczne. Pomiar DETERMINISTYCZNY i wiarygodny. Seed 1337 nie powtarzany (taki sam mechanizm).
4. Mutacja dowodowa (wlasna): to raport pomiarowy bez testu asercyjnego, wiec mutacja dotyczy hooka -- sprawdzono, ze zmiana civId miedzy wariantami zmienia wynik (wzr +1,5 w T1; zmiana nazw miast), czyli zmienna realnie dziala; pelna mutacja logiki gry poza zakresem (zakaz zmian gra/src).
5. Liczby z raportu zgodne z JSON: tabele T1/5/10/15/20/25/30 (wzrost %, pop, racja) zgodne co do wartosci. Rozklad roznicy wzrostu Egipt-Grecy, tura po turze (seed 4242): +1,5 (T1-10), 0/+1,5 (T11-21), 0 (T22-24), -3 (T25-26), -1,5 (T27-30); seed 1337: jak wyzej do T24, potem 0 (T25-26) i +1,5 (T27-30). Wniosek „okolo +1,5 p.p. = +1 p.p. zrodlowe x1,5 (tempo wysoki)” zgodny, ale raport nie wyjasnia czynnika 1,5.
6. Ustawienia poziomu maksymalnego: patrz zarzut 3.

## ZARZUTY (ponumerowane)

1. **Niewykorzystane dane obalaja wniosek „brak przewagi / wiek nieznany”.** Raport (sekcja Wyniki, ostatni punkt) pisze, ze porownanie miast AI tego samego wieku jest NIE ZMIERZONE, bo wiek nieznany. To nieprawda: w evidence/ dump T0 pokazuje 12 miast wszystkie pop=1 (rowny wiek od T1), a pola `ownerId`/`foundedBy` identyfikuja wlasciciela. Miasta „egipskie” (Teby, Heliopolis, Abydos) to NIE AI-cywilizacja, lecz miasta-panstwa o ownerId 9/10/11 (foundedBy 9/10/11). Dowod z JSON (T30, pop): wariant egipt/4242 miasta-panstwa 6/6/10, grecy/4242 5/5/6; egipt/1337 6/10/6, grecy/1337 5/5/5. Suma 22 vs 16 (4242) i 22 vs 15 (1337), czyli +38..47% w obu seedach przy rownym wieku. To jest odtwarzalny rozjazd i dokladnie ten kierunek, ktorego szukal dispatch („pierwszy odtwarzalny rozjazd”), a raport go nie wykazal i w „Odpowiedzi” pisze „NIE ODTWORZONO rozjazdu 10 vs 1-3”. Liczba lacznie z miastem gracza 5 vs 4 jest wlasciwym wynikiem dla gracza, ale niepelna odpowiedz dla zgloszenia. Uwaga: 3 vs 3 miasta, zmienne zakłócające (inna mapa pozycji?) NIE sa wykluczone -- w obu wariantach te same wspolrzedne startu, ale nazwy/cywilizacja CS rozne; przyczyna NIE ZBADANA.
2. **Pominiete wymagane kolumny bez deklaracji.** Dispatch wymagal porownania: premii cywilizacja-epoka (45/45 zrodlowe), Spichlerza, Szczescia, Porzadku. Raport w BLOKADACH wymienia tylko kulture/religie, rivers, civTypes, koszt jednostek, barbarzyncow, wiek AI. Spichlerz, Szczescie, Porzadek i zrodlowa tabela premii w ogole nie wystepuja w raporcie ani w compare-output.txt (dump nie ma tych pol) -- brak wpisu NIE ZMIERZONO. Naruszenie zasady uczciwego raportu (tam, gdzie nie zmierzono, wpisz NIE_ZMIERZONO).
3. **Fałszywa blokada maksymalnych ustawien.** Raport: „wymagaloby kolejnego haczyka”. W kodzie istnieje `__nnsMeasureDebug.startGame` (gra/src/main.ts ok. l. 35150) z parametrami `kosztJednostekPace` ('wysoki'), `kulturaReligiaLevel`/`kulturaReligiaLevelAI` ('trudny'), `difficulty` ('trudny'), `civTypes`, `mapSize`, `cityStates`. Czyli kosztJednostek=Wysoki i kultura=trudny byly osiagalne (wystarczyl ten sam wzorzec patcha co dla civId, ktory operator i tak stosuje); poziomy 'niski' i brak kultury sa jawnie nie-maksymalne. Dispatch zakazywal twierdzenia „nie da sie” bez realnej proby. Pomiar przy poziomach nie-maksymalnych jest zadeklarowany uczciwie, ale zasada testowania (maksimum) niespelniona bez uzasadnienia, ze hook jest niedostepny.
4. **Nieprecyzyjne stwierdzenia w raporcie.** (a) „Racja ograniczana do maxSafe od T10” -- JSON: racja spada z 6 do 2 juz w T2 i do 1,5 w T7 (wariant egipt/4242). (b) Sekcja „WIEK” w compare-output.txt jest bledna/niewiarygodna: etykieta „grecy:” pod wariantem gracza egipt, puste sekcje dla wariantu grecy, wiek liczony „od pierwszego widzenia” zamiast od T1 — nie wspiera zadnego wniosku, a raport cytuje ja jako powod braku porownania wiekowego. (c) compare-output.txt zawiera tylko co 5. ture; pelne „tura po turze” jest wylacznie w surowym JSON (kryterium binarne spelnione danymi, nie tabela w raporcie).
5. **Wniosek o kulturze/religii nierozstrzygniety, ale nie wykorzystano pola `kultura` w dumpie.** Dump zawiera `kultura` (0 dla miasta gracza w obu wariantach) -- raport mowi, ze pola kultury brak. Pole to jest punktami kultury miasta, nie ustawieniem poziomu, wiec zarzut dotyczy tylko brakujacego zapisania ustawien kultury obu stron (dispatch: „zapisz ustawienia”); w pomiarze brak odnotowania, ze kultura gracza=0 w obu wariantach (symetria potwierdzona danymi, a nie tylko założeniem).

Zarzuty 1 i 2 sa istotne merytorycznie (konkluzja raportu jest niepelna); 3-5 to uzupelnienia. Zadne nie podwaza wiarygodnosci samego pomiaru gracza (odtworzony 1:1).

## BLOKADY
Brak blokad technicznych. Bramki, build i Chromium dzialaly; podpis commitow dostepny.

## RUNDY
Evaluator 1/5. Werdykt koncowy nalezy do Final Control.

## NASTEPNY KROK
Obrona Operatora (Haiku) na zarzuty 1-5: dopisac analize miast-panstw (T0-T30, pop/wzrost/racja/foundedBy, 4 przebiegi, z JSON), uczciwe NIE_ZMIERZONO dla Spichlerza/Szczescia/Porzadku/premii, poprawic stwierdzenia z zarzutu 4; ewentualnie osobny temat z haczykiem `__nnsMeasureDebug`-podobnym dla civId i maks. ustawien.

## UWAGI-DLA-ORKIESTRATORA
- Odtwarzalny rozjazd miast-panstw egipskich (suma pop 22 vs 15-16 na T30 przy rownym wieku) wymaga osobnego pomiaru (wiecej seedow, ustalenie czy CS dziedziczy bonus cywilizacji gracza; dla AI-cywilizacji Egiptu brak pomiaru, bo gracz w obu wariantach jest Egiptem/Grekami, a AI cywilizacje to Grecja/Rzym/Chiny).
- Miasto gracza wzrasta slabo niezaleznie od cywilizacji (pop 4-5 na T30 vs AI 9-13) -- zgodne z wczesniejszym audytem przewagi AI.

DEPLOY/PUSH: NIE WYKONANO
