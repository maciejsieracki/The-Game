# UI texts moved to Fluent by the i18n codemod (R-CLAUDE-I18N-TEKSTY-UI-B-20261222); English draft.

# src/ui/cityPanel/k01a-fundament.ts
k01a-fundament-brak-pracy = no Labour
k01a-fundament-ture = turn
k01a-fundament-plony = Yields
k01a-fundament-produkcja = Production
k01a-fundament-miasto = City
k01a-fundament-okolica = Surroundings
k01a-fundament-zyw = Food
k01a-fundament-prod = Production
k01a-fundament-podat = Taxes
k01a-fundament-zrown = Balan.
k01a-fundament-wzrost = Growth
k01a-fundament-wojsko = Army
k01a-fundament-kultura = Culture
k01a-fundament-prawo = Law
k01a-fundament-wzrost-zywnosc-i-zdrowie = Growth — food and health
k01a-fundament-wojsko-koszary-obrona = Army — barracks, defence
k01a-fundament-kultura-pomniki-i-kultura = Culture — monuments and culture
k01a-fundament-prawo-administracja-i-porzadek = Law — administration and order
k01a-fundament-produkcja-praca-i-warsztaty = Production — Labour and workshops
k01a-fundament-zrownowazony-rozwoj = Balanced development
k01a-fundament-podglad = preview
k01a-fundament-wymagane-badania = Required research
k01a-fundament-wymagane-surowce = Required resources
k01a-fundament-wymagane-warunki = Required conditions
k01a-fundament-epoka = Era

# src/ui/cityPanel/k01b-f.ts
k01b-f-budynki = Buildings
k01b-f-zyw = Food
k01b-f-praca = Labour
k01b-f-pieniadz = Money
k01b-f-nauka = Science
k01b-f-kult = Cult.
k01b-f-utrzymanie-lacznie = Total upkeep:
k01b-f-ture = /turn

# src/ui/cityPanel/k01b-r.ts
k01b-r-epoka-ownerera = (era { $ownerEra })
k01b-r-miesz-ture-multtxt-growtxt = /res./turn{ $multTxt } · { $growTxt }%
k01b-r-wzrost-ludnosci = Population growth:
k01b-r-1-obywatela = / 1 citizen
k01b-r-limit-ludnosci-brak-kolejnego = Population limit — no further citizen.
k01b-r-brak-wzrostu-miasto-nie = No growth — the city is not fully fed from the Granary.
k01b-r-wzrost-0-brak-kolejnego = GROWTH% = 0 — no further citizen.
k01b-r-kolejny-obywatel-w-tej = Another citizen this turn (buffer ≥ 1).
k01b-r-kolejny-obywatel-za = Next citizen in
k01b-r-bonus-1-10 = Bonus ×1.10
k01b-r-brak-kar = No penalties
k01b-r-praca-0-95 = Labour ×0.95
k01b-r-kary-plony-wzrost = Yield/growth penalties
k01b-r-migracja-bunt = Migration, revolt
k01b-r-grace-rebelia = Grace → rebellion
k01b-r-pkt-ture = pts/turn
k01b-r-poziom-level-baza-baza = (level { $level }: base { $baza } + growth { $przyrost } × { $level2 })
k01b-r-ture = /turn
k01b-r-pancerz = Armour
k01b-r-parametry = Parameters
k01b-r-defenseproc-obrona = +{ $defenseProc }% Defence
# TEMPORARY (R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231, round 6): "Output:" is a proposal awaiting the owner's decision (B2).
# Not verified in a browser: the converter block that renders it is absent from the test fixture (see 30-operator-r6.md, B1b).
k01b-r-prod = Output:

# src/ui/cityPanel/k01b-t.ts
k01b-t-praca = Labour
k01b-t-pieniadz = Money
k01b-t-zywnosc = Food
k01b-t-nauka = Science
k01b-t-kultura = Culture
k01b-t-zadowolenie = Happiness
k01b-t-obrona = Defence

# src/ui/cityPanel/k02-breakdown.ts
kbn-stan = State
kbn-na-plus = Plus
kbn-na-minus = Minus

# src/ui/cityPanel/k02-units.ts
kus-dostep-aktywny-ulepszenie-bram = access active (improvement / gate met)
kus-zloze-w-zasiegu-potencjal = deposit in range (potential — build an improvement)
kus-indywidualne = Individual
kus-wl-to-miasto-ma = ON: this city has its own setting — it ignores global changes from the civilisation panel (world map).
kus-wyl-to-miasto-dziedziczy = OFF: this city inherits the empire's global setting (civilisation panel on the world map, e.g. "Greeks").
kus-brak-surowcow-wymaganych-przez = No resources required by citizens in this era.
kus-bilans-plonow = Yield balance
kus-brak-danych-gry = No game data
kus-kup = Buy
kus-podglad-karty-technologii = Technology card preview
kus-podglad-karty = Card preview:

# src/ui/cityPanel/k03-cards.ts
kcs-mln = m
kcs-tys = k
kcs-wzrost-ludnosci-szczegoly = Population growth — details
kcs-postep-sloty = Progress (slots)
kcs-1-obywatela = / 1 citizen
kcs-skala-absolutna = Absolute scale
kcs-fracpeople-osobnaobywatela-os = ≈ { $fracPeople } / { $osobNaObywatela } ppl
kcs-tempo = Rate
kcs-gainslots-obywatela-t-gainpeop = +{ $gainSlots } citizens/t (≈ +{ $gainPeople }/t)
kcs-ulamek-ponizej-1-zostaje = A fraction below 1 (fractional growth) stays in the buffer and accumulates each turn — only when the city is fed.
kcs-brak-wzrostu-przy-glodzie = No growth during starvation — the buffer does not grow until the balance is covered from the central storage.
kcs-zdrowie-szczegoly = Health — details
kcs-suma-bonusow-i-kar = Sum of health bonuses and penalties — buildings, surroundings, diseases. It affects population growth and happiness.
kcs-podsumowanie = Summary
kcs-plusy = Pluses
kcs-minusy = Minuses
kcs-razem = Total
kcs-skladniki = Components
kcs-brak-modyfikatorow-zdrowotnych = No health modifiers in this city.
kcs-wplyw-na-rozgrywke = Effect on gameplay
kcs-zdrowie-dodaje-do-wzrost = Health adds to GROWTH%: ⌊Health ÷ 10⌋ × 1 p.p.
kcs-wyzsze-zdrowie-szybszy-wzrost = Higher health = faster population growth; negative = slower.
kcs-czesc-skladnikow-pochodzi-z = Some components come from buildings, surrounding terrain and the state of war/disease.
kcs-surowce-szczegoly = Resources — details
kcs-surowce-w-zasiegu-tego = Resources within range of THIS city — a local map preview (not a condition for building in another city). A building's resource cost = the storage of the whole civilisation.
kcs-potencjal-szare-zloze-widoczne = Potential (grey) = a deposit visible within this city's range — not usable yet. Storage resources (Wood, Clay, Ore…) require stock in the state storage; the construction cost also comes from there.
kcs-lista = List
kcs-dostep-aktywny = Access active
kcs-potencjal-zloze = Potential (deposit)
kcs-mechanika = Mechanics
kcs-lista-pokazuje-surowce-widoczn = The list shows resources visible from this city — map information.
kcs-budowa-wymagajaca-surowcow-lic = Construction requiring counted resources: stock in the state storage is enough (any city).
kcs-zloze-w-zasiegu-tego = A deposit within this city's range — map preview; not a condition for building in another city.
kcs-koszt-surowcowy-budynku-koszt = A building's resource cost: from state storage only (sum over all cities).
kcs-wyjatki-lokalne-port-wybrzeze = Local exceptions: Port (coast/river at this city), building prerequisites in this city.
kcs-zamoznosc-szczegoly = Wealth — details
kcs-poziom-w = Level W
kcs-w-poziom-maksimum-w = W{ $poziom } — maximum in the { $epoch } era (limit W{ $cap })
kcs-w-poziom-limit-w = W{ $poziom } (limit W{ $cap } in the { $epoch } era)
kcs-pula = Pool
kcs-pelna-brak-kolejnego-poziomu = Full — no further level in this era
kcs-prog-do-w = / { $prog } 💰 to W
kcs-mnoznik-skarbca = Treasury multiplier
kcs-w1-bez-bonusu = (W1 = no bonus)
kcs-szczescie = Happiness
kcs-co-10-poziomow-w = (every 10 levels of W +1)
kcs-osiagnieto-najwyzsza-zamoznosc = Reached the highest wealth W{ $poziom } in the { $epoch } era.
kcs-brak-wplywu-do-puli = No inflow to the pool — move the “Wealth” slider in the { $daninaLblGen } split to grow towards W{ $nextW }.
kcs-postep-do-w-nextw = Progress to W{ $nextW }: ≈ +{ $zamIn } 💰/turn goes into the pool from the “Wealth” share in { $daninaLblGen }.
kcs-nadwyzka-puli-zostaje-po = The pool surplus remains after advancing.
kcs-cel-w-nextw-potrzeba = Target: W{ $nextW } — need { $prog } 💰 in the pool.
kcs-szczescie-z-zamoznosci = Happiness from wealth
kcs-w-poziom-max = W{ $poziom } — MAX
kcs-kolejny-w-nextw-za = Next W{ $nextW } in about { $etaW } { $etaW2 }.
kcs-rekruci-pobor-wojskowy = Recruits (military levy)
kcs-pula-rekrutow-tego-miasta = This city's recruit pool (a component of the empire total). Recruiting a unit uses recruits
kcs-z-puli-calej-cywilizacji = from the pool of the whole civilisation — the city's population does not drop.
kcs-zwiadowca-0-kosztu-manpower = Scout — 0 Manpower cost. The pool grows each turn (regen), unless the city is besieged.
kcs-stan-puli = Pool state
kcs-biezaca-pula = Current pool
kcs-maksimum = Maximum
kcs-odnowa = Replenishment
kcs-koszt-1-jednostki = Cost of 1 unit
kcs-werb-przy-pelnej-puli = Recruitable with a full pool
kcs-ludnosc-abs = Abs. population
kcs-obywatele = Citizens
kcs-epoka = era
kcs-skad-bierze-sie-pula = Where the pool comes from
kcs-max-10-ludnosci-absolutnej = Max ≈ 10% of the city's absolute population (era table).
kcs-regen-max-parametr-balansu = Regen = % of max (balance parameter, see "Replenishment" above) × the regeneration modifier from the civilisation matrix.
kcs-oblezenie-blokuje-odnowe-do = A siege blocks replenishment until the siege is lifted.
kcs-podzial-daninalblgen-szczegoly = { $daninaLblGen } split — details
kcs-z-pol-okolicy-to = from surrounding hexes is a separate 💰 stream. First we subtract the loss (corruption), then the sliders split the rest between treasury, science and { $toLowerCase }. The sliders sum to 100%, steps of 10%.
kcs-korupcja = Corruption:
kcs-dzis-to-staly-procent = today it is a fixed percentage
kcs-brutto = of gross.
kcs-w-przyszlej-aktualizacji-ma = In a future update it is to depend also on the city's distance from the capital and the number of cities in the empire.
kcs-mennica-nieaktywna-brak-zlota = Mint inactive: no Gold in the state storage (Gold mine, trade route or stock).
kcs-uzupelnij-magazyn-zlotem-zeby = Refill the storage with Gold so that the multiplier works again — the building is not demolished, it just waits.
kcs-korupcja-2 = Corruption
kcs-brutto-szac = gross (est.)
kcs-strata-korupcji = Corruption loss
kcs-korupcja-handel-korupcja-brutt = −{ $korupcja } ({ $HANDEL_KORUPCJA_ }% of gross)
kcs-netto = net
kcs-netto-split-suwakow = ~{ $netto } → slider split
kcs-planowane-zmiany = Planned changes
kcs-dystans-wspolczynnikdyst-miast = distance×{ $wspolczynnikDyst } + cities×{ $wspolczynnikMias }, cap { $cap }%
kcs-premia-za-trasy-handlowe = Trade route bonus
kcs-premiatrashandlo-handlu-aktywn = +{ $premiaTrasHandlo } { $premiaTrasHandloNum ->
    [one] Trade
   *[other] Trade
  } ({ $aktywneTrasyCoun } with a building) — already in gross above
kcs-brak-tras-z-budynkiem = no routes with a trade building
kcs-aktualny-podzial = Current split
kcs-skarb = Treas.
kcs-nauka = Science
kcs-zam-pula = ~+{ $zam } → pool
kcs-pula-2 = pool
kcs-uwaga = Note
kcs-pieniadz-i-nauka-zawieraja = {"*"} Money and Science also include buildings (chips = only the share of net { $daninaLblGen })
kcs-handelbrutto-daninalblgen-pol = Gross trade = Σ { $daninaLblGen } of hexes
kcs-premia-tras-handlowych-z = + trade route bonus (with a building)
kcs-targowisko-premia-procentowa-z = Market: a percentage bonus increases route income; this income goes to the treasury separately, outside the city tax.
kcs-stratakorupcji-handelbrutto-ha = Corruption loss = gross trade × { $HANDEL_KORUPCJA_ }% (today: fixed %)
kcs-handelnetto-handelbrutto-strat = Net trade = gross trade − corruption loss
kcs-waluta-mennica-mennicamnoznikt = × Currency+Mint ({ $mennicaMnoznikTx })
kcs-1-mennica-spi-brak = × ×1 (Mint dormant — no Gold in storage)
kcs-1-brak-waluty-lub = × ×1 (no Currency or Mint)
kcs-nauka-floor-handelnetto-nauka = Science = ⌊net trade × %Science⌋ + buildings ← already includes the Currency+Mint multiplier above
kcs-skarb-z-handlu-floor = Treasury from trade = ⌊net trade × %Treasury⌋ ← already includes the Currency+Mint multiplier above
kcs-floor-handelnetto-handel-zamoz = = ⌊net trade × %{ $HANDEL_ZAMOZNOSC }⌋ → wealth pool ← also already includes the multiplier
kcs-algorytm-podzialu-daninalblgen = { $daninaLblGen } split algorithm (city yield per turn)
kcs-zbierz-daninalblacc-ze-wszystk = Collect { $daninaLblAcc } from all worked hexes + the city centre.
kcs-targowisko-zwieksza-dochod-ze = A Market increases route income; that revenue goes entirely to the treasury outside the city tax.
kcs-bez-targowiska-szlaki-nie = Without a Market — routes get no Market bonus.
kcs-trasy-handlowe-z-budynkiem = Trade routes with a building: +{ $premiaTrasHandlo } to gross trade ({ $aktywneTrasyCoun } { $aktywneTrasyCounNum ->
    [one] active
   *[other] active
  } — details of routes and partners in the Trade panel, resource bar token).
