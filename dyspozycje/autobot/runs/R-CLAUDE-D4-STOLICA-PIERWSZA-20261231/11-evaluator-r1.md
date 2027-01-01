STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-STOLICA-PIERWSZA-20261231
GOAL: Żadna cywilizacja nie ma miast-państw na mapie bez swojej stolicy: stolica powstaje zawsze pierwsza, a gdy nie powstanie, miasta-państwa tego typu (także zakładane w locie) nie powstają. Odstępstwo od webu (pin 07d2fbd72) zatwierdzone przez właściciela 2026-12-31 (poz. 27).

ZMIANY/COMMIT: ocenione 9aed077ba60b31bb8153f470c75bff20883aaf9c (baza 9d4cc43d75, zgodnie z dispatchem). Diff = 6 plików: 00-dispatch.md (runs/), REJESTR-RUST.md, rust-port/engine/src/domain/playable/first_city.rs, tests/p6_d4_capital_first.rs (nowy), tests/p6_d4_rival_distance.rs, tests/suites/g11.rs. Allowlista zachowana (first_city.rs to bezpośrednio potrzebny plik domain/playable; testy i wpis rejestru mieszczą się w allowliście). Cały diff przeczytany. Brak zmian w gra/, Cargo.toml i innych plikach.

Ocena merytoryczna reguły: poprawna. Zmiana pomija miasto-państwo typu, którego stolica nie została zaakceptowana (zbiór standing_capital_types, dodawany tylko po push_city stolicy). Przy stojących stolicach nie zmienia kolejności ani pozycji. Ścieżki zakładania (kryterium 1) potwierdzone: start (found_first_city -> spawn_pending_foreign_clusters), po pierwszym mieście (spawn_pending_same_type_rivals, stolica gracza zawsze stoi), w locie (ai_turn_exec.rs ai_owner_list wyklucza typ_city_copy_owners, więc miasta-kopie nie zakładają miast w turze; web ma jedyne wywołanie spawnPendingForeignClusters w main.ts:16503, także przy zakładaniu pierwszego miasta). Ścieżka promocji zastępczej stolicy (start_position.rs:424-446) jest zgodna, bo zastępca jest pierwszym zaakceptowanym miastem swojego typu w kolejności spawn_cities.

TESTY (własny świeży worktree w 9aed077, usunięty po pracy):
- suite_g12 p6_d4_rival_distance: 2/2 OK (--locked).
- suite_g11 p6_d4_capital_first: 2/2 OK (--locked).
- Mutacja (usunięcie warunku `if is_city_state && !standing...`): suite_g11 p6_d4_capital_first 0/2, czerwone. Kryterium 5 spełnione.
- Sonda niezatwierdzona (przywrócona, nie w commicie): w check_case p6_d4_rival_distance dodano asercję „żadne miasto nie-stołeczne bez stojącej stolicy swojego typu” na 6 mapach wektorów webowych: 2/2 OK, brak naruszeń.
- Raport operatora (stolica-full.log, przed korektą testu rywali) miał 1 FAIL w p6_d4_rival_distance; po korekcie w commicie testy są zielone.
- Nie powtarzałem pełnego cargo test, cargo fmt --check, clippy ani generate.py --check; wynik operatora dla tych bramek przyjmuję jako raportowany, nie zmierzony.
- node tools/i18n/check-new-code-en.mjs --mode error --base 9d4cc43d75: 0 trafień blokujących, 1 ostrzeżenie (Polish comment, first_city.rs:459).

BLOKADY: brak technicznych.

RUNDY: 1/10
NASTĘPNY KROK: Obrona (usunąć osłabienie testu rywali, uzupełnić kryterium 2 o macierz, przetłumaczyć komentarz na angielski), potem ponowna ocena r2 i Final Control.
DEPLOY/PUSH: NIE WYKONANO

ZNALEZISKA (do Obrony):

