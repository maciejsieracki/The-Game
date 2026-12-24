STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
GOAL: niezalezna ocena rundy 5 commita 785259b555f69ed9cf2a11e757fe62943e9b19c1 (galaz claude-wip/d4-macierz-cywilizacji): zakres diffu wzgledem bazy, ustalenia 1-3 Final Control rundy 4, kryteria K1 z dispatchu i dopiskow rund (1-8, R2-1..R2-5) sprawdzone w swiezym worktree.

ZMIANY/COMMIT:
- Evaluator nie zmienia kodu ani danych i nie commituje. Worktree oceny: /tmp/claude-0/s/130721666475/scratchpad/wf-macierz/eval-ERZ-CYWILIZACJI-20261223-r5 (detached, 785259b55); usuniety na koncu razem z katalogiem target.
- Zakres (git diff a062e1f0c..785259b55, wip bazy tematu; uzupelnienie: d6e97050d..785259b55): poza allowlista brak plikow. Plik dodany: rust-port/engine/tests/p6_d4_civ_capacity.rs; katalog rust-port/engine/tests/p6_d4_civ_capacity_data/**; dyspozycje/autobot/runs/R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223/**. Wzgledem d6e97050d commit 785259b55 zmienia dwa pliki: TABELA-LIMITOW.md (M) i 26-operator-r5.md (A). Drzewo rust-port, gra, src-tauri: 0 zmian od d6e97050d.
- Istniejace testy: bez zmian (wszystkie wpisy dla tests/ sa typu A).

TESTY (wyniki wlasne, worktree oceny):
- git diff --check d6e97050d..785259b55: czysto.
- cargo fmt --check (rust-port/engine): exit 0.
- cargo test --release --locked --test p6_d4_civ_capacity (bez --ignored): 2 passed (d4_capacity_control_cells, d4_capacity_wizard_levels_match_table), 4 ignored.
- D1 (test czerwieni sie po zmianie danych): mutacja w malenki-wyspy.csv, wiersz Malenki,wyspy,20,1,k5,5,c3,3 (civs_placed 5 -> 6): d4_capacity_control_cells FAILED, "rozjazd civs_placed w komorce Malenki,wyspy,20,1,k5,5,c3,3". Po git checkout test przechodzi ponownie. Mutacja w wierszu nieobjetym testem (Malenki,wyspy,30,1,k5,5,c4,4) nie czerwieni, co jest zgodne z D1 (test kontrolny odtwarza wybrane komorki).
- Walidacja sesji (test d4_capacity_session_check, prawdziwe PlayableGame::new + found_first_city): 46 uruchomien: Malenki kontynenty 50% k5c5 seedy 1-20; Malenki wyspy 30% k5c4 seedy 1-10; Maly wyspy 20% k6c5 seedy 1-6; Malenki kontynenty 20% k3c4 seedy 1-10. Wynik: 46 z 46 zgodne z civs_placed i cs_placed w zapisanych CSV. Potwierdza claim "46 z 46" z Ograniczen (FC r4 sprawdzil 32 z 32).
- Agregaty: agregat.py przeliczony z surowych CSV (22680 wierszy, 1512 komorek) jest identyczny z agregat-pomiar.csv (po posortowaniu). Plik czasow map z agregat.py jest identyczny z mapy-czas-generacji.csv (630 wierszy).
- Tabele "Pelne tabele" (54 wiersze z |): odtworzone z agregatu, zgodne z TABELA-LIMITOW.md bit w bit. Zmiany miedzy d6e97050d a 785259b55 w TABELA dotycza tylko linii 1-17, 18-38 (nowe ulozenie list) i sekcji Ograniczenia/Wieksze rozmiary; wiersze tabel nie zmienione.
- Pary w zapasie (27 wartosci w 14 punktach): wszystkie zgodne z agregatem (zaokraglenie jak w tabeli). Lista jednak niepelna, patrz zarzut 3.
- Ustalenie 1 FC r4 (Maly kontynenty 20%: 6 przy 4 = 95%, nie 100%): naprawione, TABELA-LIMITOW.md:32; agregat share_fits 0.95.
- Ustalenie 2 FC r4 (wstep nad Pelnymi tabelami najwyzej pol strony): naprawione, 219 slow / 15 linii (TABELA-LIMITOW.md:1-15).
- Ustalenie 3 FC r4 (zero nazw funkcji i plik:linia w dokumencie dla wlasciciela): naprawione. grep po check_can_found, found_first_city, PlayableGame, build_same_type, session_can_found, measure_combo, d4_capacity_, shift_spawn, .rs: w TABELA-LIMITOW.md: 0 trafien. Pozostaja nazwy plikow (tests/p6_d4_civ_capacity.rs) i odsylacz do 26-operator-r5.md, dopuszczalne.
- Odniesienia plik:linia w raportach 26-operator-r5.md i 14-operator-r2.md (check_can_found first_city.rs:177, found_first_city :92, PlayableGame::new playable.rs:1558, build_same_type_rival_candidate_hexes cluster_rivals.rs:687, testy p6_d4_civ_capacity.rs:313/341/772/957, build_cluster_spawn_plan cluster_compute.rs:1343, player_pick :1454, stale XOR :87-89, ComputeClustersOpts :116, build_cluster_start_plan start_position.rs:302): sprawdzone, zgodne z kodem.
- Czasy duzych map (mapy-czas-duze.csv): Duzy 153029 ms, Superogromny 929400 ms, Ogromny 1800000 ms PRZERWANE. Zgodne z TABELA.
- Przerwane mapy: 34 wiersze LIMIT_CZASU w gen 2 (Malenki kontynenty 27 = 60%:4, 70%:13, 80%:10; Maly kontynenty 4 = 70%:1, 80%:3; Maly wyspy 3 = 60%:1, 70%:2). Zgodne z TABELA (linia 117).
- Clippy (-D warnings, all-targets): nie uruchamiano ponownie. Drzewo rust-port jest identyczne z d6e97050d, gdzie FC r4 uzyskal exit 0.
- Nie zweryfikowano: "stary pomiar rozjezdzal sie w 15 z 46" (wymaga kodu 208eb790f; to wartosc historyczna).

ZARZUTY (do Obrony, numerowane):
1. 14-operator-r2.md:176-177 (sekcja "Lista map powyzej 60 s", linia z "sprawdzona z mapy-czas-generacji.csv"): zdanie "CURRENT (gen 2): 35 map powyzej 60 s ... (26 OK, 9 LIMIT_CZASU). Wszystkie w Maly, kontynenty: 50% (3), 60% (10), 70% (13), 80% (9)" jest niezgodne z CSV. Dane: gen 2 ma 21 map OK powyzej 60 s (Malenki kontynenty 2, Maly kontynenty 12, Maly wyspy 7) i 34 LIMIT_CZASU (Malenki kontynenty 27, Maly kontynenty 4, Maly wyspy 3). Mapy poza Malym kontynentem sa w tych liczbach. Poprawka: podac liczby wprost z mapy-czas-generacji.csv (osobno gen 2 i gen 1, rozbite na rozmiar/typ/lad) albo usunac slowo "sprawdzona" i opisac, ze liczby pochodza z przebiegu rundy 2.
2. 14-operator-r2.md:77-80 (wpisy Maly kontynenty 50-80%, lista seedow z czasami): lista nie zgadza sie z CSV wiersz po wierszu. Maly kontynenty 60%: 10 wymienionych map ma 61-78 s, w CSV 21-42 s (zadna >60 s). Maly kontynenty 50%: 3 mapy 63-66 s, w CSV 21-34 s. Maly kontynenty 80% seed 2: raport 82 s, CSV i mapy/maly-kontynenty-L80-s2-g2.csv 42474 ms. W CSV Maly kontynenty 80% ma 20 seedow (17 OK + 3 LIMIT), w raporcie rundy 2 - 15. Lista jest wejsciem do pozycji 15 (dispatch R2-5), wiec musi byc odtworzona z aktualnego CSV (dane CSV sa zrodlem prawdy; zrodlo tabeli: mapy/*.csv).
3. TABELA-LIMITOW.md:22-36 (naglowek "Pary w zapasie (co najmniej 90% seedow), liczby zmierzone"): lista nie jest pelna i nie ma reguly wyboru. Nie jest tez frontem Pareto (np. Malenki kontynenty 50% zawiera 5 przy 4 = 90%, zdominowane przez 6 przy 4 = 100%, a pomija 3 przy 9 = 95%). Pominiete pary >= 90% (zmierzone): Malenki kontynenty 30%: 2x8 (90%), 3x7 (90%); Malenki kontynenty 40%: 2x9 (95%), 3x7 (90%), 6x4 (90%); Malenki kontynenty 50%: 3x9 (95%); Maly kontynenty 30%: 4x9 (100%), 7x5 (95%), 8x4 (95%); Maly wyspy 40%: 4x9 (90%), 8x5 (90%). Wszystkie 27 podanych wartosci sa poprawne. Poprawka: albo dopisac regule (np. "maksimum miast-panstw dla kazdej liczby cywilizacji") i zastosowac ja konsekwentnie, albo usunac liste i odeslac do kolumn "zapas" w Pelnych tabelach (zgodnych z agregatem).
4. TABELA-LIMITOW.md:20 (legenda kolumny gen): "2 = CURRENT (runda 4 dla Malenkiego i Malego)" jest nieprawdziwe. Wg 14-operator-r2.md:91-92 (runda 2) Malenki i Maly 20-50% oraz Maly kontynenty 20-80% byly juz na CURRENT (gen 2). Runda 4 dotyczyla Malenki 60-80% i Maly wyspy 60-80%. Poprawka: "2 = CURRENT (runda 2: Malenki i Maly 20-50%, Maly kontynenty 20-80%; runda 4: Malenki 60-80%, Maly wyspy 60-80%)". (nit)
5. 14-operator-r2.md:183: zdanie "Zdanie o cywilizacjach 'nie wymagaja zmiany' jest poprawione w poprzedniej sekcji ... i w TABELA-LIMITOW.md" jest tylko w czesci prawdziwe. Poprawka w raporcie (14-operator-r2.md:114) istnieje, ale TABELA-LIMITOW.md nie zawiera zdania o spadku liczby cywilizacji przy 20-40% lądu z miastami-panstwami (grep "spad": 0 trafien). Zdanie w TABELA-LIMITOW.md:8 ("Kreator nie wymaga tu zmiany") dotyczy tylko 0 miast-panstw i jest poprawne. Poprawka: dopisac jedno zdanie do sekcji "Co sie miesci" albo skorygowac odsylacz w raporcie. (nit)
6. Slad audytowy (proces): w commicie 785259b555f69ed9cf2a11e757fe62943e9b19c1 brak raportow rund 2-4: Evaluator 15-evaluator-r2.md, 23-evaluator-r4.md; Obrony 16-obrona-r2.md, 20-obrona-r3.md, 24-obrona-r4.md; Final Control 17-final-control-r2.md, 21-final-control-r3.md, 25-final-control-r4.md. Istnieja tylko jako nieslidzone pliki w worktree operatora (git status "??"). Kontrakt wymaga zapisu etapow w dyspozycje/autobot/runs/<ID>/. Poprawka: zapisac je w galezi (commit dokumentacyjny, tylko allowlista runs/**) przed FC, decyzja kierownika zgodnie z 26-operator-r5.md. Dodatkowo: 00-dispatch.md na galezi nie zawiera dopiskow rund 3-5 (FC r4 tez to odnotowal); ocena oparta na dispatchu, dopisku rundy 2 i ustaleniach FC r4 oraz zleceniu rundy 5.

BLOKADY:
- Brak blokad technicznych. Pelny pomiar nie byl powtarzany (zgodnie z dispatchem); ponowiono gates kodu, walidacje sesji (46 z 46), mutacje D1 i przeliczenie agregatow.
- Zarzuty 1-2 blokuja zamkniecie: lista map >60 s jest wejsciem do pozycji 15, a raport twierdzi zgodnosc z CSV, ktorej nie ma.
- Zarzut 6 (commit raportow) wymaga decyzji kierownika dzialu, nie tylko Obrony.

RUNDY: 5/5 (Evaluator r5). Po FAIL: Obrona w rundzie 5/5, potem FC. Kolejny FAIL po 5/5 = LIMIT-5-EXCEEDED (decyzja kierownika dzialu).

NASTEPNY KROK: Obrona r5 (bez zmian kodu i danych): zarzuty 1-5 w raportach i TABELA-LIMITOW.md; zarzut 6 wg decyzji kierownika. Potem Final Control r5, ktory sprawdzi: zgodnosc listy >60 s z CSV, liste par (regula albo pelnosc), legende gen, odsylacz z raportu 14:183.

DEPLOY/PUSH: NIE WYKONANO
