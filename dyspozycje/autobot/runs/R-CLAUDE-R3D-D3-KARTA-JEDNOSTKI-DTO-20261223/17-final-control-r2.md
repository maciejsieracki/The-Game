# FINAL CONTROL r2 — R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223 (D3 poz. 25), runda 2/5
GOAL: front dostaje z silnika kartę jednostki (atak, obrona, HP, pancerz, obrażenia, przebicie, szarża, pocisk, zasięg, odznaki) o wartościach zgodnych z webem; obca jednostka według reguły mgły silnika; bez podłączania HUD (D2).

Mierzony stan: 47b9c753542ced9a132d2e4d94ea70fa03422db6 (claude-wip/d3-karta). Świeży worktree detached, usunięty po pomiarach. Merge-base z bazą e8aefbbc0 = e8aefbbc0. Zakres e8aefbbc0..47b9c7535: 20 plików, +2052/-5, wszystkie na allowliście (plus katalog runu dyspozycji).

ZMIANY/COMMIT: Final Control nie zmieniał kodu i nie commitował. Stan: 47b9c7535 (bez zmian). gra/: 0 zmian. Pliki spoza allowlisty: 0.

## Werdykty na zarzuty (numer = numer zarzutu)

1. NAPRAW (potwierdzone). Doc `GetUnitCard` (rust-port/engine/src/bridge.rs:119-125) i `bridgeTypes.ts:92-97` opisują regułę: obca jednostka tylko gdy reguła mgły silnika pokazuje ją aktywnemu fotelowi (przy wyłączonej mgle każda); ukryta, nieznana i bez wpisu na mapie dają to samo odrzucenie. Zgodne z kodem i testami.
2. NAPRAW (potwierdzone w kodzie). Doc `unit_card_for_unit` (bridge.rs:1126-1138) nazywa odstępstwo świadomym (D2), nie parytetem. Łańcuch weba na pinie 07d2fbd72 sprawdzony: main.ts:32384 (`pickMapTarget` → `pickHexAt`, bez bramki mgły, :2184-2190); :32671 `unitAtRepresentative(hit.q, hit.r, units, ...)` na pełnej liście; armyMerge.ts:649 filtruje tylko q, r i inGarnizon; :32713 `offerForeignUnitInteraction` → :13308 → onInfo :13322 → `inspectForeignUnit` :7073 → `buildUnitContextPanelMessage` :6993 bez `currentVisible()`. Jedyna bramka mgły w tym łańcuchu to gałąź ataku, :32692. Zastrzeżenie: wniosek z czytania kodu, web nie był uruchamiany.
3. ODDAL w tym temacie (dane bez zmian, zgodnie z D4). Potwierdzone: dla pól czytanych przez kartę jedyną rozbieżnością jest Falanga (meleeAttack 7 vs 5, meleeDefence 12 vs 10, piercing 4 vs 2; legacy Atak, Obrona, Przebicie też). Korekta danych Falangi jest DO DECYZJI CZŁOWIEKA; bez niej karta Falangi nie jest zgodna z webem, mimo GOAL. Dopisek do raportu: patrz ustalenie 3.
4. NAPRAW (w zakresie kodu). Odniesienia z odpowiedzi zgodne z kodem: pathfinding.rs:833 (in_garnizon), recruitment.rs:412 (oblega_city_id), :413 (sentry), :415 (ufortyfikowany_w_polu), siege_sortie.rs:66-68; main.ts:6884 (unitSufferingFields), :6892 (poziomTrudnosciLabelPl). Treści 14-operator-r2.md NIE sprawdzono (zakaz czytania katalogu raportów). Dopisek w raporcie nie jest potwierdzony przez FC.
5. NAPRAW (potwierdzone). `scaled` (rust-port/engine/src/domain/unit_card.rs:81-83) = `round_card_stat(apply_multiplier(base, frac))`, import w linii 19; `apply_multiplier` = civ_bonuses.rs:375-377, moduł pub w domain/mod.rs:48. Web applyMultiplier = civ-bonuses.ts:229 (potwierdzone). Testy zielone, mutacja M4 czerwieni.

## Ustalenia do naprawy (ponumerowane)

