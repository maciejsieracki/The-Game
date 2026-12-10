# Ustalenia właściciela — reguły walki (2026-12-07) — JEDYNE ŹRÓDŁO dla paczek wykonawczych
Źródło: ECHO w dyspozycje/PYTANIA-OTWARTE.md (Q70–Q72, Q75–Q89, wypowiedzi właściciela). Obowiązuje gracza i AI tak samo (jedna zasada). Plan: runs/R-WEB-BATTLE-RANGED-ENGAGEMENT-LOCK-UNIFIED-MODEL-PLAN-Q1/30-obrona-claude.md i runs/R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1/30-obrona-claude.md (wiążące plany; nowe ustalenia właściciela poniżej mają pierwszeństwo przy sprzeczności).

## Zwarcie (wszystkie jednostki)
Z1. Dwie jednostki, które weszły w zwarcie (jedna zadała cios WRĘCZ drugiej), są zblokowane WZAJEMNIE (atakujący i broniący) i walczą ze sobą, aż jedna zginie albo zostanie rozbita (rout/ucieczka z morale). Brak odskoku po ciosie, brak zmiany kąta, brak ucieczki własnym ruchem (poza rozbiciem). To ANULUJE regułę Q64 („po ciosie stoi albo zmienia kąt”) dla wszystkich jednostek poza wyjątkiem Z3.
Z2. Trzeci wróg może zaatakować zblokowaną jednostkę i też zostaje z nią zblokowany (jedna jednostka może być zblokowana z kilkoma) (Q76=A). Samo ostrzelanie (strzał/pocisk) NIE zwiera (Q75). Blokada powstaje po ataku WRĘCZ przeciwnika albo gdy jednostce dystansowej skończą się pociski i sama atakuje wręcz.
Z3. WYJĄTEK (manipuły): Hastati, Evocati i Triari NIE są zblokowane atakiem innej jednostki; po ciosie mogą odskoczyć i zaatakować z innej strony (z boku lub z tyłu) — reguła Q64 („stoi albo zmienia kąt na lepszy względem trafionego wroga”) zostaje dla tych trzech, symetrycznie gracz/AI. Lista PO NAZWIE jednostki (nie po polu „Kultura”). Wojownik tyrreński i Triari-podobne inne: bez wyjątku (zblokowane).
Z4. Pościg za rozbitymi (Q67=A, PURSUIT_REPLAN), ONE_STRIKE (jeden cios na aktywację) i ucieczka z morale zostają.
Z5. Bitwa RĘCZNA (Q70=A): jednostka robi tylko ruchy wskazane przez gracza, oprócz ucieczki; zblokowana nie przesuwa się ręcznie. Komputer w bitwie ręcznej (Q71=B) gra jak w automatycznej — OSOBNY temat, nie w tej paczce.

## Jednostki dystansowe (łucznicy, procarze, oszczepnicy-dystans, konnica łucznicza, rydwany, Jeździec z oszczepami, Medżaj)
D1. Dążą do walki z dystansu, co najmniej z odległości 1 pola; mogą strzelać także z pola PRZYLEGAJĄCEGO do wroga, dopóki nikt nie zaatakował ich wręcz (używają pocisków).
D2. Gdy zostaną zaatakowane WRĘCZ (piechota lub konnica): są zblokowane z atakującym — nie strzelają, nie odskakują, nie uciekają własnym ruchem; walczą wręcz zasięgiem 1, parametrami walki wręcz, bez zużycia pocisków. To samo po wyczerpaniu pocisków (gdy sami atakują wręcz).
D3. Przed zblokowaniem mogą się cofać, by utrzymać dystans (Q77=A: jak dziś, KITE bez zmian poza blokadą).
D4. Parametry wręcz strzelców bez zmian (Q87=A: zostają słabe).
D5. Medżaj (Q82): „bardzo mocny łucznik” — rola Dystans, atak dystansowy 4, atak wręcz jak dziś (duży); strzela jak najdłużej, zwarcie dopiero gdy zaatakowany lub po wyczerpaniu strzał.