kcs-bez-aktywnych-tras-handlowych = No active trade routes with a building — no bonus to gross trade.
kcs-odejmij-korupcje-dzis-staly = Subtract corruption (today: a fixed { $HANDEL_KORUPCJA_ }% of gross; eventually: distance, cities, limit) → net trade.
kcs-jesli-bramka-mennica-waluta = If the Mint + Currency + access to Gold gate is active, after corruption the multiplier { $mennicaMnoznikTx } increases the local city tax before the slider split; trade routes are settled separately and are not subject to this multiplier.
kcs-podziel-handelnetto-suwakami-s = Split net trade with the sliders: Treasury / Science / { $HANDEL_ZAMOZNOSC } (total 100%).
kcs-mennica-waluta-mnoza-lokalny = Mint + Currency multiply the local { $daninaLbl } tax { $mennicaMnoznikTx } before the slider split; route income remains separate.
kcs-mennica-zbudowana-i-waluta = Mint built and Currency discovered, but the multiplier is DORMANT: no Gold in the state storage — it returns by itself once the stock is refilled.
kcs-mennica-zbudowana-ale-bez = Mint built, but without Currency it multiplies nothing yet (gate: building + technology, both required).
kcs-bez-mennicy-daninalbl-netto = Without a Mint — net { $daninaLbl } without a multiplier, regardless of whether Currency is discovered.
kcs-biblioteka-dodaje-bonusu-do = A Library adds a % bonus to Science (together with Science from { $daninaLblGen }).
kcs-nauka-wylacznie-udzial-z = Science = only the share of { $daninaLblGen } + buildings.
kcs-nie-trafia-do-skarbca = does not go to the treasury — it goes into the city's wealth pool.
kcs-wealth-mnozy-pieniadz-z = Wealth multiplies money from the local tax after the split. Route income goes to the treasury separately and bypasses Wealth.
kcs-suwak-ui-adjusthandelsplit = Trade split slider
kcs-zmieniasz-jeden-suwak-pozostal = You change one slider — the other two adjust proportionally.
kcs-kroki-co-10-handel = Steps of 10%. The total is always 100%.
kcs-przesuniecie-na-handel-zamozno = Moving to { $HANDEL_ZAMOZNOSC } = less 💰 now, higher W later (×Treasury grows with W).
kcs-przesuniecie-na-skarb-wiecej = Moving to Treasury = more 💰 now, slower W or a drop in W when the { $HANDEL_ZAMOZNOSC } share is too low.
kcs-kontekst-kolumny = Column context
kcs-zamoznosc-racje-wzrost-i = , wealth, rations/growth and order — settings in this column affect every turn.
kcs-podzial-daninalblgen-jest-per = The { $daninaLblGen } split is per city; food rations — per city (bars 1/2/3).

# src/ui/cityPanel/k04-stock.ts
ksk-masz-have = (you have { $have })

# src/ui/cityPanel/k04b-queue.ts
k04b-queue-kup = Buy
k04b-queue-wymaga-wpiecia-onpurchasebuild = Purchase requires engine support (in preparation)
k04b-queue-najpierw-spelnij-wymagania-bud = Meet the construction requirements first
k04b-queue-za-malo-zlota-skarb = Not enough gold ({ $skarb }/{ $goldKoszt })
k04b-queue-kup-natychmiast-za-goldkoszt = Buy now for { $goldKoszt } { $goldKosztNum ->
    [one] gold
   *[other] gold
  } (×2 Labour cost)
k04b-queue-dodaj-do-kolejki-koszt = Add to queue · { $koszt } { $kosztNum ->
    [one] labour
   *[other] labour
  }
k04b-queue-brakuje-w-magazynie = Missing from storage:
k04b-queue-nie-spelniono-wymagan-budowy = Construction requirements not met — hover for details

# src/ui/cityPanel/k04b-stock.ts
k04b-stock-epoka = Era:
k04b-stock-pula-panstwa = state pool

# src/ui/cityPanel/k04b-surowce.ts
k04b-surowce-surowce-w-zasiegu = Resources in range
k04b-surowce-i-szczegoly = and details
k04b-surowce-pokaz-szczegoly-surowcow = Show resource details
k04b-surowce-brak-surowcow-w-zasiegu = (no resources within city range)
k04b-surowce-dostep-aktywny = Access active
k04b-surowce-potencjal-zloze-zbuduj-ulepsze = Potential (deposit — build an improvement)
k04b-surowce-podglad-czeka-hak-getresourcea = PREVIEW — waiting for engine support

# src/ui/cityPanel/k04c-kultura.ts
k04c-kultura-kultura-i-religia-szczegoly = Culture and Religion — details
k04c-kultura-kultura-poszerza-granice-teryt = Culture widens the city's territory borders and unlocks policies (in future versions).
k04c-kultura-religia-to-soft-power = Religion is soft power: it affects happiness, spreads to neighbouring cities and gives a civilisation its identity.
k04c-kultura-kultura-po-co = Culture — what for
k04c-kultura-cel-kultury = Purpose of culture
k04c-kultura-kultura-to-miekkie-rozszerzani = Culture is a “soft” expansion of influence — without an army you gain more hexes to work (👤 on the surroundings map).
k04c-kultura-im-wiecej-kultury-zgromadzisz = The more culture you accumulate, the further the city borders reach (+rings around the centre).
k04c-kultura-kultura-dominujaca-wlasna-vs = Dominant culture (own vs foreign) also affects happiness — conquering a foreign culture may lower order.
k04c-kultura-zrodla-budynki-teatr-muzeum = Sources: buildings (Theatre, Museum…), wonders, special civilisation bonuses, hex yields.
k04c-kultura-kultura-stan-miasta = Culture — city state
k04c-kultura-okreg-kulturowy-wlasciciela = Owner's cultural circle
k04c-kultura-sklad-kultury-w-miescie = Culture composition in the city
k04c-kultura-konwersja-w-toku = conversion in progress
k04c-kultura-miasto-ma-mieszanke-kultur = The city has a mix of cultures — the owner's culture share grows each turn (cultural buildings speed it up).
k04c-kultura-udzial-kultury-wlasciciela = Owner's culture share
k04c-kultura-suma-kultury = Culture total
k04c-kultura-przyrost = Growth
k04c-kultura-zasieg-granic = Border range
k04c-kultura-borderradius-pierscieni = +{ $borderRadius } { $borderRadiusNum ->
    [one] ring
   *[other] rings
  }
