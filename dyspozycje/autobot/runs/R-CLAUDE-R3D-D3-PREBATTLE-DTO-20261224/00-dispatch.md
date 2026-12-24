# DISPATCH R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224 (dział D3 SILNIK-DTO, pozycje 46 PREBATTLE-DTO i 47 BITWA-NAZWA-WODZA)
RUNDA: 1/5. DATA: 2026-12-24. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: zlecenie orkiestratora 2026-12-24 (zgłosił D2 przy D2-44 i D2-45); zwolnił się slot po D3-28. D2 zbuduje okno po tej gałęzi -fc.
BAZA: 577e79c7788745425eedf3da41d433e38dc46bbd = wip 3358520f6 + -fc D3-28 (jeszcze niescalona, ten sam bridge.rs).

## KONTEKST (wstępny odczyt, do potwierdzenia)
- Web pin 07d2fbd72: ui/preBattle.ts:22-160 (PreBattleUnit, PreBattleModifier, PreBattleSide, PreBattleInfo, PreBattleOptions); main.ts: preBattleSideFromRoster 33318, trzy miejsca budowy PreBattleInfo ok. 33429, 34117, 36861, szanse preBattleSzanseAtkPct (33421, 34075, 36845); przyciski Auto / Pole bitwy / Wycofaj.
- Port: ai_turn_attack.rs:177 resolve_auto_battle_by_power; siege_tactics_instant.rs i siege_tactics_autobatch.rs (rozstrzygnięcie natychmiastowe); unit_power.rs; komendy oblężenia i szturmu w bridge.rs; view-model/src/battle.rs BattleUnitSpawnDto (bez nazwy wodza). Generał: poz. 12 wykazała, że PlayableUnit nie ma pola generała.
- Front ma kopię ui/preBattle.ts (formatowanie zostaje tam).
- Wzorzec: D3-25 do D3-28 (DTO w view-model, składanie w engine/src/domain, komenda odczytu, dekoder, lista `gaps`).

## NAJPIERW
1. Tabela dla każdej z trzech dróg webu (atak w polu, atak przychodzący, szturm miasta): każde pole PreBattleInfo i PreBattleSide → linia weba i reguła → funkcja i stan w porcie → PODAJE / LUKA (D6).
2. Co robi „Auto” w webie dla każdej drogi (funkcja, losowość, zmiany stanu) i jaka komenda portu odpowiada temu dziś.
3. Skąd web bierze nazwę wodza (karta strony i oddział w bitwie), kiedy jej nie ma.

## GOAL
Przed bitwą front dostaje z silnika szanse, składy obu armii i warunki obrony z wartościami jak w webie, a wybór „Auto” rozstrzyga bitwę regułą silnika zgodną z webem; oddział wodza w bitwie niesie nazwę jak w webie. Czego silnik nie zna, jest nazwane.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabele z „NAJPIERW” w raporcie.
2. Komenda odczytu podglądu bitwy: stan bez zmian, kontrakt addytywny; niedozwolony cel daje czytelną odmowę tą samą regułą co rozkaz ataku.
3. Szanse, składy, HP, atak, odznaki i modyfikatory obrony z istniejących funkcji silnika. Brakującą regułę weba, która jest czystym odczytem (np. wzór szans), wolno przenieść 1:1 do nowego pliku podglądu; reguły zmieniające stan → luka i D6.
4. „Auto”: jeśli silnik ma już rozstrzygnięcie zgodne z webem dla danej drogi, wystaw je komendą i dowiedź zgodności wyniku; jeśli nie, NIE pisz własnego gameplayu: luka, kandydat D6 z dokładnym opisem, czego brakuje.
5. Podgląd nie losuje i nie zużywa generatora losowego gry.
6. Tajność: podgląd nie ujawnia więcej niż web (jednostki we mgle, cudzy garnizon); linia weba i test.
7. Wektory z kodu weba na pinie (generator w repo, gra/ tylko przez git show): równe siły, przewaga każdej strony, teren obronny, mur, weterani, stos wielu jednostek.
8. Nazwa wodza w BattleUnitSpawnDto jak w webie: pole addytywne, pomijane, gdy brak; jeśli stan nie zna generała, luka z dowodem i test, że pole nie jest zmyślone.
9. Teksty: DTO niesie liczby i identyfikatory; zdania i etykiety składa front, bez nowych polskich tekstów w Ruście.
10. Mutacje: zamienione strony, pominięty modyfikator obrony, usunięta luka; każda czerwieni test. Dekoder i typ we froncie z testem; lista luk porównana z plikiem Rust. Okno nie jest podłączane (D2).

