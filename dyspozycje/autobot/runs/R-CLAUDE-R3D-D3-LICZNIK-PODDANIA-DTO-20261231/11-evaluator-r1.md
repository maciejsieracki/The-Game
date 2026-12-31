# R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231 (D3-64): raport Evaluatora, runda 1/10

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231
GOAL: Most podaje liczbę tur do poddania obleganego miasta (znacznik oblężenia i panel), liczoną przez silnik jak web (pin 07d2fbd72: `gra/src/main.ts` ok. 17539-17602, `gra/src/game/siege-surrender-forecast.ts` ok. 96). Tylko dane i komenda, bez UI (D2).

ZMIANY/COMMIT: oceniany commit 499cd20885362e9f5b9f2495713c3dfb1573fa96 (gałąź `claude-wip/d3-licznik-poddania`, baza 8a8d6d0ba0). Zakres diffu (18 plików, +1708/-6) mieści się w allowlistcie z dispatchu: `rust-port/engine/src/bridge.rs`, `rust-port/engine/src/domain/` (`mod.rs`, nowy `siege_forecast.rs`, `siege_surrender.rs` tylko widoczność `pub(crate)` dwóch funkcji, bez zmiany logiki), `rust-port/engine/tests/` (nowe testy, `bridge_contract.rs`, `suites/g03.rs` i `g12.rs` zgodne z `generate.py --check`), `rust-port/view-model/src/` (`lib.rs`, nowy `siege_forecast.rs`), `src-tauri/frontend-v2/src/controller/` (`bridgeTypes.ts`, `bridgeTypes.typetest.ts`, `commands.ts`, `siegeForecast.ts`, `siegeForecast.test.mjs`), katalog runs tematu. Brak zmian w `gra/`, `WERSJE.md`, `playbook.json`, `render_frame.rs`, `render_payload.rs`, `siege_starvation.rs`, `tools/i18n/kod-en-dopuszczenia.tsv`. Zakres: bez zarzutu.

## Weryfikacja kryteriów (własny worktree na 499cd20885, usunięty po pomiarze)