k04c-kultura-nastepny-prog = Next threshold
k04c-kultura-pkt-kultury = culture pts
k04c-kultura-maksymalny-zasieg = Maximum range
k04c-kultura-zrodla-kultury = Culture sources
k04c-kultura-kultura-stan-szacunek = Culture — state (estimate)
k04c-kultura-przyrost-z-plonow = Growth from yields
k04c-kultura-religia-po-co-w = Religion — what it is for
k04c-kultura-religia-nie-jest-dekoracja = Religion is not “decoration” — it is
k04c-kultura-trzeci-filar-stabilnosci = the third pillar of stability
k04c-kultura-obok-podatkow-zamoznosc-i = next to taxes (wealth) and the army (law).
k04c-kultura-daje-powod-by-db = It gives a reason to care about the empire's unity, invest in temples and think of conquest as
k04c-kultura-konwersji = conversion
k04c-kultura-nie-tylko-o-zdobyciu = , not only as capturing a hex.
k04c-kultura-sens-mechaniki-religii = What the religion mechanic means
k04c-kultura-kazda-cywilizacja-ma-religie = Every civilisation has a state religion (e.g. Polytheism, Animism) — it is identity, not a player's choice every turn.
k04c-kultura-miasta-maja-sklad-wyznawcow = Cities have a composition of followers; when one faith
k04c-kultura-50-ludnosci-religia-dominujaca = 50% of the population → dominant religion.
k04c-kultura-szczescie-z-religii-jest = Happiness from religion is
k04c-kultura-proporcjonalne-do-udzialu-twoj = proportional to the share of your faith
k04c-kultura-100-wlasnej-x-100 = : 100% own = +x, 100% foreign = −x, 50/50 = exactly 0.
k04c-kultura-x-rosnie-z-epoka = x grows with the era (10 / 16 / 23) — the further you go, the more religious unity weighs.
k04c-kultura-brak-wyznawcow-w-miescie = No followers in the city → 0 (neither bonus nor penalty — there is neither own nor foreign faith there).
k04c-kultura-religia = Religion
k04c-kultura-szerzy-sie = spreads
k04c-kultura-na-sasiednie-miasta-co = to neighbouring cities every turn — like cultural pressure; a Temple speeds it up.
k04c-kultura-po-podboju-miasto = After conquest a city
k04c-kultura-konwertuje = converts
k04c-kultura-stopniowo-ku-religii-wlascicie = gradually (%) towards the owner's religion — a Temple speeds it up.
k04c-kultura-strategia-misjonerskie-imperiu = Strategy: a missionary empire vs a tolerant one (accept foreign cities, but pay a happiness penalty).
k04c-kultura-religia-laczy-sie-z = Religion is tied to Order: its effect goes into Happiness % → Order % → economic penalties/bonuses.
k04c-kultura-religia-parametry-normal = Religion — parameters (normal)
k04c-kultura-prog-dominacji = Dominance threshold
k04c-kultura-wyznawcow-opis-skladu-szczesci = % of followers (description of composition; Happiness is computed from the share)
k04c-kultura-skala-sz-tej-epoki = Happiness scale of this era
k04c-kultura-xrel-pkt-100-wlasnej = ±{ $xRel } pts — 100% own +{ $xRel2 }, 100% foreign −
k04c-kultura-100-wlasnej-wiary = 100% own faith
k04c-kultura-xrel-sz = +{ $xRel } Hap.
k04c-kultura-dokladnie-0-sz = exactly 0 Hap.
k04c-kultura-100-obcej-wiary = 100% foreign faith
k04c-kultura-xrel-sz-2 = −{ $xRel } Hap.
k04c-kultura-szerzenie-bazowe = Base spread
k04c-kultura-sasiednie-miasto = neighbouring city
k04c-kultura-bonus-swiatyni-szerzenie = Temple bonus (spread)
k04c-kultura-zasieg-szerzenia = Spread range
k04c-kultura-heksy = hexes
k04c-kultura-konwersja-po-podboju = Conversion after conquest
k04c-kultura-konwersjaswiatyn-ze-swiatynia = % (+{ $konwersjaSwiatyn }% with a Temple)
k04c-kultura-religia-stan-miasta = Religion — city state
k04c-kultura-religia-panstwa = State religion
k04c-kultura-sklad-wyznawcow = Composition of followers
k04c-kultura-obca-wiara = foreign faith
k04c-kultura-po-podboju-obca-wiara = After conquest the foreign faith gradually gives way to the state religion (a Temple speeds up conversion).
k04c-kultura-dominujaca = Dominant
k04c-kultura-udzial-wyznawcow = Share of followers
k04c-kultura-wplyw-na-szczescie = Effect on Happiness
k04c-kultura-pkt = pts
k04c-kultura-szerzenie = Spread
k04c-kultura-wiernych = followers
k04c-kultura-skladniki-religii = Religion components
k04c-kultura-religia-stan = Religion — state
k04c-kultura-brak-danych-silnika-hak = No engine data — values from the parameters above.
k04c-kultura-polityki-plan = Policies (planned)
k04c-kultura-odblokowanie-polityk-spoleczny = Unlocking social policies at culture thresholds — a planned feature; today culture mainly widens borders and affects happiness.

