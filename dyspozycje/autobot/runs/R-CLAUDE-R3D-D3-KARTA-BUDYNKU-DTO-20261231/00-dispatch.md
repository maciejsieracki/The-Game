# DISPATCH RUNDA 1/10 — R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (D3-39)
WYZWALACZ: pozycja 39 z ZADANIA-DZIALOW.md (sekcja D3).
BAZA: wip fcd22e8bea66271e51e141c699207818b944afa5.

## GOAL
Karta budynku we froncie pokazuje wartości (koszty, utrzymanie, efekt poziomu, obrona) z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.

## ZADANIE
1. Najpierw web (git show/grep 07d2fbd72 gra/src): jak karta budynku liczy każdą wartość; tabela pole -> plik:linia weba -> funkcja silnika (building_costs.rs, turn_economy.rs) -> stan. Sprawdź też, czy katalog statyczny (D3-38, jeszcze nie na wip: gałąź rust-port-wip/claude-d3-katalog-statyczny-dto-fc) nie niesie już tych danych; nie dubluj go, opisz styk w raporcie.
2. Zapytanie mostu o wartości karty z reguł silnika; front (src-tauri/frontend-v2/src/controller/entityCardRules.ts i wywołujący) korzysta z niego zamiast mocka.
3. Wektory z weba na pinie dla każdego pola, dla kilku budynków i poziomów.
4. Braki wymagające nowych reguł gry -> nazwij jako kandydata D6, nie buduj.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Każde pole karty pochodzi z silnika albo jest jawnie nazwane jako luka.
2. Wartości równe webowi (wektory); mutacja reguły czerwieni test.
3. MOCK_BUILDING_CARD_RULES nie jest używany w ścieżce produkcyjnej.
4. Nowa komenda powłoki jest w tests/bridge_contract.rs i tests/bridge_contract.cjs.
5. Bramki zielone: engine cargo test --no-fail-fast, view-model, client, renderer, src-tauri --lib, fmt, clippy -D warnings (cargo +1.100.1), cargo +1.88.0 check --locked, front npm ci + tsc + npm run check + node --test wszystkich *.test.mjs, node tools/bramki-przed-push.mjs, git diff --check.

## ALLOWLISTA
rust-port/engine/src/bridge.rs, nowy moduł rust-port/engine/src/domain/*_view.rs i domain/mod.rs, rust-port/view-model/src, src-tauri/src/lib.rs (komenda), src-tauri/frontend-v2/src (karta i jej testy), testy silnika i suites z generatora, tests/bridge_contract.cjs, runs/ tego ID. NIE: gra/, WERSJE.md, playbook.json, reguły D6.

## REGUŁY
Komentarze i nazwy testów po angielsku; raporty po polsku. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usunięty po bramkach. Zakaz pkill/killall po wzorcu, push, natywnej aplikacji, git add -A. Długie przebiegi przez setsid nohup i czekanie; przerwany limitem nie jest wynikiem. Stopka: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu.
