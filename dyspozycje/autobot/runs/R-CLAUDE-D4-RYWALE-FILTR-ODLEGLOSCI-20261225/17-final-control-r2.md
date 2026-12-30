STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-RYWALE-FILTR-ODLEGLOSCI-20261225
GOAL: Po założeniu pierwszego miasta gracza sesja portu ma te same miasta-państwa typu gracza i te same miasta obcych cywilizacji (pozycje, właściciele, kolejność, nazwy, liczba odrzuconych) co web, a strzeże tego test z wektorami z uruchomionego pinu.

ZMIANY/COMMIT: brak zmian Final Control. Oceniany stan: fab2f74402dc2b24339c903738761c89fb63ad9a, świeży worktree (usunięty po kontroli).

## ORZECZENIE PER ZARZUT
1. ODDAL (zarzut był zasadny, wada jest już naprawiona; nic więcej nie trzeba robić).
   - Kontrola KOD-EN z parametrami z dispatchu na c4f54c993: 1 hit, exit 1, first_city.rs:175 („miast”). Zarzut prawdziwy.
   - Ta sama kontrola na fab2f7440: 0 hit(s), 1 ostrzeżenie nieblokujące (p6_d4_rival_distance.rs:27, tekst powodu z webu), exit 0. Odpowiedź prawdziwa.
   - `git diff c4f54c993 fab2f7440 -- rust-port` zmienia tylko 2 linie komentarza (first_city.rs:175-176). Treść zgadza się z cities.ts:1262-1313.
   - Sprostowanie „0 trafień” jest w 16-obrona-r2.md.

## ZAKRES
merge-base z wip 3c17d28ee = 3c17d28ee. `git diff --name-only` pokazuje 19 plików, wszystkie w allowliście: 4 raporty runu, first_city.rs, p6_d4_civ_capacity.rs, p6_d4_rival_distance.rs, 2 pliki wektorów, 10 plików tests/suites. generate.py na tym stanie: „zapisano 0 plik(ów)”, drzewo czyste. gra/, playable.rs, render_frame.rs i dane limitów bez zmian. push_city nietknięte.

