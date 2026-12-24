# UI texts moved to Fluent by the i18n codemod (R-CLAUDE-I18N-TEKSTY-UI-B-20261222); English draft.

# src/ui/cityPanel/k08a-fundament.ts
k08a-fundament-budowa-dostepne-i-w = Construction — available and in the city
k08a-fundament-jednostki-do-rekrutacji = Units to recruit
k08a-fundament-wyzywienie-i-wzrost-suwak = Food supply and growth — slider 0–6
k08a-fundament-podzial-daniny-podatku-i = Tribute/tax split and wealth — Treasury / Science / Wealth sliders
k08a-fundament-podzial-pracy-budynki-i = Labour split — buildings and imperial pool
k08a-fundament-spoleczenstwo-i-porzadek = Society and order
k08a-fundament-zdrowie-miasta = City health
k08a-fundament-kultura-granice-i-progi = Culture — borders and thresholds
k08a-fundament-religia-wiara-i-szerzenie = Religion — faith and spread

# src/ui/cityPanel/k08b-owned.ts
k08b-owned-budynki-builtcount = Buildings ({ $builtCount })
k08b-owned-budynki-w-miescie = Buildings in the city
k08b-owned-brak = (none)
k08b-owned-spichlerz = Granary

# src/ui/cityPanel/k08b-purchase.ts
k08b-purchase-rekrutacja = Recruitment
k08b-purchase-brak-danych-gry = No game data
k08b-purchase-rekrutuj-jednostke-za-pieniadz = Recruit a unit (for Money)
k08b-purchase-miasto-rywala-zakup-niedostepn = Rival city — purchase unavailable (preview).
k08b-purchase-skarb = Treasury
k08b-purchase-dostepne = Available
k08b-purchase-kolejka = Queue
k08b-purchase-brak-jednostek-do-kupienia = (no units to buy — research technologies / Barracks)
k08b-purchase-pula-rekrutow-imperium-wspolna = Imperial recruit pool — shared by all units;
k08b-purchase-wiersz-jednostki-pokazuje-ile = the unit row shows how many it needs and how many are missing
k08b-purchase-dostepne-dokladnie = Exactly available:
k08b-purchase-rekruci-dostepne = Recruits: available

# src/ui/cityPanel/k08b-rail.ts
k08b-rail-budynki-w-miescie-count = Buildings in the city ({ $count }) — show details
k08b-rail-budynki-w-miescie-count-2 = Buildings in the city ({ $count })
k08b-rail-szczegoly = details
k08b-rail-wroc-na-mape-swiata = Back to the world map (Esc)
k08b-rail-wroc-na-mape = Back to map
k08b-rail-esc-szybkie-zamkniecie = Esc — quick close
k08b-rail-esc-szybkie-wyjscie = Esc — quick exit

# src/ui/cityPanel/k08b-title.ts
k08b-title-i-szczegoly = and details
k08b-title-pokaz-szczegoly-sekcji = Show section details

# src/ui/cityPanel/k08c-podzial.ts
k08c-podzial-podzial-pracy = Labour split
k08c-podzial-podzial-przyrostu-pracy-tego = Split of this city's Labour growth: Buildings { $MIN_PODZIAL_PRAC }–100%,
k08c-podzial-0-max-procent-puli = 0–{ $MAX_PROCENT_PULI }% — always 100% together. Steps of { $HANDEL_PCT_STEP }%.
k08c-podzial-ustawienie-inne-niz-globalne = A setting different from the global one turns on “Individual”
k08c-podzial-samo-powrot-do-globalnego = by itself; returning to the global one turns it off.
k08c-podzial-dopuli-citypanelchipico-ture = (+{ $doPuli } { $cityPanelChipIco }/turn)
k08c-podzial-budynki = Buildings
k08c-podzial-podzial-przyrostu-pracy-tego-2 = Split of this city's Labour growth: buildings versus improvements (imperial pool)
k08c-podzial-tylko-podglad-miasto-rywala = Preview only (rival city).

# src/ui/cityPanel/k08c-praca.ts
k08c-praca-lokalny-przyrost-pracy-sciaga = Local Labour growth — cheat sheet
k08c-praca-citypanelchipico-budynki-pctu = % { $cityPanelChipIco } buildings · { $pctU }% { $cityPanelChipIco2 } pool
k08c-praca-citypanelchipico-pctu-citypane = % { $cityPanelChipIco } · { $pctU }% { $cityPanelChipIco2 } (no turn preview)
k08c-praca-praca-to-surowiec-z = Labour 🔨 is a resource from surrounding tiles (👤 on hexes). The local slider splits the growth between
k08c-praca-kolejke-budowy-rekrutacji-a = the construction/recruitment queue and the imperial pool. The overriding split of the pool between buildings and improvements is set separately.
k08c-praca-co-widac-w-panelu = What the panel shows
k08c-praca-suwak-jak-wyzywienie = Slider (like Food supply)
k08c-praca-etykieta-pctb-pctu-jeden = Label: { $pctB }% 🏛 · { $pctU }% 📦 — one slider bar, without a separate preview bar.
k08c-praca-lewo-prawo = Left / right
k08c-praca-w-lewo-wiecej-do = Left → more to the imperial pool; right → faster construction queue. Steps of 10%.
k08c-praca-dlaczego-tu-po-lewej = Why here, on the left
k08c-praca-podzial-pracy-karmi-produkcje = The labour split feeds production and construction — the garrison is in the top bar next to the city name.
k08c-praca-aktualny-podzial = Current split
k08c-praca-praca = Labour
k08c-praca-budynki = Buildings
k08c-praca-dobudynkow-round-praca-budynki = Share for buildings = labour × %Buildings (rounded)
k08c-praca-dopuli-praca-dobudynkow-nigdy = Share to the pool = labour − share for buildings (never loses the remainder)
k08c-praca-trade-off-po-co = Trade-off (why this choice)
k08c-praca-wiecej = More
k08c-praca-szybciej-konczysz-budynki-i = You finish buildings and recruitment in the queue faster — the city grows “upwards”.
k08c-praca-szybciej-kumulujesz-pule-pracy = You accumulate the imperial Labour pool faster — found a city and fund the centrally limited terrain improvements.
k08c-praca-skrajnosci = Extremes
k08c-praca-100-zero-wplywu-do = 100% 🏛 = no contribution to the pool. 100% 📦 = the queue stands still; this is a local split of growth, not an automation limit.
k08c-praca-brak-pracy = No labour
k08c-praca-gdy-0-suwak-nic = When 🔨 = 0, the slider does nothing — assign 👤 in the surroundings (right column).
k08c-praca-algorytm-splitpraca-production = Labour split and production progress algorithm
k08c-praca-praca-netto-suma-z = Net labour = sum from worked tiles + buildings − loss (corruption).
k08c-praca-dobudynkow-idzie-do-kolejki = The share for buildings goes into the production queue (buildings, units) every turn.
k08c-praca-dopuli-trafia-do-zapasu = The share to the pool goes into the imperial Labour stock (it does not mean automatic spending on tile improvements).
k08c-praca-kolejka-pusta-cala-praca = Empty queue: all of the city's Labour (share for buildings + share to the pool) goes to the imperial pool.
k08c-praca-kolejka-zajeta-postep-dobudynk = Busy queue: progress grows by the share for buildings; when progress ≥ cost → building ready; the remainder → share to the pool.
k08c-praca-targowisko-odblokowuje-reczna = A Market unlocks manual conversion of a chosen part of the imperial Labour pool into tax; it is not a permanent city income.
k08c-praca-bez-targowiska-reczna-konwersj = Without a Market, manual conversion of the imperial Labour pool into tax is unavailable.
k08c-praca-brak-pracy-brak-postepu = No labour = no construction progress and no contribution to the pool — assign 👤 in the surroundings.
k08c-praca-suwak-ui = UI slider
k08c-praca-kroki-co-10-zmiana = Steps of 10%. Changing %Buildings automatically sets the rest to the imperial Labour pool.
k08c-praca-per-miasto-kazde-miasto = Per city — every city can have a different split.
k08c-praca-brak-pracy-w-turze = No labour this turn — assign 👤 on the surroundings map. Rival city: preview only.
k08c-praca-praca-co-to-znaczy = Labour — what it means
k08c-praca-praca-to-surowiec-z-2 = Labour is a resource from surrounding tiles (👤). The large number is the imperial pool; the gold and blue annotations are this city's labour split.
k08c-praca-co-widzisz-na-pasku = What you see on the bar
k08c-praca-duza-liczba = Large number
k08c-praca-pula-pracy-imperium-zapas = imperial Labour pool (stock / sum of turns)
k08c-praca-zloty-dopisek = Gold annotation
k08c-praca-ten-grod-kolejka-budowy = this city → construction queue ({ $pctB }%)
k08c-praca-niebieski-dopisek = Blue annotation
k08c-praca-ten-grod-pula-imperium = this city → imperial pool ({ $pctU }%)
k08c-praca-suma-miast = Sum of cities
k08c-praca-lacznie-z-wszystkich-grodow = total from all cities
k08c-praca-skad-bierze-sie-praca = Where labour comes from (this city)
k08c-praca-praca-brutto = Gross labour
k08c-praca-postep-w-kolejce-produkcji = progress in the production queue
k08c-praca-gdzie-zarzadzac = Where to manage
k08c-praca-lewa-kolumna-podzial-pracy = Left column → “Labour split”: 🏛 vs 📦 pool slider (per city).
k08c-praca-mapa-okolicy-przypisz-na = Surroundings map → assign 👤 to 🔨 hexes (fields, forests, quarries).
k08c-praca-kolejka-produkcji-po-lewej = The production queue on the left consumes the “buildings” stream.

