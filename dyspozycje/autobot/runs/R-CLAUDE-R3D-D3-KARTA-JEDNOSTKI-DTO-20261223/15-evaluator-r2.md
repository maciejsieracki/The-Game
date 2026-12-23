# RAPORT EVALUATORA — R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223 — runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223 (D3, poz. 25)
GOAL: front dostaje z silnika treść karty jednostki o wartościach zgodnych z webem (pin 07d2fbd72), z jawnymi lukami.
ZMIANY/COMMIT: oceniany commit 69d1b9516 (gałąź claude-wip/d3-karta), baza e8aefbbc0. Diff: 19 plików, wszystkie w allowliście rundy 2 (pliki dispatch i raporty w katalogu runu dopuszczone). Brak zmian w gra/, ui/, src-tauri/src/gpu3d/, renderer/ i units.json. Otwarte w czasie oceny: nic poza tym tematem.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zgodność z webem (pin 07d2fbd72)

- Wektory: generator rust-port/engine/tests/unit_card_gen_web_vectors.mjs uruchomiony na pinie w moim świeżym worktree (źródła przez git show, transpilacja TypeScript z /opt/node-tools, poza repo). Wynik: 13 przypadków. Tabela WEB_CASES w unit_card_web_vectors.rs porównana pole po polu (bazy i efektywne wartości, rangedDamageMult): zgodna 13/13.
- Bazy (UnitCardBases::from_record) zgodne z unitCardCombatFor (main.ts:33134-33148): health, armor ?? Pancerz, piercing i chargeBonus ?? 0.
- Formuły (unit_card_combat_display) zgodne z unit-card-stats.ts:97-130: softFrac = parametry + weteran, armorFrac = pancerz, weaponDamage i piercing tylko weteran (BUG-TOOLTIP-MOC-BUDYNKI-Q1=A), hpMaxEffective przez jeden mnożnik (effectiveMaxHp). Premie z istniejących cegiełek silnika (combat::unit_parametry_bonus_frac, unit_pancerz_bonus_frac, unit_health::veteran_combat_bonus_frac, effective_max_hp, round_card_stat, unit_power::ranged_damage_mult_for). Stałe zgodne: VETERAN_BONUS_FRAC [0, .10, .15, .20], podstawa_procentu 100 (= /100 weba), js_round to Math.round dla dodatnich.
- Vitals: ruchLeft, ruchMax, mov zgodne z main.ts:25695-25760 (ruchLeft u.ruchLeft, ruchMax u.ruch, mov active.ruch), mapowanie ruch = movement_max (playable_movement.rs:155). hp: zaciskane do [0, hpMaxEffective], brak pola = hpMax (jak syncRuntimeUnitHpState, main.ts:33110).
- D1 (zasięg): pin units.json nie ma klucza „Zasięg” ani „Zasieg” (jest 75 razy „Zasięg ataku (hex)”), więc web zawsze pokazuje 0. Port zostaje przy 0 z komentarzem (unit_card.rs:28-32). Zgodne.

## 2. Kryteria końca (dispatch rundy 2)

1. Tabela pól: częściowo, patrz ustalenie 4.
2. Komenda odczytu w moście (wzór GetFieldPower): zgodne. Bez StateChanged, stan bez zmian, nieznane id odrzucone, kontrakt addytywny (unit_card jako Option z skip_serializing_if; CONTRACT_VERSION bez zmian). Test: bridge_contract::get_unit_card_dispatch_is_read_only_and_answers_the_card.
3. Kształt JSON zgodny z typami frontu: zgodne. Nazwy pól zweryfikowane testem view-model (unit_card_json_uses_the_front_field_names_and_round_trips). Front UnitCardCombatDisplayDto uzupełniony o typ, jednostka, rangedDamageMult. UnitCardBridgeDto to podzbiór UnitCardDto plus gaps, opisany w JSDoc.
4. Wektory z kodu weba: zgodne (sekcja 1). Pokrycie: bez premii, budynki, weteran 1, 2, 3, clamp 4, budynki+weteran, pancerz, pancerz+parametry+weteran, procarz (mult 3), łucznik weteran (mult 2), zaokrąglenie 0,1, wartości ujemne i NaN.
5. Most, prawdziwa sesja (CivEngineAdapter::with_fixture_map): zgodne z regułą silnika (sekcja 3). Zachowanie wobec weba: ustalenie 2.
6. Mutacje: zgodne, sekcja 4.
7. Dekoder i typ komendy z testem: zgodne. unitCard.test.mjs 8/8, bridgeTypes.typetest.ts kompiluje się w tsc.