1. [FAIL, NAPRAW] Bramka `fmt` nie przechodzi. `cargo fmt --check` w rust-port/engine: EXIT 1. Dwa hunki w kodzie dodanym przez temat: rust-port/engine/tests/bridge_contract.rs:1934 (`let command: EngineCommand = serde_json::from_str(...)`) i :1981 (`EngineCommand::GetUnitCard { unit_id: 9_999_999 }` w jednej linii). Odpowiedzi podają fmt EXIT 0 tylko dla unit_card.rs i bridge.rs. Poprawka: `cargo fmt` tylko dla bridge_contract.rs (zmiana wyłącznie formatowania), potem `cargo fmt --check` w rust-port/engine = EXIT 0 i ponowne testy.
2. [NIT, opis] Kolizja nazw DTO. Nowe Rust `UnitCardDto` (rust-port/view-model/src/unit_card.rs:94: unitId, unitType, combat, badges, vitals, gaps) ma tę samą nazwę co front `UnitCardDto` z kontraktu P5-0 §6.8 (src-tauri/frontend-v2/src/viewmodel/types.ts:1320: wymagane label, category, owner, power, status, displayName, buildingBonusLabel). Silnik tych pól nie wysyła. Dekoder (controller/unitCard.ts) używa osobnego `UnitCardBridgeDto` i ściśle sprawdza klucze, więc działanie nie pęka. Kryterium 3 wymaga opisu różnicy; w kodzie jej nie ma, w raporcie nie sprawdzono.
3. [NIT, raport] Zdanie „jedyna rozbieżność to Falanga” jest prawdziwe tylko dla pól karty. Pole `fieldPower` różni się jeszcze w 9 rekordach pinu względem engine/data/units.json: Procarz, Procarz (Huaracoc), Łucznik egipski, nubijski, sumeryjski, akadyjski, asyryjski oraz Łucznik i Falanga. Czyta je brake_power_army.rs:65 (`field_power_cache`), nie karta. Raport powinien to napisać; poza zakresem tematu.
4. [NIT, test] Doc `GetUnitCard` i `unit_card_for_unit` mówi, że jednostka bez wpisu na mapie dostaje to samo odrzucenie. Kod to robi (brak wpisu w `ruch` → `unavailable`), ale test `hidden_foreign_and_unknown_units_get_the_same_rejection` (bridge.rs:2514) pokrywa tylko nieznane i ukryte. Dodać asercję albo zawęzić zdanie w doc.

## Pomiary (TESTY)

Wszystko na 47b9c7535, Cargo z CARGO_INCREMENTAL=0 i debug=0; target usunięty po bramkach.
- civ-engine `cargo test --test unit_card_web_vectors --test bridge_contract --test p6_5a_display --test p6_heal_maxhp_wire`: 3, 43, 13, 9 passed, 0 failed, EXIT 0.
- civ-engine `cargo test --lib` (w tym testy bridge.rs): 241 passed, 0 failed, EXIT 0.
- civ-view-model `cargo test --test unit_card_dto`: 3 passed; pełne `cargo test`: 130 passed, 0 failed.
- `cargo clippy --all-targets -- -D warnings`, engine i view-model: EXIT 0.
- `cargo fmt --check`: engine EXIT 1 (ustalenie 1), view-model EXIT 0.
- `cargo check --all-targets` w rust-port/client: EXIT 0. `cargo check --lib` w src-tauri: EXIT 0.
- Front (src-tauri/frontend-v2, npm ci w worktree FC): `tsc --noEmit` EXIT 0; `node --test src/controller/unitCard.test.mjs` 8/8; `npm run check` EXIT 0.
- Generator wektorów `node rust-port/engine/tests/unit_card_gen_web_vectors.mjs` z pinu 07d2fbd72: 13 przypadków; porównanie liczb z tabelą WEB_CASES (bases, web, rangedDamageMult): 0 rozbieżności.
- Mutacje (plik unit_card.rs, przywracany z kopii; po każdej mutacji `cargo test --test unit_card_web_vectors`):
  - M1 pełna premia na weaponDamage: FAILED (building_bonus_does_not_scale_weapon_damage_or_piercing, unit_card_combat_display_matches_web_vectors).
  - M2 pełna premia na piercing: FAILED (te same dwa testy).
  - M3 premia pancerza z parametrów: FAILED (unit_card_combat_display_matches_web_vectors).
  - M4 bez zaokrąglenia: FAILED (unit_card_combat_display_matches_web_vectors).
  - Po mutacjach `git status` czysty, plik równy HEAD.
- `git diff --check e8aefbbc0 HEAD`: EXIT 0.
- `git merge-tree --write-tree 47b9c75 017eafde0`: EXIT 0, bez konfliktów (merge-base = 017eafde0).