# src/ui/cityPanel/k04c-porzadek.ts
k04c-porzadek-90-porzadku-bonus-do = ≥90% Order — bonus to labour and trade. The city is fully stable.
k04c-porzadek-70-89-normalna-gra = 70–89% — normal play, no penalties and no bonuses.
k04c-porzadek-50-69-lekkie-napiecie = 50–69% — slight tension: labour drops by ~5%. Time to react before it drops further.
k04c-porzadek-30-49-wyrazne-kary = 30–49% — clear yield penalties, slower growth. An unrest chip is possible.
k04c-porzadek-10-29-migracja-ludnosci = 10–29% — population migration, risk of revolt. Urgent intervention needed.
k04c-porzadek-porzadek-szczegoly = Order — details
k04c-porzadek-miasto-ma-trzy-warstwy = A city has three layers of stability: Happiness (are people content), Law (does the authority keep control)
k04c-porzadek-i-porzadek-lacznie-jedna = and total Order (one number that decides penalties and revolt risk).
k04c-porzadek-stan-tego-miasta = State of this city
k04c-porzadek-porzadek-lacznie = Total order
k04c-porzadek-szczescie = Happiness
k04c-porzadek-szczescie-szmax-pkt = % ({ $szczescie }/{ $szMax } pts)
k04c-porzadek-prawo = Law
k04c-porzadek-prawpkt-prawmax-pkt = % ({ $prawPkt }/{ $prawMax } pts)
k04c-porzadek-alert-buntu = Revolt alert
k04c-porzadek-tur-y-na-reakcje = turn(s) to react
k04c-porzadek-rebelia = Rebellion
k04c-porzadek-miasto-pod-kontrola-rebelianto = City under rebel control
k04c-porzadek-co-znaczy-bandname = What does “{ $bandName }” mean?
k04c-porzadek-patrz-tabela-progow-ponizej = See the threshold table below.
k04c-porzadek-skladniki-szczescia = Happiness components (+/−)
k04c-porzadek-skladniki-prawa = Law components (+/−)
k04c-porzadek-zaleznosci-jak-to-sie = Dependencies — how it connects
k04c-porzadek-porpct-waga-sz-szpct = Order % ≈ happiness weight × Happiness % + law weight × Law %
k04c-porzadek-lancuch-przyczynowy = Causal chain
k04c-porzadek-suwak-zamoznosc-tolowercase-wy = Wealth slider ({ $toLowerCase }) → higher wealth share → higher Happiness (low taxes).
k04c-porzadek-budynki-teatr-laznia-swiatynia = Buildings (Theatre, Bath, Temple…) and culture/religion → a permanent plus to Happiness.
k04c-porzadek-zamoznosc-w-poziom-bonus = Wealth W (level) → Happiness bonus from the citizens' riches.
k04c-porzadek-garnizon-w-miescie-glownie = Garrison in the city → mainly Law (up to 100% at 5+ units), not Happiness.
k04c-porzadek-dom-starszyzny-dwor-zarzadcy = Elders' House / Steward's Court / Praetorium (region) or Palace (capital), Tribunal, Court → a permanent plus to Law.
k04c-porzadek-duze-miasto-bez-garnizonu = A large city without a garrison → Law penalty.
k04c-porzadek-porpct-spada-kary-na = Order % falls → penalties to labour, money, science, growth; in an extreme fall, a revolt.
k04c-porzadek-sz-i-prawo-sa = Happiness and Law are independent — you can raise one without the other (e.g. army without lowering taxes).
k04c-porzadek-progi-porpct-efekty-gameplay = Order % thresholds (effects in the game)
k04c-porzadek-90-lad = ≥90% Harmony
k04c-porzadek-bonus-praca-1-10 = Bonus labour ×1.10, { $toLowerCase } ×1.10
k04c-porzadek-70-89-spokoj = 70–89% Calm
k04c-porzadek-brak-kar = No penalties
k04c-porzadek-50-69-napiecie = 50–69% Tension
k04c-porzadek-praca-0-95 = Labour ×0.95
k04c-porzadek-30-49-niepokoj = 30–49% Unrest
k04c-porzadek-kary-0-85-plony = Penalties ~×0.85 yields, growth ×0.75
k04c-porzadek-10-29-bunt = 10–29% Revolt
k04c-porzadek-kary-migracja-5 = Penalties + migration ~5%
k04c-porzadek-10-bunt-skrajny = 10% Extreme revolt
k04c-porzadek-kary-max-grace-2 = Max penalties + 2 turns grace → rebellion
k04c-porzadek-szybkie-dzialania-gdy-spada = Quick actions (when Order falls)
k04c-porzadek-podnies-szczescie = Raise Happiness:
k04c-porzadek-przesun-suwak-handlu-na = move the trade slider to
k04c-porzadek-obecnie-procentluksus-im-wyzej = (currently { $procentLuksus }% — the higher, the more wealth from trade instead of treasury/science).
k04c-porzadek-dlugoterminowo-teatr-laznia-wy = Long term: Theatre, Bath, higher W.
k04c-porzadek-podnies-prawo = Raise Law:
k04c-porzadek-stacjonuj-wojsko-w-miescie = station troops in the city (currently { $gCount } units in the garrison)
k04c-porzadek-lub-rozwijaj-administracje-lok = or develop local administration (Elders' House → Steward's Court → Praetorium; Palace in the capital), Tribunal or Court.
k04c-porzadek-kompromis-wiecej-zamoznosci-mn = Compromise: more wealth = less 💰 and science now, but a calmer city.
k04c-porzadek-wojsko-w-miescie-wyzsze = Army in the city = higher Law, but the cost of army upkeep.
k04c-porzadek-co-robi-silnik-co = What the engine does each turn
k04c-porzadek-liczy-netto-sz-i = Computes net Happiness and Law from the breakdown (buildings, garrison, taxes, war…).
k04c-porzadek-przelicza-na-szpct-i = Converts to Happiness % and Law % (the scale depends on the era).
k04c-porzadek-liczy-porpct-od-tego = Computes Order % — the yield multipliers and revolt risk depend on it.
k04c-porzadek-efekty-zdejmuja-sie-od = Effects are removed immediately once Order % improves (no delay).
k04c-porzadek-porpct = Order %
k04c-porzadek-10-licznik-grace-brak = 10%: grace counter — no reaction → the city may go over to the rebels.

# src/ui/cityPanel/k04c-wyzywienie.ts
k04c-wyzywienie-wyzywienie-i-wzrost-szczegoly = Food supply and growth — details
k04c-wyzywienie-lokalnie-produkcja-zywnosci-mi = Locally: food production minus ration cost = the city balance. A surplus goes to the central storage, a shortage is covered from it.
k04c-wyzywienie-ludnosc-miasta = City population
k04c-wyzywienie-obywatele-sloty = Citizens (slots)
k04c-wyzywienie-ludnosc-absolutna = Absolute population
k04c-wyzywienie-ludnoscabsolutna-osob = ≈ { $ludnoscAbsolutna } { $ludnoscAbsolutnaNum ->
    [one] person
   *[other] people
  }
k04c-wyzywienie-skala-epoki = Era scale
k04c-wyzywienie-1-obywatel = 1 citizen =
k04c-wyzywienie-bilans-lokalny-to-miasto = Local balance (this city)
k04c-wyzywienie-produkcja-brutto = Gross production
k04c-wyzywienie-koszt-wyzywienia = Ration cost
k04c-wyzywienie-racje-t-wyzywienie-bilansdispl = −{ $racje } 🍞/t (Food supply { $bilansDisplayLev })
k04c-wyzywienie-bilans = Balance
k04c-wyzywienie-ustawione-wyzywienie-poziomrac = the set Food supply { $poziomRacji } exceeds the Granary limit — Balance computed at { $bilansDisplayLev }, the level will be lowered at end of turn
k04c-wyzywienie-wyzywienie = Food supply
k04c-wyzywienie-wzrost-skladniki = GROWTH% — components
k04c-wyzywienie-male-miasto = Small city
k04c-wyzywienie-spichlerz = Granary
k04c-wyzywienie-zdrowie = Health
k04c-wyzywienie-szczescie = Happiness
k04c-wyzywienie-cywilizacja = Civilisation
k04c-wyzywienie-zaopatrzenie-obywateli = Citizen supply
k04c-wyzywienie-lacznie = Total
k04c-wyzywienie-glod = (starvation)
k04c-wyzywienie-postep-do-1-obywatela = Progress to +1 citizen
k04c-wyzywienie-kolejny-obywatel = Next citizen
k04c-wyzywienie-limit-ludnosci = population limit
k04c-wyzywienie-brak-glod = none — starvation
k04c-wyzywienie-w-tej-turze = this turn
k04c-wyzywienie-za = in ≈
k04c-wyzywienie-bilans-produkcja-brutto-ludnos = balance = gross production − (population × ration cost)
k04c-wyzywienie-wzrost-ludnosc-wzrost-100 = growth = population × GROWTH% / 100 — a fraction
k04c-wyzywienie-1-zostaje-w-buforze = 1 stays in the buffer for the next turn
k04c-wyzywienie-budynki-wplywajace-na-wzrost = Buildings affecting growth
k04c-wyzywienie-spichlerz-wzrost-limit-ludnosc = +{ $spichlerz }% GROWTH · population limit { $popCapSpichlerz } without an Aqueduct · lower ration cost (Pottery −25%, full II −50%)
k04c-wyzywienie-akwedukt = Aqueduct
k04c-wyzywienie-limit-ludnosci-popcapzakwedukt = Population limit { $popCapZAkwedukte } (without it max { $popCapBezAkweduk })
k04c-wyzywienie-magazyn-centralny-ostatnia-tur = Central storage (last turn)
k04c-wyzywienie-uprawa-i-hodowla = Farming and husbandry
k04c-wyzywienie-wyzywienie-ludnosci = Feeding the population
k04c-wyzywienie-pomoc-miastom = Aid to cities
k04c-wyzywienie-wojsko = Army
k04c-wyzywienie-w-magazynie = In storage
k04c-wyzywienie-gdzie-zarzadzac = Where to manage
k04c-wyzywienie-suwak-wyzywienie-0-6 = Food supply slider (0–6) — food cost and growth rate of this city.
k04c-wyzywienie-magazyn-centralny-panel-imperi = Central storage — empire panel (capital Granary).
k04c-wyzywienie-pola-w-okolicy-podnosza = 🌾 hexes in the surroundings — raise gross production.

