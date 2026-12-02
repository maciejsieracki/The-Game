# W7 — niezależny Evaluator r1/5

**Lista zarzutów jest pusta.** Kandydat kwalifikuje się do niezależnego Final Control bez Obrony. Zakres obejmuje tick zmęczenia i jego wrapper. Wpięcie do produkcyjnej tury AI pozostaje otwarte.

## Tożsamość i zakres

Dispatch `4977561b4754ff9c1ae97b6867dd5be45bf2abe9`, baza `c77fe18d4d091815ccdefce060122fd2ce8ba542`, kod `0f3b2f09e22ef705f459ddac3676a3909998ab5c`, drzewo engine `7138cef45538a19a5d457ac45cb9adc95838929b`, raport Operatora `9b06e2a900a86fe78a6054f9175c22881b8ab1a1`. Pin WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Diff obejmuje siedem plików z allowlisty. Po odjęciu wygenerowanej fixtury dodano 464 linie źródeł i testów. `git diff --check` EXIT 0. `git status --porcelain` pusty.

## Semantyka i ochrona dotychczasowych wywołań

- Pin `war-weariness.ts:222–233` aktualizuje szczyt lub resetuje stan przy nowym `warStart` przed literalnym `turnsAtWar < 10` i przed wyceną siły. Rust `diplomacy_war_weariness_tick.rs:228–246,360–383` zachowuje tę kolejność oraz przejście dla NaN wieku. `war_turn_ai_ai.rs:31–35` re-eksportuje wspólną stałą i zachowuje niezależne `>= 10` wrappera próśb, więc NaN wieku nadal blokuje prośbę.
- Wzajemny pokój sprawdza zero PW z obu stron. Eskalacja sprawdza pokrycie faktycznego koszyka przed wyjątkami ochrony i wyczerpania. NaN bilansu każdej strony blokuje. Po odmowie `last_offer_turn` i licznik odrzuceń zostają w stanie pary, a po akceptacji płatność poprzedza finalizację i usunięcie pary. Zgodne z `war-weariness.ts:241–253,270–309`, `diplomacy-ai-forced-peace.ts:42–59` oraz `diplomacy_war_weariness_tick.rs:390–434,480–565`. Próg 0 potwierdzony w `diplomacy-war-peace-params.json:102–105`.
- Rzeczywisty WEB w `main.ts:35937–35949` składa cenę odbiorcy po `aiAiPeaceRequiredPn` i bilans dawcy z jego relacji w przeciwnej roli. Kandydat oferuje `PeacePriceQuote::from_web_ai_ai` i obowiązkową wycenę dawcy w aktywnym `WearinessTickEnvV2`. Aktywny wrapper przekazuje ten typ bez wartości zastępczej. W odniesieniach `engine/src` pozostała tylko definicja nowego wejścia i wywołanie aktywnego ticku przez wrapper. Nie dodano produkcyjnego konsumenta tury.
- Dotychczasowy korpus `5dd53e60f` ma 30 scenariuszy i 37 ticków. Blob `56ff9685bbb2d3b1df1a89479fa06a351c9016c3` jest ten sam na bazie i kandydacie. Korpus jawnie używa osobnego `run_war_weariness_tick_legacy`. Testy próśb AI w V2 oraz dawne testy zgodności pozostały zielone.

## Niezależne pomiary

- Uruchomiłem pięć gotowych binarek w katalogu crate, bez Cargo. Zestawy miały 7/7, 5/5, 8/8, 4/4 i 4/4, łącznie 28/28. Binarka `p6_wire_war_siege_aiai-9168f41fd1e97d41` SHA-256 `800bf021838d31f1d961fa71097520f790d1706fc1fb1f6aad0e5e54100036f0`. Log SHA-256 `9241ee0dd3ec272fd1f58a3c35f11064032c3a21dec10c6c79023b6c51af4456`.
- W Node 24.22.3 odtworzyłem `p6_wire_w7_weariness_gen.mjs --check` z dokładnego pinu. 20 wektorów zgodnych bajt w bajt. SHA-256 `65caeaecf729baebb1d6353541a48c1e5ffc194cb30839055f974ca62faace00`.
- Ponownie obliczyłem SHA-256 pełnego logu jako `4a766b33421820cdc7308d5e9d9a36f115a58a6fda38af42e36bd10e8f151dee`. Agregat wynosi 563 zestawy, 4438 PASS, 0 FAIL, 1 historyczny ignored. `progress.log` wiąże go z dokładnym kandydatem, drzewem engine i `full exit=0` po odzyskaniu runnera.

## Ewidencja bazy i mutacji

Odczyt bazy potwierdził brak wczesnego progu po aktualizacji stanu i brak obu twardych kontroli przy wzajemnym pokoju oraz eskalacji. Zdalny zapis `50b54e73` i raport Operatora przypisują temu samemu kandydatowi próbę bazową EXIT 101, 15/20 rozbieżnych wektorów oraz trzy wykryte mutacje Rust z oddzielnymi SHA i asercjami. Operator podał też wyniki fmt i Clippy. Surowe lokalne logi z poprzedniego runnera nie są dostępne, więc zachowuję status dowodu historycznego. Pełny przebieg z nowego runnera ma odrębną weryfikację powyżej.

Dodatkowo wykonałem w osobnej kopii tymczasowej trzy mutacje symetryczne po stronie autentycznego kodu pinu, bez zmian checkoutu. Usunięcie progu zmieniło decyzję m.in. dla `protected-9`. Wyzerowanie ujemnego bilansu odbiorcy zmieniło m.in. `mutual-winner-negative`, a dla dawcy `mutual-loser-negative`. Każda mutacja zmieniła decyzję w trzech przypadkach, w tym przewidzianą asercję Operatora. Usunięcie obu zasad eskalacji i obu zasad wzajemnego pokoju razem z progiem zmieniło 13 decyzji na tym pomocniczym modelu. Jest to niezależna weryfikacja czułości korpusu na same reguły. Historyczny wynik Rust 15/20 uwzględnia inną ścieżkę bazową i wywołania. SHA-256 logu sondy `1dd078da8046623699bd143e3b9b8c3dc82125b980fa4e63b6f7878b361f22f4`.
