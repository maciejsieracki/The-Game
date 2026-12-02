# #310 D4 — Final Control r1

**Zakres werdyktu:** wyłącznie rozpoznanie D4; bez integracji ani gotowości do wdrożenia.  
**Baza Rust:** `dc287e5411a1547a474e63bb9e00416fd304275d`  
**Pin WEB:** `07d2fbd72f758705f8e1d59cc4968027ffbafe75`  
**Dispatch:** `6b8193531586e0ffac7b13c78d108666e919a247`  
**Dowody wejściowe:** Operator `87fb1379931b6ef05f88c21aa11a33248e74fdd6`, Evaluator `18d1be3ea69f06b81d564d5a7bae7e2c0d7427bd`.

## Werdykt per zarzut

Evaluator przekazał pustą listę (`[]`), a więc Obrona nie była wymagana. Nie ma zarzutów, którym należałoby przypisać `NAPRAW`/`ODDAL`/`DO DECYZJI CZŁOWIEKA`. Niezależnie sprawdziłem wymagane punkty kontroli pustej listy: zakres i brak różnic produktu; brak zmian w niezmiennych granicach gry; clean/mutant i źródła; persistence oraz granicę Rust; brak sekretów/usunięć w commitach dowodowych; zgodność GOAL; podział na węzły nie dotyczy. Nakładania na inne aktywne tematy nie da się potwierdzić ze statycznego snapshotu, ale D4 ma rozpoznawczy, read-only zakres i dispatch deklaruje niezależny zakres od D5.

## Odtworzone testy i dowody

W osobnym `/workspace/scratch/62ccd77a6698/d4-final` odtworzyłem `gra/` z przypiętego commita. Hash archiwum TypeScript 5.9.3 jest zgodny z `gra/package-lock.json`; moduł zgłasza wersję `5.9.3`.

| Kontrola | Wynik |
|---|---|
| `probe-d4-rerun.cjs`, czysty pin | EXIT 0; `loadGameData()` zbudował dane, `advanceCityEconomy()` dał kulturę 1 i upkeep jednostki 4 |
| Ta sama sonda z mutantem fixture | EXIT 1 przez oczekiwany `D4-CATALOG-CAP-PARITY-FAIL`; kultura wzrosła z 1 do 2 po zmianie wyłącznie kopii w pamięci |
| Parity sześciu katalogów z raportu Evaluatora | EXIT 0; matrix/wonders/society params identyczne bajtowo, units/buildings/econ-params różne |
| Uzupełniające parity `terrain-improvements.json` | różne: WEB 48 204 B, SHA-256 `4146751698371020b38039df974ef665200d1c71c69f27626901b9c31c523b4f`; Rust 47 162 B, SHA-256 `75026d1909fe65c74cb90bf64a6d7cfc7b2d8ef6b65732de63bec8edd7bf6950` |

Różnica ulepszeń nie ogranicza się do formatowania. Przykład: `lodzie_rybackie.bonus` ma w WEB żywność/pracę/handel `6/6/6`, a w Rust `2/3/3`. Są też rozbieżności opisów warunków, w tym `droga`/`droga_brukowana` (WEB opisuje Podatek, Rust Handel). To wiarygodna rozbieżność źródeł katalogu, ale bez Cargo nie przypisuję jej wykonawczego skutku w Rust.

WEB-owe `loadGameData()` importuje statyczne JSON-y `units`, `buildings`, `econ-params`, `civ-matrix`, `wonders` i `society-params`. Ulepszenia terenu mają osobny plik `gra/data/terrain-improvements.json`, importowany przez `gra/src/game/terrain-improvements.ts` (oraz inne moduły), a nie jako pole `GameData`. Probe obserwuje co najmniej dwa katalogi wejściowe w ekonomii: `buildings.json` (`stela.baza.kultura = 1`) i `units.json` (`Wojownik`, upkeep 1; obserwowany upkeep = 4). Mutacja budynku zmienia tylko testową kopię danych.

Statyczny dowód persistence wystarcza do zawężonego kryterium dispatchu: `SaveGame`/`deserializeGame()` utrwalają instancje miasta/jednostek i ID budynków (`cityBuilt`), nie definicje katalogów; `loadGameData()` dostarcza definicje niezależnie. Probe nie czyta istniejącego zapisu, więc nie przedstawiam fixture jako readbacku save.

