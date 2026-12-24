# EVALUATOR r3 — R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223 (D3 SILNIK-DTO, poz. 25), runda 3/5
GOAL: front dostaje z silnika kartę jednostki (atak, obrona, HP, pancerz, obrażenia, przebicie, szarża, pocisk, zasięg, odznaki) o wartościach zgodnych z webem; obca jednostka według reguły mgły silnika; bez podłączania HUD (D2).
Oceniany commit: 3fcb4417e (gałąź claude-wip/d3-karta). Świeży worktree detached, usunięty po pomiarach; target Cargo usunięty.

ZMIANY/COMMIT: Evaluator nie zmieniał kodu i nie commitował. Jedyny nowy plik: ten raport (untracked). Zakres e8aefbbc0..3fcb4417e: 21 plików, wszystkie na allowliście, z jednym wyjątkiem opisanym w ustaleniu 3. `gra/`: 0 zmian. `git diff --check`: EXIT 0. Zmiana r3 względem r2 (47b9c7535..3fcb4417e): 7 plików, +185/-13 (bridge.rs, domain/unit_card.rs, view-model/src/unit_card.rs, bridge_contract.rs, bridgeTypes.ts, viewmodel/types.ts, raport 18).

## TESTY (świeży worktree, 3fcb4417e)

| Bramka | Wynik |
|---|---|
| diff check (`git diff --check e8aefbbc0 HEAD`) | EXIT 0 |
| engine `cargo fmt --check` (bramka r2, dawniej EXIT 1) | EXIT 0 |
| engine `--test bridge_contract` (w tym 9 testów `unit_card_bridge_tests`) | 44 passed, 0 failed |
| engine `--test p6_5a_display` | 13 passed |
| engine `--test p6_heal_maxhp_wire` | 9 passed |
| engine `--test unit_card_web_vectors` | 3 passed |
| engine `--lib` | 242 passed, 0 failed (r2: 241; +1 = `hp_max_uses_the_same_formula_as_the_card_multiplier`) |
| engine `cargo clippy --all-targets -- -D warnings` | EXIT 0 |
| view-model `cargo fmt --check`, `cargo test`, `cargo clippy -D warnings` | EXIT 0, EXIT 0, EXIT 0 |
| client `cargo check --all-targets` | EXIT 0 |
| src-tauri `cargo check --lib` | EXIT 0 (natywnej aplikacji nie uruchamiano) |
| front `npm ci`, `tsc --noEmit`, `npm run check` | EXIT 0, EXIT 0, EXIT 0 |
| front `node --test src/controller/unitCard.test.mjs` | 8 pass, 0 fail |
| generator wektorów z pinu (`node rust-port/engine/tests/unit_card_gen_web_vectors.mjs`) | EXIT 0, 13 przypadków (liczba zgodna z r2; porównania liczb z WEB_CASES nie powtarzano w tej rundzie, plik wektorów nie zmienił się w r3) |

Mutacje (w świeżym worktree, po każdej przywrócono plik z kopii, `cmp` zgodny):
- M-A: bramka mgły wyłączona (`if false && fog.fog_on`, bridge.rs:1171) → CZERWONE 3 testy: `hidden_foreign_and_unknown_units_get_the_same_rejection`, `owner_of_the_card_is_the_active_human_seat`, `unit_without_a_map_entry_is_hidden_with_fog_when_foreign`. Potwierdza raport operatora.
- M-B: usunięte zaokrąglenie w `scaled` (domain/unit_card.rs:86, `apply_multiplier` bez `round_card_stat`) → CZERWONY `hp_max_uses_the_same_formula_as_the_card_multiplier` (panic unit_card.rs:210). Potwierdza raport operatora.
- Mutacje M1-M4 z r2 (pełna premia weaponDamage/piercing, premia pancerza z parametrów, brak zaokrąglenia) nie były powtarzane; zmiana kodu r3 w domain/unit_card.rs dotyczy tylko komentarza, funkcji `scaled` i testu, więc wynik r2 pozostaje aktualny dla tych linii.

Dane (sprawdzone samodzielnie, `git show 07d2fbd72:gra/data/units.json` vs `rust-port/engine/data/units.json`, 75 rekordów):
- pola karty (`meleeAttack`, `meleeDefence`, `health`, `armor`/`Pancerz`, `weaponDamage`, `piercing`, `chargeBonus`, `missileAttack`, `Typ`, `Jednostka`, legacy `Atak`/`Obrona`/`Przebicie`): różnica TYLKO w Falandze: meleeAttack 7 vs 5, meleeDefence 12 vs 10, piercing 4 vs 2 (legacy: Atak 7/6, Obrona 12/10, Przebicie 4/2).
- `fieldPower`: różnica w 9 rekordach (Procarz, Procarz (Huaracoc), Łucznik, Łucznik akadyjski, egipski, nubijski, sumeryjski, asyryjski, Falanga 58.5 vs 52.5). Czyta je `GetFieldPower`, nie karta.
- klucz `Zasięg` / `Zasieg` nie istnieje w pinie (jest tylko `Zasięg ataku (hex)`), więc web `rng` = 0 (main.ts:6940); port zgodny z decyzją D1.

