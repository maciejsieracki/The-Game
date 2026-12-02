# #310 D5 · Operator r1/5 · epoka i technologie właściciela

Rozpoznanie wykonane, gotowe do niezależnego Evaluatora. Dispatch `46dbace35550f00b750328376f197a2a6101f0f7`. Pin WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, drzewo `gra` `fc04ed4b1b54ce6e6fc388acb0c68a022885a760`. Baza Rust `dc287e5411a1547a474e63bb9e00416fd304275d`, drzewo `rust-port/engine/src` `910b87341b37115b2548be56a883891b82bb26e2`. Sonda Node v24.22.3 i TypeScript 5.9.3 odczytała 126 źródeł pinu o łącznym SHA-256 `d1f4f730330f13f5b9b8199cfb2bc1502173564f74a0f7f544a4b72dd7443d17`. Bez Cargo i zmian w źródłach.

## Odtworzony start, badania i zapis WEB

Jedna mapa, dwa miasta o tej samej populacji 3, równych racjach 4, równych surowcach i listach budynków. Właściciele to człowiek 0 / Grecy oraz major AI 7 / Egipt. Obie cywilizacje są dostępne w Kamieniu. Sonda wykonuje dokładny przypięty wybór `_menuEpochId` i inicjalizację epoki człowieka z `applyMenuParams`, startowe nadanie badań człowieka z `doStartGame` i całe `setupAiOwnerEpoch` dla AI (`main.ts:2582–2587,44368,44448–44449,44933`). Obaj mają start 1, bieżącą epokę 1 i pusty zbiór dostępnych badań. Odczyt używa rzeczywistych `gameStartEra` i `empireEpochForOwner` (`main.ts:2402–2422`) oraz `unlockedTechSetForOwner` → `ownerResearchedTechs` (`:4091–4093,34979–34981`) z realną klasyfikacją fotela człowieka.

Następnie rzeczywisty zapis do zbiorów przez `addOwnerResearchedTechs` otrzymuje kontrolowane wyniki badań z przypiętego katalogu. Człowiek dostaje komplet Kamienia i Brązu, AI komplet Kamienia. Lista ukończonych cudów zawiera przypięty wymagany cud Egiptu z Kamienia `piramidy`; została przygotowana z rzeczywistych `eraOwnWonderIds`. Wycięte instrukcje `reconcilePlayerEraFromResearch` i `syncOwnerEraFromResearch` obliczają i zapisują epokę, używając rzeczywistej `computeMainCivEraFromResearch`. Obaj odczytują ten sam start 1, człowiek odczytuje bieżącą 3 i 24 technologie z Walutą, AI bieżącą 2 i 12 technologii bez Waluty. Warunki przejścia major civ to komplet badań epoki i jego wyłączny cud, gdy przypisany (`owner-epoch.ts:48–126`). Przytoczone fragmenty głównej pętli kończą się na przypisaniach epoki (`main.ts:2449–2463,2522–2532`). Badania za naukę, moment budowy cudu i efekty uboczne powiadomień oraz wojny epoki nie były częścią wykonania. Produkcyjne źródła i wywołania tego obliczenia są w `main.ts:12483–12513,34917–34972,39016`. Ścieżka dla miasta-państwa i barbarzyńcy jest widoczna w `main.ts:2454–2462`, lecz użyta próbka dotyczy major AI.

Przez rzeczywiste `serializeGame` i `deserializeGame` (`save.ts:533–536,679–743`) przeszedł zapis skonstruowany z przypiętych fragmentów `buildSaveGameSnapshot`. Zapis dowodzi separacji faktów:

| Miejsce | Wartość zmierzona |
| --- | --- |
| `meta.newGameParams.epochId` | `kamien`, start kreatora dla obu |
| `gracze[owner=0]` | `era: 3`, `zbadane` liczy 24 i zawiera Walutę |
| `meta.ownerEraByOwner` | `[[7, 2]]` |
| `meta.ownerStartEraByOwner` | `[[7, 1]]` |
| `aiResearchDone[owner=7]` | 12 przypiętych technologii Kamienia, bez Waluty |

Instrukcje serializacji znajdują się w `main.ts:37179–37180,37219–37239,37244–37260,37438–37449`. Powtórzenie używa `newGameParamsForLoad` dla obecnych parametrów (`main.ts:44709–44715`), odtwarzania miast i graczy (`:46290–46336,46379–46383,46413–46437`), przywróconej listy budynków i cudów (`:46452–46462`), osobnego odtworzenia zbioru badań AI (`:46465–46468`) oraz rzeczywistej mapy rosteru z sejwu. Wycinek `:46764–46778,46803–46818` wczytuje bieżącą mapę i start AI, uzupełnia brak startu i ponownie oblicza epokę AI z badań. W normalnej próbce odtworzone zbiory i epoki były identyczne z przedzapisowymi. Przy celowo przestarzałej mapie bieżącej AI zapisane 1 wraz z kompletem badań i cudem po odtworzeniu przeliczyło się do 2. Próba nie uruchamia całego obrazu świata i napraw rosteru, bo oba przypadki wczytują pełny roster ownera 7.

### Kiedy uzasadniona jest epoka startowa

Bez wpisów epok i badań AI, przy zachowanym poprawnym `newGameParams.epochId`, legacy przywróciło AI do 1 i pustego zbioru. Odczyt nieznanego właściciela niebędącego człowiekiem także zwrócił start 1 i pusty zbiór. W osobnym realnym starcie w Brązie obaj odczytali 2 oraz 12 przyznanych wcześniejszych technologii Kamienia. `grantTechEpokWczesniejszych` z `research.ts:596` i przypięty kalkulator epoki uznają te technologie za wyprzedzające start, więc nie dają dodatkowego awansu. Starszy kształt bez parametrów kreatora pozostaje odczytem źródła. WEB w `main.ts:46768–46774` przy braku poprawnego identyfikatora wraca do wczytanej `player.era`, a `:44719–44733` potrafi odtworzyć parametr startu z podstawowego fotela. Getter bieżącej epoki człowieka czyta jego rekord wprost, z `g.era ?? 1` przy odtwarzaniu istniejącej pozycji. Dotychczasowy start nie wystarcza do odtworzenia zmierzonych postępów obu cywilizacji.

## Rzeczywisty konsument ekonomiczny i mutacje

`advanceCityEconomy` otrzymuje dwa rezolwery z `main.ts:38356–38360`. Sonda używa tej samej sygnatury i odtworzonych miast. Oba miasta mają kontrolnie wybudowane `stela` i `mennica`, ten sam 100-procentowy udział Skarbca oraz zapas złota 4 zweryfikowany prawdziwym odczytem puli. Przypięty konsument używa bieżącej epoki do kosztu racji (`turn-economy.ts:1669–1691,2684–2687,2758–2765`, `population-growth-v85.ts:207–226`) oraz owner tech do warunku Waluty dla Mennicy (`turn-economy.ts:2688–2698,2736–2737,1887–1901`, `economy.ts:961–968`). Zapasu używa również do realnego odjęcia 1 złota dla aktywnej Mennicy. W tym kontrolowanym wejściu dostęp do złota obu ownerów wynika z ich istniejącego zapasu. Sonda nie odtwarza całej sieci natywnego i handlowego dostępu, ani decyzji o zbudowaniu Mennicy.

| Wariant po odczycie | Epoka człowieka / AI | Koszt racji człowieka / AI | Złoto po tyku człowieka / AI | Pieniądz brutto człowieka / AI | Exit |
| --- | --- | --- | --- | --- | --- |
| Czysty i kontrola przed zapisem | 3 / 2 | 48 / 36 | 3 / 4 | 13 / 6 | 0 |
| Bieżąca epoka podmieniona na wspólny start | 1 / 1 | 24 / 24 | 3 / 4 | 10 / 6 | 1 |
| Technologie podmienione na zbiór człowieka | 3 / 2 | 48 / 36 | 3 / 3 | 13 / 10 | 1 |

Mutanty podmieniają każdy oddzielnie właściwy callback bez zmiany zapisu, danych katalogu, obliczeń i asercji restore. Pierwszy wykrywa nieprawidłową epokę i koszt przy zachowanej bramce technologii. Drugi wykrywa aktywowaną Mennicę AI przy zachowanej bieżącej epoce i koszcie racji. Logi obu mutantów kończą się przewidzianą asercją parytetu, a czysty odczyt zwraca cały wyjściowy rekord identyczny z kontrolą sprzed zapisu.

## Rust na przypiętej bazie

- **Producent istniejącej epoki** `turn_war_epoch.rs:85–147` potrafi użyć `EpochSource::Tracked` przy otrzymaniu wypełnionych faktów. Produkcyjny `owner_era_facts(&PlayableState)` bierze `params.epoch_id`, kolekcjonuje ludzi z `players`, nadaje im `DerivedFromStartEra` i zostawia mapę AI pustą. `empire_epoch_for_owner` zwraca w niej `FallbackGameStartEra` dla AI. Oba wyjścia są jawne i nie zmieniają się samoczynnie z badaniami.
- **Rzeczywiści konsumenci epoki** `PlayableGame::run_diplomacy_war_phase` → `build_war_inputs` → `epochs_from_state` zasila pary fazy Diplomacy i siłę poszczególnych ownerów, gdy jest co najmniej jedno miasto AI (`playable.rs:1782,1862–1874`, `turn_war_inputs.rs:566–573,778–823`). Odczyt tej epoki występuje też w widoku miasta (`city_view.rs:437`), rendererze i widoku cudów (`render_frame.rs:1178–1179`, `overlays_view.rs:989–992`), wejściach szturmu (`siege_battle_apply.rs:911–912,1004–1010`) i ocenie mocy po zdobyciu (`city_capture_apply.rs:665–672`).
- **Epoka odczytana przez migracje** `SaveSnapshot.owner_eras` jest odbudowywana z `meta.ownerEraByOwner` oraz `gracze[].era`, z pierwszeństwem danych człowieka (`save_load.rs:158–166,423–444,797–830,875–882,1499–1506`). `migrate_on_load` przekazuje ją regułom limitu wodzów i stosów (`:924–934`, `zapis_loader.rs:43–48`). W braku identyfikatora epoki kreatora ta ścieżka Rust przyjmuje 1. `from_save_snapshot` klonuje `playable.state`, z którego później czyta `owner_era_facts` (`playable.rs:2112–2129`), więc cache migracji nie staje się bieżącą mapą epok w sesji.
- **Zbiór technologii istnieje w sesji** `PlayableStores.researched_techs_by_owner: BTreeMap<u64, BTreeSet<String>>` ma serde i wchodzi do kopii `playable.state.stores`. Nowa sesja zaczyna od pustego `PlayableStores::default()`, a starsze ciało bez pola dostaje domyślne wartości (`playable.rs:613–615,789–807,1254,2053–2089`). Konsumentami są ocena mocy (`turn_war_inputs.rs:315–326`), budowlane wejście renderera (`render_frame.rs:1514–1517`) oraz łupy (`city_capture_apply.rs:605–619,742`). Łupy po eliminacji są także produkcyjnym piszącym. Gdy pokonany ma techy brakujące zwycięzcy, przypięty `siege_capital_plunder.rs:319–347` dodaje je do zbioru. To źródło potrafi przenieść gotowe wpisy. Odczyt nie wykazał zwykłego producenta badań i wejściowych grantów zależnych od epoki ani przejścia od tego zbioru do bieżącej epoki właściciela.
- **Konsument #304 przyjmuje właściwe argumenty** `turn_economy_wire.rs:207–209,234–247,357–360` przyjmuje dwa rezolwery i wypełnia nimi `AdvanceResolvers` (`turn_economy_advance.rs:74–83,144`). Tyk odczytuje epokę, techy, warunek Waluty i koszt racji (`turn_economy_loop.rs:644–649,769–776`), a ogon utrzymania używa ich do poziomów budynków (`turn_economy_tick.rs:188–205`). Odczyt wszystkich wystąpień `run_economy_tick_for_game` w `rust-port/engine/src` wykazał wyłącznie same definicje i przekazanie wewnętrzne do wersji `with_food`. `PlayableGame::advance_turn` nie buduje tego kontekstu dla zwykłej ekonomii. W fazie Economy uruchamia odrębny tyk oblężenia (`playable.rs:1789–1800`).

## Granica rozpoznania

Wykonano Node ze źródeł pinu i dokładnie opisanym wycinkiem odtworzenia znaczących pól. Przykład używa jednego fotela człowieka i jednego major AI oraz świadomie przygotowanych stanów badań i budynków. Pełny przebieg przeglądarkowy, ukończenie badań przez wydanie nauki, automatyczna naprawa rosteru przy braku nacji, hot seat, start bez parametrów kreatora, przepływ walidacji złota i ścieżki utrzymania w Rust pozostają poza wykonanym pomiarem. Odczyt Rust jest statyczny. Rozpoznanie rozdziela fakty o starcie, bieżącej epoce i technologiach oraz kopię używaną przez migracje. Wybór reprezentacji i wpięcia #304 pozostaje otwarty.

## Powtórzenie i sumy

```sh
export TYPESCRIPT_JS=/ścieżka/typescript/lib/typescript.js
export GIT_NO_LAZY_FETCH=1
node probe-d5.cjs /ścieżka/The-Game
node probe-d5.cjs /ścieżka/The-Game --mutant-start-era
node probe-d5.cjs /ścieżka/The-Game --mutant-share-tech
```

Sumy SHA-256 artefaktów pomiaru

- `probe-d5.cjs` · `4b3104fede9a07bbfaade1b4e9586a5bb98a884456cfb1244f72c45f9956be07`

- `d5-clean.log` · `4864a4e7ebda90f08abd4efed60091ce4d12e54897be8e3931ba6fa69115574b`

- `d5-mutant-era.log` · `7b142e22dba51b51e448c80e010ddc87ac302330d0277d038865cfa3154c876e`

- `d5-mutant-tech.log` · `332f5c98f38883ab227d8912a997f899cf11f9e7fb6a1476f6fca784aec65f82`

- `d5-rust-readback.log` · `bf8ad1f0289e0d26f9d04c86ab7b3c08f4c38869fdef601d419dff1762921fc1`
