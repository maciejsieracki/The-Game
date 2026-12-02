# #310 · Final Control r1/5 · kontrakt wejść ekonomii

**Werdykt końcowy: PASS dokumentacyjny po skorygowaniu kwalifikacji V6; bez kwalifikacji do implementacji ani do parytetu runtime.** Zakres oceniono na dispatchu `774d20f98f4de243116364385f6f115894159906`; plan z drzewa dispatchu ma blob `01c94c15109d026c4ddee97353711f84903ecad2`. Piny: WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, Rust `dc287e5411a1547a474e63bb9e00416fd304275d`. Tylko odczyt dokumentów i źródeł; bez Cargo i zmian w repo.

## Rozstrzygnięcia zarzutów

1. **NAPRAW — zarzut o zbyt szerokim wykluczeniu etapu 0 jest zasadny.** D2/D5 nie zamykają każdego podzakresu V6. Rust `turn_economy_inputs_native.rs::owner_has_native_resource_access` oraz web `ownerHasNativeResourceAccess` liczą dostęp natywny oddzielnie od etykiet i grantów tras. To wyłącznie kandydat do ograniczonego rozpoznania/testu helpera, z jawnie dostarczonym `StateSourcesWorld` i kluczami zasobów. Nie dowodzi adaptera `PlayableState`, pełnej ścieżki dostępu, ani produkcyjnego tyku. Populacja wpływa na ten helper pośrednio: `placed_improvements_for_owner` buduje węzły terytorium z populacji miasta, a terytorium decyduje, które ulepszenia są własne. Odpowiednie funkcje WEB i Rust floorują populację.

   Przypięte dane określają `zasieg_okolicy_baza = 5` i `zasieg_okolicy_max = 15`; reguła dla dodatniej populacji to `min(max(5, floor(pop)), 15)`. Zatem `3.99 → 4` nie zmienia promienia (oba dają 5). Wektor, który zmienia promień, to np. `5.99 → 6` (5 → 6), a kontrola capu może użyć `14.99 → 15` (14 → 15) oraz `15 → 16` (15 → 15). Przypadek trzeba mierzyć na heksie brzegowym z rywalizującym miastem/fortem. WEB pin: `gra/src/game/okolica.ts`, `gra/data/miasto-params.json`; Rust pin: `terrain.rs::city_range_for_population` i `city_territory_radius`.

   Pozostaje osobny brak dowodu: nie sprawdzono, czy adapter sesji dostarcza kompletne źródła helpera, ani czy ułamkowa populacja ze starszego zapisu przechodzi restore do `PlayableCity.population: u32`. Nie wolno więc uznać podzakresu za gotową partię implementacyjną. Etykiety aktywnych zasobów pozostają poza kandydatem, bo `empire_active_resource_labels_for_owner` przekazuje kulturę i epokę; granty tras również są odrębnym wejściem.

2. **ODDAL — zarzut, że brak planu w drzewie `55e00a164` jest luką dowodową.** `55e00a164` jest deklarowaną bazą źródeł/kodu, nie wersją dokumentu. Oceniany tekst planu jest czytelny w drzewie dispatchu, w podanej wyżej wersji/blobie. Brak pliku planu na bazie nie obniża kompletności tego audytu. Rozdzielenie pochodzenia planu od pinów porównawczych jest wystarczające.

## Kontrola kryteriów dispatchu

- **Sześć mapowań D1–D6: PASS.** Raport Operatora dla każdego podaje zachowanie zmierzone na WEB, stan/producenta/konsumenta Rust albo jego brak, wpływ na trwałość lub dane statyczne oraz przyszły test. Zakres mapowań odpowiada terminalnym kontrolom D1–D6 z drzewa dispatchu. To wystarcza do rozpoznania dokumentacyjnego; nie stanowi dowodu runtime.
- **Następny wąski krok: PASS po doprecyzowaniu.** Pierwszym krokiem powinno być odrębne przygotowanie i weryfikacja wektorów dla helpera native-access-only: jawne klucze `braz`, `zelazo`, `cegla`, `zloto`, `kon`; brak wpływu kultury/epoki; zależność terytorialna z parą populacji `5.99/6`, heks brzegowy oraz własność ulepszeń, złoża, budynki i stock. Następnie osobno rozstrzygnąć mapowanie `PlayableState` → `StateSourcesWorld` i restore populacji ułamkowej. To nie jest zgoda na produkcyjny adapter ani pełne V6.
- **Granica zwykłej tury / #304: PASS.** Statyczny odczyt `PlayableGame::advance_turn` na pinie Rust pokazuje obsługę fazy ekonomii przez blok oblężenia; nie znaleziono produkcyjnego wywołania `run_economy_tick_for_game` ani wariantu `with_food` poza definicją/delegacją. W zwykłej sesji nie wykazano callsite ekonomii. Kandydat V6 nie omija bramki #304 i nie może być przedstawiany jako wykonanie tyku.
- **Brak callsite zwykłej ekonomii #304 w raporcie: PASS.** Operator wyraźnie oddzielił helpery domenowe od produkcyjnego wykonania.
- **Plan i braki dowodowe: PASS po usunięciu błędnej luki `55e00a164`.** Raport oddziela fakty z pinów, wybory implementacyjne i braki: w szczególności nieudowodniony adapter/restore oraz brak parytetu runtime Rust. Nie wymaga się Cargo dla dokumentacyjnego dispatchu.

## Status i warunek następnego kroku

**Końcowy status: PASS — rozpoznanie kontraktu udokumentowane, V6 zawężone do kandydata helpera; etap implementacyjny nadal niekwalifikowany.** Przed dispatchowaniem implementacji należy dostarczyć oddzielny dowód testowy dla natywnego helpera z poprawnym progiem `5.99 → 6`, a następnie sprawdzić adapter sesji i restore populacji ułamkowej. Pełne etykiety V6 pozostają zależne od rozstrzygnięć D2/D5, a produkcyjne podłączenie ekonomii nadal wymaga osobnego #304.
