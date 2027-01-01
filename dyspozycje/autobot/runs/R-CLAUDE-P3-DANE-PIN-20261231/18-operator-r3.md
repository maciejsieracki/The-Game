STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-P3-DANE-PIN-20261231
GOAL: Każdy plik danych JSON pinu 07d2fbd72 ma w porcie odpowiednik zgodny treścią albo udokumentowany, sprawdzony powód, dlaczego go nie potrzeba. Runda 3: wykonać dopisek D6 (lodzie_rybackie 6/6/6, 5 wierszy tech.json, regeneracja wektorów z pinu), domknąć tabelę 41 plików, bez nowych czerwonych.

ZMIANY/COMMIT: commit 60ff4949d3ee7b2cfb0d4419b9f5508daaed431d (worktree /tmp/claude-0/s/681008379446/scratchpad/d6-p3dane, gałąź claude-wip/d6-p3-dane). Allowlista: rust-port/engine/data/{tech.json, terrain-improvements.json}; rust-port/engine/tests/{p6_1b_vectors/web-vectors.json, p6_tura_ai_c_vectors/research.json, p6_23_vectors/improvements.json, p6_repin_d2_imp_vectors/imp-main.json, fixtures/economy_city_vectors_r3_91dc998a.json, fixtures/economy_city_vectors_r4_91dc998a.json}. Brak zmian w gra/, generatorach, kodzie src/ ani w WERSJE.md. git add konkretnych plików, bez add -A. Raport tej rundy jest dołączony osobnym commitem.
- terrain-improvements.json: lodzie_rybackie bonus zywnosc/praca/handel 2/3/3 -> 6/6/6 (pin gra/data/terrain-improvements.json:234-241).
- tech.json: 5 wierszy treści przywróconych do pinu (Konnica/Jeździec chiński/Rydwan Kapadokijski, "Mury ceglane", Warsztat oblężniczy bez Katapulty, Uwagi oblężnicze, Akademia wojskowa). Zmieniano wyłącznie linie bez pola "id"; 5 linii treści, zero innych różnic treści (pole "id" zostaje jako udokumentowane rozszerzenie portu).
- Wektory regenerowane kodem weba z pinu 07d2fbd72 (kopia `git archive 07d2fbd72 gra/src gra/data` poza repo):
  - p6_1b web-vectors.json: pełna regeneracja generatorem gen-p61b-web-vectors.mjs (repo). Generator odmawia przy różnicy "id" w tech.json, więc wejście to kopia tech.json bez pól "id" (po usunięciu id JSON równa pinowi, sprawdzone). Zmiany tylko w techsetach z Odblokowuje budynek/Uwagi (5 wierszy). Meta.pin poprawione z "edb8fb56" (wpisane na sztywno w generatorze) na "07d2fbd72".
  - p6_tura_ai_c research.json: pełna regeneracja z kodu chooseAIResearch z pinu (p6_tura_ai_c_research_gen.ts; w kopii scratch zmieniona hard-coded ścieżka ENG). Różnice: kolejność Jeździectwo/Wojskowość w sekwencjach.
  - p6_23 improvements.json: nadpisano TYLKO wyniki case'ów applyImprovementBonus (3), applyImprovementBonuses (11), improvementBonusForKey (1) — 15 wyników, wejścia identyczne. Sekcje regen_era_sections i meta pozostawione bez zmian (ich źródło to inny pin, f873221e, generator regen-p623-era-sections-r5.mjs nie jest w repo; pełna regeneracja z gen-p623-vectors.mjs by je usunęła). order.json, hexmove.json, fort.json: 0 zmian wartości (fort: tylko meta), nie dotykane.
  - economy r4 (fixtures/economy_city_vectors_r4_91dc998a.json): pełna regeneracja z pinu (generator 10-gen-economy-city-vectors-r4.mjs, kopia economy.ts z eksportem funkcji prywatnych i shimem w scratch). Zmieniono 35 wektorów cityYieldPerTurn. Pole pin ustawione na 07d2fbd72. Dowód, że różnice są wyłącznie z lodzie: po przywróceniu w kopii scratch starego lodzie 2/3/3 wynik jest BIT-W-BIT identyczny z poprzednim plikiem (0 różnic).
  - economy r3 (fixtures/economy_city_vectors_r3_91dc998a.json): podmieniono TYLKO 21 wektorów tileYield (wejścia identyczne). Dowód: z lodzie 2/3/3 wynik równy staremu plikiem poza 400 wektorami loadEconParams. Wektory loadEconParams (400) zostają z 91dc998a, bo pin ma inne econ-params (patrz BLOKADY). Pole source opisuje mieszany stan.
  - p6_repin_d2_imp imp-main.json: podmieniono TYLKO sekcję tiles (106 wektorów, wejścia identyczne). Dowód: sekcja tiles starego pliku == wynik z lodzie 2/3/3, więc różnice to lodzie. Sekcje cities (38 wektorów z różnicą wejść), hap i full NIE zmienione: różnią się także przez dryf poza lodzie.

