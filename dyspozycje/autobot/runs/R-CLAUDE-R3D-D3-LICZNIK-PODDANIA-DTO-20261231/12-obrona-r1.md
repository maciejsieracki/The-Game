STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231
GOAL: Usunąć dwa zarzuty Evaluatora r1: (1) czerwona bramka i18n-kod-en, (2) niezgodna z webem trudność hpFrac dla właścicieli miast-państw, która była podana jako „JEST” w tabeli K1. Bez zmiany reguł rozgrywki (zakres D6).
ZMIANY/COMMIT: 4798c14c9657d3ba0a646afe89ca8564c5d7d5a5 (gałąź claude-wip/d3-licznik-poddania, na 499cd20885; commit poprawkowy, nie wypchnięty).
  Allowlista commita: rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/siege_forecast.rs, rust-port/engine/tests/siege_forecast_state.rs, rust-port/engine/tests/siege_forecast_web_vectors.rs, rust-port/view-model/src/lib.rs, rust-port/view-model/src/siege_forecast.rs, src-tauri/frontend-v2/src/controller/bridgeTypes.ts, src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts, src-tauri/frontend-v2/src/controller/commands.ts, src-tauri/frontend-v2/src/controller/siegeForecast.test.mjs, src-tauri/frontend-v2/src/controller/siegeForecast.ts, tools/i18n/kod-en-dopuszczenia.tsv, dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231/10-operator-r1.md. Razem 13 plików, 133+ / 115-. gra/ nietknięte. git diff --check OK.
  Nie dodano: 11-evaluator-r1.md (untracked, cudzy), 12-obrona-r1.md (untracked, ten raport).
TESTY:
  - i18n: `node tools/i18n/check-new-code-en.mjs --mode error --base 8a8d6d0ba0 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push --check-merged-side` → PRZED: EXIT 1, 89 hit(s). PO: EXIT 0, "0 hit(s); 0 warning(s); 1629 in-scope added line(s) in 16 file(s); quoted 1; allowed 2".
  - cargo fmt -- --check (rust-port/engine i rust-port/view-model): OK (view-model poprawiony rustfmt, jedna linia KNOWN_SIEGE_FORECAST_GAPS).
  - cargo test (rust-port/view-model, cała paczka): wszystkie testy zielone (np. 4/3/4/6/9/13/18/… passed, 0 failed).
  - cargo test --lib siege_forecast (civ-engine): 0 w lib (filtr), zielone.
  - cargo test --test suite_g03 siege_forecast (state, 13 passed), --test suite_g12 siege_forecast (wektory weba, 3 passed), --test bridge_contract siege (3 passed).
  - frontend-v2: `node --experimental-strip-types --test src/controller/siegeForecast.test.mjs` → 8/8 pass; `npx tsc --noEmit` → EXIT 0.
  - Nie ponowiono (poza zakresem tej rundy): clippy -D warnings, cargo +1.88.0 check, testy src-tauri, bridge-contract-cjs, pełne testy engine. Target dir (wt-podd/.target) usunięty po bramkach.
BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator r2 weryfikuje odpowiedzi 1-3 (bramka i18n zielona na 4798c14c9, nazwana luka K1 w obu listach i w testach). Decyzja orkiestratora w sprawie stopki z pkt 3.
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ — bramka i18n-kod-en była czerwona; naprawiono w tej rundzie.
   Dowód: po commicie 4798c14 (kod z e7f383d) gate zwraca EXIT 0, "0 hit(s)". Poprawki:
   - Komentarze, dokumentacja modułów i komunikaty przepisane na angielski: rust-port/engine/src/domain/siege_forecast.rs (nagłówek modułu, doc-komentarze, komunikaty), rust-port/view-model/src/siege_forecast.rs (nagłówek, doc-komentarze), rust-port/engine/src/bridge.rs (doc-komentarz `GetSiegeForecast`), rust-port/engine/tests/siege_forecast_state.rs, rust-port/engine/tests/siege_forecast_web_vectors.rs (nagłówek i opisy wierszy), src-tauri/frontend-v2/src/controller/siegeForecast.ts, bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts:159, siegeForecast.test.mjs.
   - Komunikaty błędów dekodera przepisane: siegeForecast.ts:37 („missing get_siege_forecast answer”), :44, :47, :52.
   - Identyfikatory luk, które gate liczył jako polskie literały (`garnizonLiczbaMiasta`, `GAP_GARNIZON_LICZBA`), zmienione na `cityGarrisonCount` / `GAP_CITY_GARRISON_COUNT` (Rust i TS, w tym view-model/src/lib.rs re-eksport).
   - Literał UI siegeForecast.ts:65 `if (n === 1) return 'turę';` (biernik plakietki zgodny z webem turnsAccusativePl) dopuszczony wpisem w tools/i18n/kod-en-dopuszczenia.tsv z powodem „tekst gry po polsku…”. Drugi wpis: siegeForecast.test.mjs `[1, 'poddanie za 1 turę'],` (oczekiwany tekst plakietki z weba). Polskie słowa w komentarzach, które muszą zostać, są w backtickach (kategoria „quoted”, 1 trafienie).

2. PRZYJMUJĘ — luka trudności właściciela była niewłaściwie opisana jako JEST; nazwano ją i oznaczono PORT-UPROSZCZONY.
   Potwierdzenie faktów: web main.ts:17548 używa effectiveGameDifficultyForOwner(city.ownerId); gra/src/game/effective-difficulty-for-owner.ts:14 zwraca menuCityStateDifficulty dla właścicieli z typCityCopyOwnerIds. Port (rust-port/engine/src/domain/siege_forecast.rs, siege_surrender_turns_for_city, `glod_wojska_hp_frac(&state.params.difficulty)`) zawsze bierze trudność menu. Stan PlayableState nie ma trudności miast-państw (grep w rust-port/engine/src: brak pola), więc poprawny wybór wg właściciela nie jest możliwy bez nowego stanu. Wybrano nazwaną lukę, nie implementację.
   Poprawki:
   - rust-port/view-model/src/siege_forecast.rs:20 `GAP_CITY_OWNER_DIFFICULTY = "cityOwnerDifficulty"`; :23-24 `KNOWN_SIEGE_FORECAST_GAPS: [&str; 2]` (oba nazwy).
   - src-tauri/frontend-v2/src/controller/siegeForecast.ts:18 `GAP_CITY_OWNER_DIFFICULTY`; :21 lista z dwiema lukami (lustro Rust).
   - Testy: siegeForecast.test.mjs:90 `['cityGarrisonCount', 'cityOwnerDifficulty']`; testy Rust sprawdzają długość listy przez KNOWN_SIEGE_FORECAST_GAPS (bridge.rs, view-model), zielone.
   - Komentarz luki w module engine (siege_forecast.rs nagłówek, „Gap GAP_CITY_OWNER_DIFFICULTY”) i w siege_forecast.rs przy odczycie hpFrac.
   - Tabela K1 w dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231/10-operator-r1.md:22: stan zmieniony z JEST na PORT-UPROSZCZONY, z nazwą luki.
   Tick oblężenia (rust-port/engine/src/domain/siege_surrender.rs:530, `glod_wojska_hp_frac(&state.params.difficulty)`) ma to samo uproszczenie: nie zmieniano (zakres D6), odnotowano jako dług istniejący w nagłówku modułu.

3. DO DECYZJI CZŁOWIEKA — stopka commita. Dispatch wymagał „Co-Authored-By: Claude <noreply@anthropic.com>”, a nagłówek atrybucji sesji wymaga „Co-Authored-By: Claude <model> <noreply@anthropic.com>”. Konflikt zależy od intencji orkiestratora, więc nie został rozstrzygnięty przeze mnie. Zastosowano wersję z nagłówka sesji (commit 4798c14 po amend, bez zmiany drzewa). Jeśli orkiestrator chce wersję z dispatchu, wystarczy amend jednej linii; drzewo i bramki się nie zmieniają.
