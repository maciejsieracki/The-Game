# UI texts moved to Fluent by the i18n codemod (R-CLAUDE-I18N-TEKSTY-UI-B-20261222); English draft.

# src/ui/buildModeHud.ts
bmhd-wlacz-automatyzacje-budowy-w = Turn on build automation in Settings
bmhd-zywnosc = Food
bmhd-surowce = Resources
bmhd-infra = Infra
bmhd-zrown = Balanced
bmhd-zywnosc-farma-hodowla-irygacja = Food — farm, husbandry, irrigation
bmhd-surowce-tartak-kamieniolom-kop = Resources — lumber mill, quarry, mines
bmhd-infrastruktura-drogi-fort = Infrastructure — roads, fort
bmhd-zrownowazone-zywnosc-przy-nied = Balanced — food; on a shortage only the missing resource; roads last
bmhd-reczny-buduj-ulepszenia-na = Manual — build improvements on the map (🔨)
bmhd-reczny = Manual
bmhd-tryb-budowy-wybierz-ulepszenie = BUILD MODE — choose an improvement, click a hex (ESC = exit)
bmhd-wyjdz = Exit
bmhd-zaloz-miasto-kliknij-podswietl = FOUND A CITY — click a highlighted hex (ESC = exit)
bmhd-cud-swiata-kliknij-hex = WORLD WONDER — click a hex in your territory (ESC = exit)
bmhd-zaloz-pierwsze-miasto-wybierz = FOUND YOUR FIRST CITY — choose “Found city” in the panel
bmhd-tryb-budowy-wybierz-ulepszenie-2 = BUILD MODE — choose an improvement or wonder, click a hex (ESC = exit)
bmhd-miasto = City
bmhd-zaloz-nowe-miasto = Found a new city
bmhd-zaloz-miasto = Found city
bmhd-cuda-swiata = World wonders
bmhd-juz-w-budowie-na = Already under construction on the map
bmhd-wyscig = race
bmhd-epoka = age
bmhd-podglad-karty-cudu = Wonder card preview
bmhd-podglad-karty = Card preview:
bmhd-automatyzacja-ulepszen-terenu = Terrain improvement automation
bmhd-z-puli-imperium-na = From the empire pool for automatic labor:
bmhd-ile-ze-skumulowanej-puli = How much of the empire's accumulated Labor pool the terrain improvement automation may spend in one turn;
bmhd-reszta-puli-zostaje-na = the rest of the pool stays for manual work (improvements placed 🔨, wonders on the map, founding cities).
bmhd-zakres-0-max-ulepszenia = Range 0–{ $MAX_ULEPSZENIA_P }% (its own,
bmhd-niezalezny-zakres-tego-pola = independent range for this field — it does NOT follow the { $MAX_PROCENT_PULI }% cap of the Labor split
bmhd-miedzy-budynki-a-pule = between buildings and the empire pool, which is set in the empire panel and in the city panel).
bmhd-to-nie-jest-ten = This is NOT that split — it is only the spending rate of the automation itself.
bmhd-tryb-reczny-cala-pula = Manual mode — the whole pool stays for manual work. The slider takes effect once automation is on (profile above).
bmhd-budzet-niewydany = Unspent budget:
bmhd-zywnosc-powstaje-tylko-na = food is produced only on tiles with citizens ({ $waitingHexes } { $waitingHexesNum ->
    [one] tile waiting
   *[other] tiles waiting
  } for a citizen).