## KRYTERIA KOŃCA (K1)
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| R1.1 Wpływ listy bez filtra, plik:linia | Kod pinu: main.ts:11057-11193 zeruje pendingSameTypeRivalHexes („tylko do podglądu UI”) i liczy kandydatów od nowa przez buildSameTypeRivalCandidateHexes, potem foundCityAt (11162). Port: first_city.rs:340-405 czyści pending_same_type_rival_hexes i liczy kandydatów od nowa. Lista nie wpływa na założone miasta; różnicę robiły progi odległości | spełnione |
| R1.2 Co najmniej 12 map (Malenki, Mały, 4 typy, 3 seedy, domyślna i największa liczba), co najmniej 3 z odrzuceniem | Własny przebieg generatora na świeżym `git archive` pinu, `--sweep`: 72 mapy (2 rozmiary x 4 typy x 3 seedy x liczba domyślna/max/9), 288 założeń, 8699 miast. Odrzucenie przez odległość w miejscu startu na 31 mapach. Porównanie z portem (RIVAL_DISTANCE_VECTORS): 72 razy „0 differences”, exit 0. Najwolniejsza mapa webu 368 s (limit 600 s) | spełnione |
| R1.3 Co najmniej 3 mapy z innym polem niż środek | Ten sam przebieg: near, far i rim na każdej z 72 map (216 założeń), 0 różnic | spełnione |
| R1.4 Web uruchomiony naprawdę | gen_d4_rival_distance_vectors.mjs wycina funkcje z main.ts po nagłówku deklaracji i wykonuje bez zmiany treści; pozostałe importuje z modułów pinu. Zaślepki są jawną listą NOOP, nieznany identyfikator rzuca błąd. Wektory testu wygenerowane od nowa: `cmp` exit 0, bajt w bajt | spełnione |
| R1.5 Każda różnica ma przyczynę i jest naprawiona | Przyczyny A (próg 5 zamiast 3) i B (rywale nieuznani za miasta-państwa). Po cofnięciu obu 44 z 72 map ma różnice, na stanie ocenianym 0 z 72 | spełnione |
| R1.6 Nowy test, co najmniej 5 konfiguracji | web-rival-distance.json: 8 map, 19 założeń, 413 miast; odrzucenie w miejscu startu na 5 mapach; 11 założeń poza środkiem. Test zielony | spełnione |
| R1.7 Co najmniej 3 mutacje czerwienią test | 5 mutacji na kopii pliku, wszystkie kończą się czerwonym testem porównania (exit 101), kompilacja poprawna: próg 3→5, bez wpisu właściciela (B), pominięta odległość, odwrócona kolejność kandydatów, próg zwykły 4→3. Bez mutacji: exit 0 | spełnione |
| R1.8 p6_d4_start_hex, p6_d4_start_city_names, p6_d4_genopts_session | Pełny przebieg silnika, suite_g04: wszystkie „ok” | spełnione |
| R2.1 Poprawka A | first_city.rs:197-199 używa min_city_distance_start_city_state(); pin: cities.ts:1119, 1303-1305 | spełnione |
| R2.2 Poprawka B i każde wywołanie check_can_found | first_city.rs:123 = main.ts:16478 (bez flag); :396 = main.ts:11162 (miasto-państwo), wpis właściciela :400 = main.ts:11164; :464 = main.ts:11340 (isCS, bez clusterStartSlot); :570 = main.ts:11286 (clusterStartSlot = true); :622 = pickBonusCityHex w ai-difficulty-bonus.ts (canFoundCity bez opcji) | spełnione |
| R2.3 KNOWN_GAPS usunięte, mutacje | `grep -c KNOWN_GAPS` = 0. Cofnięcie A, cofnięcie B i mutacje własne czerwienią test | spełnione |
| R2.4 Porównanie na mapach z rundy 1, przed i po | Zmierzone na szerszej siatce 72 map zamiast 63. Przed (cofnięte A i B): 44 mapy z różnicami, 126 założeń z inną listą miast. Po: 0 map, 0 założeń. Różnic planu i mapy nie było w żadnym stanie | spełnione |
| R2.5 Zmienione asercje; pełny silnik i client | Diff testów nie usuwa żadnej asercji. `cargo test --locked --no-fail-fast` w engine: exit 0, 5826 passed, 0 failed, 8 ignored. Client: exit 0, 293 passed, 0 failed | spełnione |
| R2.6 Kopia reguły w civ_capacity i próbka | Próg jest parametrem FoundingRule: StoredData = 5, Session = 3. d4_capacity_control_cells zielony. d4_capacity_session_check (ignored, Malenki kontynenty 20%, 3 seedy): exit 0. CSV i limity bez zmian. Próbka niżej | spełnione |
| Bramki | fmt --check 0; clippy --locked --all-targets -D warnings 0; suite_g04, suite_g06 (p6_m00_skeleton) i suite_guard zielone; git diff --check 0; KOD-EN exit 0; generate.py bez zmian | spełnione |
| Czas nowego testu do 90 s, bez #[ignore] | Osobny target, profil dev: 10,24 s; brak #[ignore] w pliku | spełnione |

Kryteria niezmierzone: brak. Zastrzeżenie: czas nowego testu zmierzony lokalnie, nie na maszynie CI.

## PRÓBKA POJEMNOŚCI (materiał do osobnej decyzji, 5 seedów, ląd 20%)
Każdy wiersz to 36 kombinacji (liczba cywilizacji K x liczba miast-państw C) po 5 seedów, czyli 180 prób.

| Mapa | Próby, w których mieści się komplet (próg 5 → 3) | Założone cywilizacje | Założone miasta-państwa |
|---|---|---|---|
| Malenki kontynenty | 113 → 129 | 682 → 717 | 2022 → 2142 |
| Malenki wyspy | 131 → 137 | 704 → 721 | 2192 → 2229 |
| Mały kontynenty | 164 → 170 | 800 → 800 | 2988 → 3002 |
| Mały wyspy | 144 → 152 | 792 → 798 | 2903 → 2946 |

TESTY: jak w tabeli. Uwaga do przebiegu: pierwsza próba porównania 72 map i próbki pojemności nie ruszyła (zła ścieżka binarki w moim skrypcie, exit 127); po poprawieniu ścieżki wykonana w całości.
BLOKADY: brak
UWAGI (nie wymagają poprawki przed integracją):
- Kandydat na osobny temat: ai_turn_exec.rs:561-567 (zakładanie miast przez AI w turze) trzyma zwykły próg od każdego miasta, a web (main.ts:42588 przez canFoundCity) próg 3 od miasta-państwa. Ustalone z kodu, skutku nie mierzyłem.
- 15-evaluator-r2.md i ten raport leżą w worktree niezatwierdzone.
- Zlecenie zabraniało czytania katalogu raportów. Otworzyłem 16-obrona-r2.md; pozostałych raportów nie czytałem. Orzeczenia opierają się na pomiarach własnych, nie na tym pliku.
RUNDY: 2/5
NASTĘPNY KROK: push -fc przez kierownika działu, potem integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
