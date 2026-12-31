STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Brak zmian w kodzie (git diff --stat ad37b028e5 HEAD -- rust-port/ pusty; Cargo.toml bez zmian). Stan zmierzony: 8442250a15edf369e0c8c270ed0ff33de2533404 (gałąź claude-wip/d5-zlote). Ten raport nie jest commitowany. Worktree FC (detach) usunięty, prywatny CARGO_TARGET_DIR usunięty. Logi pomiarowe: /tmp/claude-0/s/978716030049/scratchpad/fc-5-logs/ (k1-pre-r2.tsv, build-test.log, clippy.log, guard.log, fmt.log).
TESTY:

Weryfikacja zarzutów i odpowiedzi (wszystkie punkty sprawdzone na 8442250; uwaga: odpowiedzi nie zostały złożone w zleceniu, więc każdy zarzut liczy się jako PRZYJMUJĘ, ale tezy zweryfikowano niezależnie):
- Zarzut 1: po 16-obrona-r2.md klasyfikacja 19 testów p6_d4_gen_progress.rs i 15 przypadków map jest poprawna (potwierdzone: generate w linii 419 i 449, check_case 282-308, river 614-666, vectors-only 231-281 bez wywołań generate). Pomiar PRZED/PO z 16c-pomiar-r2.tsv zgadza się z przeliczeniem (35 wierszy). Luka: w suite_slow jest jeszcze p6_d4_start_city_names (tests/p6_d4_start_city_names.rs: generated_map() wywołuje generate() linia 105; używane w cluster_plan_names_match_web linia 199 i session_start_city_names_match_web linia 274). Nie zmierzono i nie wykluczono. Zob. tabelę K1 niżej. Zarzut: NAPRAW częściowo.
- Zarzut 2: warianty profilu V2 (civ-engine opt-level 2), V3 (opt-level 3 + codegen-units 1), V4 (cand + profile.test lto thin), V5 (cand + deps opt-level 3) zostały zmierzone w 16c-pomiar-r2.tsv na suite_slow i suite_g06 (10 przypadków, user/wall). Pominięcie suite_g01 uzasadnione (ok. 5 s). Eskalacja usunięta z BLOKADY 16-obrona-r2. Zarzut: NAPRAW (wykonane). Nota: 14-operator-r2.md w 8442250 nadal zawiera stary tekst BLOKADY 5 i NASTĘPNY KROK z decyzją właściciela; wymaga adnotacji „zastąpione przez 16-obrona-r2”.
- Zarzut 3: pomiar user PO dla kandydata istnieje w 16c-pomiar-r2.tsv (wiersze cand, 34-35 testów). Suma user 15 przypadków map: base 182,42 s, cand 169,48 s (-7,1 %), zgodna z przeliczeniem. Zarzut: NAPRAW (wykonane).
- Zarzut 4: potwierdzone: tests/p6_d4_gen_progress.rs linie 13-14 to `#![allow(dead_code)]` i pusta linia; include_str wektorów postępu w liniach 35-37; golden set (p6_d4_golden_maps_vectors) w liniach 38-39. Korekta jest w 16-obrona-r2.md; 12-obrona-r1.md zachowane jako historia. Zarzut: NAPRAW (wykonane).

Błędy wykryte przy weryfikacji (nowe ustalenia):
- 16-obrona-r2.md podaje „razem 34 testy zmierzone”, a tabela sum i plik 16c-pomiar-r2.tsv mają 35 wierszy base/cand (19 + 6 w suite_g01 z kontrolą + 5 + 5). Nieścisłość liczby.
- Lista testów złotych map w CI nie jest kompletna: p6_d4_start_city_names (suite_slow) generuje mapy przez generate() i porównuje je z web. Pomija ją zarówno lista pomiarów, jak i zdanie „zakres ograniczony do zmierzonego zbioru”.
- Teza 16-obrona-r2 „15 przypadków = zbiór testów złotych map” jest niepełna z powodu punktu wyżej.
- Wniosek „rozrzut między wariantami ±25-30 %” (16-obrona-r2) wynika z jednego przebiegu każdego wariantu; brak powtórzeń bazy, więc to hipoteza, nie zmierzony rozrzut. Wniosek „żaden wariant nie daje powtarzalnego skrócenia” jest zgodny z danymi tylko w tym zakresie.

