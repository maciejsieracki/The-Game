STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223
GOAL: dane jednostek silnika = pin web 07d2fbd72 (units.json bajt-w-bajt; tabele pochodne i wektory zależne od jednostek z generatorów uruchomionych na pinie; nowy test p6_repin_jednostki).
RUNDY: 1/5 (Operator, Haiku 5.5, effort high)

## ZMIANY/COMMIT
Commit: patrz `git log -1` na gałęzi claude-wip/d6-repin-jednostki (SHA w odpowiedzi StructuredOutput). Pliki (allowlista, bez gra/, bez mergea, bez PR):
- rust-port/engine/data/units.json: bajt-w-bajt z `git show 07d2fbd72:gra/data/units.json` (cmp OK). Bez normalizacji portu.
- rust-port/engine/data/derived/ (tylko pliki zależne od jednostek, K3):
  - unit-stock-costs.json: 2 wiersze (Konnica, Jeździec chiński: epoka Brąz->Żelazo, mnożnik x2->x4; surowiec braz 50->100, kon 50->100; utrzymanie braz 10->20).
  - unit-gold-costs.json: 2 wiersze (Konnica 22->44, Jeździec chiński 28->56; utrzymanie 24->48).
  - unit-food.json: 2 wiersze (Konnica, Jeździec chiński: zywnosc_baza_tabela 2->4, wartosci).
  - unit-gold-states.json: 3 wiersze: Konnica i Jeździec chiński (jw.) ORAZ Rydwan (woły) (epoka Brąz->Kamień, koszt 30->15). Rydwan to dryf sprzed tematu: tabela miała Brąz, a units.json silnika (przed repinem) już Kamień, a pin 07d2fbd72 też Kamień.
  - Meta `zrodlo` i `pin_web` zaktualizowane na 07d2fbd72; pola `status`/`regula_weba`/`uwaga` zachowane.
  - Nietknięte (kontrola: generator nie zmienia ich treści): building-stock-costs, building-work-costs, building-gold-upkeep, building-work-states, racje, research-costs, improvement-work, wonder-work.
- rust-port/engine/src/domain/ai_turn_purchase.rs: komentarz o dryfie danych (K6) zaktualizowany do stanu po repinie (linie 28-32 nagłówka modułu). Tylko komentarz.
- rust-port/engine/tests/p6_tura_ai_d_purchase_gen.ts: komentarz o pinie units.json (K6). Tylko komentarz; wyjście generatora bez zmian.
- rust-port/engine/tests/data_compliance.rs: licznik N2 units.json 52 -> 54 (int vs float; zmierzone 54, wynika z 2 dodatkowych int w fieldPower pinu: 8 int vs 6 w bazie).
- rust-port/engine/tests/data_units_combat.rs: liczniki epok 11/39/25 -> 11/37/27 (Kamień/Brąz/Żelazo, zgodnie z `git show 07d2fbd72:gra/data/units.json`).
- rust-port/engine/tests/recruitment.rs: Konnica stock braz 50->100, kon 50->100, utrzymanie braz 10->20 (zgodnie z unit-stock-costs.json z pinu).
- rust-port/engine/tests/p6_repin_jednostki.rs (NOWY, 5 testów): Falanga (meleeAttack 7, meleeDefence 12, piercing 4, Bonus vs Spearman 30, Obrona 12, Tech Sztuka wojenna); cache fieldPower dla 9 jednostek ze zmianą (wartości pinu); formuła `field_power` (unit-power.ts:122) na statystykach = fieldPower pinu dla tych 9; Konnica/Jeździec chiński: Żelazo, Tech, Pieniądz (koszt) 11/14; liczba jednostek 75. Wartości oczekiwane przepisane z `git show 07d2fbd72`, nie z wyjścia Rust.
- Wektory regenerowane generatorami uruchomionymi na kodzie pinu (K4):
  - tests/p6_repin_ai_zakup_purchase_vectors/purchase-vectors.json: gen-purchase-vectors.mjs (Node 22, --experimental-transform-types) z pinu 07d2fbd72. Zmienione tylko 2 przypadki z 75: Konnica, Jeździec chiński (stockCost 50->100 i pule). Kontroli na bazie nie wykonano dla tego generatora (uruchomiony tylko na pinie); zakres zmian zgodny z unit-stock-costs.json.
  - tests/p6_tura_ai_d_vectors/unit_price.json: p6_tura_ai_d_purchase_gen.ts uruchomiony przez Node (loader hooks z tests/p6_repin_ai_zakup_purchase_vectors, bez esbuild). KONTROLA: ten sam runner z units.json sprzed repinu daje plik BAJT-W-BAJT równy staremu unit_price.json. Zmienione: wyłącznie kolumny Konnica i Jeździec chiński (270 komórek). Przykład asyria|niski|easy Konnica 44->88 (zgodne z unit-gold-states latwy_ai = 88).
  - tests/p6_1d_vectors/web-vectors.json: gen-p61d-web-vectors.mjs (run-dir R-RUSTPORT-P6-1D-CIV-BONUSY-NAZWY-Q1) z katalogiem gra/src+gra/data z pinu 07d2fbd72. KONTROLA: ten sam generator na kodzie pinu z units.json sprzed repinu odtwarza wszystkie klucze poza `node` (v22.24.0 vs v22.22.0). Zmienione klucze po repinie: dataFnv.units (5049afb95122976d -> 642eb20f6bd9e320), strip.dataStringXor (b0dbfb9d862bf602 -> 660541fd96976da9), `node`. Wszystkie wyniki zachowania (units, unitCategory, cele, apply itd.) bez zmian. UWAGA: pole `pin` w pliku nadal mówi "edb8fb56", bo etykieta jest zaszyta w generatorze poza allowlistą; dane użyte to 07d2fbd72.
