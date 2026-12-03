# R-WEB-SAVELOAD-MATRIX-Q2 — raport Operatora (runda 1/5, w toku)

BAZA: origin/main 4aadd3f01 (FALA 953). Gałąź dispatchów: claude/sprawdzenie-funkcjonalnosci-ek4ra0.
Zmiany w gra/src: NIE. Dodany runner: gra/tools/saveload-matrix-q2-runner.cjs (allowlista: saveload-matrix-q2-*.cjs).

## PLAN MACIERZY (zapisany przed pełnym uruchomieniem)

Komórka = (cywilizacja, seed, punkt zapisu T, tempo wzrostu ludności). Dla każdej komórki dwa przebiegi:
kontrola (start -> tura T -> reseed RNG -> 6 tur) oraz zapis (start -> tura T -> saveRoundTrip -> reseed RNG -> 6 tur).
Porównanie tura po turze: miasta (id, właściciel, położenie), jednostki, skarb każdego właściciela, zapas żywności każdego właściciela.

24 komórki:
- 18 bazowych: civ {rzymianie, egipt, grecy} x seed {4242, 1} x T {3, 10, 25}, tempo 'wysoki'
- 6 dodatkowych (wymiar e): (rzymianie,4242,T10,wolny), (rzymianie,4242,T10,wysoki), (egipt,1,T10,wolny), (egipt,1,T10,wysoki), (grecy,4242,T3,wolny), (grecy,4242,T3,wysoki)

Pokrycie: civ każda wartość 8x; seed każda 12x; T każda 6x; tempo 'wolny' 3x, 'wysoki' 21x.

Ustawienia: maksymalne z istniejącego MAX_PARAMS (r3): Trudny, kosztJednostek 'wysoki', barbarzyńcy 'trudny',
kultura i dyplomacja 'trudny'/'trudna', mapa 'Wysoka', ruch 'krotki', cityState 'normal'.
Tempo wzrostu ludności: maksimum = 'wysoki' (najwyższy w enum wolny/normalny/wysoki).

## NIE_ZMIERZONO
- Korzystaj z zapasów (FALA 951) ON/OFF, racje ręczne vs Auto-Żywienie: brak haka ustawienia.
- Droga ręczna (FALA 947), wojna epoki Kamienia od t60 (FALA 950), zwykła wojna: nie zrealizowane w tej rundzie.
- Podział Pracy ręczny (podzialPracyOverride), generał w kolejce / Żelazo: brak haka.
- Po porażce i „Wróć na mapę” (FALA 953): nie zrealizowane.
- Ludność, pula Pracy, badania, budynki i ulepszenia, licznik cudu AI: dumpState zwraca tylko id, właściciela, położenie i civTypeId miast; nie ma odczytu tych pól. Wymagałoby nowego haka odczytu w civ-test-hooks.ts (nie dodano).
- Tempo 'normalny' (100%): nie zmierzono.
