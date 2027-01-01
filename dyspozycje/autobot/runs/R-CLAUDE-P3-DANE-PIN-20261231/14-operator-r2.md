STATUS: INTEGRATION_PENDING
DOMAIN: GAME
TEMAT: R-CLAUDE-P3-DANE-PIN-20261231
GOAL: Każdy plik danych JSON pinu 07d2fbd72 ma w porcie odpowiednik zgodny treścią albo udokumentowany, sprawdzony powód, dlaczego go nie potrzeba.
ZMIANY/COMMIT: gałąź claude-wip/p3-dane, worktree /tmp/claude-0/s/652261097068/wt-p3, commit = HEAD po tym raporcie (pełny SHA w polu commit odpowiedzi). Allowlista zachowana. Pliki zmienione: rust-port/engine/data/resources.json, rust-port/engine/data/terrain-improvements.json, rust-port/engine/src/data/terrain_map.rs, rust-port/engine/tests/p6_1b_vectors/web-vectors.json (+ ten raport). tech.json i data/* poza wymienionymi NIE zmienione (patrz punkt 5). Lokalnie (poza commitem) rozszerzono sparse-checkout worktree o src-tauri i locales (potrzebne do cargo test src-tauri i rust-port/i18n).
GOAL NIEDOMKNIĘTY: tabela 41 plików: 20 ZGODNY, 9 ROZNI, 12 BRAK W PORCIE (szczegóły w tabeli niżej). Status INTEGRATION_PENDING zgodnie z punktem 8 FC (nie PASS-WITH-NOTES).

== Punkty 1-8 z ustaleń Final Control (runda 1) ==

1. NAPRAWIONE. tests/p6_1b_vectors/web-vectors.json: "Warsztat kamieniarski; Stela / Pomnik" → "Warsztat kamieniarski; Mury kamienne; Stela / Pomnik" (4 wystąpienia, odnośnik gra/data/tech.json:33 pin 07d2fbd72). Pomiar: cargo test --locked --test suite_g02 → 510 passed, 0 failed (w tym p6_1b_playerstate::parity_vectors_use_the_engine_tech_data). Uwaga: meta.pin tego pliku wektorów to 638e90bea; wartość zaktualizowano do 07d2fbd72 ręcznie (nie regenerowano generatorem).

2. NAPRAWIONE. rust-port/engine/data/terrain-improvements.json (surowiecOdblokowany_uwaga, Złoto) i rust-port/engine/data/resources.json (Uwagi Złoto): "mnożniku handlu" → "mnożniku podatku" zgodnie z gra/data/terrain-improvements.json:392 i gra/data/resources.json:60. Pomiar: grep -c "mnożniku handlu" → 0 w obu plikach.

3. NIE ZMIENIONE, UDOKUMENTOWANE, DO DECYZJI WŁAŚCICIELA. terrain-improvements.json lodzie_rybackie (linie 238-240): zywnosc/praca/handel = 2/3/3, pin gra/data/terrain-improvements.json:241-243 = 6/6/6. Różnica jest ŚWIADOMA w kodzie: tests/p6_repin_autoimpr_terrain.rs:137-139 (komentarz): "web od FALA 596 ... ma bonus lodzie_rybackie = 6/6/6 ... Dane Rust ... zostaja 2/3/3, bo starsze wektory pinowane (economy_city_vectors_r3/r4, p6_23) koduja 2/3/3 - zmiana danych wymaga osobnego tematu REPIN (ekonomia)". Zmiana wartości złamałaby te wektory i testy p6_repin_autoimpr_terrain (DEBT_BONUS_FOR_KEY itd.), a to wykracza poza ten temat. Potrzebna decyzja: (A) osobny temat REPIN-ekonomia na 6/6/6 z przepinowaniem wektorów (zalecane, zgodne z regułą parytetu z webem), albo (B) zostawić 2/3/3 jako zarejestrowaną różnicę. Nie zmieniam samodzielnie.

4. CZĘŚCIOWO NAPRAWIONE. terrain-improvements.json: uzupełniono 7 pól zastosowanie_surowca wg pinu (glina, kamień, drewno, sól, ruda miedzi, ruda żelaza, cyna, złoto), poprawiono surowiecOdblokowany_uwaga (Złoto, punkt 2) i warunek konia (linia 111) wg pinu. Dodano w src/data/terrain_map.rs (struct Improvement) opcjonalne pole zastosowanie_surowca: Option<String> (serde default, skip_serializing_if None): bez tego schemat z deny_unknown_fields odrzucał plik (pierwsza próba dała wiele czerwonych testów w domain::* (błąd parsowania "unknown field zastosowanie_surowca"; log engine-full2.log)). Pole jest tekstem informacyjnym, nie steruje logiką. Pozostała różnica w tym pliku: wyłącznie lodzie_rybackie (punkt 3). Pomiar: diff vs pin = 6 linii (3 pary, wszystkie lodzie).

5. NIE ZMIENIONE, UDOKUMENTOWANE, DO DECYZJI. rust-port/engine/data/tech.json: 5 wierszy treści różnych od pinu (linie 231, 301, 372, 374, 456): (a) Horseback/konny: port "Jednostki: Konnica, Jeździec chiński, Rydwan konny, ..., Rydwan Shang" vs pin "Jednostki: Rydwan konny, ..., Rydwan Shang, Rydwan Kapadokijski"; (b) "Mury; Akwedukt" vs pin "Mury ceglane; Akwedukt"; (c) Warsztat oblężniczy: port "+ Jednostki: Katapulta" vs pin bez tego; (d) Uwagi oblężnicze (Taran/Katapulta) różne; (e) Akademia wojskowa: port bez "Konnica, Jeździec chiński, Katapulta" na początku listy. Przywrócenie pinu zmienia wynik AI (src/domain/ai_turn_research.rs:181-199 porównuje podciągi odblokowuje_budynek, np. "konnica", "mury"). Zmierzone: po przywróceniu pinu test p6_tura_ai_c::choose_ai_research_replays_web_sequences (tests/p6_tura_ai_c_vectors/research.json) pada (run pełny z 2026-12-31, log engine-full3.log). Wektory research.json i web-vectors.json odpowiadają starszej wersji web (zgodnej z obecnym tech.json), nie 07d2fbd72. Bez regeneracji wektorów z web @07d2fbd72 nie wolno przywracać tych wierszy bez nowej czerwieni. Potrzebna decyzja: osobny temat REPIN-tech (regeneracja wektorów p6_1b i p6_tura_ai_c z pinu 07d2fbd72, potem przywrócenie 5 wierszy). Wiersz Stela/Pomnik (linia 35) już jest zgodny z pinem w HEAD.

6. NAPRAWIONE. rust-port/engine/data/resources.json: Uwagi "Spichlerz II" → "Spichlerz Królewski" (pin gra/data/resources.json:63, zużycie Spichlerza), "mnożniku handlu" → "mnożniku podatku" (punkt 2). To są 2 linie treści; pozostałe różnice w tym pliku to wyłącznie pola "id" (15 linii, punkt 3 FC, udokumentowane: src/data/economy_society.rs:594/889, src/data/buildings_tech.rs:395 mają #[serde(rename="id", default, skip_serializing_if)]; czytelnik src/data/entity_ids.rs:10 i tests/data_entity_ids.rs). Pomiar: diff vs pin = 15 linii, wszystkie "id".

7. NAPRAWIONE, Z KOREKTĄ FC. Odnośnik "diplomacy.rs:2360" był błędny w opisie, ale FC błędnie stwierdził, że plik nie istnieje: rust-port/engine/src/domain/diplomacy.rs istnieje (4343 linii); pole TechDefinition.id jest w linii 2239 (struct na 2238), a linia 2360 to wyszukiwanie w tech_catalog, nie definicja. Czytelnik katalogu technologii: src/data/buildings_tech.rs:36 (parse_tech → serde_json::from_str(TECH_JSON)), TECH_JSON z src/data/buildings_tech.rs:25 (include_str ../../data/tech.json).

8. NAPRAWIONE. Status raportu operatora: INTEGRATION_PENDING (wartość dozwolona w CLAUDE.md, sekcja Minimalny kontrakt raportu), nie PASS-WITH-NOTES.

== Punkt 9: pomiary po poprawkach ==

- cargo fmt --check (rust-port/engine): exit 0.
- python3 tests/suites/generate.py --check (rust-port/engine): "OK: grupy i Cargo.toml zgodne z generatorem", exit 0. Generatory nie były zmieniane w tej rundzie.
- cargo test --locked --no-fail-fast (rust-port/engine), pełny przebieg (log scratchpad engine-full5.log): 5984 passed, 1 failed (p6_1b_playerstate::parity_vectors_use_the_engine_tech_data, naprawiony punktem 1). Po naprawie: targeted cargo test --locked --test suite_g02 → 510 passed, 0 failed. Wynik łączny: 5985 passed, 0 failed (pełny przebieg + ponowny przebieg suite_g02 po poprawce wektora). NOWE CZERWIENIE: brak. Test p6_tura_ai_c (czerwony w przebiegu z przywróconym pinem tech.json) jest zielony w finalnym stanie.
- cargo test --locked --no-fail-fast (rust-port/client): 182 passed, 0 failed.
- cargo test --locked --no-fail-fast (src-tauri): 85 passed, 0 failed (doc-testy: 0). Wymagało sparse-checkout src-tauri i locales (lokalnie, poza commitem).
- Czas: pełny przebieg engine ~1 h 10 min na tym worktree; CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0 CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/wt-p3/.target (nie usunięty, ponieważ worktree zostaje; do usunięcia po integracji).
- Dysk po pomiarach: 22 GB wolne na /.

== Tabela 41 plików (pin 07d2fbd72 gra/data/* vs rust-port/engine/data/*) ==

Polecenie dla każdej pozycji: cmp <(git show 07d2fbd72:gra/data/F) rust-port/engine/data/F (dla ZGODNY — zero różnic; dla ROZNI — diff: liczba linii różnicy podana; dla BRAK — brak pliku w porcie).

| # | Plik | Status | Uzasadnienie / pomiar |
|---|---|---|---|
| 1 | ai-params.json | ROZNI | 265 linii różnicy (brak wielu kluczy §6/§9/§12, np. propozycja_wymiany_surowcow_cooldown_tur, sklad_armii_*). NIEZBADANE w tej rundzie (poza zakresem punktów FC), OTWARTE |
| 2 | army-consolidation-params.json | BRAK | OTWARTE (nie kopiowano: port go nie potrzebuje wg dotychczasowego kodu? NIE ZBADANO) |
| 3 | auto-battle-params.json | ZGODNY | cmp identyczne |
| 4 | building-cards-top5.json | BRAK | OTWARTE, NIE ZBADANO |
| 5 | buildings.json | ZGODNY | cmp identyczne |
| 6 | citizen-resource-upkeep.json | ZGODNY | cmp identyczne |
| 7 | city-administrator-params.json | BRAK | OTWARTE, NIE ZBADANO |
| 8 | city-names-pools.json | ZGODNY | cmp identyczne |
| 9 | civ-ai.json | ZGODNY | cmp identyczne |
| 10 | civ-matrix.json | ZGODNY | cmp identyczne |
| 11 | civ-music.json | BRAK | OTWARTE, NIE ZBADANO |
| 12 | civ-params.json | ZGODNY | cmp identyczne |
| 13 | civs.json | ZGODNY | cmp identyczne |
| 14 | combat-params.json | ROZNI | 20 linii różnicy (brak bez_wylomu_max_tur, militia_*, sklad opisów; zmiana wartości _opis, ranged). NIEZBADANE, OTWARTE |
| 15 | counters.json | ROZNI | 7 linii. POZA ZAKRESEM tego tematu (D6 poz. 63, w toku) wg dispatchu; nie ruszano |
| 16 | diplomacy-acceptance-points.json | ZGODNY | cmp identyczne |
| 17 | diplomacy-aggressor-params.json | BRAK | OTWARTE, NIE ZBADANO |
| 18 | diplomacy-tick-params.json | BRAK | OTWARTE, NIE ZBADANO |
| 19 | diplomacy-war-peace-params.json | BRAK | OTWARTE, NIE ZBADANO |
| 20 | diplomacy.json | ZGODNY | cmp identyczne |
| 21 | e-start-params.json | ZGODNY | cmp identyczne |
| 22 | econ-params.json | ROZNI | 44 linie (brak budynek_huta_braz_epoka2/3_przepustowosc, różne opisy/wartości przeskalowania). NIEZBADANE, OTWARTE |
| 23 | epoka-ludnosc-manpower.json | ZGODNY | cmp identyczne |
| 24 | map-gen-params.json | ZGODNY | cmp identyczne |
| 25 | miasto-params.json | ZGODNY | cmp identyczne |
| 26 | power-params.json | ZGODNY | cmp identyczne |
| 27 | resources.json | ROZNI | 15 linii, wszystkie "id" (udokumentowane, punkt 6); treść zgodna z pinem |
| 28 | siege-engine-params.json | BRAK | OTWARTE, NIE ZBADANO |
| 29 | society-params.json | ROZNI | 9 linii, wszystkie "id" (udokumentowane, FC pkt 3: pole opcjonalne, czytelnik entity_ids); treść zgodna |
| 30 | tech-cards-top5.json | BRAK | OTWARTE, NIE ZBADANO |
| 31 | tech.json | ROZNI | 42 linie: 32 "id" (udokumentowane) + 10 linii treści w 5 wierszach (punkt 5, DO DECYZJI) |
| 32 | terrain-combat.json | ZGODNY | cmp identyczne |
| 33 | terrain-improvements.json | ROZNI | 6 linii = lodzie_rybackie 2/3/3 vs 6/6/6 (punkt 3, DO DECYZJI); reszta zgodna |
| 34 | terrain-movement.json | ZGODNY | cmp identyczne |
| 35 | terrain-yields.json | ZGODNY | cmp identyczne |
| 36 | ui-params.json | ROZNI | 28 linii (np. etykieta "Wojna epoki z udziałem gracza", brak auto_build_enabled). NIEZBADANE, OTWARTE |
| 37 | units.json | ZGODNY | cmp identyczne |
| 38 | war-allin-params.json | BRAK | OTWARTE, NIE ZBADANO |
| 39 | war-rules-params.json | BRAK | OTWARTE, NIE ZBADANO |
| 40 | war-weariness-params.json | BRAK | OTWARTE, NIE ZBADANO |
| 41 | wonders.json | ZGODNY | cmp identyczne |

Podsumowanie: ZGODNY 20; ROZNI 9 (z tego tylko "id": resources, society-params; id + DO DECYZJI: tech; DO DECYZJI: terrain-improvements; poza zakresem: counters; OTWARTE bez zbadania: ai-params, combat-params, econ-params, ui-params); BRAK 12 (OTWARTE).

== BLOKADY ==
- Decyzja właściciela (punkt 3): lodzie_rybackie 2/3/3 vs 6/6/6 — zalecany osobny temat REPIN-ekonomia.
- Decyzja właściciela / osobny temat (punkt 5): 5 wierszy tech.json — wymaga regeneracji wektorów p6_1b i p6_tura_ai_c z pinu 07d2fbd72.
- GOAL nie domknięty: 4 pliki ROZNI bez zbadania przyczyn (ai-params, combat-params, econ-params, ui-params) i 12 BRAK W PORCIE bez decyzji, czy kopiować. Te pozycje nie były w punktach FC; nie wykonano ich w tej rundzie.
- Sparse-checkout worktree rozszerzony lokalnie (src-tauri, locales) — nie w commicie.

== RUNDY ==
Runda 2/10 (ta). Zużyte rundy tematu: 2. Ostatni werdykt FC: FAIL (13-final-control-r1.md). Decyzja wymagana: TAK (punkty 3 i 5 oraz zakres GOAL).

== NASTĘPNY KROK ==
Orkiestrator/FC: (a) decyzja właściciela co do lodzie_rybackie (A: REPIN-ekonomia 6/6/6, B: zostaje 2/3/3); (b) decyzja co do 5 wierszy tech (REPIN-tech z regeneracją wektorów z pinu 07d2fbd72); (c) zakres dalszej rundy na 4 pliki ROZNI bez zbadania i 12 BRAK (dopisać do dispatchu). Po decyzjach: nowa runda tego samego ID.

== DEPLOY/PUSH: NIE WYKONANO ==