## Piechota z oszczepami „jak Hastati” (hybrydy)
H1. Lista: Hastati, Evocati, Wojownik germański, Thorakites, Gaesatae, Drużynnik. Triari NIE jest hybrydą.
H2. Zachowanie (Q83=A): ruch do wroga, potem JEDNYM ruchem wyrzuca WSZYSTKIE oszczepy (jeśli w zasięgu 1), potem zadaje cios wręcz — w jednej turze. Zasięg 1. Po wyczerpaniu: zwarcie wg reguł Z1–Z3.
H3. Liczby oszczepów (Q81=A, Q89=A): Hastati 2, Evocati 2, Wojownik germański 4, Thorakites 2, Gaesatae 4, Drużynnik 2. Siła rzutu (Atak dystansowy, Q92): Hastati 6, Evocati 6 (pilum), Thorakites 4, Drużynnik 4 (zwykłe oszczepy), Wojownik germański 4, Gaesatae 4.
H4. Gwardzista z champi (Q80=A): usunąć atak z dystansu (czysta piechota wręcz).

## Machiny oblężnicze i mury (Q84, Q88)
M1. Katapulta: atakuje WYŁĄCZNIE mury (nie jednostki); zaatakowana wręcz ginie od pierwszego ciosu. Taran: zadaje straty tylko bramom; wieża oblężnicza: nie zadaje strat, pozwala wejść na mur. Taran i wieża oblężnicza nie giną od pierwszego ciosu. Machiny poza zasadą zblokowania. Wartości obrony machin = obrona przed atakiem z dystansu.
M2. Łucznicy na murach i w wieżach: zblokowani w zwarciu TYLKO gdy jednostka lądowa przeciwnika wejdzie na mur albo atakuje z wieży. Jednostka lądowa pod murem, która go nie sforsowała, nie atakuje wręcz — stoi pod murem aż do otwarcia bramy lub podstawienia wieży.

## Pociski i mury (Q91)
P1. Pociski nie odnawiają się w bitwie. WYJĄTEK: jednostki obrońcy mające mury mają NIEOGRANICZONĄ ilość amunicji.

## Dopiski 2026-12-07 (Q98–Q100)
Z6. (Q99=A) Zblokowana jednostka gracza w bitwie ręcznej NIE dostaje rozkazu ataku na innego wroga — walczy tylko z wiążącym; może uciec albo czekać.
Z7. (Q100=A) Przy kilku przylegających wrogach zblokowana jednostka bije tego, z którym zwarła się PIERWSZA; gdy ten zginie/ucieknie — najstarszego z pozostałych wiążących.
Z8. (Q107=A, 2026-12-07) Rozbita jednostka w zwarciu zwykle ginie, bo zwycięzcy ją doganiają (reguła pościgu zostaje, bez opóźnienia doganiania).
Z9. (Q108=B, 2026-12-07) Konnica ZWARCIOWA (walcząca wręcz, bez ataku z dystansu) jest WYJĄTKIEM od zblokowania, tak jak Hastati/Evocati/Triari: po ciosie zachowuje „uderz i odskocz”. Konnica strzelecka (łucznicza), jeźdźcy z oszczepami (atak dystansowy) i rydwany mają osobne reguły (D1–D5) i NIE wchodzą w ten wyjątek.
A1. (Q98) Zasadzka: strona, która wpadła w zasadzkę, rozstawia się jak dziś. Strona zastawiająca (atakująca) dostaje dodatkowy obszar rozstawienia z trzech stron w kształcie C (cały teren poza polami zajętymi przez jednostkę w zasadzce, z jednopolową odległością). Paczka osobna, SEKWENCYJNIE po B3 (dotyka battleScene.ts).

## Czego NIE ma w zakresie
Wdrożenie (FALA) wymaga osobnej, jawnej zgody właściciela. Zestaw INTEG967 (refs/keep/INTEG967-r1-cand f3239c6ea) NIE jest wdrażany w obecnej postaci (Q85=A) — jego reguła po ciosie jest przeprojektowywana wg Z1–Z3.

Z10. (2026-12-10, doprecyzowanie Q108) Wyjątek „uderz i odskocz” obejmuje także RYDWANY (oprócz konnicy zwarciowej). Konnica łucznicza i Jeździec z oszczepami: bez zmian (do potwierdzenia przez właściciela, jeśli mają też wejść).