- NIE regenerowane (zablokowane, K4): tests/p6_adv_q3_vectors/q3.json, tests/p6_adv_q5_vectors/q5.json, tests/p6_adv_q6_vectors/q6.json, tests/p6_empirefood_vectors/empirefood.json. Generatory (gen-p6-adv-q3/q5/q6, gen-p6-empirefood-vectors.mjs) biorą web z `git archive 4bbef081d` i bundlują esbuild. Commit 4bbef081d nie istnieje w klonie repo, a esbuild nie jest zainstalowany. Nie zastępowano generatora (zgodnie z K4).

## PRZED (pomiar wejściowy, K1)
Stara wersja (baza 97671f26, bajty engine = 91dc998a) vs pin 07d2fbd72: 75 jednostek po obu stronach, brak brakujących nazw, 35 jednostek różnych, 50 pól różnych. Tabela stara -> pin (jednostka | pole | było | jest):

| Jednostka | Pole | Było (baza) | Jest (pin 07d2fbd72) |
|---|---|---|---|
| Procarz | fieldPower | 12 | 16 |
| Łucznik | fieldPower | 17.5 | 19 |
| Konnica | Epoka | Brąz | Żelazo |
| Konnica | Tech | Jeździectwo | Sztuka wojenna |
| Falanga | Atak | 6 | 7 |
| Falanga | Bonus vs Spearman % | 0 | 30 |
| Falanga | Obrona | 10 | 12 |
| Falanga | Przebicie | 2 | 4 |
| Falanga | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Falanga | Top3 (tytuł "Obrona N") | Obrona 10 | Obrona 12 |
| Falanga | fieldPower | 52.5 | 58.5 |
| Falanga | meleeAttack | 5 | 7 |
| Falanga | meleeDefence | 10 | 12 |
| Falanga | piercing | 2 | 4 |
| Hieros Lochos (Święty Zastęp) | Tech | — | Sztuka wojenna |
| Hieros Lochos (Święty Zastęp) | Top3 (tekst) | (różne) | (różne) |
| Hastati | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Triari | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Jeździec chiński | Epoka | Brąz | Żelazo |
| Jeździec chiński | Tech | Jeździectwo | Sztuka wojenna |
| Procarz (Huaracoc) | fieldPower | 12 | 16 |
| Łucznik egipski | fieldPower | 15 | 18 |
| Łucznik nubijski | fieldPower | 16 | 19 |
| Łucznik sumeryjski | fieldPower | 12 | 14 |
| Łucznik akadyjski | fieldPower | 15.5 | 18 |
| Łucznik asyryjski | fieldPower | 17 | 19 |
| Gaesatae | Tech | Obróbka żelaza | Sztuka wojenna |
| Soldurii | Tech | Obróbka żelaza | Sztuka wojenna |
| Rydwan celtycki | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Wojownik germański | Tech | Obróbka żelaza | Sztuka wojenna |
| Berserker germański | Tech | Obróbka żelaza | Sztuka wojenna |
| Katapulta | Tech | Oblężnictwo | Sztuka wojenna |
| Konnica lancowa asyryjska | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Konnica łucznicza asyryjska | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Drużynnik | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Jeździec z oszczepami | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Garnizon Harappy | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Gwardia hetycka | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Piechota neobabilońska | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Tyrski miecznik | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Gwardia Tyreńska | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Thorakites | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Evocati | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Evocati | Historia | (tekst) | (tekst) |
| iButho z iklwa | Tech | Hutnictwo żelaza | Sztuka wojenna |
| iButho z iklwa | Historia | (tekst) | (tekst) |
| Wojownik z żelaznym khopesh | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Mur tarcz (Sargonid) | Tech | Hutnictwo żelaza | Sztuka wojenna |
| Mur tarcz (Sargonid) | Top3 (tytuł) | Najwyższa Obrona w partii | Druga Obrona w partii |
| Miecznik galijski | Tech | Hutnictwo żelaza | Sztuka wojenna |

