STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-BARBARZYNCY-RUCH-20261231
GOAL: Poz. 153: 20 tur ruchu i ataków barbarzyńców port vs web na tych samych seedach; test wektorowy (pin 07d2fbd72). Najpierw istniejące testy (rozszerzyć, nie dublować). Obozy nie są w PlayableState (luka D6) - testować funkcje silnika i to, co istnieje.

ZMIANY/COMMIT: commit w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-barb (gałąź claude-wip/d5-barb), SHA w polu `commit` odpowiedzi. Allowlista zachowana (rust-port/engine/tests/**, katalog runu). Pliki:
- rust-port/engine/tests/barbarian_moves_gen_web_vectors.mjs (NOWY): generator wektorów z KODU WEBA. Ładuje moduł `gra/src/game/barbarians.ts` @ 07d2fbd72 przez `git archive` do katalogu tymczasowego, transpiluje TypeScriptem na żądanie (wszystkie importy względne, JSON), importy niewzględne (three.js itd.) zastępuje atrapami. Wywołuje `decideBarbarianMoves` (barbarians.ts:1820) na 4 seedach x 20 tur.
- rust-port/engine/tests/fixtures/barbarian_moves_web_vectors_07d2fbd72.json (NOWY): wejścia każdego kroku (jednostki barbarzyńców, jednostki graczy, miasta, obozy) i komendy webowe.
- rust-port/engine/tests/barbarian_moves_web_vectors.rs (NOWY): replay tych samych wejść na porcie (`decide_barbarian_moves`, rust-port/engine/src/domain/barbarians.rs:788); porównanie komend; przypięte liczby znanej luki (stałe KNOWN_*).
- rust-port/engine/tests/suites/g04.rs (ZMIANA GENEROWANA przez tests/suites/generate.py: rejestracja nowego pliku w grupie g04; generate --check OK).
Kodu w src/ ani w gra/ NIE zmieniono.

TESTY:
- PRZED (pomiar R1 na tym samym kodzie produkcyjnym, bez zmian w src; log: /tmp/claude-0/s/978716030049/scratchpad/barb-logs/pre.log): suite_g08 493 passed / 0 failed (151.84 s); suite_g11 349 passed / 0 failed / 4 ignored (80.55 s); suite_g12 390 passed / 0 failed (77.14 s; zawiera barbarians.rs). Czas CPU (user) nie był zbierany osobno dla bramek.
- PO (ta runda):
  - cargo test --test suite_g04 barbarian_moves: 2 passed (fixture_matches_the_documented_shape, port_replays_web_barbarian_moves_on_twenty_turns). Wynik pomiaru: 7/80 kroków identycznych z webem; klasy rozbieżności: different-count 26, same-count-different-command 47.
  - cargo test --test suite_g04 (pełna grupa po zmianach): 512 passed / 0 failed / 0 ignored (74.00 s wall, na współdzielonych rdzeniach; poprzednio 510 testów + 2 nowe). Kompilacja testów: 3m01s.
  - cargo test --test suite_guard: 36 passed / 0 failed (rejestracja, brak dubla w krokach CI).
  - Mutacja czerwieni (K3): w kopii testu przypięcie KNOWN_IDENTICAL_STEPS zmienione 7 -> 8 => FAILED (`left: 7, right: 8`, asercja tests/barbarian_moves_web_vectors.rs:234). Plik przywrócony z kopii i zweryfikowany cmp; po przywróceniu test zielony.
  - Bramki lintu: rustfmt 1.100.1 --check na nowym pliku: OK. cargo +1.100.1 clippy --test suite_g04 -- -D warnings: bez ostrzeżeń.
  - python3 tests/suites/generate.py --check: OK. git diff --check: OK. node --check generatora: OK. Brak polskich znaków w nowych plikach (grep).
  - Nie uruchamiano bramek g08/g11/g12 ponownie: kod produkcyjny i te grupy nie zmieniły się (zmiana tylko w g04).
- Build: npm nie był potrzebny. Katalog CARGO_TARGET_DIR (.target w worktree) usunięto po bramkach; katalog tymczasowy generatora sprząta się sam; katalog webpin w scratchpadzie usunięto.

WYNIK PORÓWNANIA (K1/K2) - pin 07d2fbd72, 4 seedy x 20 tur, płaska mapa Rownina (koszt ruchu 1 w obu modelach), 4 jednostki barbarzyńców (jedna ranna 0.2, jedna bez obozu), 3 jednostki graczy (jedna na mieście), 2 miasta, 2 obozy. Gracze stoją w miejscu, ataki usuwają cel.
Różnica zmierzona: 73 z 80 kroków różni się od webu. Mechanizmy (ustalenia z plik:linia; zaznaczono, które kroki są potwierdzone, a które to hipoteza):
1. Wybór kroku ścieżki (tie-breaking): web liczy ścieżkę Dijkstrą (computePath, units/setup.ts:1019, computePathImpl:1030), a krok bierze z firstStep (barbarians.ts:820-830). Port bierze pierwszy krok z BFS (barbarians.rs:656 path_step) z tą samą kolejnością sąsiadów co web (HEX_NEIGHBORS barbarians.ts:786 = barbarians.rs DIRECTIONS). POTWIERDZONE na 1 kroku: seed 1 krok 0 (tura 6), jednostka 102 (ranna, odwrót do obozu 0,3): web (-1,2) i port (0,1) są OBA w odległości 2 od obozu - to remis, wybór zależy od porządku kolejki, nie od logiki. HIPOTEZA (niezweryfikowana): ta sama przyczyna dla jednostki 104 (web (1,3), port (1,2)); nie zweryfikowano pozostałych kroków z klasy 73.
2. Blokada obcych miast: web dodaje `addForeignCityBlocks` do zajętości (barbarians.ts:1957 w pętli ruchu; także 2680 w sekcji morskiej), port buduje `occupied` tylko z pozycji jednostek (barbarians.rs:826-829) - miasta gracza nie są blokowane dla ścieżki. Dotyczy kroków, w których ścieżka przechodzi przez miasto gracza (w tym scenariuszach z miastem 301 na (7,0)).
3. Różna liczba komend (26 kroków) - ŚLEDZENIE PRZYCZYNY (plik:linia, dwa kroki potwierdzone w kodzie):
   a) seed 1, krok 1 (tura 7), jednostka 101 (zdrowa, pozycja (-1,3), obóz 1 w (0,3), odległość 1 od obozu).
      Web: brak komendy dla 101. Jednostka 102 (ranna, (-1,2), obóz 1, odległość 2) dostaje komendę zbiórki
      move->(0,2) (oczekiwane w fixture), więc `rallyCampIds` zawiera '1' (barbarians.ts:1922-1926), a pętla
      celów pomija każdą jednostkę z campId '1': barbarians.ts:1950 `(unit.campId !== undefined && rallyCampIds.has(unit.campId)) continue`.
      Port: barbarians.rs:822 sprawdza tylko `rallied_ids.contains(&unit.id.get())` (id jednostki, nie obóz),
      więc 101 przechodzi dalej i dostaje Move->(0,3) (wynik testu: `port [Move { unit: 102, q: 0, r: 2 }, Move { unit: 101, q: 0, r: 3 }, ...]`).
   b) seed 3, krok 0 (tura 6), jednostka 101 (zdrowa, pozycja (3,2), obóz 1 w (3,3), sąsiad wroga 202 w (4,2)).
      Web: brak komendy dla 101, także brak ataku. Jednostka 102 (ranna, (5,5), obóz 1) dostaje komendę zbiórki
      move->(4,5) (oczekiwane w fixture), więc campId '1' jest w `rallyCampIds`, a barbarians.ts:1950 pomija 101
      PRZED sprawdzeniem sąsiedniego wroga (barbarians.ts:1980-1984).
      Port: barbarians.rs:856 wydaje Attack 101->202 (brak pominięcia obozu, ta sama luka co w a).
   Wniosek: co najmniej dla kroków a) i b) przyczyną jest brak w porcie pominięcia całego obozu z aktywną zbiórką
   (web barbarians.ts:1950 vs port barbarians.rs:822). Pozostałe 24 kroki z klasy different-count NIE są prześledzone:
   pozostają OTWARTĄ POZYCJĄ (nie zakładamy, że ta sama przyczyna wyjaśnia wszystkie).
4. Kolejność/priorytety: zgodne co do kolejności (odwrót -> atak sąsiada -> pościg) - web barbarians.ts:1963, 1975, 1988; port barbarians.rs:832, 850, 886. Różnice w priorytetach nie były przedmiotem tego pomiaru (dane wejściowe nie wywołują all-in, bo warAllIn=undefined).
5. Nieobsłużone po stronie portu (poza zakresem tej rundy, znane z R1): all-in na stolicę (barbarians.ts:1882, flaga WAR_ALLIN_CAPITAL_ENABLED; port nie ma odpowiednika w decide_barbarian_moves); pamięć odwiedzonych miast z `skipDefenselessCities` (barbarians.ts:1857, port używa cleared_city_ids barbarians.rs:886-900 - różny model: web filtruje per jednostka w pętli 1988+, port przez zbiór); limit osierocenia (web orphanedAtTurn w pętli, port barbarians.rs:866-870); koszty terenu i budżet ruchu (web barbarians.ts:830 `farthestStepWithinBudget(path, unit.ruchLeft, ...)`, definicja ai-move-range.ts:61; port brak kosztów: barbarians.rs:656-694 path_step to BFS tylko z przechodniością terenu, bez kosztu; barbarians.rs:258 `movement_left: u32` jest w porcie bramką `> 0` (barbarians.rs:743, 818), nie budżetem).
Obozy nie są w PlayableState (D6): test działa na funkcjach silnika, zgodnie z GOAL.

Ograniczenia pomiaru (jawnie): scenariusze na płaskim terenie, bez all-in, bez rzek/lasów/miast barbarzyńskich, gracze statyczni, brak tur pełnej pętli. Pamięć jednostek przenoszona przez port między krokami z własnej logiki; rozbieżności mogą się kumulować po pierwszej różnicy (pierwsza: seed 1 krok 0, jednostka 102).

BLOKADY:
1. Rozbieżność portu od webu jest realna i duża (73/80 kroków). To NIE jest błąd tego testu: test ją mierzy i przypina. Naprawa portu (tie-breaking ścieżki, blokada miast, all-in, pamięć) to osobne tematy poza allowlistą tej rundy (src/ nie zmieniano).
2. Decyzja właściciela (poza zakresem agenta): czy przypięta luka ma zostać jako stan akceptowany do czasu osobnych tematów, czy port ma być dopasowany (wtedy KNOWN_* do zmiany).

RUNDY: 2/10 (runda 1 BLOCK: brak wektorów; runda 2 - wektory i lista różnic, zgodnie z Dopiskiem D5 po r1).

NASTĘPNY KROK: Evaluator (weryfikacja: czy przypięcia KNOWN_* i lista plik:linia są zgodne z kodem na commicie), potem Final Control. Zalecane osobne tematy: (a) tie-breaking ścieżki barbarzyńców vs computePath (rust path_step vs web Dijkstra), (b) blokada obcych miast w decide_barbarian_moves, (c) all-in na stolicę (poza zakresem D5). Po każdej naprawie zmienić KNOWN_IDENTICAL_STEPS / KNOWN_DIFFERENT_COUNT / KNOWN_SAME_COUNT_DIFFERENT_COMMAND w tym samym commicie.

DEPLOY/PUSH: NIE WYKONANO