Statyczny wniosek Rust jest uzasadniony na bazie wskazanego SHA. `src-tauri/src/lib.rs` trzyma `EngineBridge<CivEngineAdapter>`; `EngineCommand::AdvanceTurn` deleguje do `PlayableGame::advance_turn()`. Zwykła tura zawiera fazę Economy, lecz przejrzany `advance_turn()` wykonuje w niej tyk oblężenia. `GameEconomyContext` i `run_economy_tick_for_game*` są zdefiniowane w `turn_economy_wire.rs`, ale wyszukiwanie odwołań w `rust-port/engine/src` nie wykazało produkcyjnego konstruktora ani callsite zwykłej tury. Są statyczne odpowiedniki/katalogi i parsery, lecz samo `include_str!` nie dowodzi ich użycia przez zwykły tick ekonomii. Rust/Cargo nie uruchamiano.

## R-PROC-AUTOBOT i kompletność dispatchu

**Dispatch istnieje, ale jest niekompletny względem obowiązującego procesu.** W nim są ID, baza, pin WEB, cel, zakres, ogólne kryterium i allowlista. Brak lub brak jawnego wypełnienia: (1) wyzwalacza — dlaczego teraz i kto zdecydował; (2) binarnego `PRAWDA/FAŁSZ` z nazwanymi bramkami/testami; (3) jawnego modelu+effortu per rola; (4) reguły przeciw samooszukiwaniu; (5) procedury naprawczej Evaluatora; (6) jawnej ścieżki worktree. Wymagają tego §2, §2a, §2b, §1a i §15 `R-PROC-AUTOBOT`. §2a wprost kwalifikuje pominięte pola jako dispatch niekompletny. Blokada późniejszej próby została dopisana jako `00a-blokada-wykonawcy.md`, ale nie uzupełniła dispatchu przed uruchomieniem.

Jest też rozbieżność licznika do wyjaśnienia: `00a-blokada-wykonawcy.md` oznacza rozpoczętą próbę `BLOCK/INFRA, runda 1/5`; `01-operator-r1.md` opisuje ją jako „blokadę poprzedniej próby”, po czym ukończenie i Evaluator nadal są oznaczone r1. §3 mówi, że rozpoczęty `BLOCK/INFRA` zużywa rundę. Bez dowodu, że to była ciągła, niezamknięta próba (a artefakt nazywa ją przerwaną), ponowne r1 wygląda na cichy reset licznika. Nie zmieniałem statusów ani artefaktów w repo.

## Status i gotowość

**Rozpoznanie D4: merytorycznie częściowo potwierdzone, niegotowe do domknięcia.** WEB probe i static Rust boundary potwierdzają główne wnioski, ale raporty Operator/Evaluator pominęły parity katalogu ulepszeń, gdzie znaleziono materialną rozbieżność. Dispatch jest niekompletny, a licznik rund wymaga readbacku/rozstrzygnięcia zgodnie z §3. Nie jest to werdykt „per zarzut” — lista Evaluatora jest pusta — tylko blokada kompletności procesu i dowodów. Poza zakresem pozostają implementacja/poprawka, Cargo, integracja i publikacja.

**Zmiany produktu:** brak. Porównanie diffów commitów dowodowych względem poprzednich stanów dla `gra/`, `rust-port/` i `src-tauri/` jest puste; testy działały na kopii źródeł w scratch. Nie zmieniałem refs ani innych zadań.

## SHA-256 lokalnego odtworzenia

- `probe-d4-rerun.cjs`: `cc48b414452b209a7f5d032ada68990c51b77d8477c1c2b9ebf3d33ebae4e29f`
- `probe-clean.log`: `93146521ef5b97839826e0b131743c1b3e6214295d394db77f361482ae064b3b`
- `probe-mutant.log`: `6068a101a8812a7441752cfde71b1798203e14e9071cb80c3c9ba457515dd046`
- `catalog-parity-rerun.cjs`: `f8e3e0c12404fd3d1b9a609e19fddedeb4e8a02bb61c9c41097a9eed7d4879f7`
- `catalog-parity.log`: `9f9f57deb491c793402e3fb943001942410b6c1a6d58c460b3d8f89a85edc23f`