TESTY (pomiary na commicie 60ff4949d3, po zmianach):
- cargo fmt --check (rust-port/engine): exit 0.
- python3 tests/suites/generate.py --check: "OK: grupy i Cargo.toml zgodne z generatorem", exit 0.
- cargo test --locked --no-fail-fast, rust-port/client: 224 passed, 0 failed.
- cargo test --locked --no-fail-fast, rust-port/engine: wszystkie 52 binarki uruchomione (pełny przebieg przerwany przez zamknięcie sesji na binarce ~43; brakujące dopisane osobno). Po zmianach CZERWONE (9 testów):
  - suite_g04: p6_adv_q4_pipeline::city_loop_manual_mode_matches_running_web, p6_adv_q4_pipeline::city_loop_matches_running_web, p6_adv_q4_preview::preview_pipeline_matches_running_web, p6_adv_q5_tick::whole_advance_city_economy_matches_running_web, p6_adv_q5_tick::zloto_resolver_is_snapshot_before_drain_z_q4_3, p6_adv_q6_wire::game_economy_wiring_matches_running_web (przykład: "plain-0 b0 pieniadz: rust=45.0 web=52.0").
  - suite_g05: p6_empirefood_e2e::empire_food_block_matches_running_web (przykład: "ef-0 city3 praca: rust=49.0 web=46.0").
  - suite_g09: p6_repin_d2_imp::parity_city_terrain_sums_imp_bit_exact, p6_repin_d2_imp::parity_full_city_with_improvements_bit_exact.
- Zielone po zmianach: suite_g01 (540, w tym economy r3/r4), suite_g02 (510, w tym p6_23_improvements), suite_g07 (271), g08 (408), g10 (284), g11 (603), g12 (457), suite_guard (7), terrain_movement_fix (9), view_overlays_siege_wonder_save (6), unittests i pozostałe binarki z pierwszego przebiegu (0 failed poza powyższymi).
- Wszystkie 4 zestawy p6_adv_q4/q5/q6 i empirefood oraz d2_imp cities/full są czerwone WYŁĄCZNIE przez dane lodzie (rust po zmianie ma 6/6/6, wektor weba ma 2/3/3) oraz dryf econ-params (patrz niżej). Nie zostały zregenerowane (brak działającego generatora z pinem 07d2fbd72, patrz BLOKADY).
- Dysk: /home 27 GB wolnych po sprzątaniu. CARGO_TARGET_DIR (.target) usunięty po bramkach.