# src/ui/cityPanel/k04c-zamoznosc.ts
k04c-zamoznosc-zamoznosc-sciaga = Wealth — cheat sheet
k04c-zamoznosc-w-poziom-max-epoka = W{ $poziom } · MAX (era { $epoch }) · ×Treasury
k04c-zamoznosc-w-poziom-pula-pula = W{ $poziom } · pool { $pula } / { $prog } · ×Treasury
k04c-zamoznosc-pasek-w-panelu-pokazuje = The bar in the panel shows only the pool's progress to the next level W — like a granary for population growth.
k04c-zamoznosc-czesc-daninalblgen-suwak-zamoz = Part of { $daninaLblGen } (the Wealth slider) goes into the pool; a higher W multiplies money to the treasury, but upkeeping W also costs.
k04c-zamoznosc-co-oznaczaja-liczby = What the numbers mean
k04c-zamoznosc-pasek-glowny-widok = Bar (main view)
k04c-zamoznosc-pelny-osiagnieto-max-w = Full — max W reached in this era
k04c-zamoznosc-prog-ile-zebrano-z = / { $prog } — how much was collected of the pool needed for W
k04c-zamoznosc-w-poziom-wealth = W (Wealth level)
k04c-zamoznosc-w-poziom-poziom-zamoznosci = W{ $poziom } — citizens' wealth level (max W{ $cap } in the { $epoch } era). Higher W = a richer city and a happiness bonus every 10 levels.
k04c-zamoznosc-skarb-mnoznik = ×Treasury (multiplier)
k04c-zamoznosc-mnoz-ile-razy-mnozony = ×{ $mnoz } — how many times the money stream to the treasury is multiplied at the current W. W1 = ×1.00 (no bonus); each further level W raises the multiplier.
k04c-zamoznosc-prog-awansu = Advance threshold
k04c-zamoznosc-brak-cap-epoki = None — era cap
k04c-zamoznosc-w-puli-awans-na = in pool → advance to W{ $poziom } ({ $zachowaniePoAwan }% of the pool remains)
k04c-zamoznosc-stan-miasta = City state
k04c-zamoznosc-poziom-w = Level W
k04c-zamoznosc-w-poziom-max-w = W{ $poziom } (max W{ $cap } in the { $epoch } era)
k04c-zamoznosc-pula-zamoznosci = Wealth pool
k04c-zamoznosc-prog-do-w = / { $prog } to W
k04c-zamoznosc-postep-paska = Bar progress
k04c-zamoznosc-maks-poziom-zamoznosci-w = Max wealth level in this era
k04c-zamoznosc-mnoznik-skarbca = Treasury multiplier
k04c-zamoznosc-wplyw-na-szczescie = Effect on happiness
k04c-zamoznosc-zadowolonych = content
k04c-zamoznosc-kolejny-poziom-w = Next level W
k04c-zamoznosc-maks-poziom-w-tej = Max level in this era
k04c-zamoznosc-w-poziom-za-ok = W{ $poziom } in about { $etaW } { $etaW2 } at ~{ $zamIn } 💰/turn into the pool (“Wealth” share in { $daninaLblGen })
k04c-zamoznosc-brak-wplywu-do-puli = No inflow to the pool — increase the “Wealth” share in the trade split
k04c-zamoznosc-wzory = Formulas
k04c-zamoznosc-skarb-max-1-1 = ×Treasury = max(1, 1 + (W−1) × { $mnoznikNaPoziom })
k04c-zamoznosc-prog-w-l-l = Threshold W(L→L+1) = { $progNaPoziom } × (L+1) × era
k04c-zamoznosc-utrzymanie-rownowaga-w-pieniad = Upkeep = equilibrium rate × city money
k04c-zamoznosc-rownowaga-w-utrzymaniebaza-w = Equilibrium rate = { $utrzymanieBaza }% + (W/limit)×({ $utrzymaniePrzyCa }%−{ $utrzymanieBaza2 }%)
k04c-zamoznosc-skad-bierze-sie-pula = Where the pool comes from
k04c-zamoznosc-suwak = Slider
k04c-zamoznosc-udzialu = % share
k04c-zamoznosc-pieniadz-miasta = City money
k04c-zamoznosc-do-puli-zamoznosci = into the wealth pool
k04c-zamoznosc-koszt-utrzymania-w = upkeep cost of W
k04c-zamoznosc-saldo-puli = Pool balance
k04c-zamoznosc-rosnie = growing
k04c-zamoznosc-brak-podgladu-tury = (no turn preview)
k04c-zamoznosc-mechanika = Mechanics
k04c-zamoznosc-awans = Advance
k04c-zamoznosc-pula-prog-w-1 = Pool ≥ threshold → W+1, { $zachowaniePoAwan }% of the pool remains
k04c-zamoznosc-spadek = Drop
k04c-zamoznosc-gdy-pula-spadnie-ponizej = When the pool falls below 0 → W−1 (buffer exhausted)
k04c-zamoznosc-rownowaga-w = Equilibrium rate
k04c-zamoznosc-utrzymanieprzyca-pieniedzy-w0 = %→{ $utrzymaniePrzyCa }% of money (W0→cap)
k04c-zamoznosc-szczescie = Happiness
k04c-zamoznosc-w-0-karazero-dalej = W=0: { $karaZero }; then ⌊W × { $zadowolenieMax } / era limit⌋ — max +{ $zadowolenieMax2 } in every era (limit { $cap })
k04c-zamoznosc-kolejnosc-ticku-zamoznosci = Order of the wealth tick
k04c-zamoznosc-wejscie-strumien-z-daninalblge = Input: the stream from { $daninaLblGen } = ⌊net trade × %{ $HANDEL_ZAMOZNOSC }⌋ — does not go to the treasury.
k04c-zamoznosc-koszt-utrzymania-rownowaga-w = Upkeep cost = equilibrium rate × the city's gross money this turn.
k04c-zamoznosc-pula-wplyw-z-daninalblgen = The pool grows by the inflow from { $daninaLblGen } − upkeep. When the pool
k04c-zamoznosc-0-pula-0-i = 0 → pool=0 and W−1.
k04c-zamoznosc-dopoki-pula-prog-awansu = While the pool ≥ advance threshold and W
k04c-zamoznosc-cap-w-1-pula = limit: W+1, pool falls by the threshold, pool is multiplied by the retention after advance.
k04c-zamoznosc-mnoznik-skarbca-rosnie-z = The treasury multiplier grows with level W — applied to the city's money (not to science).
k04c-zamoznosc-skad-bierze-sie-wplyw = Where the pool inflow comes from
k04c-zamoznosc-brutto-z-pol-bonus = gross from hexes + Market bonus → net trade (after corruption, optionally ×Currency).
k04c-zamoznosc-podzial-daninalblgen-handel-za = { $daninaLblGen } split: %{ $HANDEL_ZAMOZNOSC } × net trade → inflow to the wealth pool.
k04c-zamoznosc-wiecej-na-skarb-mniej = More % to Treasury = less { $HANDEL_ZAMOZNOSC } = slower W, but more 💰 right away.
k04c-zamoznosc-wiecej-na-handel-zamoznosc = More % to { $HANDEL_ZAMOZNOSC } = faster W, but less cash — ×Treasury grows with a delay.
k04c-zamoznosc-trade-off-wiecej-na = Trade-off: more % to { $HANDEL_ZAMOZNOSC } = a slower treasury today, but a higher W tomorrow multiplies taxes.
k04c-zamoznosc-wiecej-na-skarb-gotowka = More % to Treasury = cash now, wealth stays put or falls.

