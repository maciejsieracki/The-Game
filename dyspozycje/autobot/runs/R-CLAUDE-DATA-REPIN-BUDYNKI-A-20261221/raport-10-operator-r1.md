STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-DATA-REPIN-BUDYNKI-A-20261221
GOAL: dane budynkow silnika = pin web 07d2fbd72 (44 budynki, mury_kamienne), tabele pochodne i testy pinowane do 43 -> 44.
RUNDY: 1/5 (Operator, Sonnet)

## ZMIANY/COMMIT (allowlista; gra/, renderer, src-tauri, mapgen: bez zmian)
- rust-port/engine/data/buildings.json: bajt-w-bajt z `git show 07d2fbd72:gra/data/buildings.json` (poprzednio bajt-w-bajt 638e90bea). Zmiany: +mury_kamienne, tekst/nazwa/uwagi palisada i mury ("Mury ceglane").
- derived/building-stock-costs, building-work-costs, building-gold-upkeep, building-work-states: regenerowane generatorami z runow P3-19 (gen-web.mjs, gen-work-gold.mjs, gen-round4.mjs) na pinie. Dowod odtwarzalnosci: ten sam generator na 638e90bea daje pliki bajt-w-bajt identyczne z obecnymi (po podmianie napisu pinu). Roznica = tylko wiersze mury_kamienne (+ pin_web/zrodlo = 07d2fbd72).
- derived/building-cost-params.json: prerekwizyty fort i baszta = ["mury","mury_kamienne"] (jak CITY_BUILDING_PREREQ w pinie, building-resource-gate.ts).
- entity-ids.json: bez zmian (budynki zachowuja wlasne polskie id, nie ma wpisow budynkow).
- testy: data_buildings_tech (44, 43 z koszt_surowce, sumy 1821/92), data_compliance (44, id, N1 buildings 294->300), building_costs (44 + id), derived_values (44, 68 wierszy stanow pracy), p6_tura_ai_b (usuniete KNOWN_GAPS - parytet pelny).
- fixtures z webu: p6_repin_ekonomia_ceramika_vectors/web.json (sekcje upkeep/upkeepDefault przeliczone URUCHOMIONYM kodem weba z pinu przez gen-repin-ekonomia-ceramika-vectors.mjs, reszta sekcji bez zmian, dodany klucz upkeepPin); p6_7b_vectors/cost.json (+wpis buildingStock mury_kamienne z generatora p67b na pinie, prereq fort/baszta), gate.json (prereq fort/baszta).

## TESTY
PRZED (HEAD de8aaed90, prywatny CARGO_TARGET_DIR): `cargo test --locked --no-fail-fast` w rust-port/engine: 4684 passed, 0 failed, 2 ignored (591 binarek). bridge_contract:1520 w tym przebiegu zielony. Parytet afford TURA-AI-B: 34/36 (razem 73/85).
PO: pelny przebieg: 4682 passed, 2 failed (p6_7b_cost, p6_7b_gate - fixtures weba nie znaly mury_kamienne), po poprawie fixtures oba binaria + wszystkie dotkniete (data_*, building_costs, derived_values, p6_repin_ekonomia_ceramika_*, p6_7b_*, p6_tura_ai_b) zielone. Pelnego przebiegu NIE powtorzono po ostatniej poprawce fixtures (NIE_ZMIERZONO calosci w jednym przebiegu; reszta binarek nie zalezy od zmienionych plikow poza tymi uruchomionymi).
Parytet afford PO: 36/36 (epoch 5/5, war 14/14, warrand 20/30 bez zmian; razem 75/85). Luki afr13/afr19 (web wybiera mury_kamienne) zamkniete danymi.
clippy 1.100.1 `--all-targets -D warnings`: czysto. cargo fmt --check: OK. git diff --check: OK.

## BLOKADY / UWAGI (poza allowlista, dla B lub orkiestratora)
1. rust-port/engine/data/miasto-params.json NIE ma `bonus_obrona_mur_kamienny_proc` (pin 07d2fbd72 ma, +5 linii; roznica 638->07d2 tylko to). To dane obrony, nie tabela pochodna budynkow - nie ruszone (allowlista). Jesli kod Rust ma liczyc +150% obrony dla mury_kamienne (city-defense.ts murKamienny ?? 150), potrzebny osobny temat (miasto-params + cityWallDefenseBonusPercent).
2. p6_tura_ai_b: parytet afford osiagniety samymi danymi (logika AI w Rust juz znala mury_kamienne).
3. Generatory p67b (gen-p67b-vectors.mjs) sa nieaktualne wobec API pinu (pada na paySpichlerzDrain... params.ceramikaII) i na 638 nie odtwarzaja cost.json bajt-w-bajt (sekcja units) - dlatego fixtures p6_7b splice'owane punktowo, nie regenerowane w calosci.
4. Front/UI (B): sparse worktree bez frontend-v2; nie sprawdzano wystapien "43 budynki" po stronie frontu.
5. Srodowisko: wspolny civ3-target mial wyscig z innym cargo (brakujacy rlib) - uzyto prywatnego bud-target; do usuniecia po bramce (usuniety bud-target-clippy). Do sparse-checkout dodano src-tauri/src (bridge_contract include_str!), nie jest w commicie.

NASTEPNY KROK: Evaluator (niezalezny odczyt diffu vs pin, ponowny pelny cargo test).
DEPLOY/PUSH: NIE WYKONANO