Liczba pól różnych: 50 (Tech 27, fieldPower 9, Top3 3, Epoka 2, Historia 2, po 1 dla: Falanga Atak, Bonus vs Spearman, Obrona, Przebicie, meleeAttack, meleeDefence, piercing). Pełne wartości tekstowe: skrypt porównania (pin vs baza).

Uwaga o fieldPower: w bazie 8 wartości pola `fieldPower` było niespójnych ze statystykami tej samej jednostki (np. Procarz 12 zamiast 16, formuła = 16). W pinie wszystkie 75 wartości są zgodne z formułą `field_power` (0 niezgodności; sprawdzone skryptem na pinie).

## TESTY
- Gate kompilacji/testów PRZED zmianą: NIE uruchomiono pełnego przebiegu na bazie (koszt czasu, CPU wspólne z innymi sesjami). Pomiar wejściowy to tabela K1 powyżej.
- Pełny `cargo test --locked --no-fail-fast` w rust-port/engine, PO zmianach (przebieg r2, po naprawie wektorów i testów): passed 5327, failed 6, ignored 4 (616 binarek). Log: /tmp/claude-0/s/681008379446/scratchpad/d6-repin-work/full-r2.log
- Przebieg r1 (przed naprawą wektorów i testów): 12 czerwonych = 5 blokad wektorów + tauri (pre-existing) + p6_1d (2: fingerprint) + units_parses (Brąz/Żelazo) + 3 nowe (purchase_stock_gate, gold_price, canonical_unit_record: stare oczekiwania Konnica). Wszystkie poza 5 blokadami i tauri naprawione w r2.
- Nowe testy p6_repin_jednostki: 5/5 zielone.
- Czerwone w r2 (6 testów):
  1. p6_adv_q3_pipeline::tick_upkeep_health_and_params_match_running_web — BLOKADA (generator, patrz niżej)
  2. p6_adv_q5_tick::whole_advance_city_economy_matches_running_web — BLOKADA
  3. p6_adv_q5_tick::zloto_resolver_is_snapshot_before_drain_z_q4_3 — BLOKADA
  4. p6_adv_q6_wire::game_economy_wiring_matches_running_web — BLOKADA
  5. p6_empirefood_e2e::empire_food_block_matches_running_web — BLOKADA
  6. bridge_contract::tauri_shell_wires_the_same_command_and_event_contract — NIEZWIĄZANE z tematem: test czyta src-tauri/src/lib.rs, a `git diff 97671f26 HEAD -- src-tauri` jest pusty; asercja `engine_command` zawiera `.handle(` nie spełnia się w tym pliku. Pre-existing (poza allowlistą, nie ruszane).
  Pięć pierwszych: wektory webowe liczone na starszym pinie (4bbef081d, upkeep jednostek: np. rust=112 vs web=88), wynik zmienia się wraz z danymi jednostek. Nie zweryfikowano wiersz po wierszu, że każda różnica pochodzi od Konnica/Jeździec chiński.