Pomiar FC (K1, ponownie na 8442250, prywatne binarki, jeden przebieg na test, --exact, --test-threads=1, toolchain 1.100.1, --locked, CARGO_INCREMENTAL=0, bez debug info; warunki: 4 rdzenie, load ok. 2-4; dane: k1-pre-r2.tsv):
Wall/user w sekundach. Testy generujące mapę: wszystkie 15 przypadków golden (suite_g01/g06/slow) + 17 testów generujących w p6_d4_gen_progress + 3 testy start_city_names (dwa z nich generują).
- suite_g01 p6_d4_golden_maps::p6_d4_76x52_seed_17/4711/86420/314159/765432: wall 0,915 / 0,882 / 1,769 / 0,633 / 1,076; user 0,894 / 0,870 / 1,754 / 0,612 / 1,053
- suite_g01 p6_d4_vectors_cover_5_seeds_and_every_world_type_per_size (kontrola, bez generacji): wall 0,033; user 0,024
- suite_g06 p6_d4_golden_maps_108x74 seed_17/4711/86420/314159/765432: wall 2,433 / 11,020 / 2,015 / 2,769 / 2,400; user 2,408 / 10,954 / 1,890 / 2,720 / 2,303
- suite_slow p6_d4_golden_maps_168x120 seed_17/4711/86420/314159/765432: wall 61,067 / 8,173 / 23,189 / 8,584 / 57,209; user 60,880 / 8,150 / 23,057 / 8,569 / 56,989
- suite_g05 p6_d4_gen_progress (19 testów): wall i user w k1-pre-r2.tsv (suma generujących 17 testów: wall 129,95; user 129,39; kontrole vectors_cover 0,036/0,025 i rounding 0,027/0,019; river_main_only 0,467/0,455; rivers_off 0,392/0,380)
- suite_slow p6_d4_start_city_names::session_start_city_names_match_web: wall 79,601; user 78,013 (generuje mapy)
- suite_slow p6_d4_start_city_names::cluster_plan_names_match_web: wall 40,334; user 40,083 (generuje mapy)
- suite_slow p6_d4_start_city_names::vectors_cover_overlapping_name_pools (kontrola): wall 0,031; user 0,012
Sumy FC: 15 przypadków golden map: wall 184,13 s, user 183,10 s. Wszystkie 38 testów: wall ok. 434 s, user ok. 431 s. Wartości zgodne z 16c-pomiar-r2.tsv w granicach rozrzutu pojedynczych przebiegów (np. 168x120 seed_17: 56,77 s user w tsv, 60,88 s w pomiarze FC).

K2 (wskazówka dispatchu): nie da się zmierzyć „po zmianie”, bo nie było zmiany kodu testów. Potwierdzono brak zmiany (git diff --stat ad37b028e5 HEAD -- rust-port/ pusty). Mutacja oczekiwanej wartości nie była wykonana, bo nie ma zmiany do sprawdzenia; patrz tabela.

K3 (FC, na 8442250, worktree bez zmian):
- cargo +1.100.1 test --locked --test suite_guard: 36 passed, 0 failed, rc=0 (guard.log)
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings: rc=0, Finished `dev` profile [optimized] in 1m 58s (clippy.log)
- cargo +1.100.1 fmt --all -- --check: rc=0 (fmt.log)
- git diff --check ad37b028e5 HEAD: rc=0; git diff --check HEAD (worktree): rc=0
- python3 rust-port/engine/tests/suites/generate.py --check: rc=0