# src/ui/cityPanel/k08d-handel.ts
k08d-handel-podzial-daninalblgen-szczegoly = { $daninaLblGen } split — details
k08d-handel-z-pol-okolicy-to = from surrounding tiles is a separate 💰 stream. First we subtract the loss (corruption), then the sliders split the rest between treasury, science and { $toLowerCase }. The sliders sum to 100%, steps of 10%.
k08d-handel-korupcja = Corruption:
k08d-handel-dzis-to-staly-procent = today it is a fixed percentage
k08d-handel-brutto = of gross.
k08d-handel-w-przyszlej-aktualizacji-ma = In a future update it is to depend also on the city's distance from the capital and the number of cities in the empire.
k08d-handel-mennica-nieaktywna-brak-zlota = Mint inactive: no Gold in the state storage (Gold mine, trade route or stock).
k08d-handel-uzupelnij-magazyn-zlotem-zeby = Refill the storage with Gold so that the multiplier works again — the building is not demolished, it just waits.
k08d-handel-korupcja-2 = Corruption
k08d-handel-brutto-szac = gross (est.)
k08d-handel-strata-korupcji = Corruption loss
k08d-handel-korupcja-handel-korupcja-brutt = −{ $korupcja } ({ $HANDEL_KORUPCJA_ }% of gross)
k08d-handel-netto = net
k08d-handel-netto-split-suwakow = ~{ $netto } → slider split
k08d-handel-planowane-zmiany = Planned changes
k08d-handel-dystans-korupcjawspolczy-miast = distance×{ $korupcjaWspolczy } + cities×{ $korupcjaWspolczy2 }, cap { $korupcjaCap }%
k08d-handel-premia-za-trasy-handlowe = Trade route bonus
k08d-handel-premiatrashandlo-handlu-aktywn = +{ $premiaTrasHandlo } { $premiaTrasHandloNum ->
    [one] Trade
   *[other] Trade
  } ({ $aktywneTrasyCoun } with a building) — already in gross above
k08d-handel-brak-tras-z-budynkiem = no routes with a trade building
k08d-handel-aktualny-podzial = Current split
k08d-handel-skarb = Treas.
k08d-handel-nauka = Science
k08d-handel-zam-pula = ~+{ $zam } → pool
k08d-handel-pula = pool
k08d-handel-uwaga = Note
k08d-handel-pieniadz-i-nauka-zawieraja = {"*"} Money and Science also include buildings (chips = only the share of net { $daninaLblGen })
k08d-handel-handelbrutto-daninalblgen-pol = Gross trade = Σ { $daninaLblGen } of tiles
k08d-handel-premia-tras-handlowych-z = + trade route bonus (with a building)
k08d-handel-targowisko-premia-procentowa-z = Market: a percentage bonus increases route income; this income goes to the treasury separately, outside the city tax.
k08d-handel-stratakorupcji-handelbrutto-ha = Corruption loss = gross trade × { $HANDEL_KORUPCJA_ }% (today: fixed %)
k08d-handel-handelnetto-handelbrutto-strat = Net trade = gross trade − corruption loss
k08d-handel-waluta-mennica-mennicamnoznikt = × Currency+Mint ({ $mennicaMnoznikTx })
k08d-handel-1-mennica-spi-brak = × ×1 (Mint dormant — no Gold in storage)
k08d-handel-1-brak-waluty-lub = × ×1 (no Currency or Mint)
k08d-handel-nauka-floor-handelnetto-nauka = Science = ⌊net trade × %Science⌋ + buildings ← already includes the Currency+Mint multiplier above
k08d-handel-skarb-z-handlu-floor = Treasury from trade = ⌊net trade × %Treasury⌋ ← already includes the Currency+Mint multiplier above
k08d-handel-floor-handelnetto-handel-zamoz = = ⌊net trade × %{ $HANDEL_ZAMOZNOSC }⌋ → wealth pool ← also already includes the multiplier
k08d-handel-algorytm-podzialu-daninalblgen = { $daninaLblGen } split algorithm (city yield per turn)
k08d-handel-zbierz-daninalblacc-ze-wszystk = Collect { $daninaLblAcc } from all worked tiles + the city centre.
k08d-handel-targowisko-zwieksza-dochod-ze = A Market increases route income; that revenue goes entirely to the treasury outside the city tax.
k08d-handel-bez-targowiska-szlaki-nie = Without a Market — routes get no Market bonus.
k08d-handel-trasy-handlowe-z-budynkiem = Trade routes with a building: +{ $premiaTrasHandlo } to gross trade ({ $aktywneTrasyCoun } { $aktywneTrasyCounNum ->
    [one] active
   *[other] active
  } — details of routes and partners in the Trade panel, resource bar token).
k08d-handel-bez-aktywnych-tras-handlowych = No active trade routes with a building — no bonus to gross trade.
k08d-handel-odejmij-korupcje-dzis-staly = Subtract corruption (today: a fixed { $HANDEL_KORUPCJA_ }% of gross
k08d-handel-docelowo-dystans-miasta-cap = eventually: distance, cities, limit) → net trade.
k08d-handel-jesli-bramka-mennica-waluta = If the Mint + Currency + access to Gold gate is active, after corruption the multiplier { $mennicaMnoznikTx } increases the local city tax before the slider split; trade routes are settled separately and are not subject to this multiplier.
k08d-handel-podziel-handelnetto-suwakami-s = Split net trade with the sliders: Treasury / Science / { $HANDEL_ZAMOZNOSC } (total 100%).
k08d-handel-mennica-waluta-mnoza-lokalny = Mint + Currency multiply the local { $daninaLbl } tax { $mennicaMnoznikTx } before the slider split; route income remains separate.
k08d-handel-mennica-zbudowana-i-waluta = Mint built and Currency discovered, but the multiplier is DORMANT: no Gold in the state storage — it returns by itself once the stock is refilled.
k08d-handel-mennica-zbudowana-ale-bez = Mint built, but without Currency it multiplies nothing yet (gate: building + technology, both required).
k08d-handel-bez-mennicy-daninalbl-netto = Without a Mint — net { $daninaLbl } without a multiplier, regardless of whether Currency is discovered.
k08d-handel-biblioteka-dodaje-bonusu-do = A Library adds a % bonus to Science (together with Science from { $daninaLblGen }).
k08d-handel-nauka-wylacznie-udzial-z = Science = only the share of { $daninaLblGen } + buildings.
k08d-handel-nie-trafia-do-skarbca = does not go to the treasury — it goes into the city's wealth pool.
k08d-handel-wealth-mnozy-pieniadz-z = Wealth multiplies money from the local tax after the split. Route income goes to the treasury separately and bypasses Wealth.
k08d-handel-suwak-ui-adjusthandelsplit = Trade split slider
k08d-handel-zmieniasz-jeden-suwak-pozostal = You change one slider — the other two adjust proportionally.
k08d-handel-kroki-co-10-handel = Steps of 10%. The total is always 100%.
k08d-handel-przesuniecie-na-handel-zamozno = Moving to { $HANDEL_ZAMOZNOSC } = less 💰 now, higher W later (×Treasury grows with W).
k08d-handel-przesuniecie-na-skarb-wiecej = Moving to Treasury = more 💰 now, slower W or a drop in W when the { $HANDEL_ZAMOZNOSC } share is too low.
k08d-handel-kontekst-kolumny = Column context
k08d-handel-zamoznosc-racje-wzrost-i = , wealth, rations/growth and order — settings in this column affect every turn.
k08d-handel-podzial-daninalblgen-jest-per = The { $daninaLblGen } split is per city; food rations — per city (bars 1/2/3).

# src/ui/cityPanel/k08d-religia.ts
k08d-religia-religia-co-to-znaczy = Religion — what it means
k08d-religia-religia-panstwowa-to-tozsamosc = The state religion is the civilization's identity. The large number is the followers in the empire; the annotation is how much this city spreads the faith each turn.
k08d-religia-co-widzisz-na-pasku = What you see on the bar
k08d-religia-duza-liczba = Large number
k08d-religia-wierni-relname-w-panstwie = followers of “{ $relName }” in the state
k08d-religia-udzial-wiary = Faith share
k08d-religia-ludnosci = % of population
k08d-religia-dopisek-x = Annotation +X
k08d-religia-ten-grod-szerzy-religie = this city spreads religion
k08d-religia-imperium-lacznie = Empire total
k08d-religia-po-co-religia-w = What religion is for in the game
k08d-religia-szczescie-z-wiary = Happiness from faith
k08d-religia-proporcjonalnie-do-udzialu-100 = proportional to the share: 100% own +{ $xRelTop }, 50/50 = 0, 100% foreign −
k08d-religia-szerzenie = Spread
k08d-religia-sasiednie-miasta-swiatynia-prz = Neighbouring cities + a Temple speed up conversion
k08d-religia-gdzie-zarzadzac = Where to manage
k08d-religia-prawa-kolumna-ikona-religia = Right column → Religion icon.
k08d-religia-buduj-swiatynie-wiecej-presji = Build a Temple — more religious pressure.
k08d-religia-podboj-stopniowa-konwersja-ku = Conquest = gradual conversion towards the owner's faith.
k08d-religia-religia = Religion
k08d-religia-religia-szczegoly = Religion — details
k08d-religia-dominujaca = Dominant
k08d-religia-udzial = Share
k08d-religia-wplyw-na-sz = Effect on happiness
k08d-religia-pkt = pts
k08d-religia-brak-danych-silnika-hak = No engine data.
k08d-religia-wplyw-na-szczescie-pkt = Effect on happiness (pts of this era)
k08d-religia-wierni = Followers
k08d-religia-panstwo = State
k08d-religia-religia-panstwa = State religion:
k08d-religia-sklad-wyznawcow = Composition of followers
k08d-religia-wplyw-na-szczescie = Effect on happiness
k08d-religia-szerzenie-wiernych = Spread of followers
k08d-religia-religia-skladniki = Religion — components
k08d-religia-brak-rozpisanych-skladnikow-re = No listed religion components in this city.
k08d-religia-kult-panstwa = / state cult

# src/ui/cityPanel/k08d-slider.ts
k08d-slider-podzial = Split
k08d-slider-brutto-brutto-korupcja = Gross ~{ $brutto } · corruption −
k08d-slider-pieniadz = Money
k08d-slider-nauka = Science
k08d-slider-kultura = Culture

