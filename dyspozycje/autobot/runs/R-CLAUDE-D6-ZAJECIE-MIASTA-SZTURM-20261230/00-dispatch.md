# DISPATCH R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (pozycje 53 i 54 D6, razem: te same pliki)
RUNDA: 1/10
DATA: 2026-12-30
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: haiku/medium; rundy 6-10 sonnet/medium

## WYZWALACZ
Pozycje 53 i 54 rejestru D6; blokada (poz. 52) jest na wip.

## GOAL
(53) Szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (gra/src/main.ts:36826-36834, captureCityWithoutBattle main.ts:36368, zużycie machin), pin 07d2fbd72. Dziś silnik odmawia (NoDefendersCaptureRequested, rust-port/engine/src/domain/siege_battle_apply.rs:138). Przy nienaruszonym murze i braku machin odmowa zostaje.
(54) "Miasto bez muru" ma własny kod odmowy w SiegeBattleErrorDto zamiast ogólnego błędu adaptera (CityWithoutWall, siege_battle_adapter.rs:40; web main.ts:36814-36817).

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Tabela webu: wszystkie skutki captureCityWithoutBattle (właściciel, garnizon, machiny, łup, cuda, forty, religia, kronika, dyplomacja i inne) z liniami; każdy skutek odwzorowany albo wypisany jako jawna luka z numerem pozycji rejestru. Istniejące ścieżki zajęcia miasta po bitwie mają być użyte ponownie, nie pisane drugi raz.
K2. Test przez komendy mostu: miasto bez obrońców + gotowe machiny = miasto zmienia właściciela, machiny zużyte jak web; wariant z nienaruszonym murem i bez machin = odmowa bez zmiany stanu.
K3. Kod odmowy "miasto bez muru" widoczny w JSON mostu, test; istniejące kody bez zmian.
K4. Zapis i odczyt po zajęciu daje ten sam stan.
K5. bridge_contract i typy frontu zgodne.