## ALLOWLISTA
rust-port/view-model/src/ (nowy plik pre_battle.rs, eksport w lib.rs, battle.rs tylko pole nazwy wodza) i testy w view-model/tests/; rust-port/engine/src/domain/ (nowy plik pre_battle_view.rs i wpis w mod.rs; plik, który buduje BattleUnitSpawnDto, tylko przekazanie pola); rust-port/engine/src/bridge.rs (nowe komendy i odpowiedź, bez zmian istniejących); rust-port/engine/tests/ (nowe pliki pre_battle_*; bridge_contract.rs tylko dopisanie); rust-port/engine/tests/suites/* i Cargo.toml wyłącznie jako wynik generatora; src-tauri/frontend-v2/src/controller/ (bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts tylko pole wymagane przez typ, nowe preBattleInfo.ts i preBattleInfo.test.mjs); dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224/.
Wymuszone przez kompilator literały BattleUnitSpawnDto i gałęzie match poza listą (renderer, client, src-tauri): minimalnie, wymienione w raporcie.
NIE: siege_*.rs, ai_*.rs, playable.rs, save_load.rs, combat.rs (reguły: D6); render_frame.rs, city_view.rs, overlays_view.rs (D3-36); src-tauri/src/** poza wymuszonym literałem (D3-24, D2-8); rust-port/client/tests/decor_hidden_improvements.rs (D1); ui/**, main.ts, gra/, WERSJE.md, playbook.json.

## BRAMKI
Po dodaniu pliku testu: w rust-port/engine `python3 tests/suites/generate.py`, wynik do commita, potem suite_guard. autotests są wyłączone: testy uruchamiaj w ich grupie (`cargo test --test suite_gNN <nazwa>`; grupę podaje tests/suites/README.md).
MSRV: kod musi kompilować się na Rust 1.88 (`cargo +1.88.0 check --locked` w engine i view-model; toolchain jest zainstalowany).
engine: nowe testy, bridge_contract, suite_guard, r3d_sejw_stan_3d, istniejące testy szturmu i bitwy, --lib; view-model cargo test; client cargo check --all-targets; renderer cargo test --features gpu --no-run; src-tauri cargo check --lib i --features gpu3d; clippy --all-targets -D warnings i cargo fmt --check w engine i view-model; front: tsc --noEmit, npm run check, node --test wszystkich *.test.mjs z src i tools; git diff --check. Wynik obok stanu PRZED. Przed Final Control git fetch i git merge-tree z origin/rust-port-wip/civ3-claude-20261220.
PLIKI POMOCNICZE: tylko nazwy `prebattle-*` w scratchDir; mutacje cofaj z kopii pliku, nie przez git checkout. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach. Zakaz pkill/killall po wzorcu nazwy: zatrzymuj tylko własne procesy po PID.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz „silnik tego nie ma” bez wyniku przeszukania i zakaz twierdzenia o webie bez linii z pinu. Zakaz nazwania „Auto” zgodnym z webem na podstawie samego zwycięzcy: porównaj straty i stan po bitwie. Raport etapu zapisz do pliku w runDir.
Stopka commitów dokładnie: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu. To rozstrzygnięte, nie zgłaszaj tego jako decyzji.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.
