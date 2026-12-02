# W7 — niezależny Final Control r1/5

**PASS. 0 NAPRAW, 0 DO DECYZJI CZŁOWIEKA.** Zakres korekty ticku zmęczenia i jego wrappera jest gotowy do integracji. Podłączenie tych funkcji do produkcyjnej tury AI pozostaje otwartym zakresem.

| Ślad | Odczyt |
|---|---|
| Temat | `R-RUSTPORT-P6-W7-WEARINESS-REPIN-Q1`, runda 1/5 |
| Dispatch | `4977561b4754ff9c1ae97b6867dd5be45bf2abe9` |
| Baza integracji | `c77fe18d4d091815ccdefce060122fd2ce8ba542`, zgodna z odczytem `rust-port/parity-v2` |
| Kandydat | `0f3b2f09e22ef705f459ddac3676a3909998ab5c`, engine `7138cef45538a19a5d457ac45cb9adc95838929b` |
| Pin WEB | `07d2fbd72f758705f8e1d59cc4968027ffbafe75` |
| Kolejność ról | Operator `9b06e2a900a86fe78a6054f9175c22881b8ab1a1`, Evaluator `c41393373ced97ea47922d1daf7bb5928e79239a` z pustą listą zarzutów, Final Control po pominięciu warunkowej Obrony |

## Zakres i zachowanie

- Zdalny tip gałęzi W7 dodaje do kandydata tylko dwa raporty. Lokalny odczyt potwierdził czyste źródła, zgodność drzewa engine i poprawny `git diff --check`. Zmiana obejmuje trzy moduły domeny, dwa istniejące testy, generator i fixturę. Po odjęciu wygenerowanej fixtury diff dodaje 464 linie źródeł i testów. W drzewie silnika aktywny tick otrzymuje wywołanie od wrappera, a wrapper nie ma wywołania w produkcyjnej turze. Kolejka zdalna zapisuje zgłoszenie etapu i wynik pełnej bramki.
- Pin `war-weariness.ts:222–233` zachowuje lub resetuje pamięć pary przed porównaniem `< 10`, a dopiero później odczytuje udział siły. Rust `diplomacy_war_weariness_tick.rs:228–246,360–383` zachowuje tę kolejność. Wejście tuż poniżej 10 zachowuje poprzedni szczyt i liczniki bez wyceny lub odczytu siły. Nowy `warStart` zeruje etap i liczniki jeszcze w chronionej turze. Dokładne 10 przechodzi do dalszych reguł. NaN wieku przechodzi przez literalne `<`, a wrapper próśb nadal zachowuje `>=` i odrzuca tę wartość. Wspólna stała odpowiada `diplomacy-peace-proposal-timing.ts:2`.
- Wzajemne zmęczenie sprawdza oba bilanse dla zerowego pokrycia. Eskalacja sprawdza oba po wyliczeniu koszyka przed wyjątkami ochrony i wyczerpania. Ujemny bilans lub NaN którejkolwiek strony blokują pokój także w tych wyjątkach. Wektory wykazują symetrię po zmianie roli strony, rejestrację tury i wzrost licznika po odmowie, płatność przed finalizacją po przyjęciu oraz usunięcie pary po zakończeniu wojny. Próg 0 i porównania zweryfikowano w `diplomacy-ai-forced-peace.ts:29–60`. `main.ts:35937–35949` wymaga prawdziwej wyceny obu stron. `WearinessTickEnvV2` wymaga callbacku dawcy, a `PeacePriceQuote::from_web_ai_ai` stosuje tę samą korektę wymaganej dopłaty odbiorcy.
- Historyczny `p6_dyplo_multiwar2_tick_data/tick.json` z pinu `5dd53e60f` ma identyczny blob `56ff9685bbb2d3b1df1a89479fa06a351c9016c3` na bazie i kandydacie. Test zachowuje 30 scenariuszy i 37 ticków przez jawne `run_war_weariness_tick_legacy`. Testy próśb AI w obu wersjach pozostają zielone.

## Bramki i pochodzenie dowodów

| Bramka | Niezależny odczyt |
|---|---|
| Pełny engine | `full exit=0` w `progress.log` z tożsamością `0f3b2f09` i `7138cef4`. Samodzielnie zliczyłem 563 zestawy, 4438 PASS, 0 FAIL i jeden historyczny ignorowany `e2e::dump_tick1_econ_for_web_generator`. SHA-256 pełnego logu `4a766b33421820cdc7308d5e9d9a36f115a58a6fda38af42e36bd10e8f151dee`. |
| Testy celowane | Uruchomiłem sześć binarek z tej pełnej bramki, łącznie 34/34. `p6_wire_war_siege_aiai` 7, `p6_dyplo_multiwar2_tick` 5, `p6_aipeace_balans` 6, `p6_wire_war_siege_aiai_peace` 4, `p6_wire_war_siege_aiai_seq` 4 i `p6_dyplo_multiwar2_peace_ai` 8. SHA-256 głównej binarki `800bf021838d31f1d961fa71097520f790d1706fc1fb1f6aad0e5e54100036f0`. |
| Odtworzenie pinu | `p6_wire_w7_weariness_gen.mjs --check` EXIT 0 w Node v24.22.3. 20 wektorów zgodnych bajt w bajt. SHA-256 `65caeaecf729baebb1d6353541a48c1e5ffc194cb30839055f974ca62faace00`. |
| Baza i mutacje Rust | Trwała ewidencja przed resetem odnotowuje bazę EXIT 101, 15/20 rozbieżnych wektorów i trzy asercje wykrywające pominięcie progu, dawcy i odbiorcy. Surowe dawne logi utracono z runnerem. Odczyt bazy potwierdził brak tych trzech bramek. Zachowany wynik niezależnych prób symetrycznych w kodzie WEB wykrywa te same reguły, SHA-256 `1dd078da8046623699bd143e3b9b8c3dc82125b980fa4e63b6f7878b361f22f4`. Próby WEB mierzą czułość wektorów. |
| Format i Clippy | Raport Operatora wiąże oba EXIT 0 z identycznym drzewem engine po odtworzeniu czystego kodu. Clippy `--all-targets -- -D warnings`, SHA-256 historycznego logu `0480c63743ceacdeb6091403ed218f7b73df8596ec811f9db0a99c10639c289b`. Final Control uruchomił gotowe binarki i generator bez Cargo. |

## Wniosek

Pusta lista zarzutów znajduje potwierdzenie w kodzie i pomiarach. Regresje pokrywają obie role w parze, odmowy i skutki przyjęcia oraz pamięć ticku. Restart wykonawcy odtworzył ten sam kandydat w rundzie 1/5. Integracja wymaga odczytu aktualnej bazy i odnotowania wyniku przez orkiestratora.
