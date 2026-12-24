# 22-operator-r4: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a)
GOAL: usunięcie ustaleń 1-6 Final Control z rundy R3 (dokumentacja zgodna z kodem, cytowania pinu, nit testowy) bez zmiany zachowania silnika i bez zmiany wektorów. Zakres tematu bez zmian: kolejka budowy gracza przez silnik, stan zgodny z webem (pin 07d2fbd72).

ZMIANY/COMMIT:
- `rust-port/engine/src/domain/player_production.rs`: nagłówek (sekcja „Zakres i luki”) dostał: strzałkę ↑ (indeks >=2, `moveQueueItem`, `ui/cityPanel.ts` ok. 8863-8866) jako poza zakres; uzasadnienie bramki oblężniczej (K4); lukę K6 `ownerResearchedTechs`; poprawiony cytat `getDifficulty` `main.ts:9392` → `main.ts:9394`. Komentarz przy `player_available_items` odsyła do luki K6. Zero zmian kodu wykonawczego.
- `rust-port/engine/src/bridge.rs` (doc `EnqueueCityProduction`): `ui/cityPanel.ts:6449` → `6454` (`addItem`). Tylko komentarz.
- `rust-port/engine/tests/p6_produkcja_kolejka_vectors/gen.mjs` (komentarz): `availableProduction` `:1032` → `:1006`. Wektory nietknięte.
- `rust-port/engine/tests/p6_produkcja_kolejka.rs` (komentarze przy dwóch asercjach kosztu w `queue_commands_change_the_queue_in_web_order`): koszt liczy silnik wzorem `building_stock_cost` (`building_costs.rs`, moduł `p6_7b`); tabela `building-stock-costs.json` jest parity-checked w `tests/p6_7b_tables.rs`. Wartości asercji (60, 120) bez zmian.
- Ten raport (`22-operator-r4.md`).
- Commit: na gałęzi `claude-wip/d6-produkcja-kolejka`, na bazie `d8bb503ab` (obrona R3). SHA w polu `commit` wyniku. Nie dodano: `gen-err.txt` (nieśledzony, sprzed rundy) i `.target/` (usunięty po bramkach).

TESTY (stan kodu po zmianach; CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, debug info wyłączone; katalog target usunięty po bramkach):
- `cargo fmt --check`: 1.97.0 exit 0; 1.100.1 exit 0.
- `cargo clippy --all-targets -- -D warnings`: 1.97.0 exit 0; 1.100.1 exit 0.
- `cargo test --no-fail-fast` (engine, 1.97.0, raz po zmianach): exit 0; 605 binarek; 4850 passed, 0 failed. Liczba jak w R3, bo nie dodano testów.
  - `bridge_contract`: 34 passed, 0 failed.
  - `p6_produkcja_kolejka`: 13 passed, 0 failed.
  - `p6_produkcja_kolejka_vectors`: 1 passed, 0 failed.
- `git diff --check`: exit 0.
- Weryfikacja wektorów (K3): `node gen.mjs <WEB_ROOT> 07d2fbd72f758705f8e1d59cc4968027ffbafe75`, gdzie WEB_ROOT to `git archive 07d2fbd72 gra/src` rozpakowane poza repo. Wynik bit-w-bit równy zatwierdzonemu `vectors.json`. Uwaga: skrócony SHA daje inne pole `_pin`; zatwierdzony plik ma pełny SHA.
- Bramka `client`: nieuruchomiona. `rust-port/client/` nie zmieniony; `bridge.rs` zmieniony tylko w komentarzu doc.

## Odpowiedzi na ustalenia Final Control R3

1. WYKONANO (K6, ważne, dokumentacja). Luka `ownerResearchedTechs` opisana w nagłówku modułu i w komentarzu przy `player_available_items`. Cytaty: web `gra/src/main.ts:4092` (odczyt); start pusty w `gra/src/game/playerState.ts:143` (`zbadane: new Set<string>()`) i reset w `gra/src/main.ts:45295`. Port: `stores.researched_techs_by_owner` puste w stanie produkcyjnym (`playable.rs` doc `PlayableStores`, `ai_turn_research.rs:14-18`), odczyt przez `unwrap_or_default` (`player_production.rs` ok. 279-284). Skutek: dozwolone tylko budynki bez technologii (w nowej grze `palac`, `wymagania: '-'` w pinie; test `p6_produkcja_kolejka.rs` ok. 464-477), reszta po D6-18. Bez zmiany kodu wykonawczego.
2. WYKONANO (dokumentacja; test opcjonalny NIE dodany). Uzasadnienie bramki `ensure_no_siege_battle` (`playable.rs` ok. 2028; wywołania w `enqueue`/`remove`/`promote`/`pause` na liniach 2157, 2172, 2182, 2193) dopisane w nagłówku i w sekcji K4 poniżej. Zachowanie bez zmian. Test odmowy w czasie bitwy nie został dodany: pole `siege_battle` jest prywatne, więc test wymagałby zbudowania aktywnej bitwy oblężniczej.
3. WYKONANO (nit, K1). W nagłówku jedno zdanie: strzałka ↑ dla indeksu >=2 (`moveQueueItem`, `ui/cityPanel.ts` ok. 8863-8866) jest poza zakresem; port ma tylko `promote_city_production`.
4. WYKONANO (nit, cytowania).
   - `bridge.rs`: `ui/cityPanel.ts:6449` → `6454`. Pin: linia 6454 to `function addItem` (6449 to fragment komentarza).
   - Odpowiedź na zarzut 3: `getDifficulty` `main.ts:9392` → `9394`. Pin: linia 9394 to `getDifficulty: (): GameDifficulty => _menuDifficulty`; 9392 to `getKosztJednostekPace`.
   - `gen.mjs`: `availableProduction` `:1032` → `:1006`. Pin: linia 1006 to `export function availableProduction(`.
