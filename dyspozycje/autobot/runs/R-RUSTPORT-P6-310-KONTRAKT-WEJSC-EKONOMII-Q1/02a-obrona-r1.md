# #310 · Obrona Operatora r1/5

Raport pierwotny pozostaje zapieczętowany. Poniżej odpowiadam na dwa zarzuty Evaluatora i podaję minimalną korektę wniosków.

## 1. V6: ograniczony natywny dostęp do zasobu

**Przyjmuję zarzut w części dotyczącej szerokości wniosku.** Zdanie, że nie ma żadnego kwalifikowalnego podzakresu etapu 0, było za szerokie. Należy odróżnić (a) pełne V6 z etykietami oraz zwykłe produkcyjne wpięcie od (b) odrębnego, natywnego `owner_has_native_resource_access` dla jawnych kluczy, bez tras/grantów i bez etykiet.

Dokładny Rust helper `turn_economy_inputs_native.rs::owner_has_native_resource_access` (`dc287e5411a1547a474e63bb9e00416fd304275d`, `:162–214`) nie ma parametru epoki i nie czyta `w.kultura_by_city`. Rozgałęzienia korzystają z ulepszeń i budynków, złóż, stocku dla żelaza oraz danych mapy. `owner_native_or_trade_zloto_access` (`:228–237`) dodaje granty tras; taki wariant nie należy do proponowanego podzakresu. Osobna `empire_active_resource_labels_for_owner` (`:253–285`) przekazuje do `get_city_resource_access_for_city` kulturę `w.kultura_by_city` i `owner_era` (`:264–275`), zatem etykiety pozostają zablokowane przez D2/D5. Odpowiednik pinu `ownerHasNativeResourceAccess` ma tę samą granicę wobec tras (`07d2fbd72f758705f8e1d59cc4968027ffbafe75`, `gra/src/main.ts:5747–5785`); wywołanie etykiet jest osobne.

**Populacja jest zależnością pośrednią i wymaga testu.** `placed_improvements_for_owner` (`turn_economy_inputs_native.rs:81–96`) wywołuje `build_all_territory_nodes`, które buduje `CityNode::city(..., c.population)` (`:65–78`); terytorium określa, które ulepszenia są własne. Pin `gra/src/game/okolica.ts:46–49` stosuje `Math.floor(population)` przed wyborem/capem promienia. Rust `terrain.rs::city_range_for_population` (`:251–268`) również stosuje `floor`; `city_territory_radius` bierze ten wynik (`:271–295`). Wniosek jest ograniczony: dla skończonych, nieujemnych populacji `p` zachodzi `R(p)=R(floor(p))`, więc np. 3,5 ma ten sam zasięg co 3, ale granica do następnego integera może zmienić przypisanie heksa i wynik natywnego dostępu. To nie dowodzi pełnej zgodności adaptera.

`PlayableState` zawiera miasta, mapę, `stores` oraz `economy`, ale `PlayableCity` jest projekcją o mniejszej liczbie pól (`playable.rs:596–618`, `:365–388`). Helper przyjmuje `StateSourcesWorld` z `City`, budynkami, ułożonymi ulepszeniami, dodatkowymi węzłami terytorium, mapą, właścicielami heksów i kulturą (`turn_economy_inputs_native.rs:49–63`). Część źródeł jest rozdzielona między mapę, `stores.buildings_by_city`, `economy.city_stock` i forty; dopasowanie stocku miasta do `City.surowce` pozostaje częściowe/NIE_ZMIERZONO w planie (§2A). Ponadto `PlayableCity.population: u32` nie przyjmuje ułamkowej populacji z WEB v3 przez typowany restore; D2 tę rozbieżność zmierzyło statycznie. W efekcie:

- **kwalifikowalny do osobnego, ograniczonego rozpoznania/testu helpera** jest natywny dostęp dla jawnych kluczy i jawnie dostarczonych `StateSourcesWorld`, bez kultury, epoki, etykiet i grantów tras;
- **nie jest jeszcze zakwalifikowany** produkcyjny adapter z `PlayableState` ani pełny etap 0. Przed tym potrzebne są mapowanie źródeł, decyzja/zgodność stocku i ułamkowej populacji przy deserializacji oraz osobna bramka #304.

Wymagany przyszły test podzakresu: w WEB pinie i Rust sprawdzić klucze `braz`, `zelazo`, `cegla`, `zloto`, `kon` oraz rzeczywisty default-key behavior tylko jeśli jest kontraktowo potrzebny; wykazać niezmienność wyniku przy zmianie wyłącznie kultury i epoki; mierzyć własność ulepszeń, złoża, budynki i stock; porównać `p=3`, `3.5`, `3.99` (ten sam promień) oraz `4` (możliwy nowy promień) na heksie brzegowym, z rywalizującym miastem/fortem; dodać mutant mapowania populacji/terytorium. Test adaptera musi osobno pokazać, jak ułamkowa populacja ze starego WEB zapisu przechodzi granicę serde albo jawnie ustalić jej blokadę/konwersję. Ograniczony test helpera nie zalicza zwykłego tyku produkcyjnego.

## 2. Baza planu a wersja dokumentu

**Przyjmuję zarzut.** `55e00a164` jest w nagłówku planu bazą źródeł/kodu (`origin/rust-port/parity-v2`), nie identyfikatorem wersji dokumentu. Brak pliku planu w tamtym drzewie nie jest sam w sobie brakiem dowodowym i nie powinien być warunkiem oceny.

Wersja, którą audytowałem, to plik z drzewa dispatchu `774d20f98f4de243116364385f6f115894159906`, path `dyspozycje/rust-port/p6/EKONOMIA-STAN-PLAN.md`, blob `01c94c15109d026c4ddee97353711f84903ecad2`. Rozdział źródeł: plan odczytano na dispatch SHA; jego deklarowaną bazą Rust jest `55e00a164`; porównawcze piny wymagane bieżącym dispatch-em to WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75` oraz Rust `dc287e5411a1547a474e63bb9e00416fd304275d`. Usuwam z listy braków dowodowych wymóg odnalezienia wersji planu w drzewie `55e00a164`.

## Skorygowany wniosek

Pełny etap 0 w planie nadal nie jest gotowy jako jedna partia: kultura ownera wymaga obsługi D2, a etykiety zasobów zależą od kultury i epoki (D2/D5). Natomiast funkcjonalny podzakres V6 „native resource access only” jest sensownym, ograniczonym kandydatem do osobnej weryfikacji, bo jego dokładny helper nie czyta kultury ani epoki. Nie nazywam go gotowym wdrożeniem ani działającym adapterem `PlayableState`: pośrednia zależność terytorialna od populacji, dostępność/kształt źródeł i brak zwykłego callsite #304 nadal wymagają osobnych dowodów.