bmhd-pracy = % of Labor
bmhd-efekt-w-miescie = Effect in city:
bmhd-wlasne = (own)
bmhd-panstwo = (empire)
bmhd-wlasne-ustawienia-tego-miasta = Own settings of this city
bmhd-ustawienia-miasta-lokalny-spli = City settings — local split
bmhd-lokalny-suwak-dotyczy-tylko = The local slider applies only to the selected city and does not change the global split of the empire's Labor pool.
bmhd-z-puli-imperium-na-2 = From the empire pool for this city's automation:
bmhd-lokalny-limit-tego-miasta = This city's local limit on how much of the empire's accumulated Labor pool the terrain improvement
bmhd-imperium-reszta-zostaje-na = automation may spend; the rest stays for manual work. Range 0–{ $MAX_ULEPSZENIA_P }%
bmhd-p-praca-ulepszenia-reczny = (its own, independent range for this field, also in
bmhd-indywidualne-to-nie-jest = “Individual” mode). This is NOT the Labor split between buildings and the empire pool.
bmhd-reczny-w-tym-miescie = Manual in this city — the slider takes effect once an automation profile is chosen above.
bmhd-ulepszenia-terenu = Terrain improvements
bmhd-technologia = Technology: “{ $techLabel }”
bmhd-zablokowane = Locked
bmhd-za-malo-pracy-potrzeba = Not enough Labor: need { $kosztPraca } L, you have { $pracaPool } L
bmhd-podglad-karty-ulepszenia = Improvement card preview

# src/ui/techDiscoveryNotice.ts
tdne-kamien = Stone
tdne-braz = Bronze
tdne-zelazo = Iron
tdne-mozesz-teraz = You can now
tdne-sprawdz-dostep-do-surowca = Check access to the resource: { $resourceUnlocked }.
tdne-najpierw-spelnij = First meet
tdne-lub = {""} or {""}
tdne-zbuduj-buildingnames-jesli-spe = Build { $buildingNames }, if you meet their requirements.
tdne-przygotuj-improvementnames-na = Prepare { $improvementNames } on a suitable deposit.
tdne-wybierz-dalszy-kierunek-badan = Choose the next research direction if the other requirements are met.
tdne-nie-oznacza = Does not mean
tdne-odkrycie-nie-buduje-automatycz = A discovery does not build any buildings or improvements automatically and does not add resource stock.
tdne-co-mozesz-teraz-zrobic = What you can do now
tdne-epoka = Age
tdne-kamienia = Stone
tdne-budynki = Buildings
tdne-pokaz-pozostale = Show the remaining
tdne-jednostke = unit
tdne-jednostki = units
tdne-jednostek = units
tdne-jednostki-2 = Units
tdne-ulepszenia-terenu = Terrain improvements
tdne-mozesz-badac = You can research
tdne-wymaga-tez = Also requires:
tdne-kolejne-technologie = Next technologies
tdne-utrzymanie = upkeep
tdne-zlota-na-ture = gold per turn
tdne-dostep-do-surowca = Access to a resource
tdne-zmiany-ekonomiczne = Economic changes
tdne-wymagania = Requirements
tdne-spelnione = met
tdne-ta-technologia-nie-odblokowuje = This technology does not unlock any new elements directly.
tdne-podglad-technologii = Technology preview
tdne-awans-do-epoki = Advance to the age
tdne-ukonczono-badania = Research completed
tdne-informacja = Information
tdne-ukonczona = Completed
tdne-poziom = Level
tdne-kamien-milowy-awans-do = Milestone — advance to the age
tdne-klikniecie-otwiera-karte-podgl = Clicking opens the preview card — choosing research is a separate action.
tdne-rozpocznij-badanie = Start research
tdne-otworz-drzewo = Open tree
tdne-zamknij-karte-technologii = Close technology card
tdne-zamknij-esc = Close (Esc)
tdne-zamknij-karte = Close card:
tdne-odkryta-technologia = Technology discovered
tdne-klikniecie-otwiera-karte-podgl-2 = Clicking opens the preview card. Choosing research is a separate action.

