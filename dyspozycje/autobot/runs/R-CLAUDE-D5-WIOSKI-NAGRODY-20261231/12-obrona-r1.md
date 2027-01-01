# 12-obrona-r1 — R-CLAUDE-D5-WIOSKI-NAGRODY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WIOSKI-NAGRODY-20261231
GOAL: Poz. 154: nagrody wiosek port vs web na seedach (wektory z pinu 07d2fbd72): każdy rodzaj nagrody i warunek losowania, wejście AI i człowieka. Najpierw istniejące testy wektorowe (rozszerzyć, nie dublować).
COMMIT: b627b2c4dc (poprawki obrony r1, claude-wip/d5-wioski, baza a41b54e48e). Commit raportu tej obrony: patrz pole `commit` w wyniku strukturalnym (dodany po tym commicie).

## Odpowiedzi na zarzuty Evaluatora (11-evaluator-r1.md)

1. PRZYJMUJĘ — spawn bez asercji wejść. Naprawa: wariant (a) z zarzutu.
   - `tests/village_rewards_web_vectors/gen.mjs` (sekcja spawn): każdy scenariusz zapisuje `input` (hutQ, hutR, ownerId, units, impassable, exploredHexes, stackLimit) i `result` z kodu pinu. Wynik `findVillageRewardSpawnHex` z web nie zmienia się (ten sam pin, `cmp` pozostałych kluczy vectors.json = identyczne).
   - `tests/village_rewards_web_vectors.rs`: nowa funkcja `spawn_reference` (kopia reguły `villageRewards.ts:181-228`: dystans 1..=R, nieprzejezdne, zajęcie przez jednostkę spoza garnizonu, stackLimit liczy też garnizon, sort: dystans → odkryte → q → r). Test `spawn_scenarios_follow_pinned_rule` sprawdza: wynik pinu == `spawn_reference(input)` oraz wynik pinu == wynik policzony ręcznie (`expected_spawn_by_name`).
   - Dowód: `cargo +1.100.1 test --locked --test suite_g06 village_rewards` — 6 passed, EXIT 0. Mutacja: w kopii vectors.json wynik `explored-preferred-in-ring` zmieniony na (2,3) → `spawn_scenarios_follow_pinned_rule` FAILED, `left: Some((2, 3)) right: Some((2, 4))`, EXIT 101; plik przywrócony z kopii, `cmp` potwierdza.
   - Pokrycie spawnu w K1 jest teraz: pominięcie zajętego heksu (`occupied-skipped-garnizon-ignored`, wróg na (2,3)), garnizon nie blokuje (ten sam scenariusz: własny garnizon na (2,4) nie blokuje wyboru), stack limit (`stack-limit-counts-garnizon`: garnizon na (2,3) liczony przez stackLimit 1 → (2,4)), pierwszeństwo odkrytych (`explored-preferred-in-ring`), przejście do ringu 2 (`ring1-impassable-goes-to-ring2` → (1,3)), tie-break q/r (`ring1-tie-break-q-r` → (2,3)), brak wyniku (`nothing-free-within-radius`).
   - Zmieniony scenariusz garnizonu: w poprzedniej wersji garnizon stał na (3,2) i nie rozróżniał reguły (q-tie-break dawał ten sam wynik bez względu na garnizon). Dowód: wynik poprzedni (2,4) przy garnizonie na (3,2) był niezależny od zasady garnizonu.

2. PRZYJMUJĘ — K1 jest częściowe. Naprawa: `10-operator-r1.md`, tabela K1: 5 wierszy oznaczonych „NIEPOKRYTE wektorem” (fallback złota bez aktywnych badań `main.ts:31861-31863`; wejście gracza `main.ts:31643`; wejście AI `main.ts:42537`; odkrycie przez zwiadowcę `main.ts:43693`; wejście po animacji `main.ts:43644`, `44148`) i akapit „Status K1: CZĘŚCIOWE”. Nie wyciągam tych warunków do `villageRewards.ts` (to zmiana w `gra/`, poza zakresem i allowlistą; w pinie leżą w `main.ts`, nieuruchamialnym w node). Dowód: `grep -n "CZĘŚCIOWE\|NIEPOKRYTE" dyspozycje/autobot/runs/R-CLAUDE-D5-WIOSKI-NAGRODY-20261231/10-operator-r1.md` (commit b627b2c4dc).

3. PRZYJMUJĘ — kopie reguł w Rust. Naprawa: komentarze przy `expected_pick` (kopia `pickVillageReward`, `villageRewards.ts:79-88`), `expected_exclude` (kopia `shouldExcludeUnitReward`, `villageRewards.ts:113-123`), `spawn_reference` (kopia `findVillageRewardSpawnHex`, `:181-228`), oraz wpis w nagłówku pliku `village_rewards_web_vectors.rs`: „Hand-written copies of pinned rules ... (not generated from the pin ...)”. Dowód: `grep -n "Hand-written copy\|Hand-written copies" rust-port/engine/tests/village_rewards_web_vectors.rs` (3 komentarze + nagłówek).

4. PRZYJMUJĘ — hut 3,3 na sztywno. Naprawa: hut zapisany w `vectors.json` w polu `spawn[].input.hutQ/hutR` (generator, jedno źródło); test czyta go z JSON (`spawn_reference` używa `input["hutQ"]`, `input["hutR"]`). Stała `(3_i64, 3_i64)` usunięta z testu. Dowód: `grep -n "hut_q\|hutQ" rust-port/engine/tests/village_rewards_web_vectors.rs` (tylko odczyt z JSON).

