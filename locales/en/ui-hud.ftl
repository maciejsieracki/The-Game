# UI texts moved to Fluent by the i18n codemod (R-CLAUDE-I18N-TEKSTY-UI-B-20261222); English draft.

# src/ui/hud.ts
hd-esc-wyjscie-z-pelnego = Esc — exit full screen
hd-powiekszenie-calej-gry-85 = Zoom the whole game (85%–150%) — the menu stays in frame
hd-pomniejsz = Zoom out
hd-powieksz = Zoom in
hd-klik = Click —
hd-ture = turn
hd-miasto-niedokarmione = city underfed
hd-miasta-niedokarmione = cities underfed
hd-miast-niedokarmionych = cities underfed
hd-skarbiec-bilans-na-ture = Treasury — balance per turn
hd-zaczyna-brakowac-pieniedzy-cze = Money is starting to run short (red)
hd-brutto-wplywy-przed-kosztami = : GROSS (income before costs) { $wplywyBrutto } → NET (after upkeep, stock change per turn) { $netto } Money pts
hd-podatek-i-budynki-daninaibudyn = Tax and buildings: { $daninaIBudynki } Money pts
hd-handel-ze-szlakow-handel = Trade route income: { $handel } Money pts
hd-utrzymanie-budynkow-utrzymanie = Building upkeep: { $utrzymanieBudynk } Money pts
hd-utrzymanie-jednostek-utrzymani = Unit upkeep: { $utrzymanieJednos } Money pts
hd-razem-netto-netto-pkt = Net total: { $netto } Money pts. Click for details.
hd-praca-bilans-na-ture = Labour — balance per turn
hd-brutto-utrzymanie-netto-pracap = GROSS { $utrzymanie } → NET { $pracaPrognoza } Labour pts/turn (FORECAST for next turn: city contribution + surplus from a completed building − improvement upkeep; without auto-improvements and map Wonders, whose cost appears only in the tick)
hd-ostatnia-tura-zrealizowane-bru = Last turn (realised): GROSS { $wplywBrutto } → NET
hd-brutto-wplywbrutto-netto-netto = GROSS { $wplywBrutto } → NET { $netto } Labour pts/turn
hd-wplyw-do-puli-imperium = Contribution to the imperial pool: { $wplywBrutto } Labour pts
hd-utrzymanie-ulepszen-surowcowyc = Resource improvement upkeep: { $utrzymanie } Labour pts
hd-auto-ulepszenia-ai-gracz = AI auto-improvements (player): { $autoUlepszenia } Labour pts
hd-cuda-na-mapie-cudanamapie = Wonders on the map: { $cudaNaMapie } Labour pts
hd-razem-netto-netto-pkt-2 = Net total: { $netto } Labour pts. Click for details.
hd-nauka-badania-technologiczne = Science — technology research
hd-duza-liczba-stock-pkt = Large number: { $stock } Science pts (accumulated towards the current technology)
hd-brutto-rate-netto-rate2 = GROSS { $rate } → NET { $rate2 } Science pts/turn (no Science drains today)
hd-kliknij-po-szczegoly = Click for details.
hd-spichlerz-magazyn-centralny-zy = Granary — central food storage
hd-w-magazynie = In storage:
hd-brutto-nadwyzka-miast-centrala = GROSS (city surplus → central): { $wplyw } 🍞/turn → NET (after city and army deficits, storage change): { $netto } 🍞/turn
hd-deficyty-miast-pokryte-z = City deficits covered from storage: { $netto } 🍞/turn
hd-nadwyzka-miast-centrala-wplyw = City surplus → central: { $wplyw } 🍞/turn
hd-koszt-armii-koszt-ture = Army cost: { $koszt } 🍞/turn
hd-realny-niepokryty-deficyt = Real uncovered deficit:
hd-zaczyna-brakowac-zywnosci-czer = Food is starting to run short (red)
hd-glod-wojska-atrycja-hp = Army starvation: HP attrition in progress!
hd-glod-wojska-za-zywnosckarencja = Army starvation in { $zywnoscKarencjaZ } { $zywnoscKarencjaZ2 } — storage negative!
hd-uchwala-solanka-zapasowa = Decree “Reserve salt works”
hd-spichlerz-krolewski-sol-armia = (Royal Granary · Salt): army outside territory 2→1 🍞/turn
hd-spichlerz-krolewski = × Royal Granary
hd-armia-wojsko-i-rekruci = Army — troops and recruits
hd-jednostki-na-mapie = Units on the map:
hd-pula-rekrutow = Recruit pool:
hd-mozna-zwerbowac-rekrutekw-peln = Can recruit: { $rekrutEkw } { $rekrutEkwNum ->
    [one] full unit
   *[other] full units
  } from the whole pool