# src/ui/preBattle.ts
pbe-szarza = Charge +
pbe-zasieg-2-atk = Range 2 · Atk
pbe-obrona = Defense
pbe-atak = Attack
pbe-atakujacy = Attacker
pbe-obronca = Defender
pbe-ty = You
pbe-wrog = Enemy
pbe-przewaga-atakujacego = Attacker's advantage
pbe-przewaga-obroncy = Defender's advantage
pbe-szanse-umiarkowane = Even odds
pbe-twoje-wojska = Your army
pbe-wiecej = more…
pbe-oddzialow = squads
pbe-szansa-zwyciestwa = Chance to win
pbe-szansa-obrony = Chance to defend
pbe-wrog-2 = % enemy
pbe-teren = Terrain:
pbe-tura = Turn
pbe-rozstawienie-bitwy = BATTLE DEPLOYMENT
pbe-wrog-atakuje = THE ENEMY ATTACKS
pbe-atakujesz = You are attacking:
pbe-broni-sie = Defending:
pbe-bitwa = BATTLE
pbe-wycofaj = Retreat
pbe-zapisz = Save
pbe-wycofaj-uniknij-walki-jednostk = Retreat — avoid the fight (the unit falls back to an adjacent hex)
pbe-wycofanie-niedostepne-ta-jedno = Retreat unavailable — this unit already retreated this turn, resolve the battle
pbe-wycofanie-niedostepne-to-wrog = Retreat unavailable — the enemy chose to fight (the defender cannot flee)
pbe-dostepny-przed-bitwa = available before the battle
pbe-bez-wodza-lub-generala = Without a Chief or a General you can enter the battlefield, but the fight will play out automatically without individual control.
pbe-zapisano-tura = Saved · turn
pbe-zapis-nieudany-brak-localstora = Save failed (no browser storage?)

