STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-STOCKPILE-DEFAULT-ON-NEW-GAMES-Q1 (Q110=A)
GOAL: nowa gra startuje z włączonym „Korzystaj z zapasów”; wczytanie zapisu nie zmienia zapisanej wartości.
ZMIANY/COMMIT: kandydat 7f61a9f04; baza 3e81324e83d727dd4bacedaf045f3d95b5def0e5 jest przodkiem (merge-base --is-ancestor OK). diff --stat: 4 pliki, +267 (gra/src/main.ts +6, gra/tools/stockpile-default-on-test.cjs +136, 2 raporty runs/). Mieści się w allowliście; AI bez zmian (dodawani tylko humanOwnerIds).
TESTY (własny przebieg na 7f61a9f04, po npm ci --ignore-scripts):
- tsc --noEmit: tylko znany błąd eventViewport.ts:38
- logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6
- stockpile-default-on-test pass 11 fail 0 (wykonawczy w vm: nowa gra włączone dla człowieka, AI nie, zapis false->false, true->true, stary zapis bez pola->wyłączone; mutacja wykonawcza czerwieni A1)
- building-resource-visibility 15/0; newgame-defaults 62/0; wiki-rules-text-guard GREEN 18/0
OCENA ZARZUTÓW: (1) ODDAL/obrona słuszna — test jest teraz wykonawczy. (2) ODDAL — tautologia zastąpiona mutacją wykonawczą (B0/B1). (3) CZĘŚCIOWO — warunek per miasto autoWyzywienie zbadany przez obronę (nowe miasto gracza true); pomiar 40 tur i test live NIE ZMIERZONO, wg dispatchu nie blokuje; nie weryfikowałem pomiaru. (4) zamknięty, 15/0 potwierdzone.
BLOKADY: brak. autowyzywienie-stan-przycisku-test NIE DOKOŃCZONO przez obronę (loader .webp, pliki ui nietknięte); nie uruchamiałem — uwaga.
RUNDY: FC po 2/5
NASTĘPNY KROK: integracja orkiestratora; zalecany pomiar 40 tur (ziarno 42, Egipt) i szybki test live przed deployem na ROBOCZĄ.
UWAGI-DLA-ORKIESTRATORA: sprawdzić ręcznie, czy teksty wiki/poradnika nie twierdzą „domyślnie wyłączone” (strażnik zielony, ale nie pokrywa wszystkiego); testy PNG w R-WEB-NEWGAME-DEFAULTS-Q1/evidence zmieniają pliki przy uruchomieniu.
DEPLOY/PUSH: NIE WYKONANO