## Kryteria końca (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| D1 Tabela pól z liniami w raporcie | nie mierzalne (czytanie katalogu raportów zabronione instrukcją) | wymienione osobno |
| D2 UnitCardDto + komenda odczytu, wzór GetFieldPower, bez StateChanged, nieznane id odrzucone, zmiana addytywna | bridge_contract 43 passed (w tym get_unit_card_dispatch_is_read_only_and_answers_the_card); lib 241 passed; bridge.rs:1419-1437 `events: Vec::new()`, brak StateChanged; CONTRACT_VERSION = 1 (bridge.rs:23) | spełnione |
| D3 Kształt JSON zgodny z typami frontu (nazwy co do znaku), różnice opisane | camelCase Rust (view-model/src/unit_card.rs:17-106) = front UnitCardBridgeDto i UnitCardCombatDisplayDto (types.ts:1262-1291), dodane typ/jednostka/rangedDamageMult; kolizja z UnitCardDto P5-0 (types.ts:1320) opisana tylko w ustaleniu 2 | spełnione co do kształtu; opis różnicy w raporcie niezmierzony |
| D4 Wartości zgodne z webem (jednostka bez premii, z premią budynków, weteran, budynki+weteran, premia pancerza, strzelec, zaokrąglenie 0,1) | generator z pinu 13/13 zgodne z WEB_CASES; unit_card_web_vectors 3 passed; wszystkie wymagane przypadki obecne | spełnione dla 13 przypadków |
| D4 cd. Falanga zgodna z webem | porównanie units.json z pinem: meleeAttack 7/5, meleeDefence 12/10, piercing 4/2; Falanga wykluczona z wektorów | niespełnione (D4, świadome; dane nietknięte) |
| D5 Test przez most: własna jednostka, obca widoczna, obca ukryta, mgła wyłączona | testy bridge.rs:2514 hidden_foreign_and_unknown..., :2540 visible_foreign_unit_gets_its_card, :2554 fog_off_answers..., :2569 owner_of_the_card_is_the_active_human_seat; w puli 241 passed | spełnione |
| D6 Mutacje czerwienią testy (pełna premia weaponDamage i piercing, zamiana premii pancerza, brak zaokrąglenia) | M1-M4 FAILED, plik przywrócony | spełnione |
| D7 Dekoder komendy we froncie z testem, HUD nie podłączony | unitCard.test.mjs 8/8; tsc EXIT 0; npm run check EXIT 0; brak zmian w ui/** | spełnione |
| Bramka fmt | cargo fmt --check engine EXIT 1 (bridge_contract.rs:1934, :1981) | niespełnione |
| Bramka clippy -D warnings (dotknięte crate'y) | engine EXIT 0; view-model EXIT 0 | spełnione |
| Bramka testy engine i view-model | patrz sekcja TESTY | spełnione |
| Bramka client i src-tauri --lib kompilują się | cargo check --all-targets (client) EXIT 0; cargo check --lib (src-tauri) EXIT 0 | spełnione |
| Bramka git diff --check | EXIT 0 | spełnione |
| Granice: gra/ nietknięte, zakres w allowliście | gra/: 0 zmian; plików spoza allowlisty: 0; dyspozycje: tylko katalog runu | spełnione |
| R2-1 D1 rng = 0 z komentarzem | domain/unit_card.rs:29-33 (WEB_CARD_ZASIEG, web czyta nieistniejący klucz, wymaga decyzji właściciela); test bridge.rs:2466 | spełnione |
| R2-2 D2 reguła mgły silnika bez drugiej kopii | bridge.rs:1155-1175: current_visible + units_visible_on_map (reguła silnika) | spełnione |
| R2-3 aktywny fotel zamiast id 1, test drugiego fotela | bridge.rs: `fog.active_seat`; test owner_of_the_card_is_the_active_human_seat przechodzi | spełnione |
| R2-4 pancerzBonusProc w gaps | domain/unit_card.rs:167-169 | spełnione (kod) |
| R2-5 Falanga: dane bez zmian | brak diff engine/data/units.json e8aefbbc0..HEAD; niezgodność zmierzona (patrz D4) | spełnione co do danych; zgodność niespełniona |
| R2-6 D5 podział pól w raporcie | nie mierzalne (raport) | wymienione osobno |
| R2-7 Allowlista (+unitCard.ts, commands.ts tylko pole, validate.rs tylko validate_unit_card) | diff stat: 20 plików, wszystkie na allowliście; commands.ts +3 linie | spełnione |
| R2-8 Generator wektorów w repo, odtwarzalny z pinu | uruchomiony z pinu 07d2fbd72, wynik zgodny z tabelą | spełnione |

Kryteria niemierzalne bez czytania katalogu raportów (wymienione osobno, z powodem):
- Tabela pól z liniami w raporcie (D1 z rundy 1).
- Podział D5 i opis różnicy DTO w raporcie (R2-6; część D3).
- Dopisek o Falandze w raporcie (zarzut 3, ustalenie 3).
- Treść dopisków 14-operator-r2.md §3 (zarzut 4) i zamknięcie obserwacji w §2 (zarzut 2).

## Wynik

Kod zarzutów 1, 2, 4, 5 jest zgodny z odpowiedziami. Zarzut 3 jest zasadny w zakresie danych, ale rozstrzygany zgodnie z D4. Jest jedna realna wada bramki: fmt w bridge_contract.rs (ustalenie 1). Dlatego werdykt FAIL. Poprawka mechaniczna, bez zmiany zachowania.

NASTĘPNY KROK: Obrona r3 (ten sam ID i gałąź claude-wip/d3-karta): ustalenia 1 (cargo fmt dla bridge_contract.rs), 2 i 3 (opis w raporcie i komentarzu Rust), 4 (asercja albo zawężenie doc); po tym Final Control r3 z tym samym ID. Korekta danych Falangi i pól fieldPower: DO DECYZJI CZŁOWIEKA (osobny temat).

RUNDY: 2/5 (ostatni werdykt: FAIL po rundzie 2, decyzja wymagana tylko w sprawie danych Falangi).
DEPLOY/PUSH: NIE WYKONANO
