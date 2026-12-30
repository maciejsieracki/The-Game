STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-WYDAJNOSC-GEN-20261224
GOAL: Wiadomo, która faza i która pętla odpowiada za skok czasu generacji przy 60-80% lądu, czy web robi tę samą pracę, i port nie robi więcej pracy niż web ani nie jest od niego wolniejszy w tej fazie.

# Werdykt

Wniosek Operatora (parytet, faza `riversFill`, kodu nie zmieniać) potwierdziły moje własne pomiary. Do uzupełnienia jest raport: nie zmierzono żadnej mapy powyżej 120 s, a to one są powodem tematu. Zmierzyłem jedną z nich. Wniosek o parytecie się broni, ale opis kosztu i oczekiwany zysk z prototypu wymagają korekty. Zmiana kodu gry nie jest potrzebna.

# Zakres

- Oceniany commit c0aec06a9, baza d9025d09d: 122 pliki, wszystkie w `dyspozycje/autobot/runs/R-CLAUDE-D4-WYDAJNOSC-GEN-20261224/**`. Bez zmian w `rust-port/` i `gra/`. Zgodne z allowlistą.
- `git diff --check`: czysto. KOD-EN: 0 trafień.

# Własny pomiar

Web zbudowałem od nowa z pinu 07d2fbd72. Port zbudowałem z ocenianego commita, osobno bez liczników i z licznikami. Skryptów pomiaru użyłem z commita, po ich przeczytaniu.

| Mapa | web CPU s | port CPU s | mapa port = web | liczniki |
|---|---|---|---|---|
| m-20-1 | 22,7 | 0,87 | tak | nieporównane w moim przebiegu |
| m-60-17 | 80,9 | 2,84 | tak | nieporównane w moim przebiegu |
| m-70-5 (spoza zestawu Operatora) | 53,8 | 2,33 | tak | równe poza trzema niższymi w porcie |
| m-80-17 | 253,8 | 15,0 | tak | równe poza trzema niższymi w porcie |
| s-pang-1 | 56,1 | 10,4 | tak | nieporównane w moim przebiegu |
| m-80-3 | 624,7 | nie mierzyłem | skrót web = skrót z raportu | web identyczne z plikiem z commita |

`genOpts` były równe na wszystkich pięciu mapach, które uruchomiłem w porcie. Skróty map zgadzają się z raportem.

Surowe pliki z commita porównałem sam: na 10/10 map skrót port = web, a liczniki różnią się najwyżej w trzech pozycjach, zawsze na korzyść portu.

## Mapa z LIMIT_CZASU: m-60-2

W CSV takich map jest 27 z 60 (kontynenty Malenki 60, 70 i 80%).

| | m-80-18 (najwolniejsza u Operatora) | m-60-2 |
|---|---|---|
| port CPU | 63,8-93,6 s | 609,8 s |
| w tym `riversFill` | 62,6 s | 609,5 s |
| wymuszenia nieudane | 264 | 1 833 |
| źródła próbowane | 10 420 | 42 914 |
| A* do celu: heksy | 9 722 981 | 172 372 019 |
| heksy A* na źródło | 933 | 4 017 |

- Faza i pętla są te same, więc przyczyna Operatora obejmuje także tę mapę.
- Web na m-60-2: NIE_ZMIERZONO, zgodności mapy nie potwierdzam. Zatrzymałem go ręcznie po ok. 29 min zegara, tuż przed limitem 30 min; ostatni zapis (22 min 44 s) pokazywał 29% pracy A*.
- Dolna granica dla webu: po 50 mln z 172 mln heksów A* (29% pracy portu) zużył 1 245,6 s CPU. Port całą mapę zrobił w 609,8 s, więc nie jest tu wolniejszy.
- Prototyp Operatora na m-60-2: 288,6 s zamiast 609,8 s CPU, ten sam skrót mapy (323235a11085e2a3).

# Kryteria końca

1. SPEŁNIONE: 6 map 60-80% (3 wolne, 3 szybkie), 2 kontrolne, 2 mapy 168x120.
2. SPEŁNIONE. CPU, zegar, fazy i liczniki są w plikach surowych. Brak przebiegu web bez instrumentacji dla m-80-18 podano jawnie.
3. SPEŁNIONE Z UWAGĄ: faza, funkcje i sprawdzone numery linii (port i pin) się zgadzają. Opis wielkości, od której zależy koszt, jest niepełny (ustalenie 2).
4. SPEŁNIONE Z UWAGĄ: parytet potwierdzony, ale pominięto dodatkową pracę portu, której liczniki nie widzą (ustalenie 3).
5. SPEŁNIONE: kod bez zmian, prototyp poza repo. Zysk podano tylko dla krótszych map (ustalenie 1).
6. SPEŁNIONE: 5 map 168x120, czasy zgodne z plikami surowymi. Liczniki obu znaczników identyczne na trzech mapach.
7. NIE DOTYCZY: kod się nie zmienił.
8. SPEŁNIONE: własny przebieg poniżej.