1. Osłabienie testu p6_d4_rival_distance.rs, funkcja check_case, ok. l. 281-298 w commicie (`if &cities != web` zamienione na porównanie przynależności). Stary warunek porównywał całe listy z kolejnością i krotnością. Nowy zgłasza błąd tylko przy brakujących lub nadmiarowych elementach po przynależności. Skutek: zmiana kolejności miast albo zdublowanie miasta w porcie przechodzi test, a osłabienie dotyczy wszystkich przypadków, nie tylko klasy odstępstwa (raport operatora mówi „ograniczone do tej jednej klasy”, to nieprawda). Oczekiwana poprawka: porównać dokładnie cities z listą web po odfiltrowaniu wyłącznie odrzuconych miast-państw (is_dropped_city_state), np. expected: Vec<Value> = web.filter(...) i assert_eq!(cities, expected), tak by kolejność i krotność pozostały sprawdzane.

2. Kryterium 2 nie jest zmierzone na macierzy: p6_d4_capital_first ma 12 ziaren tylko dla Malenki/wyspy 20%, a p6_d4_rival_distance nie sprawdza niezmiennika stolicy. Operator sam napisał „Pełnej macierzy seedów i map NIE ZMIERZONO”. Sonda z pkt 5 (poza commitem) pokazała zgodność na 6 mapach wektorów. Oczekiwana poprawka: dodać trwałą asercję niezmiennika (każde miasto nie-stołeczne ma stojącą stolicę swojego typu) do check_case w p6_d4_rival_distance.rs oraz pomiar na szerszej macierzy seedów/map (wyspy 20%, kontynenty, pangea), z liczbami w TESTY.

3. Zależność od kolejności spawn_cities (first_city.rs ok. l. 461-471 i 519-521). Reguła działa tylko dlatego, że stolica każdego typu stoi w spawn_cities przed jego miastami-państwami: cities_with_state (cluster_compute.rs:374) daje stolicę pierwszą, a start_position.rs:324-402 zachowuje kolejność slotów, a zastępca z promocji (start_position.rs:424-446) jest pierwszym zaakceptowanym miastem typu. Żaden test tego nie asertuje. Zmiana kolejności slotów (np. przy przyszłym refaktorze) cicho usunęłaby miasta-państwa przy stojącej stolicy, czyli naruszyłaby kryterium 3. Oczekiwana poprawka: albo pre-pass ustalający zbiór typów ze stojącą stolicą przed pętlą, albo asercja w testach, że w spawn_cities stolica typu poprzedza jego miasta-państwa (także dla przypadku promocji).

4. Komentarz po polsku w kodzie nowym (first_city.rs:458-461, „typy, ktorych stolica stoi...”, „Spawn list ma stolice przed...”). Dispatch wymaga komentarzy po angielsku (KOD-EN). Checker daje tylko ostrzeżenie, więc bramka nie blokuje, ale wymóg dispatchu nie jest spełniony. Oczekiwana poprawka: przetłumaczyć komentarz na angielski.

5. Doc-komentarz przesunięty (p6_d4_rival_distance.rs, ok. l. 166-170): istniejące `/// Positions the session refused, ...` wisi teraz nad stałą HUMAN_OWNER, a fn port_rejected traci dokumentację. Oczekiwana poprawka: przenieść doc-komentarz nad port_rejected, a nad HUMAN_OWNER dać własny.

6. Kryterium 1 wymaga plik:linia dla każdej ścieżki. Wpis w REJESTR-RUST.md (sekcja 2026-12-31 D4 STOLICA, ok. l. 4284-4290 commita) podaje nazwy funkcji i pliki bez numerów linii. Oczekiwana poprawka: dopisać linie (first_city.rs ok. 135-143 i 453-530; spawn_pending_same_type_rivals ok. 349-425; ai_turn_exec.rs ai_owner_list ok. 118-130).

Podsumowanie: reguła i testy kryteriów 3-5 są zgodne z dispatchem. Status FAIL wynika z osłabienia testu (pkt 1), niezmierzonego kryterium 2 (pkt 2) oraz odstępstw od wymogów KOD-EN i dokumentacji (pkt 4-6). Pkt 3 to ryzyko utrzymaniowe z brakiem asercji. Wszystkie poprawki są małe i mieszczą się w allowliście.