Tabela kryteriów końca (dispatch K1-K3 oraz klauzula GOAL „jeśli nie da się skrócić: raport z liczbami”):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista testów złotych map z czasami PRZED (wall i user) | Pomiar FC: 38 testów (pełna lista wyżej, k1-pre-r2.tsv); 15 przypadków golden + 17 generujących gen_progress + 3 start_city + kontrole | niespełnione: lista w raporcie 16-obrona-r2 nie obejmuje p6_d4_start_city_names (suite_slow, 2 testy generują mapy, 119,9 s wall); FC zmierzył je, ale nie zostały wpisane do raportu ani wykluczone z uzasadnieniem |
| K2: po zmianie ta sama liczba przypadków i asercji; mutacja oczekiwanej wartości czerwieni | Brak zmiany kodu (git diff --stat ad37b028e5 HEAD -- rust-port/ pusty); mutacja nie wykonana | nie da się zmierzyć (brak zmiany); mutacji nie wykonano; traktowane jako nie dotyczy |
| K3: suite_guard, clippy, fmt 1.100.1, git diff --check | suite_guard 36 passed rc=0; clippy -D warnings rc=0; fmt --check rc=0; git diff --check rc=0 | spełnione |
| Klauzula GOAL: jeśli nie da się skrócić bez osłabienia, raport z liczbami | Raport z liczbami (16c-pomiar-r2.tsv, sumy w 16-obrona-r2); cel skrócenia nie osiągnięty, kandydat odrzucony | spełnione jako raport; cel skrócenia niespełniony |

Testy nie wymagane przez dispatch, uruchomione dla kontroli: generate.py --check rc=0 (kontrola zgodności listy suite).

BLOKADY:
1. K1 niespełnione: p6_d4_start_city_names (3 testy w suite_slow, w tym 2 generujące mapy: 79,6 s i 40,3 s wall) nie jest w liście pomiarów ani w wykluczeniach.
2. Liczba testów w 16-obrona-r2 (34) nie zgadza się z tabelą (35 wierszy) ani z zakresem (38 po dodaniu start_city).
3. Stara BLOKADA 5 i NASTĘPNY KROK w 14-operator-r2.md (eskalacja do właściciela) nadal stoją w treści pliku; zastępuje je 16-obrona-r2, ale bez adnotacji.
4. Rozrzut ±25-30 % w wnioskach 16-obrona-r2 nie jest zmierzony (jeden przebieg na wariant), tylko wnioskowany.
5. Cel skrócenia czasu nie został osiągnięty (kandydat -7,1 % user, odrzucony). To nie blokuje raportu z liczbami, ale blokuje READY_FOR_DEPLOY, jeśli właściciel oczekiwał skrócenia.
RUNDY: 2/10 (Final Control, ten sam ID i gałąź; limit nie przekroczony)
NASTĘPNY KROK: Operator (runda 3) dopisuje do raportu K1 trzy testy p6_d4_start_city_names z pomiarem PRZED (wartości FC wyżej lub własny pomiar na tym samym stanie) albo uzasadnia ich wykluczenie z zakresu golden map (wektory web-start-city-names.json, nie golden set); koryguje „34 testy” do liczby zmierzonej; dopisuje adnotację „zastąpione przez 16-obrona-r2” do BLOKADY 5 i NASTĘPNEGO KROKU w 14-operator-r2.md; wyrównuje wniosek o rozrzucie do stanu „hipoteza, jeden przebieg”. Następnie Evaluator r3 i Final Control r3. Bez zmiany kodu i bez decyzji właściciela (żadna z pozycji nie wymaga decyzji człowieka).
DEPLOY/PUSH: NIE WYKONANO

ORZECZENIA PER ZARZUT:
1. NAPRAW (częściowo wykonane w 16-obrona-r2; do dokończenia: p6_d4_start_city_names).
2. NAPRAW (wykonane: warianty V2-V5 zmierzone; nota o niezmierzonym rozrzucie i stara BLOKADA 5 w 14-operator-r2.md).
3. NAPRAW (wykonane: pomiar user PO dla kandydata w 16c-pomiar-r2.tsv; sumy zgodne).
4. NAPRAW (wykonane: korekta w 16-obrona-r2; 12-obrona-r1.md zachowane jako historia).

Werdykt: FAIL, defenseNeeded=true. Powód: lista testów złotych map (K1) jest niekompletna w raporcie, a jednocześnie teza o zakresie jest sformułowana jako pełna. To realna wada raportu, nie kodu; kod silnika nie jest zmieniany.
