STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231
GOAL: Silnik sesji Rust zakłada kolejne miasta gracza 1:1 jak web (pin 07d2fbd72) i wystawia to komendą mostu.
ZMIANY/COMMIT: ocena 0f3ac4538bbbc70fb04b1f2201afb3d297d4167d, merge-base z 5c4de4b83b = 5c4de4b83b822872a26937b1b7639023f63b8cf6. Zakres mieści się w allowliście (bridge.rs tylko dodane linie, brak gra/). Final Control nie zmieniał kodu i nie commitował.
RUNDY: 6/10

## Zarzuty i odpowiedzi

Brak zarzutów, więc nie ma orzeczeń per numer. Poniższe wady wykryłem przy własnym pomiarze kryteriów.

## Kryteria końca (pomiar na 0f3ac4538b)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: tabela web -> port, luki jawnie z numerem linii | Porównanie `main.ts:16451-16523` i `16141-16181` z `found_city.rs`. Lista luk w nagłówku nie zawiera macierzy B z `finalizeCityFounding` (`main.ts:16145-16166`), `centerWorkedTile` ani końcówki komunikatu `main.ts:16517-16522`. Nagłówek opisuje `finalizeCityFounding` jako samo "sprzatanie wycinki". Tabela z raportów runu: nie czytałem (zakaz katalogu). | niespełnione |
| K2: komenda mostu, odmowy jak web, kod maszynowy + klucz tekstu | `bridge.rs`: `FoundCity { position }`, testy odmów zielone. Odmowa to `code=engine_rejected`, `message="Nie można założyć: morze [sea]"`, `refusal: None`. Kod maszynowy tylko wewnątrz napisu; klucza tekstu brak (grep `text_key/textKey/reason_key` w silniku i `bridgeTypes.ts`: nic dla found_city). | niespełnione (klucz tekstu) |
| K2: koszt Pracy i ludności ze źródła, nazwa | test `found_city_charges_work_and_source_population_and_adds_non_capital` ok; kolejność jak `main.ts:16460-16475` | spełnione |
| K2: złączenie pól pracy | `PlayableState` nie ma ręcznych pól pracy (`okolica_reczne`); luka `reconcileAllWorkedTiles` jawna w nagłówku (`main.ts:16489`) | spełnione jako jawna luka |
| K2: stan niezmieniony przy odmowie | testy `*_keeps_state`, `found_city_before_first_city_checks_start_reveal` ok; w kodzie mutacje dopiero po ostatniej odmowie | spełnione |
| K2 wg dopisku po r5: eksploracja i przełączniki mgły zostają | web `refreshFog` (`main.ts:13475-13519`) tylko `addExplored`, nie zeruje `fogOn`/`revealAllLand`; testy `found_city_keeps_exploration`, `found_first_city_keeps_exploration` ok | spełnione |
| K3 + dopisek po r2: porównanie z uruchomionym kodem weba (dopuszczalność, koszt) | oba generatory uruchomione ponownie (`git archive`/`git show` pinu), `cmp` z JSON w repo: identyczne; testy wektorów ok. Limit miast i terytorium przeniesione, skład węzłów terytorium jako jawna luka. | spełnione |
| K3 / GOAL: wynik 1:1 | sonda (niżej): po `build_improvement("irygacja"/"tarasy")` i `found_city` na tym heksie warstwa zostaje; web ją usuwa | niespełnione |
| K4: zapis i wczytanie, testy, bridge_contract, typy TS | `found_city_survives_save_and_load_through_bridge` ok; bramka bridge-contract-engine i listy komend zielone; `npm run typecheck` i `check` kod 0 | spełnione |
| K5: pełne testy silnika | `cargo test --locked`: 6058 passed, 0 failed, 10 ignored | spełnione |
| K5: clippy | `cargo clippy --locked --all-targets -- -D warnings` (silnik): czysto | spełnione (silnik) |
| K5: szybkie bramki zielone | `node tools/bramki-przed-push.mjs --base 5c4de4b83b`: CZERWONA. `i18n-kod-en` (86 błędów, 45 ostrzeżeń) i `engine-inputs-clippy` (`cargo fmt --check`). `cargo fmt --check` w silniku też kod 1. | niespełnione |

Niezmierzone: długie bramki (gpu3d, src-tauri-clippy, client-testy/clippy, bridge-contract-cjs, frontend-v2-testy-node) - nie są objęte K5. Natywnej aplikacji nie uruchamiano.

## Wady

1. **Szybkie bramki czerwone (K5).**
   - `i18n-kod-en`: 86 błędów. Rozkład: `found_city.rs` 33, `d6_zaklad_found_city.rs` 28, `playable.rs` 6, `first_city.rs` 4, `found_city_gen_web_vectors.mjs` 4, `found_city_can_gen_web_vectors.mjs` 3, `found_city_can_web_vectors.rs` 3, `bridge.rs` 2, `bridgeTypes.ts` 2, `found_city_web_vectors.rs` 1.
   - `rustfmt`: różnice w `found_city.rs`, `d6_zaklad_found_city.rs`, `found_city_can_web_vectors.rs`.
2. **Macierz B pod nowym miastem nieprzeniesiona i niewymieniona.**
   - Web `finalizeCityFoundingCore` (`main.ts:16145-16166`) zostawia tylko warstwy z `CITY_KEEP_IMPROVEMENT_KEYS` (`city-hex-clear.ts`).
   - Port (`found_city.rs`, po `push_city`) czyści las i wycinki, pozostałych warstw nie rusza.
   - Sonda przez publiczne komendy (technologie nadane scenariuszem): `build irygacja at 133,53 then found_city ok; layers after = [["irygacja"]]`, `tarasy at 119,75 ... [["tarasy"]]`. Wstrzyknięte przez zapis `farma, irygacja, oboz_lowiecki, fort` zostają wszystkie; web zostawiłby samą `farma`.
   - Port ma już `city_keeps_improvement` (`domain/terrain.rs:480`).
   - Uwaga dla orkiestratora: na liście zadań sesji widnieje "D6-68 MIASTO-CZYSCI-HEKS". Jeśli to świadomie ten sam zakres, wystarczy jawna luka z plikiem i linią; dziś kod jej nie podaje.
3. **K2: brak klucza tekstu**, kod maszynowy tylko w napisie. `BridgeError` ma addytywne pole `refusal`, którego `found_city` nie używa.
4. **Komunikat sukcesu** bez `(−N 👤 z <miasto>)` (`main.ts:16517-16522`), niewymienione jako luka.
5. **Niepełna lista kodów odmów** w `bridgeTypes.ts` (komentarz `found_city`, z którego skorzysta D2) i w `playable.rs` (`FoundCityRejected`): brak `outside_territory`, `city_limit`, `first_city_start_reveal_denied`.
6. Drobne: błędne numery linii w testach - `cities.ts:1285` (właściwie 1312-1314), `cities.ts:1163` (właściwie 1262).

## Podsumowanie

TESTY: jak w tabeli; sondy były tymczasowe w worktree Final Control i zostały usunięte razem z nim.
BLOKADY: brak.
NASTĘPNY KROK: Operator, runda 7 (pozycje 1-6), potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO
