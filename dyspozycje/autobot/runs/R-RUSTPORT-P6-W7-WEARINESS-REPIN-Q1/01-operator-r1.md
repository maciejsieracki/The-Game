# W7 — Operator r1/5

STATUS: PASS
DOMAIN: GAME
TEMAT: R-RUSTPORT-P6-W7-WEARINESS-REPIN-Q1
GOAL: Wspólny próg 10 tur przed ofertą i kontrola bilansów obu AI w ticku zmęczenia zgodnie z pinem WEB.
ZMIANY/COMMIT: `0f3b2f09e22ef705f459ddac3676a3909998ab5c` z drzewa `9d2b737f644ee5254dca6f457a387235cd20c0f5`. Drzewo silnika `7138cef45538a19a5d457ac45cb9adc95838929b`. Lokalny odpowiednik przed resetem `07809007e2f4f4bbc45c8d03b5d0c94fb2f0b5f6`.
TESTY: Pełny test EXIT 0. 563 zestawy, 4438 PASS, 0 FAIL, 1 historyczny ignored. Fmt, Clippy, generator i 26 testów celowanych PASS. Testy wykryły 3/3 mutanty.
BLOKADY: Brak w bramce Operatora. Produkcyjne wpięcie tury ma osobny zakres.
RUNDY: 1/5
NASTĘPNY KROK: Niezależny Evaluator na tym samym kandydacie.
DEPLOY/PUSH: NIE WYKONANO

Dispatch `4977561b4754ff9c1ae97b6867dd5be45bf2abe9`, baza `c77fe18d4d091815ccdefce060122fd2ce8ba542`, WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, niezależny Final Control rozpoznania `06890eb44092d53ab44759e013efd42a2ce65a8e`.

## Zakres

- Aktywny wrapper W7 przekazuje wycenę odbiorcy i obowiązkową wycenę dawcy w jego perspektywie. Tick zapisuje pamięć pary przed porównaniem `turns_at_war < 10` i przed odczytem udziału siły. Wspólna stała pozostaje dostępna przez dotychczasową ścieżkę Rust. Bramka próśb nadal porównuje `>= 10`.
- Przy wzajemnym pokoju obie strony liczą bilans dla zera. Przy eskalacji obie dostają pokrycie z koszyka. Dopuszczalność obu stron jest oceniana przed wyjątkami ochrony i wyczerpania. Po odmowie pozostają stan pary, zarejestrowany czas oferty i zwiększony licznik zgodnie z pinem. `PeacePriceQuote::from_web_ai_ai` stosuje wymaganie dopłaty z wyceny AI↔AI z `main.ts`.
- Historyczny tick ma nazwane wejście `run_war_weariness_tick_legacy`. Plik 30 scenariuszy i 37 ticków pozostaje tym samym blobem `56ff9685bbb2d3b1df1a89479fa06a351c9016c3`. Dawne zachowanie jest zachowane przy tych danych, a bieżąca wycena wymaga bilansu obu stron.
- Zmiana obejmuje trzy moduły domeny, dwa istniejące testy oraz generator i fixturę bieżącego pinu. Wpięcie do produkcyjnej tury AI pozostaje osobnym zakresem.

## Dowody przed utratą środowiska

Wyniki poniżej zapisano dla tego samego drzewa silnika. Punktem odniesienia w Git jest `50b54e73151d466027d342b3bf06dd5c8666a4a4` na `codex/rust-port-queue`. Pierwszy pełny przebieg skompilował się i wykonał 153 zestawy bez błędów do ostatniego odczytu. Transport zerwał się, gdy trwał `p6_8i_pick`, więc z pierwszej próby dostępny pozostaje tylko wynik częściowy.

