# Evaluator, runda 4: R-CLAUDE-D4-RELIEF-SEEDY-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-RELIEF-SEEDY-20261223
GOAL: Dla tych samych genOpts i seeda mapa portu jest identyczna z mapą webu także na seedach zgłoszonych jako rozbieżne, a dowodzi tego test z tymi seedami.
ZMIANY/COMMIT: Oceniany commit 9080e3d753e2b9985734ea4d516622a184058b40 (gałąź claude-wip/d4-relief-seedy). Evaluator nie zmieniał kodu i nie commitował. Worktree oceny: eval-D4-RELIEF-SEEDY-20261223-r4 (detached, usunięty po ocenie). Zakres tematu liczony względem wip-parenta 7f1d495c7 (diff względem 950d8474 zawiera scalone cudze tematy, tak jak w FC r3): 20 plików, wszystkie w allowliście:
- rust-port/engine/src/domain/mapgen/generate.rs (src, allowlista)
- rust-port/engine/src/domain/mapgen/deposits.rs (src, allowlista; runda 4, tylko komentarze, zgodnie z F2 FC r3)
- rust-port/engine/tests/p6_d4_relief_seeds.rs (allowlista)
- rust-port/engine/tests/p6_d4_relief_seeds_vectors/{canon.rs, gen_relief_seeds.mjs, rand-1548-window.txt, web-relief-seeds.json} (allowlista vectors/**)
- dyspozycje/autobot/runs/R-CLAUDE-D4-RELIEF-SEEDY-20261223/** (allowlista runs/**)
Nie dotknięto gra/, playable*.rs, map_generator.rs ani innych plików mapgen. Diff rundy 4 (f3246489e..9080e3d75) w rust-port: wyłącznie linie `///` i `//` (diff -U0 sprawdzony linia po linii), bez zmian kodu wykonawczego.

TESTY:
Ustalenia FC r3 (F1, F2) sprawdzone i zamknięte:
- F1 (końcowy TAB w sweep-konfiguracje.tsv): 55 linii, każda 12 pól (także nagłówek); kolumny 1-11 identyczne z f3246489e (cmp po cut -f1-11); 37 wierszy zgodna|zgodna ma w kolumnie 12 znak "-"; zero końcowych TAB. `git diff --check f3246489e..9080e3d75` rc=0; `git diff --check 7f1d495c7..9080e3d75` rc=0.
- F2 (linie pinu): wszystkie 28 numerów z listy w deposits.rs:150-155 to linie `delete (…).zloze` w gen-helpers.ts @07d2fbd72 (sprawdzone grepem), a 12347, 12614, 12663 leżą odpowiednio w prepareTerrainForDeposit (od 12345), stripDepositsFromWater (od 12608) i relocateForestHorses (od 12634). Wszystkie 28 linii leży w funkcjach relief/coast/Earth/woda (forceReliefTypeInCell … purgeOceanInsideEarthLandMask). Sygnatury: strip_deposits_from_water i relocate_forest_horses przyjmują &mut DepositMeta (coverage.rs:203, :237), prepare_terrain_for_deposit przyjmuje meta: &mut DepositMeta (deposits.rs:573; w raporcie operatora podano 566, czyli numerację sprzed dopisania 7 linii komentarza). Wszystkie 22 nazwane funkcje web istnieją w porcie (fn ... def=1).
- Komentarz generate.rs:100 podaje gen-helpers.ts:57-64; funkcja mulberry32 kończy się w linii 65, a zakres 57-64 obejmuje ciało `return () => {...};`. Bez znaczenia dla zgodności.
- Żadna nowa linia w diffie Rust nie przekracza 100 znaków.

Kryteria i bramki mierzone przez Evaluatora na 9080e3d75 (świeży worktree, CARGO_INCREMENTAL=0, CARGO_BUILD_JOBS=2, target usunięty po bramkach):
- cargo fmt --check (rust-port/engine): rc=0.
- cargo clippy --locked --all-targets -- -D warnings: rc=0 (6m46s).
- cargo test --lib each_marker_variant_picks_its_rand_stream_and_deposit_sync: 1/1 ok.
- cargo test --test p6_d4_relief_seeds rand_: 3/3 ok (rand_web_stream_1548_matches_the_web_around_call_4917759, rand_exact_stream_1548_matches_the_marker_1_stream_around_call_4917759, rand_streams_of_seed_1548_agree_before_call_4917759_and_split_at_it).
- cargo test --test p6_d4_relief_seeds (pełna suita): 24/24 ok, 0 ignored, 324.89 s (operator r3: 239 s; FC r3 i Obrona r3: 556 s pod obciążeniem).
- cargo test --test p6_d4_golden_maps: 6/6 ok (5.87 s).
- cargo test --test p6_d4_genopts_session: 11/11 ok (79.46 s), w tym marker 0 i 1 bez zmian map.
- #[ignore] w p6_d4_relief_seeds.rs: 0.
Niezależna weryfikacja wektora: rand-1548-window.txt (101 wierszy, wywołania 4917700..4917800) porównany z r2-evidence/R-values-web-calls i R-values-port-calls: 0 niezgodności w kolumnie web i 0 w kolumnie port (dokładne u32).
Nie uruchamiane ponownie przez Evaluatora: p6_d4_golden_maps_108x74, p6_m18_a/b_generate, p6_m05*, p6_m00_skeleton. Powód: runda 4 nie zmienia kodu wykonawczego (diff -U0 powyżej), a FC r3 zmierzył je na f3246489e (kod wykonawczy identyczny).

Zgodność z kryteriami dispatchu (stan po rundzie 4):
- K1.1 (konfiguracje z KONTEKSTU): zgodne (test 24/24).
- K1.2 (>=40 konfiguracji, 4 typy, udziały lądu, relief): 54 wiersze w sweep-konfiguracje.tsv, spełnione liczebnie.
- K1.2b (faza każdej rozbieżności): NIE SPEŁNIONE W DOKUMENTACJI. Patrz finding 2.
- K1.3 (naprawy z linią pinu): spełnione po F2.
- K1.4 (nowy test z wektorami, bez #[ignore]): spełnione, 24/24.
- K1.5 (dowód przyczyny przez mutację): spełnione wg FC r3 (16 czerwonych po wyłączeniu sync); nie powtarzałem mutacji.
- K1.6 (zielone): spełnione w zakresie zmierzonym przez Evaluatora (patrz wyżej).

BLOKADY: brak blokad technicznych. Findings 1-3 poniżej są do naprawy przez Obronę przed FC; żadne nie zmienia zachowania kodu.

ODPOWIEDZI NA ZARZUTY: brak zarzutów FC do odpowiedzi w tej rundzie (F1, F2 zamknięte).

## Ustalenia Evaluatora (do Obrony, defenseNeeded=true)

1. dyspozycje/autobot/runs/R-CLAUDE-D4-RELIEF-SEEDY-20261223/sweep-konfiguracje.tsv:12 (wiersz nr 11, sweep-malenki-kontynenty-1548-l80-rmedium): kolumna 10 "port_vs_web_biezacy_kod" nadal ma ROZBIEZNA. Wartość pochodzi z pomiaru rundy 1 (kod sprzed WebMulberry32). Po naprawie rundy 2 (b7da85f3d) ta konfiguracja jest zgodna z webem: test p6_d4_relief_sweep_malenki_kontynenty_1548_l80_medium przechodzi na 9080e3d75, a rundy 2 i 3 mierzyły zgodność. Oczekiwana poprawka: ustawić kolumnę 10 na "zgodna" z adnotacją, na którym commicie i w której rundzie pomiar wykonano, albo rozdzielić kolumny "kod rundy 1" i "kod po rundzie 2". Dla pozostałych wierszy bez zmian. Wiersz po poprawce ma nadal 12 pól.

2. dyspozycje/autobot/runs/R-CLAUDE-D4-RELIEF-SEEDY-20261223/sweep-konfiguracje.tsv:1 (nagłówek) i raport: kryterium K1.2b (każda rozbieżność ma ustaloną fazę generatora) nie ma śladu w danych. Kolumna 12 podaje części mapy, a nie fazę. Faza 1548 jest opisana w 14-operator-r2.md (strumień rand, wywołanie 4917759). Fazy 17 wierszy rozbieżnych w kolumnie 11 wynikają z mutacji sync_deleted z FC r3, a nie z zapisanego pomiaru fazy. Ten punkt FC r3 oznaczył NIE ZMIERZONO i runda 4 go nie adresowała. Oczekiwana poprawka: dopisać kolumnę "faza" (albo odsyłacz do sekcji raportu) dla każdego wiersza z ROZBIEZNA w kolumnie 11, z jawnym wskazaniem, że dla wierszy proxy fazę ustalono mutacją, a nie instrumentacją. Alternatywnie w raporcie operatora zapisać, że K1.2b nie jest spełnione dokumentacyjnie.

3. rust-port/engine/src/domain/mapgen/generate.rs:17-18 (komentarz modułu `//!`): "One shared Mulberry32 stream ([`GenRng`]) is threaded through every call..." jest nieaktualny od rundy 3, bo są dwa strumienie (RandStream::Exact dla znacznika 1, RandStream::Web dla znacznika 2). Ten nit zgłosił już Evaluator r3 (pkt C w 20-obrona-r3.md) i nie został naprawiony. Oczekiwana poprawka: zmienić zdanie na opis dwóch strumieni, bez zmiany kodu.

## Uwagi bez wymogu poprawki (do odnotowania, nie ustalenia)

- Zakres src rundy 3 (dispatch: "Zakres zmian w src: tylko generate.rs") jest przekroczony komentarzem w deposits.rs w rundzie 4. FC r3 F2 wymagał tego wprost, a allowlista dopuszcza deposits.rs. Akceptuję jako zgodne z poleceniem FC.
- 22-operator-r4.md podaje sygnaturę prepare_terrain_for_deposit w deposits.rs:566. Bieżący numer to 573 (po dopisaniu 7 linii komentarza w R4). Nit w raporcie.
- Trailer commita: Co-Authored-By: Claude Haiku 5.5 zgodnie z atrybucją sesji. Dispatch i BLOKADA 1 (r3) wymieniają Opus 5.6. Decyzja orkiestratora, nie Evaluatora.
- Komentarz deposits.rs:150-155 mówi o "replayed web deletions", czyli że sync odtwarza usunięcia z tych 28 linii. Funkcje są w porcie, ale równoważności każdej linii nie sprawdzałem (tylko istnienie funkcji i zgodność listy z pinem).

## Zachowanie ocenianej paczki

Runda 4 jest poprawna co do F1 i F2 z FC r3. Kod wykonawczy nie zmienił się. Pozostałe wady są w danych i komentarzach tematu (findings 1-3). Wszystkie bramki zielone na 9080e3d75. Dwa punkty wymagają Obrony przed FC: finding 1 (stale wynik w TSV) i finding 3 (nieaktualny komentarz w generate.rs). Finding 2 jest zaległością kryterium K1.2b.

RUNDY: 4/5. Po ewentualnym FAIL pozostaje runda 5/5 (ostatnia). Ta ocena nie jest FAIL, więc runda 5 nie jest wymagana, o ile Obrona naprawi findings 1 i 3 na tej samej gałęzi.

NASTĘPNY KROK: Obrona r4 (ten sam ID) usuwa findings 1-3 bez zmiany zachowania kodu, potem Final Control dla zakresu F1-F2 oraz findings 1-3. Decyzje dotyczące K1.2b i trailera po stronie kierownika działu i orkiestratora. Push -fc, PR i integracja nie są wykonywane przez Evaluatora.

DEPLOY/PUSH: NIE WYKONANO