Uwaga 2 Operatora (faza `forest` wolniejsza w porcie): u mnie na s-pang-1 port 0,152 s, web 0,146 s, czyli praktycznie równo. Nie jest to zarzut.

# Ustalenia

1. `10-operator-r1.md`, UWAGI pkt 3 oraz kryteria 1-5: żadna z 27 map LIMIT_CZASU nie była mierzona, choć dispatch wskazuje je jako główny problem. Najwolniejsza mapa Operatora to ok. 93 s w porcie. Poprawka: dodać co najmniej jedną taką mapę (port z licznikami, web z limitem 30 min i jawnym NIE_ZMIERZONO) wraz z wynikiem prototypu. Można oprzeć się na m-60-2 z tego raportu, po własnym powtórzeniu przebiegu portu.
2. `10-operator-r1.md`, „Od czego zależy koszt” i „O czasie decyduje liczba nieudanych wymuszeń”: opis pomija drugi czynnik, czyli obszar przeszukiwany przez jedną trasę A*. Między m-80-18 a m-60-2 źródeł jest 4,1 raza więcej, a heksów A* 17,7 raza więcej. Poprawka: podać koszt jako liczbę prób razy heksy A* na próbę, z liczbami z obu map.
3. `10-operator-r1.md`, kryterium 4 („te same liczby prób i odwiedzonych heksów”) oraz `rust-port/engine/src/domain/mapgen/rivers_c/trib_trace.rs:88` (`a_star_river_to_target`): zbiór otwarty to `Vec<String>`, więc `open.contains(&nk)` i `open.remove(idx)` przeglądają go liniowo. Web (`gen-helpers.ts:8324`) używa `Set` ze stałym kosztem tych operacji. To dodatkowa praca portu, której liczniki nie pokazują. Nie czyni portu wolniejszym (m-60-2 wyżej), więc nie wymaga zmiany kodu. Poprawka: opisać to w raporcie i uzasadnić, dlaczego rozstrzygnięcie pozostaje PARYTET.
4. `10-operator-r1.md:123`: raport wskazuje dziennik `pomiar/surowe/gates.log`, którego nie ma w commicie, bo `.gitignore:20` pomija `*.log`. Poprawka: zapisać go jako `gates.txt` i poprawić ścieżkę.
5. `10-operator-r1.md:92`: liczba „4,8 z 15,2 s zegara” nie ma pliku surowego w commicie (żaden plik nie zawiera wierszy `fn` z pomiarem czasu funkcji). Poprawka: dołączyć wynik tego przebiegu albo usunąć liczbę.

ZMIANY/COMMIT: brak zmian w kodzie i brak commita; dopisany tylko ten raport. Oceniany commit: c0aec06a90af8838f774e06706168d71b7489cd5.

TESTY: RUSTUP_TOOLCHAIN=1.100.1, własny świeży worktree.

- cargo fmt --check: czysto
- suite_guard: 7/7
- p6_d4_golden_maps: 16/16
- p6_d4_genopts_session: 11/11
- p6_d4_biome_stats: 17/17
- p6_d4_relief_seeds: 24/24
- cargo clippy --locked --all-targets -- -D warnings: czysto
- git diff --check: czysto; KOD-EN: 0 trafień

BLOKADY: brak

UWAGI O POMIARZE:

- Maszyna była współdzielona, obciążenie 5-10 na 4 rdzeniach. Czasy są orientacyjne, wniosek opiera się na licznikach.
- Limit dwóch ciężkich procesów był chwilami przekroczony, bo bramki szły obok pomiarów.
- Przebieg m-60-2 w porcie był z licznikami. Nie robiłem go bez instrumentacji.
- Rozpocząłem też m-70-9, ale przerwałem ją przed końcem; wyniku nie ma.
- Worktree ewaluatora i katalog `.target` usunięte. Pliki pomiaru zostały w /tmp/claude-0/s/130721666475/scratchpad/wf-wydajnosc/ev.

RUNDY: 1/5
NASTĘPNY KROK: Obrona (uzupełnienie raportu wg ustaleń 1-5), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