# src/ui/cityPanel/k08d-wealth-pasek.ts
k08d-wealth-pasek-szczescie-z-zamoznosci = Happiness from wealth
k08d-wealth-pasek-w-poziom-max = W{ $poziom } — MAX
k08d-wealth-pasek-kolejny-w-nextw-za = Next W{ $nextW } in about { $etaW } { $etaW2 }.
k08d-wealth-pasek-zamoznosc-szczegoly = Wealth — details
k08d-wealth-pasek-poziom-w = Level W
k08d-wealth-pasek-w-poziom-maksimum-w = W{ $poziom } — maximum in the { $epoch } era (limit W{ $cap })
k08d-wealth-pasek-w-poziom-limit-w = W{ $poziom } (limit W{ $cap } in the { $epoch } era)
k08d-wealth-pasek-pula = Pool
k08d-wealth-pasek-pelna-brak-kolejnego-poziomu = Full — no further level in this era
k08d-wealth-pasek-prog-do-w = / { $prog } 💰 to W
k08d-wealth-pasek-mnoznik-skarbca = Treasury multiplier
k08d-wealth-pasek-w1-bez-bonusu = (W1 = no bonus)
k08d-wealth-pasek-szczescie = Happiness
k08d-wealth-pasek-co-10-poziomow-w = (every 10 levels of W +1)
k08d-wealth-pasek-osiagnieto-najwyzsza-zamoznosc = Reached the highest wealth W{ $poziom } in the { $epoch } era.
k08d-wealth-pasek-brak-wplywu-do-puli = No inflow to the pool — move the “Wealth” slider in the { $daninaLblGen } split to grow towards W{ $nextW }.
k08d-wealth-pasek-postep-do-w-nextw = Progress to W{ $nextW }: ≈ +{ $zamIn } 💰/turn goes into the pool from the “Wealth” share in { $daninaLblGen }.
k08d-wealth-pasek-nadwyzka-puli-zostaje-po = The pool surplus remains after advancing.
k08d-wealth-pasek-cel-w-nextw-potrzeba = Target: W{ $nextW } — need { $prog } 💰 in the pool.

# src/ui/cityPanel/k08d-wealth.ts
k08d-wealth-zamoznosc = Wealth
k08d-wealth-brak-danych-parametrow-zamozno = No wealth parameter data.
k08d-wealth-zamoznosc-sciaga = Wealth — cheat sheet
k08d-wealth-w-poziom-max-epoka = W{ $poziom } · MAX (era { $epoch }) · ×Treasury
k08d-wealth-w-poziom-pula-pula = W{ $poziom } · pool { $pula } / { $prog } · ×Treasury
k08d-wealth-pasek-w-panelu-pokazuje = The bar in the panel shows only the pool's progress to the next level W — like a granary for population growth.
k08d-wealth-czesc-daninalblgen-suwak-zamoz = Part of { $daninaLblGen } (the Wealth slider) goes into the pool; a higher W multiplies money to the treasury, but upkeeping W also costs.
k08d-wealth-co-oznaczaja-liczby = What the numbers mean
k08d-wealth-pasek-glowny-widok = Bar (main view)
k08d-wealth-pelny-osiagnieto-max-w = Full — max W reached in this era
k08d-wealth-prog-ile-zebrano-z = / { $prog } — how much was collected of the pool needed for W
k08d-wealth-w-poziom-wealth = W (Wealth level)
k08d-wealth-w-poziom-poziom-zamoznosci = W{ $poziom } — citizens' wealth level (max W{ $cap } in the { $epoch } era). Higher W = a richer city and a happiness bonus every 10 levels.
k08d-wealth-skarb-mnoznik = ×Treasury (multiplier)
k08d-wealth-mnoz-ile-razy-mnozony = ×{ $mnoz } — how many times the money stream to the treasury is multiplied at the current W. W1 = ×1.00 (no bonus); each further level W raises the multiplier.
k08d-wealth-prog-awansu = Advance threshold
k08d-wealth-brak-cap-epoki = None — era cap
k08d-wealth-w-puli-awans-na = in pool → advance to W{ $poziom } ({ $zachowaniePoAwan }% of the pool remains)
k08d-wealth-stan-miasta = City state
k08d-wealth-poziom-w = Level W
k08d-wealth-w-poziom-max-w = W{ $poziom } (max W{ $cap } in the { $epoch } era)
k08d-wealth-pula-zamoznosci = Wealth pool
k08d-wealth-prog-do-w = / { $prog } to W
k08d-wealth-postep-paska = Bar progress
k08d-wealth-maks-poziom-zamoznosci-w = Max wealth level in this era
k08d-wealth-mnoznik-skarbca = Treasury multiplier
k08d-wealth-wplyw-na-szczescie = Effect on happiness
k08d-wealth-zadowolonych = content
k08d-wealth-kolejny-poziom-w = Next level W
k08d-wealth-maks-poziom-w-tej = Max level in this era
k08d-wealth-w-poziom-za-ok = W{ $poziom } in about { $etaW } { $etaW2 } at ~{ $zamIn } 💰/turn into the pool (“Wealth” share in { $daninaLblGen })
k08d-wealth-brak-wplywu-do-puli = No inflow to the pool — increase the “Wealth” share in the trade split
k08d-wealth-wzory = Formulas
k08d-wealth-skarb-max-1-1 = ×Treasury = max(1, 1 + (W−1) × { $mnoznikNaPoziom })
k08d-wealth-prog-w-l-l = Threshold W(L→L+1) = { $progNaPoziom } × (L+1) × era
k08d-wealth-utrzymanie-rownowaga-w-pieniad = Upkeep = equilibrium rate × city money
k08d-wealth-rownowaga-w-utrzymaniebaza-w = Equilibrium rate = { $utrzymanieBaza }% + (W/limit)×({ $utrzymaniePrzyCa }%−{ $utrzymanieBaza2 }%)
k08d-wealth-skad-bierze-sie-pula = Where the pool comes from
k08d-wealth-suwak = Slider
k08d-wealth-udzialu = % share
k08d-wealth-pieniadz-miasta = City money
k08d-wealth-do-puli-zamoznosci = into the wealth pool
k08d-wealth-koszt-utrzymania-w = upkeep cost of W
k08d-wealth-saldo-puli = Pool balance
k08d-wealth-rosnie = growing
k08d-wealth-brak-podgladu-tury = (no turn preview)
k08d-wealth-mechanika = Mechanics
k08d-wealth-awans = Advance
k08d-wealth-pula-prog-w-1 = Pool ≥ threshold → W+1, { $zachowaniePoAwan }% of the pool remains
k08d-wealth-spadek = Drop
k08d-wealth-gdy-pula-spadnie-ponizej = When the pool falls below 0 → W−1 (buffer exhausted)
k08d-wealth-rownowaga-w = Equilibrium rate
k08d-wealth-utrzymanieprzyca-pieniedzy-w0 = %→{ $utrzymaniePrzyCa }% of money (W0→cap)
k08d-wealth-szczescie = Happiness
k08d-wealth-w-0-karazero-dalej = W=0: { $karaZero }; then ⌊W × { $zadowolenieMax } / era limit⌋ — max +{ $zadowolenieMax2 } in every era (limit { $cap })
k08d-wealth-kolejnosc-ticku-zamoznosci = Order of the wealth tick
k08d-wealth-wejscie-strumien-z-daninalblge = Input: the stream from { $daninaLblGen } = ⌊net trade × %{ $HANDEL_ZAMOZNOSC }⌋ — does not go to the treasury.
k08d-wealth-koszt-utrzymania-rownowaga-w = Upkeep cost = equilibrium rate × the city's gross money this turn.
k08d-wealth-pula-wplyw-z-daninalblgen = The pool grows by the inflow from { $daninaLblGen } − upkeep. When the pool
k08d-wealth-0-pula-0-i = 0 → pool=0 and W−1.
k08d-wealth-dopoki-pula-prog-awansu = While the pool ≥ advance threshold and W
k08d-wealth-cap-w-1-pula = limit: W+1, pool falls by the threshold, pool is multiplied by the retention after advance.
k08d-wealth-mnoznik-skarbca-rosnie-z = The treasury multiplier grows with level W — applied to the city's money (not to science).
k08d-wealth-skad-bierze-sie-wplyw = Where the pool inflow comes from
k08d-wealth-brutto-z-pol-i = gross from tiles and buildings → local net tax (after corruption; ×Mint when active).
k08d-wealth-dochod-tras-z-premia = Route income with the Market bonus goes to the treasury separately and does not enter the local tax or the wealth pool.
k08d-wealth-podzial-daninalblgen-handel-za = { $daninaLblGen } split: %{ $HANDEL_ZAMOZNOSC } × net trade → inflow to the wealth pool.
k08d-wealth-wiecej-na-skarb-mniej = More % to Treasury = less { $HANDEL_ZAMOZNOSC } = slower W, but more 💰 right away.
k08d-wealth-wiecej-na-handel-zamoznosc = More % to { $HANDEL_ZAMOZNOSC } = faster W, but less cash — ×Treasury grows with a delay.
k08d-wealth-trade-off-wiecej-na = Trade-off: more % to { $HANDEL_ZAMOZNOSC } = a slower treasury today, but a higher W tomorrow multiplies taxes.
k08d-wealth-wiecej-na-skarb-gotowka = More % to Treasury = cash now, wealth stays put or falls.

# src/ui/cityPanel/k08e-karty-a.ts
k08e-karty-a-zywnosc-co-to-znaczy = Food — what it means
k08e-karty-a-bilans-lokalny-tego-miasta = This city's local balance: food production minus ration cost. A surplus goes to the central storage.
k08e-karty-a-co-widzisz-na-pasku = What you see on the city bar
k08e-karty-a-zielony-dopisek = Green annotation
k08e-karty-a-bilans-lokalny-produkcja-racje = local balance (production − rations)
k08e-karty-a-wzrost = GROWTH%
k08e-karty-a-tempo-wzrostu-ludnosci = % — population growth rate
k08e-karty-a-skad-bierze-sie-zywnosc = Where food comes from (this city)
k08e-karty-a-produkcja-brutto = Gross production
k08e-karty-a-koszt-wyzywienia = Ration cost
k08e-karty-a-racje-t-wyzywienie-bilansdispl = −{ $racje } 🍞/t (Food supply { $bilansDisplayLev })
k08e-karty-a-bilans-lokalny = Local balance
k08e-karty-a-ustawione-wyzywienie-poziomrac = the set Food supply { $poziomRacji } exceeds the Granary limit — Balance computed at { $bilansDisplayLev }, the level will be lowered at end of turn
k08e-karty-a-wyzywienie-aktywne = Active food supply
k08e-karty-a-wzrost-ludnosci = Population GROWTH
k08e-karty-a-lacznie = Total
k08e-karty-a-ulamek = Fraction
k08e-karty-a-skladniki = Components
k08e-karty-a-racje-racje-male-miasto = rations { $racje }% · small city { $maleMiasto }% · Granary { $spichlerz }%
k08e-karty-a-magazyn-centralny-ostatnia-tur = Central storage (last turn)
k08e-karty-a-w-magazynie = In storage
k08e-karty-a-pomoc-miastom = Aid to cities
k08e-karty-a-wojsko = Army
k08e-karty-a-bilans-produkcja-brutto-koszt = balance = gross production − ration cost
k08e-karty-a-wzrost-ludnosc-wzrost-100 = growth = population × GROWTH% / 100
k08e-karty-a-gdzie-zarzadzac = Where to manage
k08e-karty-a-prawa-kolumna-wyzywienie-i = Right column → Food supply and growth: Food supply slider 0–6.
k08e-karty-a-mapa-okolicy-przypisz-na = Surroundings map → assign 👤 to food tiles (🌾).
k08e-karty-a-magazyn-centralny-panel-imperi = Central storage → empire panel (capital Granary).
k08e-karty-a-rekruci-pobor-wojskowy = Recruits (military levy)
k08e-karty-a-pula-rekrutow-tego-miasta = This city's recruit pool (a component of the empire total). Recruiting a unit uses recruits
k08e-karty-a-z-puli-calej-cywilizacji = from the pool of the whole civilization — the city's population does not drop.
k08e-karty-a-zwiadowca-0-kosztu-manpower = Scout — 0 Manpower cost. The pool grows each turn (regen), unless the city is besieged.
k08e-karty-a-stan-puli = Pool state
k08e-karty-a-biezaca-pula = Current pool
k08e-karty-a-maksimum = Maximum
k08e-karty-a-odnowa = Replenishment
k08e-karty-a-koszt-1-jednostki = Cost of 1 unit
k08e-karty-a-werb-przy-pelnej-puli = Recruitable with a full pool
k08e-karty-a-ludnosc-abs = Abs. population
k08e-karty-a-obywatele = Citizens
k08e-karty-a-epoka = era
k08e-karty-a-skad-bierze-sie-pula = Where the pool comes from
k08e-karty-a-max-10-ludnosci-absolutnej = Max ≈ 10% of the city's absolute population (era table).
k08e-karty-a-regen-max-parametr-balansu = Regen = % of max (balance parameter, see "Replenishment"
k08e-karty-a-wyzej-modyfikator-regeneracji = above) × the regeneration modifier from the civilization matrix.
k08e-karty-a-oblezenie-blokuje-odnowe-do = A siege blocks replenishment until the siege is lifted.
k08e-karty-a-ludnosc-co-to-znaczy = Population — what it means
k08e-karty-a-liczba-przy-nazwie-miasta = The number next to the city name is only this city's residents — not the whole state's.
k08e-karty-a-wplywa-na-koszt-racji = It affects ration cost, the limit of worked tiles (👤) and upkeep costs.
k08e-karty-a-co-widzisz-na-pasku-2 = What you see on the bar
k08e-karty-a-duza-liczba = Large number
k08e-karty-a-obywatele-sloty-tego-miasta = citizens (slots) of this city
k08e-karty-a-ludnosc-absolutna = Absolute population
k08e-karty-a-osobrazem-osob = ≈ { $osobRazem } { $osobRazemNum ->
    [one] person
   *[other] people
  }