| Pomiar | Wynik |
|---|---|
| Baza z dodaną sondą bez zmian logiki | EXIT 101, 15/20 wektorów różni się od pinu w działaniu lub obserwowalnych wywołaniach. W szczególności wynik 9 tur, oba ujemne bilanse oddzielnie i wyczerpanie. SHA-256 `817c94ceae7cb6aaeb4ca6234020edb33651d8d6464cabc55ae595034916e797`. |
| Generator | `node rust-port/engine/tests/p6_wire_w7_weariness_gen.mjs --check` odtwarza bajt w bajt 20 przypadków, SHA-256 `65caeaecf729baebb1d6353541a48c1e5ffc194cb30839055f974ca62faace00`. Ładuje oryginalne TS i JSON przez odczyt obiektów Git w katalogu tymczasowym. |
| Testy celowane | 26 PASS / 0 FAIL w pięciu binarkach. Test wrappera porównuje czas i skutki, wywołania właściwej pary, wejścia obu ról, NaN wieku i obu bilansów osobno, stare/nowe `warStart`, skutki płatności i finalizacji, odrzucenia oraz usunięcie nieaktywnego wpisu. SHA-256 `a8bf502a5674392a980b643462c0a42edf6b3c0541d4118fd4e627b96f5070bd`. |
| M1 bez ochrony poniżej 10 tur | Test wrappera EXIT 101, asercja `protected-9`. SHA-256 `1b9d792b324ffc4e196dd4f3d4de528bfc37354e121f59a3dd27048fea223137`. |
| M2 wyzerowanie ujemnego bilansu odbiorcy | Test wrappera EXIT 101, asercja `mutual-winner-negative`. SHA-256 `9e353edf41d34c9d71b03c7028dd6adffc00352b06c38928d6c52fa7d1d438d5`. |
| M3 wyzerowanie ujemnego bilansu dawcy | Test wrappera EXIT 101, asercja `mutual-loser-negative`. SHA-256 `ad69a512c087f9b154ba13719fb697dab09e97b3e3e040e40cb1b50ce01e701c`. |
| Fmt | EXIT 0 po przywróceniu wszystkich mutacji. |
| Clippy | `--all-targets -- -D warnings` EXIT 0. SHA-256 `0480c63743ceacdeb6091403ed218f7b73df8596ec811f9db0a99c10639c289b`. |

Pierwsze wywołania Clippy ujawniły wąski checkout pomijający istniejące pliki sprawdzane przez `bridge_contract` i `p4_364_dto_bridge`. Uzupełniono lokalny checkout plikami śledzonymi z tego samego commita. Przywrócenie czystych źródeł i zgodność drzewa potwierdził `git diff --exit-code HEAD`.

## Pełna bramka po odtworzeniu środowiska

Przywrócono checkout na zdalnym `0f3b2f09e22ef705f459ddac3676a3909998ab5c` z identycznym drzewem silnika. Nowy runner zaczął z 17 321 250 816 B wolnego. `cargo +1.97.0 fetch` oficjalnego crates.io zakończył się EXIT 0. Regeneracja w Node 24.22.3 ponownie dała EXIT 0 i identyczny SHA-256 `65caeaecf729baebb1d6353541a48c1e5ffc194cb30839055f974ca62faace00`.

Pełny `cargo +1.97.0 test --offline --all-targets --no-fail-fast` z jednym jobem, wyłączonym incremental i debug info dał **EXIT 0**. Agregacja wpisów `test result:` wykazała 563 zestawy, 4438 zaliczonych, 0 błędów i 1 istniejący ignorowany test zrzutu `e2e::dump_tick1_econ_for_web_generator`. Czysty log `w7-weariness-recovery/full.log` ma SHA-256 `4a766b33421820cdc7308d5e9d9a36f115a58a6fda38af42e36bd10e8f151dee`. Końcowy `git diff --exit-code HEAD` dał EXIT 0.

Do niezależnego pomiaru pozostawiono binarki w `target-w7/debug/deps`. `p6_wire_war_siege_aiai-9168f41fd1e97d41` zawiera aktywny wrapper i test konstrukcji wyceny. SHA-256 binarki `800bf021838d31f1d961fa71097520f790d1706fc1fb1f6aad0e5e54100036f0`.