hd-koszt-kosztjednostki-rekr-szt = (cost { $kosztJednostki } recr./pc)
hd-odnowa-puli-regen-rekr = Pool replenishment: { $regen } recr./turn
hd-koszt-zywnosci-armii-koszt = Army food cost: { $koszt } 🍞/turn
hd-w-magazynie-panstwa = In state storage:
hd-miasta-osiedla-imperium = Cities — empire settlements
hd-duza-liczba-osiedla-miast = Large number: { $osiedla } { $osiedlaNum ->
    [one] city
   *[other] cities
  }
hd-obyw-ture = cit./turn
hd-przyrost-ludnosci-lacznie = (total population growth)
hd-kliknij-po-tabele-per = Click for the per-city table (citizens, production, treasury, food).
hd-obywatele-laczna-populacja-imp = Citizens — total empire population
hd-duza-liczba-ludnosc-obywateli = Large number: { $ludnosc } { $ludnoscNum ->
    [one] citizen
   *[other] citizens
  } (sum of the population of all the player's cities)
hd-hud-nie-rozdziela-przyrostu = (the HUD does not separate population gains and losses — it shows the balance)
hd-kultura-wplyw-kulturowy-imperi = Culture — cultural influence of the empire
hd-duza-liczba-stock-pkt-2 = Large number: { $stock } Culture pts (empire stock)
hd-pkt-kultury-ture = Culture pts/turn
hd-brak-dzis-drenazy-kultury = (no Culture drains today)
hd-religia-wierni-religii-panstwa = Religion — followers of the state religion
hd-duza-liczba-stock-wiernych = Large number: { $stock } { $stockNum ->
    [one] follower
   *[other] followers
  } (total in the empire)
hd-wiernych-ture = followers/turn
hd-brak-dzis-drenazy-wiernych = (no follower drains today; total spread)
hd-surowce-magazyn-panstwa = Resources — state storage
hd-podsumowanie-summary-surowcow = Summary: { $summary } { $summaryNum ->
    [one] stored resource
   *[other] stored resources
  } without an alert (OK / all)
hd-alert-co-najmniej-jeden = Alert: at least one resource at the storage limit or in shortage
hd-niedobor-czerwony = Shortage (red):
hd-brutto-surowcebrutto-netto-sur = GROSS { $surowceBrutto } → NET { $surowceNetto } pcs/turn (sum of resources)
hd-najgorszy-bilans-label-netto = Worst balance: { $label } { $netto }/turn
hd-brutto-brutto-netto = : gross { $brutto }, net
hd-handel-wymiana-z-obcymi = Trade — exchange with foreign civilisations
hd-brutto-income-pkt-pieniadza = GROSS: { $income } Money pts/turn (income from { $routesNum ->
    [one] { $routes } active trade route
   *[other] { $routes } active trade routes
  }) → NET: { $income2 } (routes have no costs; this income is already included in Treasury income)
hd-moc-imperium-sila-absolutna = Imperial Power — the absolute strength of the state
hd-przyrost-pierwsza-liczba-brutt = Growth: first number = GROSS (income before costs), second = NET (after all payments = stock change per turn)
hd-skarbiec = Treasury
hd-praca = Labour
hd-spichlerz = Granary
hd-handel = Trade
hd-nauka = Science
hd-surowce = Resources
hd-armia = Army
hd-miasta = Cities
hd-obywatele = Citizens
hd-kultura = Culture
hd-religia = Religion
hd-koszt-jednej-jednostki-kosztje = Cost of one unit: { $kosztJednostki } { $kosztJednostkiNum ->
    [one] recruit
   *[other] recruits
  }
hd-manpower-rekrfull-mozesz-zwerb = Manpower: { $rekrFull } · You can recruit { $recruitCount } { $recruitCountNum ->
    [one] full unit
   *[other] full units
  }{ $recruitCostTitle } · Click for details.
hd-moc-imperium-sila-absolutna-2 = Imperial Power — the absolute strength of the state · Large number: Power points (total empire strength) · Click for details.
hd-civpedia-poradnik-i-encykloped = Civpedia — guide and encyclopedia
hd-pelny-ekran = Full screen
hd-rekrutacja-cala-cywilizacja = Recruitment — whole civilisation
hd-rekrutacja-wojsk-dla-calej = Army recruitment for the whole civilisation — the order is spread across cities
hd-rekrutacja = Recruitment
hd-menu-glowne = Main menu
hd-menu = Menu
hd-powiekszenie-ui-i-pelny = UI zoom and full screen
hd-pokaz-robotnikow-w-terenie = Show workers in the field
hd-pokaz-zloza-i-surowce = Show deposits and resources on the map
hd-zloto = Gold
hd-praca-2 = Labour
hd-badania = Research
hd-osiedla = Settlements
hd-epoka = Age:
hd-tura = Turn
hd-dyplomacja = Diplomacy
hd-zakoncz-ture = End turn
hd-minimapa = Minimap
hd-render-dzial-mapa = render: MAP section

# src/ui/unitInfoCard.ts
uicd-render-3d-niedostepny-w = 3D render unavailable in this environment
uicd-zamknij-esc = Close (Esc)
uicd-zamknij-karte-jednostki = Close unit card
uicd-informacje = Information:
uicd-model-3d = 3D model
uicd-prawdziwy-render-3d = True 3D render:
uicd-render-3d-ladowany = Loading 3D render…
uicd-statystyki-bojowe = Combat statistics
uicd-atak = Attack
uicd-obrona = Defence
uicd-ruch = Movement
uicd-zasieg = Range
uicd-atak-dystansowy = Ranged attack
uicd-pancerz = Armour
uicd-przebicie = Piercing
uicd-koszty-i-utrzymanie = Costs and upkeep
uicd-koszt-pieniadza = Money cost
uicd-koszt-surowca = Resource cost
uicd-utrzymanie-pieniadza-ture = Money upkeep/turn
uicd-utrzymanie-surowca-ture = Resource upkeep/turn
uicd-ludnosc = Population
uicd-zywnosc-ture = Food/turn
uicd-wymagania-i-kontry = Requirements and counters
uicd-technologia = Technology
uicd-kultura = Culture
uicd-zastepuje = Replaces
uicd-kontry = Counters
uicd-statusy = Statuses
uicd-wymaga-technologii-z-danych = requires technology from data
uicd-brak-wymogu = no requirement

# src/ui/postBattleSummary.ts
pbsy-gracz = Player
pbsy-wrog = Enemy
pbsy-sklad = Composition ({ $n })
pbsy-atakujacy = Attacker
pbsy-obronca = Defender
pbsy-zniszczona = destroyed
pbsy-twoje-wojska = Your army
pbsy-wojska-ai = AI troops
pbsy-po-walce = After battle:
pbsy-poleglo = fallen:
pbsy-brak-jednostek = No units
pbsy-teren = Terrain:
pbsy-wynik-auto-walki = Auto-battle result
pbsy-werdykt = Verdict
pbsy-straty-lacznie = Total losses:
pbsy-jednostek-zniszczonych = units destroyed.
pbsy-brak-zniszczonych-jednostek-ty = No units destroyed — only damage.
pbsy-lupy = Loot:
pbsy-kontynuuj = Continue

# src/ui/armyMergePickPanel.ts
amppl-polacz-armie = Merge armies
amppl-heks = Hex
amppl-jednostki-do-przeniesienia = Units to move
amppl-docelowy-stos-sasiad = Target stack (adjacent)
amppl-wybrane-jednostki-wejda-na = The selected units will enter the adjacent hex and be merged with the stack.
amppl-anuluj = Cancel
amppl-polacz = Merge
