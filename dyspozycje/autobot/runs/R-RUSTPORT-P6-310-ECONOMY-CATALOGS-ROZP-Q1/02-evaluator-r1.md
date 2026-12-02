# #310 D4 — Evaluator r1

**Ocena:** brak zarzutów (`[]`). Pusta lista przekazuje temat do niezależnego Final Control zgodnie z normą R-PROC-AUTOBOT.

**Zakres kontroli:** dispatch `6b8193531586e0ffac7b13c78d108666e919a247`, zapieczętowany raport i artefakty Operatora w `87fb1379931b6ef05f88c21aa11a33248e74fdd6`, WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75` oraz Rust base `dc287e5411a1547a474e63bb9e00416fd304275d`. Przegląd był read-only; bez Cargo i zmian produktu.

## Niezależne odtworzenie

- Potwierdziłem, że archiwum TypeScript 5.9.3 ma `sha512-jl1vZzPDinLr9eUt3J/t7V6FgNEw9QjvBPdysz9KfQDD41fQrC2Y4vKQdiaUpFT4bXlb1RHhLpp8wtm6M5TgSw==`, zgodne z integrity w `gra/package-lock.json` przypiętego WEB.
- Na świeżym Node `v24.22.3` niezależny rerun sondy dał `clean_exit=0` i `mutant_exit=1`. Czysty przebieg widzi `stela.baza.kultura=1`, `Wojownik` z upkeep 1 i wynik ticku `kultura=1`, `utrzymanieJednostki=4`. Mutacja wyłącznie w załadowanej fixture podnosi kulturę do 2 i uruchamia oczekiwany assertion `D4-CATALOG-CAP-PARITY-FAIL`.
- Niezależny rerun `catalog-parity.cjs` zakończył się kodem 0; SHA i rozmiary sześciu wymienionych JSON-ów zgadzają się z raportem Operatora: matrix, wonders, society params są bajtowo identyczne; units, buildings i econ params różnią się bajtami.
- Odczyt loadera potwierdza statyczne importy katalogów. `GameData` ma typowane pola `units`, `buildings`, `econParams`, `societyParams`, `wonders` itd.; `BuildingDef` umieszcza `upgradeFrom` w `buildings.json`, bez osobnego `upgrades.json`. Rzeczywista webowa ścieżka ekonomii przekazuje `data` do `advanceCityEconomy`.

## Persistence i Rust

`SaveGame`/`deserializeGame` zapisują i przywracają instancje (`units`, `cities`) oraz ID zbudowanych budynków (`cityBuilt`), a statyczne katalogi nie są polami zapisu. `loadGameData()` jest niezależnym źródłem danych przy starcie. Odpowiada to statycznej granicy wskazanej przez Operatora i nie jest deklaracją roundtrip sondy.

W Rust base są statyczne `include_str!` dla wskazanych odpowiedników danych oraz typ `GameEconomyContext`; `run_economy_tick_for_game` przyjmuje ten kontekst. Literalne konstrukcje kontekstu znajdują się w testach, nie w `rust-port/engine/src`. Ścieżka bridge `AdvanceTurn → PlayableGame::advance_turn` istnieje, lecz odczyt produkcyjnego źródła nie wykazał konstruowania/podpinania `GameEconomyContext` do zwykłej tury. Operator poprawnie oznaczył tę lukę i ograniczenie braku uruchomienia Rust.

## Zastrzeżenia metodologiczne

Sonda transpile’uje TypeScript 5.9.3 przez `transpileModule`; to świeże wykonanie Node, nie semantyczny `tsc --noEmit`. Nie przypisuję tego jako zarzutu, bo badanie jest read-only i nie zmienia typowanego kodu. Nie uruchomiono Cargo, zgodnie z dispatch.

## Zarzuty

`[]`

## Świeże artefakty Evaluatora

- `logs/probe-clean.log` — clean rerun, exit 0.
- `logs/probe-mutant.log` — test mutacyjny, exit 1 przez oczekiwany assertion.
- `logs/catalog-parity-rerun.log` — świeże bajty/SHA, exit 0.
- `logs/runtime-integrity.txt` — wersje Node/TS i zgodność integrity archiwum.
- `logs/static-scope-rust-review.txt` — niezależny readback zakresu, save/restore i kontraktu Rust.
- `logs/SHA256SUMS.txt` — sumy kontrolne świeżych kopii sond i logów.
