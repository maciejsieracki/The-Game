STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-COALITION-LOW-TRUST-NATURAL-Q1
GOAL: pomiar koalicji AI przeciw graczowi przy progu niskiego zaufania 10 (kandydat kodu ea93fe86d, poza repo), zaufanie naturalne, ziarna 4242 i 7, Trudny, dyplomacja "trudna"; kontrola pasywna s4242.

## WERYFIKACJA KANDYDATA 0d4489bec25c8fdf4ef47a340b08f7be0ba9f3dc
- Rodzic = 886a4736a7cce51e91c249dd8c9caac3a55d7114 = origin/main (potwierdzone git rev-parse). Zarzut 1 (c7b8a5555 cofajacy kod progu 10) zalatany.
- `git merge-base --is-ancestor ea93fe86d 0d4489bec` zwraca NIE. To jest zamierzone i poprawne: commit pomiaru NIE niesie kodu progu 10 (ea93fe86d to kod mierzony, poza repo, niezintegrowany). Commit nie jest kandydatem do integracji kodu.
- `git diff --stat 886a4736a..0d4489bec`: 22 pliki, +1385, 0 usuniec. `git diff --name-only` poza `dyspozycje/autobot/runs/R-WEB-MEASURE-COALITION-LOW-TRUST-NATURAL-Q1/` = pusto. Allowlista zachowana, zero zmian gra/.
- Bramki gra/ (tsc, 5 bramek referencyjnych, testy tematu): NIE URUCHOMIONE swiadomie, bo diff do main nie dotyka gra/ ani niczego kompilowanego (tylko dane/raporty/skrypt pomiarowy); wynik bramek byl by identyczny z main 886a4736a.
- Przeliczenie wlasne z `pomiar/dane/lider-*/coaldbg.jsonl` (kand[].zaufanie, wszystkie AI):
  - s7: t5-40 min 3 / med 15 / maks 20, maks AI<10 = 3; t41-70 min 0 / med 15 / maks 20, maks AI<10 = 3; przekroczen progu 10: 0.
  - s4242: t5-40 min 3 / med 15 / maks 20,81, maks AI<10 = 3; t41-70 min 0 / med 9 / maks 27,77, maks AI<10 = 4; przekroczen progu 10: 1 (AI 10: 20 -> 0 po wojnie, t41).
  Zgodne z poprawkami obrony (zarzut 3). Raport operatora 10-operator-claude.md zawiera starsze, bledne liczby (s7 t41-70 med ~9/maks ~18; s4242 maks ~19-23) - nadrzedne sa liczby z 30-obrona-claude.md i z tego raportu.

## OCENA ZARZUTOW I ODPOWIEDZI OBRONY
1. Baza commita: NAPRAWIONE (zweryfikowane).
2. Odtwarzalnosc: czesciowo. Sciezki skryptu sa wzgledne, skrypt konczy sie BLOKADA bez narzedzi. Narzedzia (run-coal.cjs, patch-diplo-hook.cjs, instrument-v2.patch), skrot bundla i odczyt progZaufaniaKoalicji NIE sa w repo - pomiar jest OBSERWACJA z danymi surowymi, NIE odtwarzalny z repo. Przyjete jako uwaga, nie FAIL (dispatch pozwala na komorke "obserwacja", brak narzedzi jest po stronie ALLY3MEAS-r3).
3. Liczby: NAPRAWIONE (przeliczone niezaleznie, zgodne).
4. Wypadniecie uczestnika 19 w t40 (s4242): przyczyna NIE ZMIERZONO; obserwacja: czlonkowie koalicji toczyli wojne miedzy soba (13<->19). Rozbieznosc coaldbg `wypowiedz` [13,4] vs coalstate [4] NIEROZSTRZYGNIETA. Przyjete jako uwaga.
5. Migotanie: wniosek "0 migotan, histereza niepotrzebna" WYCOFANY przez obrone; migotanie NIE ZMIERZONO (zaufanie trzech AI < 10 stale, nigdy nie zblizylo sie do progu od gory). Zaakceptowane.
6. Zaufanie ogranicza zawiazanie: obrona przyznala, ze tak (dokladnie 3 AI < 10, limit Brazu 3, uczestnicy = ten zbior); osiagalnosc 2/2 zalezy od startowego rozkladu (n=2). Pole nKandydatowB=0 przy kandydatB=true u 3 AI niespojne i niewyjasnione (dlug pomiaru).
7. Rozpad t43 to skutek sztucznego scenariusza z klonami (sila 13: 18 515 -> 1 930); brak wniosku o rzadkosci koalicji w zwyklej grze.
8. Kontrola pasywna niepelnie czysta (gateActiveTurns=1, bypassApplied=1 w t56); koszt jednostek "wysoki" NIE ZMIERZONO.

## WERDYKT
Dane surowe sa kompletne i sprawdzone (3 przebiegi: lider s4242 70 tur, lider s7 70 tur, pasywny s4242 60 tur). Zweryfikowane fakty: koalicja zawiazuje sie w t28 w obu ziarnach lidera, ostrzezenie t37, wojna t40/t41, rozpad t43 (powod suma_sil), kontrola pasywna 0 tur koalicji. Wnioski ograniczone: tylko 2 ziarna i scenariusz z klonami (sztuczny lider); migotanie, histereza, wariant z innym progiem, koszt "wysoki", przyczyna wypadniecia 19 i rozbieznosc wypowiedzi t40 NIE ZMIERZONO. Zadne z tego nie jest wnioskiem do decyzji o progu 10: pomiar mowi tylko, ze przy tym scenariuszu koalicja jest osiagalna. PASS-WITH-NOTES; zapis do integracji (tylko dokumentacja runs/) bezpieczny.

## UWAGI-DLA-ORKIESTRATORA
- Nie uzywac liczb z 10-operator-claude.md tam, gdzie obrona 30 je poprawila (tabela zaufania lider t41-70).
- Jesli ma byc odtwarzalnosc: dostarczyc run-coal.cjs, patch-diplo-hook.cjs, instrument-v2.patch do repo; bez nich nie ma ponownego przebiegu.
- Ewentualna histereza progu 10: brak danych o migotaniu; wymaga osobnego pomiaru (zaufanie w poblizu 10 od gory, wiecej ziaren).

## ZMIANY/COMMIT
Ten raport (50-final-control-claude.md); integration_sha = 0d4489bec25c8fdf4ef47a340b08f7be0ba9f3dc.
## TESTY
Wlasne: git rev-parse/diff --stat/--name-only, przeliczenie zaufania z coaldbg.jsonl (node). tsc/testy gra/ nie dotycza (zero zmian gra/).
## BLOKADY
brak (uwagi powyzej, nietechniczne)
## RUNDY
FC po rundzie 2/5
## NASTEPNY KROK
Integracja orkiestratora (tylko runs/<ID>/ z 0d4489bec) do main; decyzja o dodatkowych ziarnach/narzedziach.
## DEPLOY/PUSH
NIE WYKONANO