TABELA 41 PLIKÓW JSON (pin 07d2fbd72 gra/data/* vs rust-port/engine/data/*; polecenie: cmp <(git show 07d2fbd72:gra/data/F) rust-port/engine/data/F; ROZNI(n) = n linii różnicy w diff):
| # | Plik | Status | Uzasadnienie |
|---|---|---|---|
| 1 | ai-params.json | ROZNI(265) | OTWARTE, nie badane w tej rundzie (poza zakresem punktów FC) |
| 2 | army-consolidation-params.json | BRAK | OTWARTE, nie badane |
| 3 | auto-battle-params.json | ZGODNY | cmp identyczne |
| 4 | building-cards-top5.json | BRAK | OTWARTE, nie badane |
| 5 | buildings.json | ZGODNY | cmp identyczne |
| 6 | citizen-resource-upkeep.json | ZGODNY | cmp identyczne |
| 7 | city-administrator-params.json | BRAK | OTWARTE, nie badane |
| 8 | city-names-pools.json | ZGODNY | cmp identyczne |
| 9 | civ-ai.json | ZGODNY | cmp identyczne |
| 10 | civ-matrix.json | ZGODNY | cmp identyczne |
| 11 | civ-music.json | BRAK | OTWARTE, nie badane |
| 12 | civ-params.json | ZGODNY | cmp identyczne |
| 13 | civs.json | ZGODNY | cmp identyczne |
| 14 | combat-params.json | ROZNI(20) | OTWARTE, nie badane (brak bez_wylomu_max_tur, militia_*, opisy) |
| 15 | counters.json | ROZNI(7) | POZA ZAKRESEM (D6 poz. 63, w toku), nie ruszano |
| 16 | diplomacy-acceptance-points.json | ZGODNY | cmp identyczne |
| 17 | diplomacy-aggressor-params.json | BRAK | OTWARTE, nie badane |
| 18 | diplomacy-tick-params.json | BRAK | OTWARTE, nie badane |
| 19 | diplomacy-war-peace-params.json | BRAK | OTWARTE, nie badane |
| 20 | diplomacy.json | ZGODNY | cmp identyczne |
| 21 | e-start-params.json | ZGODNY | cmp identyczne |
| 22 | econ-params.json | ROZNI(44) | OTWARTE. Pin ma nowe klucze (budynek_huta_braz_epoka2/3_przepustowosc, utrzymanie_surowce_wspolczynnik, ai_rush_*); port używa starego zapisu. Synchronizacja wymaga zmian kodu (formuły brązu/utrzymania), nie tylko danych. Blokuje economy r3 loadEconParams (400) i imp cities/full. |
| 23 | epoka-ludnosc-manpower.json | ZGODNY | cmp identyczne |
| 24 | map-gen-params.json | ZGODNY | cmp identyczne |
| 25 | miasto-params.json | ZGODNY | cmp identyczne |
| 26 | power-params.json | ZGODNY | cmp identyczne |
| 27 | resources.json | ROZNI(15) | Treść zgodna z pinem; 15 linii to wyłącznie pole "id" (udokumentowane). |
| 28 | siege-engine-params.json | BRAK | OTWARTE, nie badane |
| 29 | society-params.json | ROZNI(9) | Treść zgodna; 9 linii to wyłącznie pole "id". |
| 30 | tech-cards-top5.json | BRAK | OTWARTE, nie badane |
| 31 | tech.json | ROZNI(32) | Treść ZGODNA z pinem po tej rundzie (5 wierszy przywróconych); 32 linie to wyłącznie pole "id" (udokumentowane). |
| 32 | terrain-combat.json | ZGODNY | cmp identyczne |
| 33 | terrain-improvements.json | ZGODNY | cmp identyczne po tej rundzie (lodzie 6/6/6). |
| 34 | terrain-movement.json | ZGODNY | cmp identyczne |
| 35 | terrain-yields.json | ZGODNY | cmp identyczne |
| 36 | ui-params.json | ROZNI(28) | OTWARTE, nie badane (np. etykieta "Wojna epoki z udziałem gracza", brak auto_build_enabled) |
| 37 | units.json | ZGODNY | cmp identyczne |
| 38 | war-allin-params.json | BRAK | OTWARTE, nie badane |
| 39 | war-rules-params.json | BRAK | OTWARTE, nie badane |
| 40 | war-weariness-params.json | BRAK | OTWARTE, nie badane |
| 41 | wonders.json | ZGODNY | cmp identyczne |

Podsumowanie: ZGODNY 21 (wcześniej 20: +terrain-improvements). ROZNI 8: z tego 3 treściowo zgodne (resources, society-params, tech — tylko "id"); treść różna: ai-params, combat-params, econ-params, ui-params; counters poza zakresem. BRAK 12 (JSON). Plik earth-mask-source.png z pinu gra/data nie jest JSON i jest poza tabelą (nieopisany w dispatchu).

Uwaga: 12 BRAK i 4 ROZNI bez treści nie zostały zbadane w tej rundzie. Dispatch wymaga statusu końcowego tylko przy pełnej tabeli, więc status końcowy tematu NIE jest jeszcze osiągnięty.

BLOKADY:
1. Brak zgodności testów engine (9 czerwonych, lista wyżej). Przyczyna: zmiana lodzie_rybackie (zamierzona) plus wektory z innych zestawów, których generatory nie są uruchomione pinem 07d2fbd72:
   - p6_adv_q4/q5/q6 (tests/p6_adv_q*_vectors/): generatory w dyspozycje/autobot/runs/R-RUSTPORT-P6-ADVANCE-CITY-ECONOMY-Q5-Q1 i R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223/r2-skrypty (gen-q3/q5/q6-pin23dd-kopia-z-tools.mjs) to pin 23dd, nie 07d2fbd72. Wymagana decyzja o regeneracji.
   - p6_empirefood (tests/p6_empirefood_vectors/): generator REPIN-VECTORS-POSTMERGE/tools/gen-p6-empirefood-vectors.mjs, pin 4bbef081d, wymaga bundla main.ts (esbuild) i ręcznej sklejki; nie uruchomiono.
   - p6_repin_d2_imp cities/full: dryf econ-params (jak wyżej).
   - economy r3 loadEconParams (400): dryf econ-params.
2. Decyzja właściciela/FC: econ-params (pin 07d2fbd72 vs port) to zmiana kodu, nie tylko danych (D6 poz. 64-67). Bez niej nie da się domknąć GOAL ani pełnej regeneracji wektorów economy/imp.
3. Metadane generatorów: gen-p61b-web-vectors.mjs, gen-p623-vectors.mjs (pin_web 'edb8fb56'), 07-/10- economy (pin '91dc998a') i gen-imp.mts wpisują pin na sztywno; wartości w commicie poprawiono ręcznie tam, gdzie zmieniono plik. Generatory w repo NIE zmieniano (poza zakresem allowlisty). Do rozstrzygnięcia przez FC.
4. Ścieżka ENG w p6_tura_ai_c_research_gen.ts wskazuje na inny worktree (/tmp/claude-0/s/652261097068/...). Uruchomiono kopię ze zmienioną ścieżką w scratch; repo nie zmienione.
5. Brak zgody na lodzie (decyzja z dispatchu 6/6/6 wykonana) — nie wymaga decyzji.

ODPOWIEDŹ NA USTALENIA FC R2:
- Pkt 1 (lodzie 6/6/6 + regeneracja): WYKONANE dla terrain-improvements, p6_1b, p6_tura_ai_c, p6_23, economy r3 (tileYield), economy r4 (pełne), imp tiles. CZĘŚCIOWO: pozostałe zestawy (p6_adv_q4/q5/q6, empirefood, imp cities/full) czerwone.
- Pkt 2 (5 wierszy tech.json + wektory p6_1b i p6_tura_ai_c): WYKONANE (tech.json, p6_1b web-vectors, p6_tura_ai_c research.json zregenerowane z pinu).
- Pkt 3 (tabela 41 plików, bez nowych czerwonych): NIE SPEŁNIONE. Tabela częściowa (21 ZGODNY, 8 ROZNI, 12 BRAK), 9 czerwonych testów.

NASTĘPNY KROK: FC/orkiestrator: (a) decyzja o zakresie econ-params (osobny temat REPIN-EKONOMIA-PARAMS z synchronizacją kodu i wektorów); (b) zlecenie regeneracji wektorów q4/q5/q6 i empirefood z pinu 07d2fbd72 (generatory do przepięcia); (c) decyzja, czy zbadać 12 BRAK i 4 ROZNI w kolejnej rundzie (ai-params, combat-params, ui-params, econ-params). Po decyzjach: runda 4/10 tego samego ID.

RUNDY: 3/10. Zużyte rundy tematu: 3. Ostatni werdykt FC: FAIL (13-final-control-r1.md; R2 bez werdyktu). Decyzja wymagana: TAK (econ-params, zakres regeneracji).

DEPLOY/PUSH: NIE WYKONANO