5. WYKONANO (nit, test). Komentarze przy asercjach kosztu (targowisko 60, palisada 120) mówią teraz, że koszt liczy silnik wzorem `building_stock_cost` (`building_costs.rs`, moduł `p6_7b`), a tabela `building-stock-costs.json` jest parity-checked w `tests/p6_7b_tables.rs` (potwierdzone: plik odwołuje się do `building-stock-costs.json`).
6. WYKONANO (raport). Zależność D6-17 (brak liczby tur do końca produkcji) zapisana tutaj zgodnie z dispatchem. W kodzie jest już w `playable.rs:2262` (bez zmian).

## K4 (odmowy bez zmiany stanu), uzupełnienie

- Odmowy cudzego lub nieistniejącego miasta, indeksu poza kolejką, pozycji niedozwolonej w webie i jednostki: bez zmian względem R3 (testy w `p6_produkcja_kolejka.rs`).
- Bramka bitwy oblężniczej (`ensure_no_siege_battle`): nie ma odpowiednika reguły w webie. Web `addItem`, `cancelQueueItem`, `promoteToFront` i `setPaused` nie sprawdzają oblężenia. Bramka oblężenia w panelu miasta dotyczy rekrutacji (`ui/cityPanel.ts:8610`). Port trzyma bramkę świadomie: web otwiera na czas bitwy oblężniczej `BattleScene` (`gra/src/main.ts` ok. 36980), nakładka `isBattleSceneOpen` blokuje wejście do mapy (`main.ts:6742`), więc gracz nie wysyła tych akcji z UI w tym czasie. Bramka odtwarza ten stan dla komend silnika. Rozbieżność jest świadoma i udokumentowana.
- Test odmowy w czasie bitwy: opcjonalny, nie dodany (zob. pkt 2 powyżej).

## K6 (luka produkcyjna)

- `ownerResearchedTechs` nie ma źródła w stanie produkcyjnym: technologie gracza startują puste (`gra/src/game/playerState.ts:143`, reset `gra/src/main.ts:45295`), a port nie symuluje badań człowieka (`ai_turn_research.rs:14-18`).
- Skutek: w sesji produkcyjnej dozwolone są tylko budynki bez technologii (w nowej grze `palac`). Pozostałe budynki wymagają domknięcia po D6-18 (ZASADY-NAUKA-PARYTET).
- Bez zmiany kodu wykonawczego. Scenariusz testowy ustawia technologie przez `set_human_researched_techs_for_scenario` (`playable.rs:2226`).

## Pozostałe wpisy kryteriów (bez zmian względem R3)

- K1: tabela akcji z liniami i skutkami ubocznymi; cytaty skorygowane (pkt 3-4).
- K2, K3, K5: bez zmian. K3 potwierdzony regeneracją z pinu (bit-w-bit).

BLOKADY:
- Brak blokad technicznych i bramek czerwonych.
- Zarzut 5 z R2 (parytet bramki oblężniczej, `playable.rs` ok. 2157-2193): DO DECYZJI CZŁOWIEKA. Ta runda dopisała uzasadnienie, ale nie zamyka decyzji właściciela.
- Luka K6 (`ownerResearchedTechs`): zależność D6-18 (ZASADY-NAUKA-PARYTET). Produkcja gracza po technologiach po tym temacie.
- Zależność D6-17 (brak liczby tur do końca produkcji): nie symulowana, zgodnie z dispatchem.
- Zależność D6-12 (rozjazd 0-/1-based id miast od 10 miast): otwarta, poza tematem.
- Ulepszenia poziomów budynków (`addItem` z `upgrade`): poza zakresem, D6-21.
- Awans epoki właściciela: D6-36.
- Test odmowy w czasie bitwy oblężniczej: opcjonalny, nie dodany.

RUNDY: 4/5
NASTĘPNY KROK: ponowna ocena Evaluatora (R4) i Final Control na tym samym ID `R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223`; decyzja człowieka w zarzucie 5 przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