5. PRZYJMUJĘ (częściowo) — nit i18n. Dodano angielski komentarz przy literale `"jednostka"` w `expected_pick`: identyfikator kategorii web (wartość przypięta, nie tekst UI). Pole `u.jednostka` (`UnitRecord`, nazwa pola z portowego `units.json`) nie jest zmieniane: to nazwa pola danych portu, nie nowy tekst. Gate: `check-new-code-en.mjs --mode error` — 0 blokujących, 3 ostrzeżenia nieblokujące, EXIT 0 (wynik poniżej).

6. PRZYJMUJĘ — raport operatora. Dopisano do `10-operator-r1.md` wynik na 1.100.1: `cargo +1.100.1 clippy --test suite_g06 -- -D warnings` — EXIT 0; `rustfmt +1.100.1 --edition 2021 --check` na pliku testu — EXIT 0 (shim zgłasza 1.11.0).

## Zmiany (allowlista: rust-port/engine/tests/**, katalog runu)

- `rust-port/engine/tests/village_rewards_web_vectors/gen.mjs`: sekcja spawn (wejścia w JSON, impassable/explored jako listy, scenariusz garnizonu przebudowany), komentarze.
- `rust-port/engine/tests/village_rewards_web_vectors/vectors.json`: wygenerowany ponownie tym samym generatorem z pinu 07d2fbd72 (esbuild 0.25.10); pozostałe klucze bez zmian (porównane programowo), zmienione tylko `spawn`.
- `rust-port/engine/tests/village_rewards_web_vectors.rs`: nagłówek, komentarze kopii reguł, `spawn_reference`, `expected_spawn_by_name`, test `spawn_scenarios_follow_pinned_rule` (zastępuje `spawn_scenarios_are_geometrically_valid`).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-WIOSKI-NAGRODY-20261231/10-operator-r1.md`: K1 częściowe, wiersz spawnu, wynik 1.100.1.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-WIOSKI-NAGRODY-20261231/12-obrona-r1.md`: ten raport.
- Nie zmieniano: `gra/`, `src/`, `docs/`, `WERSJE.md`, `tests/suites/g06.rs` (generator --check OK, nazwa testu nie zmienia listy plików).

## TESTY

Środowisko: `CARGO_TARGET_DIR=/tmp/claude-0/s/978716030049/scratchpad/wt-wioski/.target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`, toolchain `cargo +1.100.1` (zadany w dispatchu), node v22.24.0, esbuild 0.25.10.

- Regeneracja: `ESBUILD=<esbuild 0.25.10> node rust-port/engine/tests/village_rewards_web_vectors/gen.mjs` — OK, „pick=24 gold=15 exclude=24 spawn=6”; wyniki spawnu: (2,3), (2,4), (1,3), (2,4), (2,4), null.
- `cargo +1.100.1 test --locked --test suite_g06 village_rewards` — 6 passed, 0 failed, EXIT 0 (kompilacja: 4m17s real).
- Mutacja spawnu (opisana w pkt 1): FAILED, EXIT 101; przywrócono, `cmp` OK.
- `cargo +1.100.1 clippy --locked --test suite_g06 -- -D warnings` — EXIT 0.
- `cargo +1.100.1 test --locked --test suite_guard` — 36 passed, 0 failed, EXIT 0.
- `python3 tests/suites/generate.py --check` (z katalogu `rust-port/engine/tests`) — EXIT 0.
- `rustfmt +1.100.1 --edition 2021 --check tests/village_rewards_web_vectors.rs` — 0 różnic po ręcznym zawinięciu trzech asercji (ponowne uruchomienie: 0 „Diff in”).
- `git diff --check` — EXIT 0.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 8a8d6d0ba0 --fallback-base origin/main --own-branch claude-wip/d5-wioski` — 0 blokujących, 3 ostrzeżenia (`.jednostka`, `"jednostka"`, `jednostk` w `.find`), EXIT 0.
- Nie uruchamiano ponownie suite_g08 (zmiana nie dotyka g08); nie uruchamiano natywnej aplikacji ani `gra/`.

## BLOKADY

- Brak wykonania nagrody z wiosek w porcie (K2, zgłoszenie dla D6) — bez zmian, poza zakresem tematu.
- Pięć warunków K1 (fallback złota, wejście gracza, wejście AI, zwiadowca, wejście po animacji) nie ma wektora; wymagałoby wyciągnięcia z `main.ts` do `villageRewards.ts` (zmiana w `gra/`, poza allowlistą). Zapisane jako częściowe — decyzja, czy to wystarcza dla K1, należy do Evaluatora/orkiestratora.
- Atrybucja commitu: patrz 10-operator-r1.md (zadanie podawało `Co-Authored-By: Claude`, nagłówek sesji wymaga `Claude Haiku 5.5`). Tu użyto wartości z dispatchu, zgodnie z poleceniem orkiestratora.

## RUNDY

1/10 (obrona na zarzuty rundy 1; bez nowej rundy poprawkowej przed oceną Evaluatora).

## NASTĘPNY KROK

Evaluator ponownie ocenia z tym samym ID (zarzuty 1-6 wg numeracji powyżej), potem Final Control. Bez push, merge, PR.

DEPLOY/PUSH: NIE WYKONANO