## 3. Weryfikacja twierdzeń Operatora (14-operator-r2.md)

- Luka pancerzBonusProc: potwierdzona. apply_city_visit_bonus_gain (combat.rs:845) nie ma wywołań poza testami, a PlayableReplaceUnit (playable.rs:578-600) nie ma pola pancerza. Wpis gaps działa.
- Własna jednostka zawsze widoczna (state.rs:1120-1134, owner == player): potwierdzone.
- Fotel aktywny zamiast id 1 (fog.active_seat, playable.rs:1455, odpowiednik ME()): potwierdzone, test owner_of_the_card_is_the_active_human_seat.
- Otwarta obserwacja z sekcji 2 raportu (klik w mgle): rozstrzygnięta. Web NIE filtruje widoczności na ścieżce kliknięcia obcej jednostki: main.ts:32671-32713 bierze unitAtRepresentative(hit.q, hit.r, units, ...) na pełnej liście (armyMerge.ts:649, bez filtra), potem offerForeignUnitInteraction (main.ts:13308) → inspectForeignUnit (main.ts:7074) → buildUnitContextPanelMessage (main.ts:6993). W webie karta obcej jednostki we mgle jest więc dostępna po kliknięciu. Port odrzuca ją zgodnie z decyzją D2 dispatchu. To świadome odstępstwo od weba, nie błąd implementacji; musi być opisane wprost (ustalenie 2).
- Merge-tree: powtórzone ze stanem bieżącym origin/rust-port-wip/civ3-claude-20261220 (4748059c5, nie 5121f10f9 jak w raporcie Operatora): exit 0, bez konfliktów, drzewo 3904a3f4.

## 4. Testy i bramki (świeży worktree na 69d1b9516; CARGO_TARGET_DIR w scratchpad, usunięty po bramkach)

- engine: --lib 241 ok; --test bridge_contract 43 ok (w tym 8 z unit_card_bridge_tests); --test p6_5a_display 13 ok; --test p6_heal_maxhp_wire 9 ok; --test unit_card_web_vectors 3 ok.
- view-model cargo test: wszystkie ok (w tym unit_card_dto 3, validate 15, json_keys 12).
- clippy -D warnings --all-targets: engine EXIT 0, view-model EXIT 0.
- client cargo test --no-run: EXIT 0. src-tauri cargo check --lib: EXIT 0.
- rustfmt --check (unit_card.rs, unit_card_web_vectors.rs, bridge.rs): EXIT 0. git diff --check: EXIT 0.
- front (npm ci w worktree, 53 pakiety): node --test controller/unitCard.test.mjs 8/8 ok; tsc --noEmit EXIT 0; npm run check EXIT 0.