k08e-karty-a-epoka-2 = Era
k08e-karty-a-wzrost-ludnosci-2 = Population growth
k08e-karty-a-wyzywienie = Food supply
k08e-karty-a-glod = (starvation)
k08e-karty-a-postep-do-1 = Progress to +1
k08e-karty-a-1-obywatela = / 1 citizen
k08e-karty-a-kolejny-obywatel = Next citizen
k08e-karty-a-limit-ludnosci = population limit
k08e-karty-a-brak-glod = none — starvation
k08e-karty-a-w-tej-turze = this turn
k08e-karty-a-za = in ≈
k08e-karty-a-bilans-zywnosci = Food balance
k08e-karty-a-limit = Limit
k08e-karty-a-max-popcapaktualny-mieszkancow = max { $popCapAktualny } { $popCapAktualnyNum ->
    [one] resident
   *[other] residents
  }
k08e-karty-a-zdrowie-wplyw-na-wzrost = Health (effect on growth)
k08e-karty-a-zdrowie-lacznie = Total health
k08e-karty-a-wzrost-ludnosc-wzrost-100-2 = growth = population × GROWTH% / 100 — a fraction
k08e-karty-a-1-zostaje-w-buforze = 1 stays in the buffer
k08e-karty-a-mapa-okolicy-max-obok = Surroundings map → max 👤 next to the centre = population (who works the tiles).

# src/ui/cityPanel/k08e-karty-b.ts
k08e-karty-b-nauka-co-to-znaczy = Science — what it means
k08e-karty-b-bank-nauki-to-zebrane = The science bank is the points collected to unlock technologies. The +X annotation is this city's contribution each turn.
k08e-karty-b-duza-liczba-to-suma = The large number is the empire's total science. The +X annotation is this city's contribution.
k08e-karty-b-co-widzisz-na-pasku = What you see on the bar
k08e-karty-b-duza-liczba-bank-nauki = Large number (science bank)
k08e-karty-b-bank-nauki-zebrane-punkty = science bank (collected points)
k08e-karty-b-produkcja-nauki-imperium = empire science production
k08e-karty-b-dopisek-x = Annotation +X
k08e-karty-b-ten-grod = this city
k08e-karty-b-skad-bierze-sie-nauka = Where science comes from
k08e-karty-b-pola-i-budynki = Tiles and buildings
k08e-karty-b-biblioteka-pola-z-nauka = Library + science tiles
k08e-karty-b-glownie-pola-z-nauka = Mainly science tiles + buildings
k08e-karty-b-udzial-handlu = Trade share
k08e-karty-b-handlu-netto-nauka = % of net trade → science
k08e-karty-b-z-handlu-szac = from trade (est.)
k08e-karty-b-nauka-plony-budynki-handlu = science grows by: yields + buildings + % of trade
k08e-karty-b-gdzie-zarzadzac = Where to manage
k08e-karty-b-panel-badan-mapa-wydajesz = Research panel (map) — you spend the bank on a tech.
k08e-karty-b-podzial-handlu-wiecej-na = Trade split → more % to Science = faster tech, less gold.
k08e-karty-b-buduj-biblioteke-przypisuj-na = Build a Library, assign 👤 to science tiles.
k08e-karty-b-kultura-co-to-znaczy = Culture — what it means
k08e-karty-b-kultura-poszerza-granice-miast = Culture widens city borders (more 👤 tiles) and affects happiness. The large number is the empire total; the annotation is this city.
k08e-karty-b-duza-liczba = Large number
k08e-karty-b-suma-kultury-imperium = empire culture total
k08e-karty-b-stan-miasta-silnik = City state (engine)
k08e-karty-b-suma-kultury = Culture total
k08e-karty-b-przyrost = Growth
k08e-karty-b-granice = Borders
k08e-karty-b-borderradius-pierscieni-wokol = +{ $borderRadius } { $borderRadiusNum ->
    [one] ring
   *[other] rings
  } around the city
