STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-BARBARZYNCY-RUCH-20261231
GOAL: Poz. 153: 20 tur ruchu i ataków barbarzyńców port vs web na tych samych seedach; test wektorowy (pin 07d2fbd72). Obozy nie są w PlayableState (luka D6) - testowane funkcje silnika.
ZMIANY/COMMIT: FC nie zmienia kodu i nie commituje. Badany stan: 9a9e65d430a5233d382429b10eb035dbf18f97b3 (claude-wip/d5-barb, baza 0b7ffe755f, merge-base zgodny). Zakres diff 0b7ffe755f..9a9e65d: 8 plików, wszystkie w allowliście (rust-port/engine/tests/** oraz katalog runu). Brak zmian w rust-port/engine/src/ i w gra/. Pliki: tests/barbarian_moves_gen_web_vectors.mjs, tests/barbarian_moves_web_vectors.rs, tests/fixtures/barbarian_moves_web_vectors_07d2fbd72.json, tests/suites/g04.rs (rejestracja), oraz 4 pliki runu (00-dispatch, 10-operator-r1, 14-operator-r2, 16-obrona-r2).
WORKTREE FC: /tmp/claude-0/s/978716030049/scratchpad/fc-ARBARZYNCY-RUCH-20261231-r2 (detached, 9a9e65d), usunięty na końcu.

## TESTY (pomiary FC na 9a9e65d)
- git fetch origin rust-port-wip/civ3-claude-20261220: OK. git show claude-wip/d5-barb:...00-dispatch.md: odczytany.
- Regeneracja wektorów z kodu web: `TYPESCRIPT_MODULE=<ts-obozy>/node_modules/typescript node rust-port/engine/tests/barbarian_moves_gen_web_vectors.mjs > /tmp/.../fc-r2-regen.json`, exit 0; `cmp` z committed fixture: IDENTICAL (102588 B).
- `cargo +1.100.1 test --locked --test suite_g04 barbarian_moves`: 2 passed. Wynik wydruku: 7/80 steps identical; mismatch classes {different-count: 26, same-count-different-command: 47}.
- `cargo +1.100.1 test --locked --test suite_g04` (pełna grupa): 512 passed / 0 failed / 0 ignored.
- `cargo +1.100.1 test --locked --test suite_guard`: 36 passed / 0 failed.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: exit 0 (Finished, bez ostrzeżeń).
- `cargo +1.100.1 fmt --all -- --check`: exit 0.
- `python3 tests/suites/generate.py --check` (w rust-port/engine): exit 0, "grupy i Cargo.toml zgodne z generatorem".
- `git diff --check 0b7ffe755f 9a9e65d`: exit 0.
- `node --test tools/i18n/check-new-code-en.test.mjs`: 122 pass / 0 fail. `node tools/i18n/check-new-code-en.mjs --mode error --base 0b7ffe755f --fallback-base origin/main --own-branch claude-wip/d5-barb`: 0 hit(s), 0 warning(s), exit 0.
- Mutacja czerwieni (kopia testu, KNOWN_IDENTICAL_STEPS 7 -> 8): FAILED, `left: 7, right: 8`, asercja tests/barbarian_moves_web_vectors.rs:234. Plik przywrócony z kopii, cmp OK, git status czysty.

## K1: TABELA KRYTERIÓW (dispatch + dopisek rundy 2)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a wektory z uruchomionego kodu web (skrypt w repo testów) | generator barbarian_moves_gen_web_vectors.mjs na TS z katalogu scratchpad, exit 0; cmp z fixture: IDENTICAL | spełnione |
| K1b porównanie ruchu i ataku na kilku seedach | 4 seedy x 20 tur = 80 kroków; test: 7/80 identical; different-count 26, same-count-different-command 47 | spełnione (porównanie wykonane, wynik: 73/80 różni się) |
| K1c albo jasne wskazanie, czego port nie ma (plik:linia) | all-in: web barbarians.ts:1882-1885 (allInTargets), port: grep allin/all_in w barbarians.rs = 0; obce miasta: web barbarians.ts:1957 i 2680 (addForeignCityBlocks), port occupied tylko z jednostek barbarians.rs:826-830; osierocenie: barbarians.rs:866-870; koszty ruchu: path_step barbarians.rs:656-694 (BFS bez kosztu), movement_left: barbarians.rs:258 bramka > 0 (743, 818), web barbarians.ts:830 | spełnione |
| K1d dopisek r2: wektory pojedynczej decyzji (decide_barbarian_moves), kilka seedów i scenariuszy, do 20 kroków | test replays decide_barbarian_moves (barbarians.rs:788) per krok, 4 seedy x 20 kroków | spełnione |
| K1e dopisek r2: pozostałe (pętla tury, all-in, obce miasta) jako lista plik:linia potwierdzona w kodzie | patrz K1c; brak pętli tury: decide_barbarian_moves nie ma pętli tur (funkcja jednoturowa); lista zgodna z kodem w punktach sprawdzonych przez FC | spełnione w zakresie sprawdzonym przez FC (patrz "Nie zmierzono") |
| K2 różnice z plik:linia (przynajmniej jedna klasa prześledzona lub wprost otwarta pozycja) | FC zweryfikował 4 kroki w fixture i wydruku testu (sekcja ZARZUTY, zarzut 1) oraz wzory linii z raportu w kodzie | spełnione |
| K2 bez zmian w src | git diff --name-only 0b7ffe755f 9a9e65d: 0 plików w src/ i gra/ | spełnione |
| K3 mutacja czerwieni | 7 -> 8: FAILED left 7 right 8, tests/barbarian_moves_web_vectors.rs:234 | spełnione |
| K3 clippy 1.100.1 | cargo +1.100.1 clippy --locked --all-targets -- -D warnings: exit 0 | spełnione |
| K3 fmt 1.100.1 | cargo +1.100.1 fmt --all -- --check: exit 0 | spełnione |
| K3 suite_guard | suite_guard: 36 passed | spełnione |
| K3 generate --check | generate.py --check: exit 0 | spełnione |
| K3 git diff --check | exit 0 | spełnione |
| K3 check-new-code-en (nazwy i komentarze po angielsku) | check-new-code-en.mjs: 0 hit(s), 495 linii dodanych w zakresie w 3 plikach | spełnione |

Nie zmierzono (osobno, z powodem):
- Pełne sprawdzenie każdego punktu listy różnic z dopisku r2 poza zarzutami: FC nie prześledził wszystkich pozycji listy (np. kolejność priorytetów, pamięć skipDefenselessCities, limit osierocenia w kodzie poza liniami podanymi w raporcie). Uznano za sprawdzone punkty podane z liniami, których numery i treść FC potwierdził (patrz tabela K1c).
- Czas CPU (user) bramek: kryterium pomocnicze dispatchu, nie kryterium końca; pomiar czasu nie był porównywalny z innymi tematami (współdzielone rdzenie).
- CI-owa linia "Clippy (slow targets)" (suite_slow, p6_d4_relief_seeds) nie była uruchomiona: test nowy należy do grupy g04 (nie wolnej), objęty clippy --all-targets.

## ZARZUTY (rozstrzygnięcie)

1. NAPRAW (zarzut zasadny, poprawka wykonana w 9a9e65d i potwierdzona).
   Sprawdzone: fixture seed 1 krok 1 (tura 7): jednostka 101 (-1,3), obóz 1 (0,3), brak komendy web, jednostka 102 w obozie 1 dostaje move (0,2) => campId "1" w rallyCampIds (web barbarians.ts:1922-1926; pominięcie barbarians.ts:1950). Port (wydruk testu): Move 101->(0,3) (barbarians.rs:822 sprawdza tylko rallied_ids). Seed 3 krok 0 (tura 6): jednostka 101 (3,2), wróg 202 (4,2) sąsiad, web brak ataku, port Attack 101->202 (literał barbarians.rs:854-857, target_unit_id w linii 856). Raport oznacza pozostałe 24 kroki jako OTWARTA POZYCJA (zgodnie z wymaganiem zarzutu).
   Nit (nieblokujący): odwołanie "barbarians.rs:856" wskazuje pole target_unit_id, pełny literał Attack to 854-857.

2. NAPRAW (zarzut zasadny, poprawka wykonana w 9a9e65d).
   Nagłówek sekcji "Mechanizmy" zmieniony na ustalenia z plik:linia z oznaczeniem potwierdzone/hipoteza. Potwierdzone (FC: wydruk testu "seed 1 step 0 turn 6: web Move 102->(-1,2), port Move 102->(0,1)"; geometria: hex distance (-1,2)->(0,3)=2 i (0,1)->(0,3)=2, remis) - potwierdzone jest istnienie remisu i rozbieżność wyniku. Nieblokująca uwaga do sformułowania: raport pisze, że wybór "zależy od porządku kolejki, nie od logiki". Porządek sąsiadów zgodny (web barbarians.ts:786 HEX_NEIGHBORS = port barbarians.rs:25-33 DIRECTIONS, potwierdzone), ale mechanizm kolejki Dijkstry (units/setup.ts:1019, computePathImpl:1030) nie został prześledzony krok po kroku; przyczyna "kolejka" pozostaje wnioskiem, nie udokumentowanym śladem.

3. NAPRAW (zarzut zasadny, poprawka wykonana w 9a9e65d i zweryfikowana).
   "port barbarians.rs:~860-870" zastąpione zakresem barbarians.rs:866-870 (orphan): potwierdzone (linia 866 let orphaned, 868 if orphaned). "port brak kosztów" zastąpione miejscem: barbarians.rs:656-694 path_step (potwierdzone: BFS sprawdza tylko passable/occupied, bez kosztu), barbarians.rs:258 movement_left: u32, bramki > 0 w 743 i 818 (potwierdzone), web barbarians.ts:830 farthestStepWithinBudget, definicja gra/src/game/ai-move-range.ts:61 (potwierdzone).

## ZAKRES I OGRANICZENIA
- Raport 14-operator-r2.md przeczytany tylko w części dotyczącej zarzutów (sekcje WYNIK PORÓWNANIA i BLOKADY). Pełnej treści katalogu runu nie czytano.
- Pozostałe odniesienia raportu (punkt 4: barbarians.ts:1963/1975/1988, barbarians.rs:832/850/886; barbarians.ts:1980-1984; barbarians.ts:2680; units/setup.ts:1019/1030) sprawdzone na pinie/commicie: numery linii zgodne.

## BLOKADY
Brak blokad FC. Decyzja właściciela (z raportu, pkt BLOKADY 2): czy przypięta luka zostaje jako stan akceptowany, czy port ma być dopasowany - poza zakresem FC, nie jest to DECISION_REQUIRED tematu (web rozstrzyga; zadanie testowe pinuje stan).

## RUNDY
2/10 (FC runda 2).

## NASTĘPNY KROK
Orkiestrator: integracja wg obiegu (FC nie integruje). Uwaga nieblokująca: sformułowanie mechanizmu w pkt 1 raportu (patrz zarzut 2).

## WERDYKT
PASS-WITH-NOTES. defenseNeeded=false. Ustalenia do naprawy przed integracją: brak.

DEPLOY/PUSH: NIE WYKONANO