Odwołania do weba (pin 07d2fbd72, sprawdzone): `unitCardCombatFor` main.ts:33134; `rng` main.ts:6940; `roundCardStat` unit-card-stats.ts:71; `effectiveMaxHp` unit-card-stats.ts:85; `unitCardCombatDisplay` unit-card-stats.ts:97; `applyMultiplier` civ-bonuses.ts:229. Wszystkie cytaty w nowym kodzie (domain/unit_card.rs, bridge.rs, bridgeTypes.ts) zgodne z pinem.

Semantyka reguły mgły (state.rs:1120-1135, `units_visible_on_map`): własne jednostki (`owner_id == player`) zawsze przechodzą; jednostka w garnizonie widoczna tylko własna; obca jednostka widoczna tylko na heksie z `visible_hexes`. Stąd: jednostka obca poza mapą przy mgle jest odrzucona, własna poza mapą jest odpowiadana. Zgodne z opisem w bridge.rs:119-125 i 1127-1141 oraz z testem.

## USTALENIA (ponumerowane; 1-2 wymagają poprawki przed FC)

1. [NAPRAW, raport; ustalenie FC r2 nr 3 nie wykonane] `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223/14-operator-r2.md:72`: zdanie „porównanie obu plików skryptem: 75 rekordów, różnica tylko w Falandze” jest nieprawdziwe dla całego pliku (fieldPower różni się w 9 rekordach, patrz wyżej). Raport 18-operator-r3.md (punkt 3) deklaruje poprawkę jako NAPRAW, ale podaje poprawne zdanie tylko jako propozycję „dla raportu r2” i nie zmienia 14-operator-r2.md. Oczekiwana poprawka: w 14-operator-r2.md:72 zastąpić to zdanie treścią: „różnica w polach karty tylko w Falandze; `fieldPower` dodatkowo w 9 rekordach (lista w 18-operator-r3.md §3)” i zacommitować, albo jawnie napisać w 18-operator-r3.md, że 14 §3 jest zastąpiony tym zdaniem.
2. [NIT, doc] `rust-port/view-model/src/unit_card.rs:101` (doc `UnitCardDto`): „dekoder mostu używa `UnitCardBridgeDto` …, który jest podzbiorem z dokładnie tymi kluczami” jest wewnętrznie sprzeczne i błędne: `UnitCardBridgeDto` (bridgeTypes.ts:169) nie jest podzbiorem frontowego `UnitCardDto` (ma `gaps`, nie ma label/category/owner/power/status/displayName/buildingBonusLabel), a ma dokładnie te same klucze co Rust `UnitCardDto`. Oczekiwana poprawka: „który ma dokładnie te klucze co ten DTO”.
3. [DO ROZSTRZYGNIĘCIA PRZEZ FC, bez zmiany kodu] `src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts` (+8/-1, zmiana z rundy 1, commit 4ef2ead66: import `UnitCardBridgeDto`, kind `get_unit_card` w `RUST_COMMAND_KINDS`, `_TwentyThreeKinds`, `_CmdUnitCard`) jest w diffie tematu. Obrona r2 pisze, że plik „nie jest na allowliście rundy 2” i „nie zmieniano go”; zmiana jest w branchu. Allowlista rundy 1 dopuszcza „testy bridgeTypes”, więc to test typów bridgeTypes; FC ma to jawnie zatwierdzić albo cofnąć, a raport powinien to powiedzieć wprost.
4. [PRE-EXISTING, poza diffem i allowlistą, nie blokuje] `rust-port/engine/src/domain/unit_health.rs:144` cytuje `roundCardStat` jako `unit-card-stats.ts:65` (pin: :71), a `unit_health.rs:157` cytuje `effectiveMaxHp` jako `unit-card-stats.ts:79` (pin: :85). Plik nie jest zmieniany w temacie; FC odnotuje jako dług dokumentacyjny do osobnego tematu.
5. [NIT, narzędzie] `rust-port/engine/tests/unit_card_gen_web_vectors.mjs:29` tworzy katalog przez `fs.mkdtempSync(os.tmpdir())` i nigdy go nie usuwa. Oczekiwana poprawka: `fs.rmSync(outDir, { recursive: true, force: true })` po wypisaniu wyniku (np. w `finally`).