k08e-karty-b-skad-bierze-sie-kultura = Where culture comes from
k08e-karty-b-plony-budynki = Yields + buildings
k08e-karty-b-teatr-swiatynia-cuda-patrz = Theatre, Temple, wonders — see the city card.
k08e-karty-b-efekt = Effect
k08e-karty-b-wiecej-kultury-dalsze-granice = More culture → further territory borders on the surroundings map.
k08e-karty-b-prawa-kolumna-kultura-i = Right column → “Culture and Religion”: border progress bar.
k08e-karty-b-mapa-okolicy-fioletowe-piersci = Surroundings map — purple rings = culture range.
k08e-karty-b-budynki-kulturalne-w-lewej = Cultural buildings in the left production column.
k08e-karty-b-porzadek-szczegoly = Order — details
k08e-karty-b-miasto-ma-trzy-warstwy = A city has three layers of stability: Happiness (are people content), Law (does the authority keep control)
k08e-karty-b-i-porzadek-lacznie-jedna = and total Order (one number that decides penalties and revolt risk).
k08e-karty-b-stan-tego-miasta = State of this city
k08e-karty-b-porzadek-lacznie = Total order
k08e-karty-b-szczescie = Happiness
k08e-karty-b-szczescie-szmax-pkt = % ({ $szczescie }/{ $szMax } pts)
k08e-karty-b-prawo = Law
k08e-karty-b-porzadek-prawmax-pkt = % ({ $porzadek }/{ $prawMax } pts)
k08e-karty-b-alert-buntu = Revolt alert
k08e-karty-b-tur-y-na-reakcje = turn(s) to react
k08e-karty-b-rebelia = Rebellion
k08e-karty-b-miasto-pod-kontrola-rebelianto = City under rebel control
k08e-karty-b-co-znaczy-bandname = What does “{ $bandName }” mean?
k08e-karty-b-90-porzadku-bonus-do = ≥90% Order — bonus to labour and trade. The city is fully stable.
k08e-karty-b-70-89-normalna-gra = 70–89% — normal play, no penalties and no bonuses.
k08e-karty-b-50-69-lekkie-napiecie = 50–69% — slight tension: labour drops by ~5%. Time to react before it drops further.
k08e-karty-b-30-49-wyrazne-kary = 30–49% — clear yield penalties, slower growth. An unrest chip is possible.
k08e-karty-b-10-29-migracja-ludnosci = 10–29% — population migration, risk of revolt. Urgent intervention needed.
k08e-karty-b-10-alert-krytyczny-2 = 10% — critical alert, 2 turns of grace → then an AI rebellion (retake with the army).
k08e-karty-b-patrz-tabela-progow-ponizej = See the threshold table below.
k08e-karty-b-skladniki-szczescia = Happiness components (+/−)
k08e-karty-b-skladniki-prawa = Law components (+/−)
k08e-karty-b-zaleznosci-jak-to-sie = Dependencies — how it connects
k08e-karty-b-porpct-waga-sz-szpct = Order % ≈ happiness weight × Happiness % + law weight × Law %
k08e-karty-b-lancuch-przyczynowy = Causal chain
k08e-karty-b-suwak-zamoznosc-tolowercase-wy = Wealth slider ({ $toLowerCase }) → higher wealth share → higher Happiness (low taxes).
k08e-karty-b-budynki-teatr-laznia-swiatynia = Buildings (Theatre, Bath, Temple…) and culture/religion → a permanent plus to Happiness.
k08e-karty-b-zamoznosc-w-poziom-bonus = Wealth W (level) → contentment bonus from the citizens' riches.
k08e-karty-b-garnizon-w-miescie-glownie = Garrison in the city → mainly Law (up to 100% at 5+ units), not Happiness.
k08e-karty-b-dom-starszyzny-dwor-zarzadcy = Elders' House / Steward's Court / Praetorium (region) or Palace (capital), Tribunal, Court → a permanent plus to Law.
k08e-karty-b-duze-miasto-bez-garnizonu = A large city without a garrison → Law penalty.
k08e-karty-b-porpct-spada-kary-na = Order % falls → penalties to labour, money, science, growth; in an extreme fall, a revolt.
k08e-karty-b-sz-i-prawo-sa = Happiness and Law are independent — you can raise one without the other (e.g. army without lowering taxes).
k08e-karty-b-progi-porpct-efekty-gameplay = Order % thresholds (effects in the game)
k08e-karty-b-90-lad = ≥90% Harmony
k08e-karty-b-bonus-praca-1-10 = Bonus labour ×1.10, { $toLowerCase } ×1.10
k08e-karty-b-70-89-spokoj = 70–89% Calm
k08e-karty-b-brak-kar = No penalties
k08e-karty-b-50-69-napiecie = 50–69% Tension
k08e-karty-b-praca-0-95 = Labour ×0.95
k08e-karty-b-30-49-niepokoj = 30–49% Unrest
k08e-karty-b-kary-0-85-plony = Penalties ~×0.85 yields, growth ×0.75
k08e-karty-b-10-29-bunt = 10–29% Revolt
k08e-karty-b-kary-migracja-5 = Penalties + migration ~5%
k08e-karty-b-10-bunt-skrajny = 10% Extreme revolt
k08e-karty-b-kary-max-grace-2 = Max penalties + 2 turns grace → rebellion
k08e-karty-b-szybkie-dzialania-gdy-spada = Quick actions (when Order falls)
k08e-karty-b-podnies-szczescie = Raise Happiness:
k08e-karty-b-przesun-suwak-handlu-na = move the trade slider to
k08e-karty-b-obecnie-procentluksus-im-wyzej = (currently { $procentLuksus }% — the higher, the more wealth from trade instead of treasury/science).
k08e-karty-b-dlugoterminowo-teatr-laznia-wy = Long term: Theatre, Bath, higher W.
k08e-karty-b-podnies-prawo = Raise Law:
k08e-karty-b-stacjonuj-wojsko-w-miescie = station troops in the city (currently { $gCount } units in the garrison)
k08e-karty-b-lub-rozwijaj-administracje-lok = or develop local administration (Elders' House → Steward's Court → Praetorium;
k08e-karty-b-palac-w-stolicy-trybunal = Palace in the capital), Tribunal or Court.
k08e-karty-b-kompromis-wiecej-zamoznosci-mn = Compromise: more wealth = less 💰 and science now, but a calmer city.
k08e-karty-b-wojsko-w-miescie-wyzsze = Army in the city = higher Law, but the cost of army upkeep.
k08e-karty-b-co-robi-silnik-co = What the engine does each turn
k08e-karty-b-liczy-netto-sz-i = Computes net Happiness and Law from the breakdown (buildings, garrison, taxes, war…).
k08e-karty-b-przelicza-na-szpct-i = Converts to Happiness % and Law % (the scale depends on the era).
k08e-karty-b-liczy-porpct-od-tego = Computes Order % — the yield multipliers and revolt risk depend on it.
k08e-karty-b-efekty-zdejmuja-sie-od = Effects are removed immediately once Order % improves (no delay).
k08e-karty-b-porpct = Order %
k08e-karty-b-10-licznik-grace-brak = 10%: grace counter — no reaction → the city may go over to the rebels.

# src/ui/cityPanel/k08e-magazyn.ts
k08e-magazyn-wzrost-ludnosci-szczegoly = Population growth — details
k08e-magazyn-postep-sloty = Progress (slots)
k08e-magazyn-1-obywatela = / 1 citizen
k08e-magazyn-skala-absolutna = Absolute scale
k08e-magazyn-fracpeople-osobnaobywatela-os = ≈ { $fracPeople } / { $osobNaObywatela } ppl
k08e-magazyn-tempo = Rate
k08e-magazyn-gainslots-obywatela-t-gainpeop = +{ $gainSlots } citizens/t (≈ +{ $gainPeople }/t)
k08e-magazyn-ulamek-ponizej-1-zostaje = A fraction below 1 (fractional growth) stays in the buffer and accumulates each turn — only when the city is fed.
k08e-magazyn-brak-wzrostu-przy-glodzie = No growth during starvation — the buffer does not grow until the balance is covered from the central storage.
k08e-magazyn-wyzywienie-i-wzrost = Food supply and growth
k08e-magazyn-ludnosc = Population
k08e-magazyn-osobrazem-osob = ≈ { $osobRazem } { $osobRazemNum ->
    [one] person
   *[other] people
  }