## ALLOWLISTA
rust-port/engine/src/bridge.rs; rust-port/engine/src/domain/siege_battle_apply.rs, siege_battle_adapter.rs, city_capture_apply.rs, playable.rs i podmoduły (tylko wywołania), nowy mały moduł przy potrzebie (mod.rs); rust-port/engine/tests/p6_zajecie_miasta*.rs; istniejące testy szturmu tylko o zmienione zachowanie, z uzasadnieniem; tests/suites/** i Cargo.toml wyłącznie generatorem; rust-port/client/src/** i src-tauri/frontend-v2/src/controller/bridgeTypes* tylko gdy wymaga tego nowy wariant; dyspozycje/autobot/runs/R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230/**.
Zakaz: gra/, src-tauri/src/gpu3d, render_frame i DTO klatki, mapgen, renderer.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-zajecie, gałąź claude-wip/d6-zajecie-miasta, baza 3b5257c767. CARGO_TARGET_DIR prywatny poza worktree, CARGO_INCREMENTAL=0.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test, który woła funkcję zajęcia wprost zamiast komendy mostu, niczego nie dowodzi. Nie ustawiaj właściciela ręcznie w teście.

## BRAMKI
Pełny cargo +1.100.1 test --locked --no-fail-fast engine RAZ w etapie Operatora (CARGO_BUILD_JOBS=2), pozostałe role testy tematu i bridge_contract; clippy -D warnings, fmt --check, git diff --check, testy klienta, generate.py --check, node tools/bramki-przed-push.mjs --base 3b5257c767. Raport każdego etapu w katalogu runs, commit.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu, pusha.


## REGUŁY STAŁE D6 (wklejane do każdego dispatchu)
- WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24): zanim jakakolwiek rola zapisze DECISION_REQUIRED, „do decyzji człowieka” albo pytanie, sprawdza kod webu na pinie (git show 07d2fbd72:..., git grep ... 07d2fbd72 -- gra/src). Jeśli web rozstrzyga, rób dokładnie jak web i zapisz to w raporcie z plikiem i linią. Pytanie wolno zadać tylko, gdy widać konflikt, nierozwiązany problem albo coś, czego web nie przedstawia, lub gdy dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko); wtedy raport podaje, czego szukano w webie i gdzie. Pytanie „czy zrobić jak w webie” jest zakazane.
- PROCESY: maszynę dzielą trzy tematy naraz. Zatrzymuj wyłącznie własne procesy, po PID zapisanym przy starcie. Zakaz `pkill`, `killall` i `kill` po nazwie programu lub wzorcu („cargo test”, „cargo clippy”, „bramki-przed-push”): 2026-12-24 takie polecenie przerwało testy innego tematu.
- KOD PO ANGIELSKU (od wip 25752064e, CI code-language.yml blokuje): w nowych i zmienionych liniach kodu (rust-port, src-tauri, tools, .github) komentarze, nazwy testów i identyfikatory po angielsku, bez polskich słów i liter. Polskie dane gry w kodzie: dopisek `i18n-allow: <powód>` w linii albo wpis w tools/i18n/kod-en-dopuszczenia.tsv (wolno go dopisać, należy do allowlisty). Raporty, dispatch i opisy commitów zostają po polsku. Dotyczy wszystkich linii dodanych w commitach tematu, także w poprzednich rundach: przetłumacz je bez zmiany działania. Sprawdzenie (po dołączeniu wip z tą regułą): `node tools/bramki-przed-push.mjs`, krok i18n-kod-en ma być zielony, na zatwierdzonym commicie.
- TOOLCHAIN: wywołuj wersję jawnie (`cargo +1.100.1 ...`, jak CI); nie zmieniaj `rustup default`, bo maszynę dzielą trzy tematy.
- LAS JAKO NAKŁADKA (zapowiedź D4-7 TERENY-8): wariant `PlayableTerrain::Forest` zniknie, las będzie polem `forest` kafla. W nowym kodzie nie opieraj się na Forest jako terenie: teren i las czytaj przez istniejące funkcje przyjmujące kafel, a gdy takiej nie ma, zamknij odczyt w jednej małej funkcji. Istniejących użyć nie przerabiaj; po wejściu D4-7 na wip dział przebazuje temat.
- BRAMKI FRONTU (od wip f054416f0): przy zmianie src-tauri/frontend-v2 lub locales `node tools/bramki-przed-push.mjs` uruchamia też typecheck, harness i18n, mutacje i harness kreatora (ok. 2-3 min). Wymaga `npm ci` w src-tauri/frontend-v2 własnego worktree i pinów weba; wynik NIE SPRAWDZONO podaje polecenie do wykonania, nie jest zielony. Testy node frontu tylko z --pelne: przy zmianie frontu uruchom je.
- PINY WEBA (od wip 36fc9e5e6): nowy pin weba użyty w teście lub narzędziu frontu wymaga wiersza w .github/scripts/web-pins.tsv oraz wpisu w tools/bramki-przed-push.map.json i FRONTEND_CI_PINS (frontend-v2); inaczej CI jest czerwone.
- CI (od wip 3a3faac48): nowy krok `cargo test` po fmt/Clippy w tym samym jobie musi mieć taki sam warunek `if:` jak pozostałe (strażnik tools/rust-testy-po-lint.mjs).
- TESTY KLIENTA (od wip efeaf1f8a): zmiana w rust-port/engine uruchamia w CI testy client (ok. 12 min) i view-model. Przed końcem etapu Operatora uruchom raz `cargo +1.100.1 test --locked` w rust-port/client; bramki-przed-push robią to tylko z --pelne.

## DOPISEK, RUNDA 2 (rozstrzygnięcie działu D6, to samo ID)
Zarzut 2 nie wymaga decyzji właściciela: web po zdobyciu bez bitwy pokazuje komunikat (gra/src/main.ts przy captureCityWithoutBattle, pin 07d2fbd72), więc port robi to samo. Allowlista rozszerzona o src-tauri/frontend-v2/src/controller/cityAttack.ts (i jego test/harness), src-tauri/frontend-v2/locales lub src/i18n z plikami city-attack.ftl (pl i en). Teksty jak w webie, z linią pinu w raporcie; nieprawdziwy tekst ftl usuń lub popraw. Bez zmian DTO klatki i renderera. Po zmianie: typecheck i szybkie bramki frontu (npm ci w src-tauri/frontend-v2 tego worktree).

## DOPISEK, RUNDA 3 (to samo ID; decyzje działu D6 i orkiestratora)
1. Zgoda orkiestratora (2026-12-31): zmień src-tauri/src/gpu3d/siege_tests.rs i src-tauri/src/gpu3d/testdata/city-attack.json, TYLKO dwa przypadki: "no defenders, a catapult" przenieś z odmów do zdobyć (nowy właściciel, zużycie machin), "the wall is gone" na kod city_without_wall. Nie osłabiaj asercji; w raporcie linia weba. Reszta gpu3d nadal zakazana. Uruchom ten test.
2. Allowlista locales: pliki locales/{pl,en}/city-attack.ftl w korzeniu repo są potwierdzone.
3. Luki UI (przycisk "Wejdź do miasta", bilans, "ELIMINACJA!", odświeżenie mapy) są przyjęte jako jawne luki D2-53; nie implementuj ich.
4. Luka K1 inGarnizon: web kasuje inGarnizon jednostkom zdobywcy (gra/src/game/post-battle-map.ts:535 @07d2fbd72). Sprawdź w webie i odwzoruj w city_capture_apply.rs z testem, jeśli port ma to pole; jeśli nie ma, zapisz lukę.

## DOPISEK, RUNDA 4 (to samo ID; decyzje działu D6)
1. clearCityStateFlagOnCapture: web czyści flagę miasta-państwa przy zdobyciu (przez onOwnerChanged, pin 07d2fbd72). Odwzoruj w ścieżce zdobycia bez bitwy (city_capture_apply.rs) istniejącą funkcją, z testem; sprawdź też, czy ścieżka po bitwie ją woła.
2. seedCityOwnerDefaults, applyLiveSafeRationForCity, inGarnizon: jawne luki, pozycja rejestru D6-106 (dział wpisuje). D2-53 (UI) i D6-30 (bunt): przyjęte luki.
3. Ostrzeżenia i18n (cityAttack.test.mjs:338, :437) są nieblokujące; nic nie zmieniaj.
4. Dokończ i zapisz w raporcie: npm run harness (z --pin-dir, wg bramki-przed-push), node tools/bramki-przed-push.mjs --base 3b5257c767, cargo test engine i client, clippy. Długie komendy uruchamiaj w tle z limitem czasu i czekaj na wynik przed oddaniem raportu.

## Dopisek działu D6 po rundzie 4 (rozstrzygnięcia, nie decyzja właściciela)

- clearCityStateFlagOnCapture: jawna luka, rejestr D6 poz. 108 (pole startCityState w stanie i sejwie) — poza tym tematem.
- seedCityOwnerDefaults, applyLiveSafeRationForCity, inGarnizon: jawne luki, rejestr D6 poz. 106.
- Bramki `--pelne` po r4 (baza 3b5257c767): wszystkie uruchomione zielone (w tym engine-testy, client-testy, clippy); NIE SPRAWDZONO: gpu3d-lokalnie (test failed w --lib; wg Evaluatora r3 cztery testy wgpu identycznie na bazie — zweryfikuj, że dwa zmienione przypadki siege przechodzą) i src-tauri-clippy (brak dist). Log: scratchpad/d6-gates-r4/bramki.log.
- Harness DOM: 6 różnic w modułach nietkniętych przez temat — nie blokuje, o ile sprawdzisz to samo na bazie albo opiszesz.
