# #310 D4 — raport Operatora r1 (rozpoznanie)

**Status:** DONE / Operator r1; bez zmian produktu.  
**Dispatch:** `6b8193531586e0ffac7b13c78d108666e919a247`  
**Blokada poprzedniej próby:** `fa66c06385ee0ddd10cfc41968d65203264fdae4`  
**WEB:** `07d2fbd72f758705f8e1d59cc4968027ffbafe75`  
**Rust baza:** `dc287e5411a1547a474e63bb9e00416fd304275d`

## Wynik sondy Node

Odtworzyłem dynamiczny loader TypeScript i wykonałem przypięte moduły WEB bez Cargo. Środowisko początkowo nie zawierało TypeScript ani ustawienia `TYPESCRIPT_JS`. Odzyskałem wersję `5.9.3` przypiętą przez `gra/package-lock.json` z WEB; pobrany w scratch archiwum ma SHA-512 zgodny z lockiem: `sha512-jl1vZzPDinLr9eUt3J/t7V6FgNEw9QjvBPdysz9KfQDD41fQrC2Y4vKQdiaUpFT4bXlb1RHhLpp8wtm6M5TgSw==`.

Sonda wywołuje `loadGameData()` z `gra/src/data/loader.ts`, a następnie rzeczywiste `advanceCityEconomy()` z `gra/src/game/turn-economy.ts`. Fixture tworzy miasto przez przypięte `foundCityAt`, oznacza w nim ID z katalogu budynków (`stela`) i przekazuje jednostkę `Wojownik`. Dwa obserwowalne wejścia z odrębnych katalogów są widoczne w wyniku ekonomii:

| Katalog i wpis | Dane wejściowe | Wynik `advanceCityEconomy` |
|---|---:|---:|
| `buildings.json`, `stela.baza.kultura` | 1 | `kultura = 1` |
| `units.json`, utrzymanie `Wojownik` | 1 pieniądz/turę | `utrzymanieJednostki = 4` po skali utrzymania w webowym module ekonomii |

W mutancie zmieniam wyłącznie testową, w pamięci załadowaną kopię `data.buildings[stela].baza.kultura` z 1 na 2. Wynik zmienia się z `kultura = 1` na `kultura = 2`. Asercja kontroli przypiętego baseline zgłasza oczekiwane `D4-CATALOG-CAP-PARITY-FAIL`, exit 1. Czysty przebieg exit 0. Mutacja nie zastępuje `loadGameData` ani producenta statycznych danych.

Artefakty odtwarzalne: [sonda](probe-d4.cjs), [clean](d4-clean.log), [mutant](d4-mutant.log), [status prób](probe-attempt-status.txt). Uruchomienie wymaga `TYPESCRIPT_JS` wskazującego na TypeScript 5.9.3:

```sh
TYPESCRIPT_JS=/path/to/typescript/lib/typescript.js node probe-d4.cjs /path/to/The-Game
TYPESCRIPT_JS=/path/to/typescript/lib/typescript.js node probe-d4.cjs /path/to/The-Game --mutant-fixture-cap
```

## Pochodzenie, odczyt zapisu i callsite

`gra/src/data/loader.ts` importuje statyczne pliki JSON z `gra/data/` (m.in. `units.json`, `buildings.json`, `econ-params.json`, `civ-matrix.json`, `wonders.json`, `society-params.json`) i `loadGameData()` zwraca je jako pola `GameData`. Komentarz loadera stwierdza, że bundler Vite osadza je synchronicznie. `gra/src/main.ts:1953` wywołuje `loadGameData()` przy starcie, a `gra/src/main.ts:38356–38365` podaje `data`, `cities`, `econUnits` i `cityBuilt` do `advanceCityEconomy()` w ścieżce ekonomii tury.

**Nazwana statyczna granica zapisu:** `SaveGame` (`gra/src/game/save.ts:336–401`) zapisuje jednostki, miasta, `cityBuilt` jako mapowanie ID miasta na listę ID budynków oraz stan per-gracz. `deserializeGame()` odtwarza `units`, `cities` i `cityBuilt` z pól zapisu (`save.ts:719–730`). Nie ma tam katalogów definicji ekonomii. Przy odczycie `restoreGameFromSave()` odtwarza `saved.units` (`main.ts:46257–46258`); statyczny `data` pochodzi osobno z `loadGameData()` przy starcie. Zapis niesie instancje i identyfikatory, nie źródłowe wiersze `buildings.json` / `units.json` ani pozostałe wymienione katalogi. Poprzedni raport blokady notuje dodatkowo odczyt próbki istniejącego zapisu z ID budynku/jednostki i capem 800; ta sonda używa izolowanego fixture, więc nie przedstawiam jej jako odczytu zapisu.

## Porównanie Rust i granica zwykłej tury

`rust-port/engine/src/data/*.json` to odpowiedniki danych podpięte w kodzie Rust jako statyczne `include_str!` (m.in. `buildings_tech.rs`, `civilizations.rs`, `derived.rs`). Porównałem bajty źródeł WEB do plików na bazie Rust. `civ-matrix.json`, `wonders.json` i `society-params.json` są identyczne bajtowo; `units.json`, `buildings.json` i `econ-params.json` mają różne bajty i SHA. Pełne SHA, rozmiary i wynik porównania są w [catalog-parity.log](catalog-parity.log), a skrypt porównawczy w [catalog-parity.cjs](catalog-parity.cjs). Sama deklaracja `include_str!` potwierdza tylko obecność statycznych odpowiedników, nie ich wykonawcze użycie.

`src-tauri/src/lib.rs:17,21,39` przechowuje `EngineBridge<CivEngineAdapter>`. `rust-port/engine/src/bridge.rs:465` definiuje bridge, a `bridge.rs:653` deleguje `AdvanceTurn` do `self.game.advance_turn()`. `PlayableGame` jest typem stanu w `rust-port/engine/src/domain/playable.rs:1191`. `GameEconomyContext` istnieje jako definicja wejść w `turn_economy_wire.rs:180–205`; wyszukanie konstruktorów literalnych `GameEconomyContext {` w `rust-port/engine/src` nie wykazało produkcyjnego callsite. Poprzedni readback wymienił konstruktor testowy w `p6_adv_q6_wire.rs:640,667`. Zatem istnieją parsery/typy/parametry testowe, ale dostępny statyczny ślad nie wykazuje podpięcia tego kontekstu do zwykłego `AdvanceTurn`. Nie uruchamiałem Rust; zachowanie i kompilacja tej granicy pozostają niezweryfikowane.

## SHA-256 artefaktów Operatora

- `probe-d4.cjs`: `cc48b414452b209a7f5d032ada68990c51b77d8477c1c2b9ebf3d33ebae4e29f`
- `d4-clean.log`: `93146521ef5b97839826e0b131743c1b3e6214295d394db77f361482ae064b3b`
- `d4-mutant.log`: `b02d1b542600a11543e5791bfd8670c9622bbe93c7fdc52ddab550aa42a4dd0a`
- `catalog-parity.cjs`: `f8e3e0c12404fd3d1b9a609e19fddedeb4e8a02bb61c9c41097a9eed7d4879f7`
- `catalog-parity.log`: `9f9f57deb491c793402e3fb943001942410b6c1a6d58c460b3d8f89a85edc23f`

Raport i artefakty są wyłącznie lokalne w `d4-operator/deliverable`. Nie zmieniałem checkoutu, refs, kodu produktu ani zdalnych gałęzi; nie wywoływałem dalszych ról procesu.