Mutacje (na kopii pliku, przywracane i sprawdzane cmp, identyczne):
- A: weaponDamageEffective skalowane soft (pełna premia budynkowa), unit_card.rs:109: CZERWONE 2 (building_bonus_does_not_scale_weapon_damage_or_piercing, unit_card_combat_display_matches_web_vectors).
- B: pancerzEffective skalowane soft zamiast armor, unit_card.rs:106: CZERWONE 1 (unit_card_combat_display_matches_web_vectors).
- C: bez roundCardStat (scaled = base * (1 + frac)), unit_card.rs:79-81: CZERWONE 1 (unit_card_combat_display_matches_web_vectors).
- M6: bramka mgły wyłączona (bridge.rs:1159), test --test bridge_contract unit_card_bridge_tests: CZERWONE 2 (owner_of_the_card_is_the_active_human_seat, hidden_foreign_and_unknown_units_get_the_same_rejection).
- Nie powtarzałem M7 (fotel stały) ani M1-M5 z rundy 1; te wyniki podaję z raportu Operatora bez mojej weryfikacji.

## 5. Ustalenia (do naprawy przez Obronę przed Final Control)

1. bridge.rs:122 (doc GetUnitCard) i src-tauri/frontend-v2/src/controller/bridgeTypes.ts:95: „jednostka obca = błąd” przeczy kodowi. Widoczna obca jednostka dostaje kartę. Poprawka: opisać regułę mgły (obca tylko gdy widoczna, lub mgła wyłączona; ukryta i nieznana = to samo odrzucenie). Kategoria: nit (doc).
2. bridge.rs:1124-1131 (doc unit_card_for_unit): zdanie o parytecie z webem dla bramki widoczności jest niepełne. Web nie filtruje widoczności na ścieżce kliknięcia (main.ts:32671-32713, armyMerge.ts:649, main.ts:13308, 7074, 6993). Port świadomie odrzuca ukrytą jednostkę (D2). Poprawka: napisać to odstępstwo wprost w doc i w raporcie. Kategoria: nit (doc/raport).
3. Falanga (D4, pre_existing): engine/data/units.json różni się od pinu w polach karty: meleeAttack 5 vs 7, meleeDefence 10 vs 12, piercing 2 vs 4. Karta mostu dla Falangi nie jest więc zgodna z webem, mimo GOAL „identyczne”. Dane zostają bez zmian (decyzja poprawna), ale raport ma to napisać wprost dla tego typu. Kategoria: pre_existing (raport).
4. 14-operator-r2.md, sekcja 3: brak linii źródłowych dla pól statusu (sentry, ufortyfikowany, głód/złoto, suffering) i dla rangedDamageMult (unit-power.ts:26), inGarnizon i oblegaCityName. Poprawka: uzupełnić linie z unitCardStatusFields albo wpisać je jako kandydatów D6 z liniami. Kategoria: nit (raport).
5. unit_card.rs:79-81 (fn scaled): powiela wzór applyMultiplier. Silnik ma publiczną civ_bonuses::apply_multiplier (domain/civ_bonuses.rs:375). Poprawka: round_card_stat(apply_multiplier(base, frac)), zachowanie bez zmian. Kategoria: nit (duplikacja wzoru).

## 6. Uwagi procesowe

- Raport nie został zapisany do pliku 15-evaluator-r2.md. Instrukcje systemowe tej sesji zabraniają zapisu raportów .md, więc pełna treść jest tylko w polu report.
- Nie zmieniałem kodu, nie commitowałem, nie pushowałem, nie tworzyłem PR, nie uruchamiałem natywnej aplikacji Tauri. Mutacje cofnięte (cmp identyczne), worktree eval usunięty, katalog cargo target usunięty. W repo /home/user/The-Game nie zostawiłem zmian.
- Środowisko: TypeScript dla generatora wzięty z /opt/node-tools (poza repo), bo w repo nie ma node_modules.

BLOKADY: brak blokad technicznych dla oceny. Otwarte decyzje właściciela: D1 (zasięg 0 zostaje, zmiana wymaga decyzji), D4 (dane Falangi), potwierdzenie odstępstwa D2 od weba (ustalenie 2).
RUNDY: 2/5
NASTĘPNY KROK: Obrona (Operator, runda 3) poprawia ustalenia 1, 2, 4 i 5 (doc i raport) oraz dopisuje do raportu punkt 3 (Falanga). Potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