## UWAGI (nie są ustaleniami; do wiadomości FC)

- Zarzut 5: treść zarzutu nie była w moim zleceniu, więc nie mogę potwierdzić, że poprawka operatora odpowiada na zarzut Evaluatora. Sama zmiana jest merytorycznie poprawna: `domain/unit_card.rs:79-84` (komentarz) zgodny z kodem: HP maksymalne idzie przez `unit_health::effective_max_hp` (unit_health.rs:159, własna kopia `base * (1 + frac)`), a statystyki przez `civ_bonuses::apply_multiplier` (civ_bonuses.rs:375-377); test `hp_max_uses_the_same_formula_as_the_card_multiplier` jest realny (M-B czerwieni). FC musi potwierdzić, czy to właściwy zarzut.
- GOAL dla Falangi NIE jest spełniony (karta: atak 5 zamiast 7, obrona 10 zamiast 12, przebicie 2 zamiast 4 wobec weba; Moc pola też). Zgodnie z dispatchem r2 (D4) dane nie zostały zmienione; korekta danych jest DECYZJĄ CZŁOWIEKA i osobnym tematem. Nie jest to wada kodu tematu, ale przy integracji GOAL zostaje częściowo otwarty dla Falangi.
- Odstępstwo D2 (karta obcej jednostki we mgle: web pokazuje ją po kliknięciu, port odrzuca) jest świadome i opisane w bridge.rs:1136-1141. Uzasadnienie z kodu weba (main.ts:32384, 32671, 32713, 13308, 13322, 7073, 6993) jest przeczytane, nie sprawdzone w przeglądarce; decyzja parytetu należy do właściciela.
- Kryterium 1 (tabela pól z liniami) i podział D5 w raporcie nie były ponownie mierzone w tej rundzie.
- Atrybucja commita: `Co-Authored-By: Claude <model> <noreply@anthropic.com>` zgodna z wytyczną sesji; nie wpływa na werdykt.

## KRYTERIA KOŃCA (ocena Evaluatora r3)

| Kryterium | Wynik |
|---|---|
| 1 tabela pól / pola bez źródła w silniku jako D6 | nie mierzone w tej rundzie |
| 2 UnitCardDto + komenda odczytu, wzór GetFieldPower, bez StateChanged, nieznane id odrzucone, addytywnie | spełnione (kod bridge.rs, CONTRACT_VERSION nietknięty, testy 44/44) |
| 3 kształt JSON zgodny z typami frontu, różnice opisane | spełnione co do kształtu i dekodera (strict keys, 8/8); opis kolizji nazw poprawny poza ustaleniem 2 |
| 4 wartości zgodne z webem, wektory z pinu | spełnione dla 13 przypadków; Falanga poza wektorami (D4, do decyzji człowieka) |
| 5 test przez most: własna, obca widoczna, obca ukryta, mgła wyłączona, drugi fotel | spełnione (testy bridge_contract; M-A czerwieni) |
| 6 mutacje czerwienią testy | spełnione (M-A, M-B w tej rundzie; M1-M4 z r2) |
| 7 dekoder + test, HUD niepodłączony | spełnione (unitCard.test 8/8; brak zmian w ui/**) |
| bramki fmt / clippy / testy / tsc / check / diff check | wszystkie EXIT 0 |
| granice: gra/, push, merge, PR, natywna aplikacja | nienaruszone |

## WYNIK

Kod tematu przechodzi wszystkie bramki i mutacje; bramka fmt z r2 jest naprawiona; luka testowa z FC r2 (ustalenie 4) jest zamknięta testem `unit_without_a_map_entry_is_hidden_with_fog_when_foreign`. Pozostają dwie drobne wady w dokumentacji w zakresie tematu (ustalenia 1 i 2) oraz jedna decyzja allowlisty dla FC (ustalenie 3). Dlatego PASS-WITH-NOTES z defenseNeeded=true.

NASTĘPNY KROK: Obrona r3 (ten sam ID, gałąź claude-wip/d3-karta): ustalenia 1 i 2 (poprawki dokumentacji), ustalenie 5 (opcjonalnie), ustalenie 3 (wskazać jawnie w raporcie obrony). Potem Final Control r3 z tym samym ID. Integracja dopiero po Final Control.

RUNDY: 3/5 (ta runda: Evaluator r3, werdykt PASS-WITH-NOTES, defenseNeeded=true)
DEPLOY/PUSH: NIE WYKONANO