# src/ui/cityPanel/k04d-gospodarka.ts
k04d-gospodarka-praca-co-to-znaczy = Labour — what it means
k04d-gospodarka-praca-to-surowiec-z = Labour is a resource from surrounding hexes (👤). The large number is the imperial pool; the gold and blue annotations are this city's labour split.
k04d-gospodarka-co-widzisz-na-pasku = What you see on the bar
k04d-gospodarka-duza-liczba = Large number
k04d-gospodarka-pula-pracy-imperium-zapas = imperial Labour pool (stock / sum of turns)
k04d-gospodarka-zloty-dopisek = Gold annotation
k04d-gospodarka-ten-grod-kolejka-budowy = this city → construction queue ({ $pctB }%)
k04d-gospodarka-niebieski-dopisek = Blue annotation
k04d-gospodarka-ten-grod-pula-imperium = this city → imperial pool ({ $pctU }%)
k04d-gospodarka-suma-miast = Sum of cities
k04d-gospodarka-lacznie-z-wszystkich-grodow = total from all cities
k04d-gospodarka-skad-bierze-sie-praca = Where labour comes from (this city)
k04d-gospodarka-praca-brutto = Gross labour
k04d-gospodarka-budynki = Buildings
k04d-gospodarka-postep-w-kolejce-produkcji = progress in the production queue
k04d-gospodarka-dobudynkow-round-praca-budynki = Share for buildings = labour × %Buildings (rounded)
k04d-gospodarka-dopuli-praca-dobudynkow-nigdy = Share to the pool = labour − share for buildings (never loses the remainder)
k04d-gospodarka-gdzie-zarzadzac = Where to manage
k04d-gospodarka-lewa-kolumna-podzial-pracy = Left column → “Labour split”: 🏛 vs 📦 pool slider (per city).
k04d-gospodarka-mapa-okolicy-przypisz-na = Surroundings map → assign 👤 to 🔨 hexes (fields, forests, quarries).
k04d-gospodarka-kolejka-produkcji-po-lewej = The production queue on the left consumes the “buildings” stream.
k04d-gospodarka-pieniadz-co-to-znaczy = Money — what it means
k04d-gospodarka-skarbiec-imperium-to-gotowka = The imperial treasury is cash for buyouts, gold recruitment and upkeep. Below: the balance of the whole state and this city's contribution.
k04d-gospodarka-skarbiec-imperium-bilans-ture = Imperial treasury (balance / turn)
k04d-gospodarka-stan-skarbca = Treasury balance
k04d-gospodarka-wplywy-brutto = Gross income
k04d-gospodarka-handel-ze-szlakow = Trade route income
k04d-gospodarka-utrzymanie-budynkow = Building upkeep
k04d-gospodarka-utrzymanie-surowcow-budynkow = Building resource upkeep
k04d-gospodarka-utrzymanie-jednostek = Unit upkeep
k04d-gospodarka-netto-ture = Net / turn
k04d-gospodarka-ten-grod-przychody-i = This city — local income and costs
k04d-gospodarka-pieniadz-brutto = Gross money
k04d-gospodarka-mnoznik-zamoznosci-w = Wealth multiplier W
k04d-gospodarka-do-skarbca-imperium = To the imperial treasury
k04d-gospodarka-utrzymanie-garnizonu = Garrison upkeep
k04d-gospodarka-nauka-osobny-bank = Science (separate bank)
k04d-gospodarka-wplyw-do-skarbca = Contribution to treasury
k04d-gospodarka-skarbiec-calego-panstwa = treasury of the whole state
k04d-gospodarka-dopisek-x = Annotation +X
k04d-gospodarka-netto-z-tego-grodu = net from this city to the treasury
k04d-gospodarka-skad-bierze-sie-pieniadz = Where money comes from (this city)
k04d-gospodarka-plony-budynki = Yields + buildings
k04d-gospodarka-targowisko-mennica-podatki-z = Market, Mint, taxes from hexes — see surroundings.
k04d-gospodarka-podzial = Split
k04d-gospodarka-skarb-procentnauka-nauka-proce = % Treasury · { $procentNauka }% Science · { $procentLuksus }% Wealth
k04d-gospodarka-netto-szac = net (est.)
k04d-gospodarka-netto-split-suwakow = ~{ $netto } → slider split
k04d-gospodarka-do-skarbu = to Treasury
k04d-gospodarka-zamoznosc-w = Wealth W
k04d-gospodarka-w-wealthpoziom-czesc-daninalbl = W{ $wealthPoziom } — part of { $daninaLblGen } feeds the W pool (tax multiplier)
k04d-gospodarka-pieniadznetto-podatki-handel-n = Net money = taxes + net trade + buildings − upkeep
k04d-gospodarka-skarbiec-pieniadznetto-miast-w = Treasury grows by: Σ net money of cities − expenses
k04d-gospodarka-prawa-kolumna-podzial-daninalb = Right column → “{ $daninaLblGen } split”: Treasury vs Science vs Wealth.
k04d-gospodarka-prawa-kolumna-zamoznosc-pasek = Right column → “Wealth”: the W pool bar.
k04d-gospodarka-lewa-kolumna-wykup-rekrutuj = Left column → Buy out / Recruit for gold from the treasury.
k04d-gospodarka-nauka-co-to-znaczy = Science — what it means
k04d-gospodarka-bank-nauki-to-zebrane = The science bank is the points collected to unlock technologies. The +X annotation is this city's contribution each turn.
k04d-gospodarka-duza-liczba-to-suma = The large number is the empire's total science. The +X annotation is this city's contribution.
k04d-gospodarka-duza-liczba-bank-nauki = Large number (science bank)
k04d-gospodarka-bank-nauki-zebrane-punkty = science bank (collected points)
k04d-gospodarka-produkcja-nauki-imperium = empire science production
k04d-gospodarka-ten-grod = this city
k04d-gospodarka-skad-bierze-sie-nauka = Where science comes from
k04d-gospodarka-pola-i-budynki = Hexes and buildings
k04d-gospodarka-biblioteka-pola-z-nauka = Library + science hexes
k04d-gospodarka-glownie-pola-z-nauka = Mainly science hexes + buildings
k04d-gospodarka-udzial-handlu = Trade share
k04d-gospodarka-handlu-netto-nauka = % of net trade → science
k04d-gospodarka-z-handlu-szac = from trade (est.)
k04d-gospodarka-nauka-plony-budynki-handlu = science grows by: yields + buildings + % of trade
k04d-gospodarka-panel-badan-mapa-wydajesz = Research panel (map) — you spend the bank on a tech.
k04d-gospodarka-podzial-handlu-wiecej-na = Trade split → more % to Science = faster tech, less gold.
k04d-gospodarka-buduj-biblioteke-przypisuj-na = Build a Library, assign 👤 to science hexes.