K1 (tabela w raporcie): obecna, ale tabela ma błąd merytoryczny, patrz ustalenie 2.
K2 (zapytanie przez most): `get_siege_forecast_wire_shape` i `handle_answers_the_siege_forecast_read_only` zielone (bridge_contract 68/68 passed).
K3 (wektory weba, mutacja): wektory odtworzone niezależnie. Funkcja `turnsUntilSiegeSurrender` z pinu 07d2fbd72 uruchomiona w Node 22 (`--experimental-strip-types`) na 656 wierszach `WEB_ROWS` z pliku testowego: 0 rozbieżności. Test `web_vectors_match_turns_until_siege_surrender` zielony. Mutacji nie powtarzałem (oszczędność; tabela jest zgodna z realnym webem, więc test czerwieni się przy zmianie reguły).
K4 (bramki):
- `cargo test --lib` (civ-engine): 277 passed, 0 failed.
- `cargo test --test bridge_contract`: 68 passed.
- `cargo test --test suite_g12 siege_forecast`: 3 passed (w tym wektory weba). `cargo test --test suite_g03 siege_forecast`: 13 passed.
- `cargo test` view-model: wszystkie cele zielone, 0 failed.
- `cargo +1.100.1 fmt -- --check` (engine i view-model): zielone.
- `tests/suites/generate.py --check`: OK.
- `git diff --check` (8a8d6d0ba0..499cd20885): zielone.
- Front: `npx tsc --noEmit` (frontend-v2, po `npm ci`): bez błędów. `node --test siegeForecast.test.mjs`: 8/8 passed.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 8a8d6d0ba0 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push --check-merged-side`: EXIT 1, 89 blokujących trafień (patrz ustalenie 1).
- NIE ponowiono: clippy (`-D warnings`), `cargo +1.88.0 check --locked`, `src-tauri` testy, `bridge-contract-cjs`, pełne `engine-testy`.

## Ustalenia

1. [important] Bramka `i18n-kod-en` jest CZERWONA, a raport Operatora podaje ją jako zieloną. Skrypt `tools/i18n/check-new-code-en.mjs` (dokładne flagi z `tools/bramki-przed-push.map.json`, pozycja `i18n-kod-en`) zwraca 89 trafień w liniach dodanych przez commit 499cd20885 (exit 1). Rozkład: `rust-port/engine/src/domain/siege_forecast.rs` (33), `rust-port/view-model/src/siege_forecast.rs` (18), `src-tauri/frontend-v2/src/controller/siegeForecast.ts` (15, m.in. linie 32, 37, 41, 44, 49, 63, 65), `rust-port/engine/tests/siege_forecast_web_vectors.rs` (6), `rust-port/engine/tests/siege_forecast_state.rs` (5), `rust-port/engine/src/bridge.rs` (3), `src-tauri/frontend-v2/src/controller/bridgeTypes.ts` (5), `bridgeTypes.typetest.ts` (1), `commands.ts` (1), `siegeForecast.test.mjs` (2). Oczekiwana poprawka: przepisać komentarze, komunikaty błędów i nazwy testów na angielski. Literały UI (`'turę'`, `'poddanie za '` w `siegeForecast.ts:65,70-72`) albo dopuścić wpisem w `tools/i18n/kod-en-dopuszczenia.tsv` z powodem (plik jest w allowliście), albo przenieść do kluczy i18n zgodnie z zasadami projektu. Po poprawce ponowić gate i zapisać faktyczny wynik w raporcie.

2. [important] Wiersz K1 „`hpFrac` … JEST” jest nieprawdziwy co do parytetu. Web (`gra/src/main.ts:17548`) bierze `glodWojskaHpFrac` z `effectiveGameDifficultyForOwner(city.ownerId)`, a ta funkcja (`gra/src/game/effective-difficulty-for-owner.ts:14`) dla właścicieli z `typCityCopyOwnerIds` zwraca `menuCityStateDifficulty`, nie menu. Port (`rust-port/engine/src/domain/siege_surrender.rs:530` i `siege_forecast.rs:200-201`) zawsze używa `state.params.difficulty`. Dla miast właścicieli typu city-state/copy prognoza może więc dać inną liczbę niż web. Ta luka nie jest w `KNOWN_SIEGE_FORECAST_GAPS` ani w `gaps` DTO, a dispatch wymaga nazwanej luki zamiast zgadywania. Oczekiwana poprawka: (a) dodać nazwaną lukę (np. `trudnoscWlascicielaMiasta`) do `KNOWN_SIEGE_FORECAST_GAPS` w `rust-port/view-model/src/siege_forecast.rs:17` i lustra w `siegeForecast.ts:18`, z odpowiednią aktualizacją testów; albo (b) zaimplementować wybór trudności wg właściciela, jeśli stan go niesie. W tabeli K1 zmienić stan wiersza z „JEST” na „PORT-UPROSZCZONY”. Uwaga: tick oblężenia (`siege_surrender.rs:530`) ma to samo uproszczenie, więc to dług istniejący, ale prognoza go nie ujawnia.

3. [nit] Stopka commita zawiera `Co-Authored-By: Claude <model> <noreply@anthropic.com>`. Dispatch wymaga `Claude <noreply@anthropic.com>` BEZ nazwy modelu. Operator świadomie wybrał nagłówek sesji i to zgłosił. Decyzja dla orkiestratora, nie blokada techniczna. Dotyczy to też konfliktu między dispatchem a nagłówkiem atrybucji sesji.

4. [info, nie wada] Luka `garnizonLiczbaMiasta` jest zgodna z kodem: `siege_battle_adapter_playable.rs:122` ustawia `garnizon: None`, a tick ekonomii w `turn_economy_loop.rs:927-931` liczy zużycie jako samą ludność. Prognoza jest spójna z silnikiem, ale różni się od weba, gdy w garnizonie stoją jednostki. Luka jest nazwana w DTO, więc spełnia wymóg dispatchu.

## TESTY

Patrz K1-K4 wyżej. Wynik kluczowy: `i18n-kod-en` EXIT 1 (89 trafień). Pozostałe zmierzone testy zielone.

## BLOKADY

1. Bramka `i18n-kod-en` czerwona (ustalenie 1). Blokuje K4.
2. Parytet trudności (ustalenie 2) wymaga nazwanej luki lub poprawy tabeli K1.
3. Nie zmierzono: clippy `-D warnings`, `cargo +1.88.0 check --locked`, testy `src-tauri`, `bridge-contract-cjs`, pełne `engine-testy`. Wymagane przed READY_FOR_DEPLOY, według listy bramek.

## RUNDY

1/10. Ostatni werdykt: FAIL. Decyzja właściciela nie jest wymagana, to poprawka w zakresie tematu.

NASTĘPNY KROK: Operator z tym samym ID poprawia ustalenia 1-2 (ustalenie 3 wedle decyzji orkiestratora), commit nowy, potem Evaluator r2 i Final Control. Integracja dopiero po READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
