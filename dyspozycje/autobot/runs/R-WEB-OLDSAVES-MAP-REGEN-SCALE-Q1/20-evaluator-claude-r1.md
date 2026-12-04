# R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1 — raport Evaluatora (runda 1/5)

STATUS: FAIL (kryterium binarne (b) niespełnione: brak eksperymentu na żywo i tabeli)
DOMAIN: GAME (pomiar)
TEMAT: R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1
GOAL: skutek poprawki generatora (SEED1ND r3) dla istniejących zapisów.
KANDYDAT: a00e6ef3020154ea973a9d3228d610c19f9ab209 (baza 86932f8fd7e1c6b3a2aff5e194562f3fb84f0d66)

## Sprawdzone
- Allowlista: `git diff --name-only 86932f8fd..a00e6ef30` = wyłącznie runs/R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1/10-operator-claude.md. Zero zmian gra/src i gra/data. OK.
- Brak zmian kodu, więc tsc/5 bramek referencyjnych/mutacja nie mają czego badać (kod = baza 86932f8fd); NIE URUCHAMIANO, bo diff nie dotyka kodu.
- (a) zweryfikowane w git: 8458ac743 (2026-08-10) dodaje opcjonalne `mapSnapshot` przy SAVE_VERSION=2 (git show 8458ac743:gra/src/game/save.ts l.63); 67f20587b podbija do 3; save.ts l.712-722 rzuca IncompatibleSaveFormatError dla wersja<3. Potwierdzone.
- (b)-analiza: load-map-source.ts::loadMapForSave potwierdza: snapshot poprawny kształtowo -> bez generatora; niepoprawny/brak -> genFn() z saved.seed; poprawny kształtowo a uszkodzony -> twardy błąd. main.ts:43267 `mapSnapshot: serializeMapForSave(map)` w buildSaveGameSnapshot. Potwierdzone.
- (c) potwierdzone w zakresie przeczytanego kodu (jeden pisarz, jeden deserializeGame).

## Zarzuty
1. Kryterium (b) z dispatchu (tabela eksperymentu: zapis bez mapSnapshot wczytany na kandydacie vs kontrola, liczby różnic heksów, stan miast/jednostek/budynków/rzek, komunikaty, zrzuty, surowe dane w evidence) NIE jest spełnione; raport sam przyznaje "NIE WYKONANO". Dowód: brak katalogu evidence i plików gra/tools/oldsaves-map-*.cjs w diffie. Uzasadnienie "wynik nie zmieniłby wniosku" nie zwalnia z kryterium; to właśnie skutek (miasto w morzu / ciche zmiany rzek) ma być zmierzony dla pytania Q59.
2. Wniosek skali "narażone zapisy: 0 generowanych przez grę" opiera się wyłącznie na lekturze kodu; skutek dla gracza w jedynej narażonej ścieżce (v3 z niepoprawnym mapSnapshot, wczytanie z menu) oznaczony NIE ZMIERZONO. Wniosek w słowach gry jest więc niepełny (brak opisu skutku i wariantów migracja/ostrzeżenie poparty pomiarem).
3. Raport nie rozstrzyga ścieżki "wczytanie z pauzy" liczbowo (liveMapDiffersFromSave dla niepoprawnego snapshotu = false) — tylko opis; brak testu potwierdzającego.
4. Pominięto sprawdzenie zapisów v3 pochodzących z wersji sprzed zmian kształtu snapshotu (fmt!==2 przy isValidMapSnapshot): czy istniały zapisy v3 z fmt=1 (historia mapSnapshot.ts: kompresja 8.2x w 3759ed1dc, 2026-08-10, ale v3 od 2026-09-08, więc raczej nie) — brak jawnego wykluczenia w raporcie.

## UWAGI-DLA-ORKIESTRATORA
- Część (a)+(c) jest merytorycznie poprawna; do domknięcia pozostaje wyłącznie (b) (runda 2, wg planu Operatora: dwa buildy vite poza repo, zapis v3 z usuniętym mapSnapshot, wczytanie z menu na kandydacie, kontrola z mapSnapshot, liczba różnic heksów). Ustawienia testu: maksymalny poziom tam, gdzie dotyczy (np. gęstość rzek max).

TESTY: brak uruchomień (diff bez kodu).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: runda 2 Operatora (eksperyment b).
DEPLOY/PUSH: NIE WYKONANO
