STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na kopiach; zero zmian w repo)
TEMAT: R-WEB-MEASURE-BATTLE-WAVE-B7-BEFORE-AFTER-MAX-Q1
GOAL: liczbowo pokazać, jak fala bitewna zmienia bitwę dla gracza (czas, wynik, straty), baza 1a571aee1 vs kandydat ed46bfefe. Zrealizowano CZĘŚĆ: jeden scenariusz (playtest „bitwa-duza”, tryb AUTO, poziom maksymalny prędkości), 8 ziaren na stronę. Scenariuszy S1–S7 z dispatchu NIE zmierzono (patrz BLOKADY).
ZMIANY/COMMIT: brak zmian w gra/. Dodane wyłącznie pliki w dyspozycje/autobot/runs/R-WEB-MEASURE-BATTLE-WAVE-B7-BEFORE-AFTER-MAX-Q1/: ten raport, pomiary/auto-base-bitwa-duza-idx9.json, pomiary/auto-cand-bitwa-duza-idx9.json, pomiary/measure-auto.cjs. Kopie zbudowane poza repo (/home/user/vb-bmeas-base, /home/user/vb-bmeas-cand, dist w /home/user/vb-bmeas-*-dist), po raporcie do usunięcia.

METODA:
- Kod: `git archive 1a571aee1 gra` (baza) i `git archive ed46bfefe gra` (kandydat), `npm ci --ignore-scripts`, `vite build` poza repo (oba OK).
- Przeglądarka: google-chrome headless, jeden naraz; harness measure-auto.cjs (wzorowany na tools/battle-skip-equals-auto-resolve-test.cjs): ?playtest=bitwa-duza, deterministyczne Math.random i zegar klatek (ziarno 1–8), po wejściu w bitwę: koniec fazy rozstawiania, przełączenie na AUTO, pompowanie klatek do końca bitwy. Brak renderowania (tylko logika).
- Prędkość: WSKIP-owy indeks 9 (najwyższy, który wybrałem). Gra zgłasza speedMul 512 (nie 8 jak w dispatchu; dispatch dla „speedIdx 9” podaje speedMul 8 — rozbieżność zgłaszam, nie rozstrzygam). Harness działa na wirtualnym zegarze klatek, więc wynik logiczny nie zależy od prędkości; czas wirtualny jest zmierzony.
- NIE ZMIERZONO: tryb skip, tryb bitwy ręcznej, poziom trudności (domyślny zostawiony, najwyższego nie ustawiałem — to NIE ZMIERZONO), liczba ziaren 8 (zrobione 8 po stronie każdej wersji).

TESTY (surowe liczby z pomiary/*.json, ziarna 1–8):
BAZA 1a571aee1: atakujący wygrywa 1/8; mediana rund 16,5; mediana czasu wirtualnego 2286 s; obrońca wygrywa 7/8, ocalali obrony średnio 16,7/28, straty zwycięzcy średnio 11,3.
KANDYDAT ed46bfefe: atakujący wygrywa 4/8; mediana rund 26,5; mediana czasu wirtualnego 2802 s; obrońca wygrywa 4/8, ocalali obrony średnio 14,0/28, straty zwycięzcy średnio 14,0; atakujący wygrywa 4/8, ocalali ataku średnio 16,5/28, straty zwycięzcy 11,5.
Błędy strony (pageerror): 0 w obu wersjach. Mediana czasu ściennego: baza 11,4 s, kandydat 14,1 s na bitwę.
Rozrzut między ziarnami jest duży (rundy 13–31 w obu wersjach); n=8 to mało, by mówić o pewnej różnicy.

BLOKADY:
(a) S1–S7 (lustro piechoty, hybrydy, łucznicy, konnica/rydwany, zasadzka Q98, oblężenie, bitwa ręczna) — NIE ZMIERZONO. Jeden zmierzony scenariusz to inna kompozycja niż wymienione w dispatchu; składu armii nie odczytałem, więc nie wiem, które jednostki w nim występują.
(b) Tryb ręczny (B5) i zasadzka — NIE ZMIERZONO.
(c) Poziom trudności maksymalny — NIE ZMIERZONO (użyto ustawień domyślnych sceny).
(d) Rozbieżność prędkości: dispatch „speedMul 8” vs zmierzone 512 — do wyjaśnienia przez orkiestratora.
(e) Brak rozbicia na liczbę zabitych dystansowych vs wręcz; brak danych o poziomie rozstrzygnięć przez „ucieczkę”.

RUNDY: 1/5 (brak FAIL). Ta runda nie uruchamia dalszych scenariuszy, bo zakres S1–S7 wymaga osobnych playtestów/wariantów składu, których nie zbudowałem.
NASTĘPNY KROK: runda 2 — wprowadzić S1 (lustro piechoty) i S4 (konnica zwarciowa) jako osobne playtesty lub parametryzację składu w harnessie (wzór: gra/tools/battle-*-browser-entry.ts), 8 ziaren × 2 wersje, ustawienia maks. trudności i prędkości; wtedy tabela scenariusz × (baza, kandydat).
UWAGI-DLA-ORKIESTRATORA: sam wynik „bitwa-duza” wskazuje, że atakujący wygrywa częściej w kandydacie (4/8 vs 1/8) i bitwy trwają dłużej (mediana rund 26,5 vs 16,5). To zgodne z tym, że fala przenosi ruch do pościgu i zwarcia; nie przypisuję tego konkretnej regule bez dalszych pomiarów. Przed decyzją o fali: wymagane są pozostałe scenariusze.
DEPLOY/PUSH: NIE WYKONANO