k08e-magazyn-1-obywatel-osobnaobywatela = (1 citizen = { $osobNaObywatela })
k08e-magazyn-produkcja = Production
k08e-magazyn-uprawa-i-hodowla-w = Farming and husbandry in this city (gross)
k08e-magazyn-racje = Rations
k08e-magazyn-koszt-wyzywienia-przy-poziomie = Food cost at level
k08e-magazyn-bilans = Balance
k08e-magazyn-produkcja-racje-bilans-lokalny = Production − rations = local balance · already includes auto-correction to the Granary limit (Food supply { $bilansDisplayLev } instead of the set { $poziomRacji })
k08e-magazyn-produkcja-racje-bilans-lokalny-2 = Production − rations = local balance
k08e-magazyn-wzrost = GROWTH%
k08e-magazyn-laczny-procent-wzrostu-ludnosc = Total population growth percentage this turn
k08e-magazyn-brak-wzrostu-miasto-nie = No growth — the city is not fully fed from the Granary
k08e-magazyn-glod = Starvation
k08e-magazyn-brak-doplaty = no top-up
k08e-magazyn-miasto-na-minusie-bez = City in deficit without cover from central storage — no growth
k08e-magazyn-limit = Limit
k08e-magazyn-max = max
k08e-magazyn-cap-popcapaktualny-z-akwedukte = Cap { $popCapAktualny } with an Aqueduct
k08e-magazyn-bez-akweduktu-max = Without an Aqueduct max
k08e-magazyn-akwedukt = Aqueduct
k08e-magazyn-cap = cap
k08e-magazyn-racje-2 = − rations
k08e-magazyn-bilans-uwzglednia-auto-korekte = The balance includes the Granary auto-correction: computed at Food supply { $bilansDisplayLev } (the set { $poziomRacji } will be lowered at end of turn)
k08e-magazyn-wyzywienie = Food supply
k08e-magazyn-wyzywienie-limit-spichlerza-ma = Food supply — Granary limit: max
k08e-magazyn-wyzywienie-koszt-zywnosci-na = Food supply — food cost per resident and population growth rate
k08e-magazyn-auto-wyzywienie = Auto Food supply
k08e-magazyn-wl-obniza-wyzywienie-na = ON: lowers Food supply LIVE during the turn (when food production drops) and raises it at end of turn (Granary ≥ 0).
k08e-magazyn-wyl-w-trakcie-tury = OFF: during the turn only the manual slider (no live auto lowering/raising) — but at the end of EVERY turn the engine trims the level to a safe one anyway, regardless of this flag (a safety net, not the Auto Food supply feature).
k08e-magazyn-auto-wyl-bez-auto = Auto OFF — no LIVE auto lowering/raising during the turn; the end-of-turn backstop always works.
k08e-magazyn-limit-spichlerza = Granary limit:
k08e-magazyn-poziom-zostanie-obnizony-do = the level will be lowered to the limit at end of turn
k08e-magazyn-suwak-wyzywienie-po-wpieciu = Food supply slider — after wiring the engine.
k08e-magazyn-wzrost-ludnosci = Population GROWTH
k08e-magazyn-lacznie-wzrostprocentui = Total { $wzrostProcentUi }%
k08e-magazyn-brak-glod = (none — starvation)
k08e-magazyn-male-miasto = Small city
k08e-magazyn-spichlerz = Granary
k08e-magazyn-zdrowie = Health
k08e-magazyn-szczescie = Happiness
k08e-magazyn-cywilizacja = Civilization
k08e-magazyn-zaopatrzenie-obywateli = Citizen supply
k08e-magazyn-wyzywienie-i-wzrost-szczegoly = Food supply and growth — details
k08e-magazyn-lokalnie-produkcja-zywnosci-mi = Locally: food production minus ration cost = the city balance. A surplus goes to the central storage, a shortage is covered from it.
k08e-magazyn-ludnosc-miasta = City population
k08e-magazyn-obywatele-sloty = Citizens (slots)
k08e-magazyn-ludnosc-absolutna = Absolute population
k08e-magazyn-skala-epoki = Era scale
k08e-magazyn-1-obywatel = 1 citizen =
k08e-magazyn-bilans-lokalny-to-miasto = Local balance (this city)
k08e-magazyn-produkcja-brutto = Gross production
k08e-magazyn-koszt-wyzywienia = Ration cost
k08e-magazyn-racje-t-wyzywienie-bilansdispl = −{ $racje } 🍞/t (Food supply { $bilansDisplayLev })
k08e-magazyn-ustawione-wyzywienie-poziomrac = the set Food supply { $poziomRacji } exceeds the Granary limit — Balance computed at { $bilansDisplayLev }, the level will be lowered at end of turn
k08e-magazyn-wzrost-skladniki = GROWTH% — components
k08e-magazyn-lacznie = Total
k08e-magazyn-glod-2 = (starvation)
k08e-magazyn-postep-do-1-obywatela = Progress to +1 citizen
k08e-magazyn-kolejny-obywatel = Next citizen
k08e-magazyn-limit-ludnosci = population limit
k08e-magazyn-brak-glod-2 = none — starvation
k08e-magazyn-w-tej-turze = this turn
k08e-magazyn-za = in ≈
k08e-magazyn-bilans-produkcja-brutto-ludnos = balance = gross production − (population × ration cost)
k08e-magazyn-wzrost-ludnosc-wzrost-100 = growth = population × GROWTH% / 100 — a fraction
k08e-magazyn-1-zostaje-w-buforze = 1 stays in the buffer for the next turn
k08e-magazyn-budynki-wplywajace-na-wzrost = Buildings affecting growth
k08e-magazyn-spichlerz-wzrost-limit-ludnosc = +{ $spichlerz }% GROWTH · population limit { $popCapSpichlerz } without an Aqueduct · lower ration cost (Pottery −25%, full II −50%)
k08e-magazyn-limit-ludnosci-popcapzakwedukt = Population limit { $popCapZAkwedukte } (without it max { $popCapBezAkweduk })
k08e-magazyn-magazyn-centralny-ostatnia-tur = Central storage (last turn)
k08e-magazyn-uprawa-i-hodowla = Farming and husbandry
k08e-magazyn-wyzywienie-ludnosci = Feeding the population
k08e-magazyn-pomoc-miastom = Aid to cities
k08e-magazyn-wojsko = Army
k08e-magazyn-w-magazynie = In storage
k08e-magazyn-gdzie-zarzadzac = Where to manage
k08e-magazyn-suwak-wyzywienie-0-6 = Food supply slider (0–6) — food cost and growth rate of this city.
k08e-magazyn-magazyn-centralny-panel-imperi = Central storage — empire panel (capital Granary).
k08e-magazyn-pola-w-okolicy-podnosza = 🌾 tiles in the surroundings — raise gross production.

# src/ui/cityPanel/k08e-topbar.ts
k08e-topbar-stolica = Capital
k08e-topbar-obecna-stolica-name-jest = The current capital ({ $name }) is besieged — cannot move it
k08e-topbar-ustaw-jako-stolice = Set as capital
k08e-topbar-przenies-stolice-do-tego = Move the capital to this city (free)
k08e-topbar-poprzednie-miasto = Previous city (←)
k08e-topbar-poprzednie-miasto-2 = Previous city
k08e-topbar-nastepne-miasto = Next city (→)
k08e-topbar-nastepne-miasto-2 = Next city

# src/ui/cityPanel/k09a-rerender.ts
k09a-rerender-nowa-nazwa-miasta = New city name:
k09a-rerender-zarzadca-automatyczny-wlaczony = Automatic steward — ON
k09a-rerender-zarzadca-automatyczny-wylaczon = Automatic steward — off
k09a-rerender-zarzadca-automatyczny = Automatic steward —
k09a-rerender-podzial-daninalbl-i-zamoznosc = { $daninaLbl } split and wealth — Treasury / Science / Wealth sliders

# src/ui/cityPanel/k09a-tabs.ts
k09a-tabs-podzial-pracy-niedostepny-brak = Labour split unavailable (the engine does not support this yet).
k09a-tabs-brak-danych-spoleczenstwa = No society data
k09a-tabs-brak-danych-zdrowia = No health data
k08b-owned-cegielnia = Brickworks
k08b-owned-targowisko = Market
k08b-owned-swiatynia = Temple