- clippy 1.97.0 `--locked --all-targets -- -D warnings`: EXIT 0 (czysto).
- `cargo fmt --check` (cały crate): EXIT 0.
- `git diff --check`: czysto.
- Toolchain 1.100.1 (CI): NIE WYKONANO (czas, CPU).
- Czerwoność nowego testu na danych bazy: wnioskowana z tabeli PRZED (np. Falanga meleeAttack 5 != 7, Procarz fieldPower 12 != 16), NIE uruchomiona osobno (wymagałaby drugiego pełnego buildu z bazowym units.json).

## OCENA KRYTERIÓW
- K1 (tabela różnic): SPEŁNIONE (sekcja PRZED).
- K2 (bajt-w-bajt, bez normalizacji): SPEŁNIONE (cmp z git show 07d2fbd72).
- K3 (derived zależne od jednostek, generowane skryptem z pinu): SPEŁNIONE dla 4 plików (generatory gen-web.mjs, gen-work-gold.mjs, gen-round4.mjs z P3-19, uruchomione na units.json pinu i danych gra/data z pinu). Ograniczenie: generatory są literalnymi kopiami logiki weba (etykiety edb8fb56). Porównanie logiki edb8fb56->07d2fbd72 nie jest możliwe, bo commit edb8fb56 nie istnieje w klonie. Spot-check: unitStockCost/scaleCostByEpoch/epochCostMultiplier w pinie 07d2fbd72 zgodne z generatorem.
- K4 (wektory z generatora na pinie; lista z powodami; niewykonalne zgłoszone): CZĘŚCIOWO. 3 zregenerowane (purchase, unit_price, p6_1d), 4 zablokowane (patrz wyżej).
- K5 (test statystyk Falangi i fieldPower z pinu, czerwony na bazie): SPEŁNIONE w kodzie testu; czerwoność na bazie wnioskowana (nie uruchomiona).
- K6 (komentarze o starym pinie danych jednostek): SPEŁNIONE dla ai_turn_purchase.rs i p6_tura_ai_d_purchase_gen.ts. Pozostałe wystąpienia "91dc998a"/"edb8fb56" w src/ dotyczą pinów logiki portów, nie danych jednostek.

## BLOKADY (do decyzji)
1. Cztery zestawy wektorów (p6_adv_q3, p6_adv_q5, p6_adv_q6, p6_empirefood) wymagają:
   a) commitu 4bbef081d w klonie repo (brak w `git cat-file`), oraz
   b) esbuild (brak w środowisku; generatory używają go do bundlowania).
   Bez tego 5 testów pozostaje czerwonych. To jest blokada techniczna tematu.
2. Test p6_1d: wartość `pin` w pliku pozostaje "edb8fb56" (etykieta w generatorze poza allowlistą). Do decyzji: zmiana etykiety w generatorze lub akceptacja.
3. Tauri shell (bridge_contract) pre-existing, poza tematem.
4. Rydwan (woły) w unit-gold-states był dryfem sprzed tematu; naprawiony przy okazji (poza nagłówkiem tematu, ale w K3).

## OBSERWACJE POZA ZAKRESEM (nie ruszane)
- rust-port/engine/data/derived/storage-caps.json (nie zależy od jednostek) różni się od wyjścia gen-round4 na pinie: surowce_bonus_na_magazyn_epoki 500 w pliku vs null z pinu (econ-params). Osobny temat danych.
- Tabela derived/unit-food.json i pozostałe bez zmian; pliki building-* zgodne z pinem.

## NASTĘPNY KROK
Bramka: decyzja orkiestratora. Wariant A: dostarczyć commit 4bbef081d i esbuild, zregenerować q3/q5/q6/empirefood, potem rerun pełnego testu. Wariant B: zaakceptować 5 czerwonych wektorów jako znany dług z osobnym tematem.
Evaluator i Final Control: niezależna weryfikacja (diff vs pin, kontrola generatorów, lista wektorów).

## DEPLOY/PUSH
NIE WYKONANO