# src/ui/diplomacyNegotiationModal.ts
dnml-brak = none —
dnml-ilosc-max = (quantity, max
dnml-doloz-do-umowy-opcjonalnie = Add to the deal (optional — sweetener)
dnml-zwieksza-szanse-akceptacji-wli = Raises the chance of acceptance — counted TOGETHER with the treaty.
dnml-pieniadze = Money (¤)
dnml-surowiec = Resource
dnml-ilosc-sztuki = Amount (units)
dnml-czas-paktu = Pact duration
dnml-bezterminowy = Open-ended
dnml-recznie-10-20-lub = Manual (10–20 or 0 = open-ended)
dnml-zlamanie-30-relacja-20 = Breaking it: −30 Relations, −20 Trust
dnml-typ-sojuszu = Alliance type
dnml-sojusz-wojskowy-wojna-sojuszni = Military alliance (your ally's war = yours)
dnml-sojusz-obronny-atak-na = Defensive alliance (attack on an ally)
dnml-prawo-wojskowe-oplata = Military law (+ fee)
dnml-oplata-cywilne = Civilian fee:
dnml-wojskowe = ¤ · military:
dnml-jednorazowo = ¤ (one-off)
dnml-zamknij-to-okno-i = { $label } — close this window and use the button “{ $label }”
dnml-na-stole-bez-koszyka = on the table (without a basket).
dnml-umowa-wymiany-pw-zamknij = PW trade agreement — close this window and choose “Trade agreement”
dnml-dar-pw-otwiera-sie = A PW gift opens in the basket — close this window and choose “Give a gift”
dnml-brak-technologii-do-sprzedazy = No technology to sell (the ENGINE provides the list).
dnml-technologia = Technology
dnml-cena = Price ¤
dnml-brak-znanych-wrogow-tej = No known enemies of this civilization.
dnml-cel-wojny = War goal
dnml-lapowka = Bribe ¤
dnml-tryb = Mode
dnml-zadaj-trybutu = Demand tribute
dnml-zaproponuj-trybut-uniknij-wojn = Offer tribute (avoid war)
dnml-kwota-ture = Amount ¤/turn
dnml-czas-tur-0-bezterminowy = Duration (turns, 0 = open-ended)
dnml-reparacje-preset-v1-1 = Reparations ¤ (preset v1.1)
dnml-odmowa-casus-belli = Refusal = casus belli
dnml-trybut-wasala-ture = Vassal tribute ¤/turn
dnml-wasal-zachowuje-terytorium-pla = The vassal keeps its territory · pays tribute every turn
dnml-brak-formularza-dla-tej = No form for this action.
dnml-anuluj = Cancel
dnml-zaproponuj = Propose
dnml-zamknij-okno-i-uzyj = close the window and use the button on the negotiation table.
dnml-ta-akcja-wymaga-koszyka = This action needs a trade basket — close the window and pick it again from the list of deals.
dnml-uzupelnij-wymagane-pola-formul = Fill in the required form fields.
dnml-uzyj-koszyka-wymiany-zamiast = Use the trade basket instead of this form

# src/ui/diplomacyDealDisplay.ts
dddy-na-ture = per turn
dddy-lacznie-turns-przez-turns2 = { $turns } ¤ in total over { $turns2 } { $turns2Num ->
    [one] turn
   *[other] turns
  }
dddy-lacznie-turns-label-przez = { $turns } { $label } in total over { $turns2 } { $turns2Num ->
    [one] turn
   *[other] turns
  }
dddy-dostep = access:
dddy-nieaktualne = (outdated)
dddy-dostep-do-zloza = access to deposit:
dddy-pracy = Labor
dddy-zywnosci = Food
dddy-oferujemy = We offer
dddy-oferuja = They offer
dddy-baza-traktatu-przed-korekta = Treaty base before the Relations adjustment
dddy-baza-basepw = (base { $basePw })
dddy-punkty-wymiany-po-korekcie = Exchange points after the Relations adjustment
dddy-chcemy-w-zamian = We want in return
dddy-w-zamian-prosza = They ask in return
dddy-wymiana-co-ture-przez = Exchange every turn for { $turns } { $turnsNum ->
    [one] turn
   *[other] turns
  }
dddy-wymiana-co-ture = Exchange every turn

# src/ui/scienceHubHud.ts
shhd-wybierz-technologie-z-listy = Choose a technology from the list below
shhd-brak-aktywnego-celu-badan = No active research goal
shhd-tur = turns
shhd-1-tury = 1 turn
shhd-pula = Pool
shhd-eta = ETA
shhd-kliknij-aby-otworzyc-karte = Click to open the technology card
shhd-awans-do-epoki = Advance to the age
shhd-technologie-epoki = Technologies of the age
shhd-wszystkie-odkryte = : all discovered
shhd-brakuje = : missing
shhd-brak-wymogu-cudu-w = No wonder required in this age
shhd-w-budowie = under construction
shhd-jeszcze-nie-zakolejkowany = not queued yet
shhd-cud-epoki = Wonder of the age:
shhd-wystarczy-zbudowac-jeden-z = It is enough to build ONE of the wonders above.
shhd-plan-badan = Research plan
shhd-pusty-kliknij-technologie-na = Empty — click a technology on the list or in the tree to add it to the plan.
shhd-bada-sie = RESEARCHING
shhd-tu-upusc = DROP HERE
shhd-usun-z-planu = Remove from plan
shhd-usun = Remove
shhd-z-planu-badan = from the research plan
shhd-wolne-miejsce = free slot
shhd-badania = Research
shhd-zamknij-esc = Close (Esc)
shhd-zamknij-hub-badan = Close research hub
shhd-drzewo-technologii = Technology tree
shhd-mozesz-wybrac = You can choose
shhd-brak-dostepnych-technologii-w = No technologies available in this age — research the required tech or open the tree.
shhd-wkrotce-zablokowane = Coming soon · locked
shhd-klik-odblokowanej-technologii = Click an unlocked technology = add it to the research plan. The “Card”
shhd-podglad-karty-technologii-esc = = technology card preview. Esc closes the card/hub.
shhd-odblok = Unlocks:
shhd-pozycja = Position
shhd-w-planie-badan = in the research plan
shhd-plan = + PLAN
shhd-karta = Card
shhd-otworz-karte-technologii = Open technology card
shhd-otworz-karte = Open card:
