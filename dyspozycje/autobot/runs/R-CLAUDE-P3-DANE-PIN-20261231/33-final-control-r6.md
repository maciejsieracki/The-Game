# Final Control r6 — R-CLAUDE-P3-DANE-PIN-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-P3-DANE-PIN-20261231
GOAL: każdy plik danych JSON pinu 07d2fbd72 ma w porcie odpowiednik zgodny treścią albo udokumentowany, sprawdzony powód, dlaczego go nie potrzeba.
ZMIANY/COMMIT: stan oceniany 0dda8e9d4efe5a443c13d3e5fd26f6f57c033953; merge-base z origin/rust-port-wip/civ3-claude-20261220 = 36f4f1b09d; 67 plików (10 engine/data, 14 engine/src, 32 engine/tests, 11 katalog runu), wszystkie w allowliście; brak zmian w gra/ i counters.json. Final Control nie zmieniał kodu i nie commitował.
RUNDY: 6/10
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenia o zarzutach

1. **ODDAL** (zarzut był zasadny i jest naprawiony; w stanie końcowym nie ma czego poprawiać).
   - Na cb2ef0053e `storage-caps.json` miał `pin_web: edb8fb56` i bonus 500/1000/2000.
   - Na 0dda8e9d4e ma `pin_web: 07d2fbd72` i bonus 10000/20000/40000.
   - `gen_storage_caps.mjs --check` zwraca exit 0, "storage-caps.json matches the pin".
   - `tests/derived_values.rs` sprawdza wartości i zgodność z `owner_resource_capacity_per_type`; pełny `cargo test` silnika: 5954 passed, 0 failed. Teza odpowiedzi potwierdzona.
2. **ODDAL** (jak wyżej: zasadny, naprawiony).
   - Na cb2ef0053e lint: 32 trafienia i 108 ostrzeżeń.
   - Na 0dda8e9d4e z `--base 36f4f1b09d`: exit 0, 0 hit(s), 110 warning(s).
   - Zmiany c3480d9500 w `engine/src` to wyłącznie linie komentarzy (filtr linii niekomentarzowych jest pusty), więc działanie bez zmian.

## Kryteria końca (pomiar na 0dda8e9d4e)

Cargo: `--locked`, `CARGO_INCREMENTAL=0`, debuginfo wyłączone, `VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 41 plików: zgodne albo bez odpowiednika | własny skrypt `git show 07d2fbd72:gra/data/*` kontra `engine/data`: 41 plików, 26 bajtowo identycznych, 3 różne wyłącznie polami `id` (resources 15, society-params 9, tech 32), 12 bez odpowiednika | spełnione |
| 12 brakujących: powód, wartości w kodzie (po r4 b, po r5 d) | 5 ma tabele `derived/`, porównywane wartościowo z pinem (`gen_manifest.py --check` exit 0 + test p3_dane_pin). war-rules, war-weariness, siege-engine: sprawdzone stałe w kodzie (m.in. 40/40/40, progi i mnożniki zmęczenia, rwProgBonusMax 0.25, minMiastAi 2, unitsPerSiegeEngine 10) zgadzają się z pinem. city-administrator, civ-music, building-cards-top5, tech-cards-top5: brak odczytu i literałów pod szukanymi nazwami w engine/client/src-tauri | spełnione w części mierzalnej (patrz niżej) |
| cargo fmt czysto | `cargo fmt --check` w engine, client, src-tauri: exit 0, 0, 0 | spełnione |
| cargo test engine | `cargo test --no-fail-fast`: 5954 passed, 0 failed, 10 ignored | spełnione |
| cargo test client | 293 passed, 0 failed | spełnione |
| cargo test src-tauri (w tym 42 testy gpu3d z lavapipe, po r4 c) | 437 passed, 0 failed, 14 ignored | spełnione |
| zestawy testów z generate.py (+ --check) | `tests/suites/generate.py --check`: "OK"; `p6_d4_new_game_limits_data/generate.py --check`: aktualne | spełnione |
| lodzie_rybackie 6/6/6 i wektory | `terrain-improvements.json`: zywnosc/praca/handel = 6/6/6; testy ekonomii zielone | spełnione |
| 5 wierszy tech.json i wektory p6_1b, p6_tura_ai_c | tech.json równy pinowi poza `id`; testy silnika zielone | spełnione |
| brąz per epoka, test epoki 2 i 3 | klucze `budynek_huta_braz_epoka2/3_przepustowosc` w econ-params (plik = pin); test "bronze per era" w p6_turn_econ_res_pipeline zielony | spełnione |
| usunięte ai_rush_jednostka_rezerwa_zlota / max_na_ture | grep w engine/src, engine/data, client/src, src-tauri/src: 0 trafień | spełnione |
| wektory q4/q4b/q4c/q6/empirefood z pinu (po r5 a) | ponowne uruchomienie gen_q4, gen_q4b, gen_q6, gen_empirefood do katalogu tymczasowego: q4, q4b, q4c, q6, empirefood bajtowo identyczne z repo | spełnione |
| wektory q3/q5/repin/imp, 8 testów zielonych | pełny cargo test silnika bez czerwonych (tych generatorów nie uruchamiałem ponownie) | spełnione |
| storage-caps z pinu (dopisek przy poz. 67) | `gen_storage_caps.mjs --check` exit 0 | spełnione |
| przepustowość brązu preview/advance jak dwie ścieżki weba (po r5 b) | wektory z pinu (q3/q4/advance) i testy zielone; q4 i q6 odtworzone bajtowo | spełnione (pomiar przez wektory) |
| combat-params, ui-params, ai-params jak web (po r4 b, po r5 c) | pliki bajtowo równe pinowi; testy zielone | spełnione |
| DANE-REPIN: tech, combat, econ, ui, terrain-improvements bez różnic poza wyjątkami; test czerwienieje przy rozjeździe | porównanie jak wyżej; mutacja jednej liczby w ui-params.json: p3_dane_pin FAILED "ui-params.json: rozjazd z pinem"; plik przywrócony | spełnione |
| allowlista, bez gra/ | `git diff --name-only 36f4f1b09d HEAD`: nic poza allowlistą | spełnione |

## Kryteria niezmierzone

- "Tabela 41 plików ze statusem, powodem i poleceniem porównującym" oraz pisemne uzasadnienia "pominięty z powodem / pozycja do rejestru": `gen_manifest.py` odsyła do raportu runu, a katalogu raportów z polecenia nie czytam. Stan danych zmierzyłem niezależnie (tabela wyżej), samego tekstu tabeli nie oceniam.
- Kompletność portu logiki AI czytającej te parametry poza tym, co obejmują testy i wektory: nie da się jej zmierzyć jednym poleceniem.

## Uwagi (nie wymagają rundy Obrony)

- Integracja: `git merge-tree` z bieżącym wip (89b1ae31fd) daje konflikt w `rust-port/engine/src/domain/siege_battle_apply.rs` (lista `use`: wip dodaje `append_ready_machines_to_roster`, temat dodaje `MilitiaParams`; trzeba zachować oba). Konflikt istniał już na cb2ef0053e, przed commitem obrony. Po rozwiązaniu należy powtórzyć bramki na scalonym stanie.
- `tests/p3_dane_pin.rs:61` i komentarze `gen_manifest.py` są nadal po polsku bez znaków diakrytycznych; bramka CI ich nie łapie.

TESTY: jak w tabeli.
BLOKADY: brak.
NASTĘPNY KROK: integracja przez orkiestratora (rozwiązać konflikt, powtórzyć bramki).