# src/ui/cityPanel/k04d-kultura.ts
k04d-kultura-kultura-co-to-znaczy = Culture — what it means
k04d-kultura-kultura-poszerza-granice-miast = Culture widens city borders (more 👤 hexes) and affects happiness. The large number is the empire total; the annotation is this city.
k04d-kultura-co-widzisz-na-pasku = What you see on the bar
k04d-kultura-duza-liczba = Large number
k04d-kultura-suma-kultury-imperium = empire culture total
k04d-kultura-dopisek-x = Annotation +X
k04d-kultura-ten-grod = this city
k04d-kultura-stan-miasta-silnik = City state (engine)
k04d-kultura-suma-kultury = Culture total
k04d-kultura-przyrost = Growth
k04d-kultura-granice = Borders
k04d-kultura-borderradius-pierscieni-wokol = +{ $borderRadius } { $borderRadiusNum ->
    [one] ring
   *[other] rings
  } around the city
k04d-kultura-skad-bierze-sie-kultura = Where culture comes from
k04d-kultura-plony-budynki = Yields + buildings
k04d-kultura-teatr-swiatynia-cuda-patrz = Theatre, Temple, wonders — see the city card.
k04d-kultura-efekt = Effect
k04d-kultura-wiecej-kultury-dalsze-granice = More culture → further territory borders on the surroundings map.
k04d-kultura-gdzie-zarzadzac = Where to manage
k04d-kultura-prawa-kolumna-kultura-i = Right column → “Culture and Religion”: border progress bar.
k04d-kultura-mapa-okolicy-fioletowe-piersci = Surroundings map — purple rings = culture range.
k04d-kultura-budynki-kulturalne-w-lewej = Cultural buildings in the left production column.
k04d-kultura-religia-co-to-znaczy = Religion — what it means
k04d-kultura-religia-panstwowa-to-tozsamosc = The state religion is the civilisation's identity. The large number is the followers in the empire; the annotation is how much this city spreads the faith each turn.
k04d-kultura-wierni-relname-w-panstwie = followers of “{ $relName }” in the state
k04d-kultura-udzial-wiary = Faith share
k04d-kultura-ludnosci = % of population
k04d-kultura-ten-grod-szerzy-religie = this city spreads religion
k04d-kultura-imperium-lacznie = Empire total
k04d-kultura-po-co-religia-w = What religion is for in the game
k04d-kultura-szczescie-z-wiary = Happiness from faith
k04d-kultura-proporcjonalnie-do-udzialu-100 = proportional to the share: 100% own +{ $xRelTop }, 50/50 = 0, 100% foreign −
k04d-kultura-szerzenie = Spread
k04d-kultura-sasiednie-miasta-swiatynia-prz = Neighbouring cities + a Temple speed up conversion
k04d-kultura-prawa-kolumna-ikona-religia = Right column → Religion icon.
k04d-kultura-buduj-swiatynie-wiecej-presji = Build a Temple — more religious pressure.
k04d-kultura-podboj-stopniowa-konwersja-ku = Conquest = gradual conversion towards the owner's faith.

# src/ui/cityPanel/k04d-zycie.ts
k04d-zycie-zywnosc-co-to-znaczy = Food — what it means
k04d-zycie-bilans-lokalny-tego-miasta = This city's local balance: food production minus ration cost. A surplus goes to the central storage.
k04d-zycie-co-widzisz-na-pasku = What you see on the city bar
k04d-zycie-zielony-dopisek = Green annotation
k04d-zycie-bilans-lokalny-produkcja-racje = local balance (production − rations)
k04d-zycie-wzrost = GROWTH%
k04d-zycie-tempo-wzrostu-ludnosci = % — population growth rate
k04d-zycie-skad-bierze-sie-zywnosc = Where food comes from (this city)
k04d-zycie-produkcja-brutto = Gross production
k04d-zycie-koszt-wyzywienia = Ration cost
k04d-zycie-racje-t-wyzywienie-bilansdispl = −{ $racje } 🍞/t (Food supply { $bilansDisplayLev })
k04d-zycie-bilans-lokalny = Local balance
k04d-zycie-ustawione-wyzywienie-poziomrac = the set Food supply { $poziomRacji } exceeds the Granary limit — Balance computed at { $bilansDisplayLev }, the level will be lowered at end of turn
k04d-zycie-wyzywienie-aktywne = Active food supply
k04d-zycie-wzrost-ludnosci = Population GROWTH
k04d-zycie-lacznie = Total
k04d-zycie-ulamek = Fraction
k04d-zycie-skladniki = Components
k04d-zycie-racje-racje-male-miasto = rations { $racje }% · small city { $maleMiasto }% · Granary { $spichlerz }%
k04d-zycie-magazyn-centralny-ostatnia-tur = Central storage (last turn)
k04d-zycie-w-magazynie = In storage
k04d-zycie-pomoc-miastom = Aid to cities
k04d-zycie-wojsko = Army
k04d-zycie-bilans-produkcja-brutto-koszt = balance = gross production − ration cost
k04d-zycie-wzrost-ludnosc-wzrost-100 = growth = population × GROWTH% / 100
k04d-zycie-gdzie-zarzadzac = Where to manage
k04d-zycie-prawa-kolumna-wyzywienie-i = Right column → Food supply and growth: Food supply slider 0–6.
k04d-zycie-mapa-okolicy-przypisz-na = Surroundings map → assign 👤 to food hexes (🌾).
k04d-zycie-magazyn-centralny-panel-imperi = Central storage → empire panel (capital Granary).
k04d-zycie-ludnosc-co-to-znaczy = Population — what it means
k04d-zycie-liczba-przy-nazwie-miasta = The number next to the city name is only this city's residents — not the whole state's.
k04d-zycie-wplywa-na-koszt-racji = It affects ration cost, the limit of worked hexes (👤) and upkeep costs.
k04d-zycie-co-widzisz-na-pasku-2 = What you see on the bar
k04d-zycie-duza-liczba = Large number
k04d-zycie-obywatele-sloty-tego-miasta = citizens (slots) of this city
k04d-zycie-ludnosc-absolutna = Absolute population
k04d-zycie-osobrazem-osob = ≈ { $osobRazem } { $osobRazemNum ->
    [one] person
   *[other] people
  }
k04d-zycie-epoka = Era
k04d-zycie-wzrost-ludnosci-2 = Population growth
k04d-zycie-wyzywienie = Food supply
k04d-zycie-glod = (starvation)
k04d-zycie-postep-do-1 = Progress to +1
k04d-zycie-1-obywatela = / 1 citizen
k04d-zycie-kolejny-obywatel = Next citizen
k04d-zycie-limit-ludnosci = population limit
k04d-zycie-brak-glod = none — starvation
k04d-zycie-w-tej-turze = this turn
k04d-zycie-za = in ≈
k04d-zycie-bilans-zywnosci = Food balance
k04d-zycie-limit = Limit
k04d-zycie-max-popcapaktualny-mieszkancow = max { $popCapAktualny } { $popCapAktualnyNum ->
    [one] resident
   *[other] residents
  }
k04d-zycie-zdrowie-wplyw-na-wzrost = Health (effect on growth)
k04d-zycie-zdrowie-lacznie = Total health
k04d-zycie-wzrost-ludnosc-wzrost-100-2 = growth = population × GROWTH% / 100 — a fraction
k04d-zycie-1-zostaje-w-buforze = 1 stays in the buffer
k04d-zycie-mapa-okolicy-max-obok = Surroundings map → max 👤 next to the centre = population (who works the hexes).
k04c-porzadek-bunt-skrajny = <10% — critical alert, 2 turns grace → then AI rebellion (retake with the army).
