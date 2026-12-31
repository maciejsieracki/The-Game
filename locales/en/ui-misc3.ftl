# UI texts moved to Fluent by the i18n codemod (R-CLAUDE-I18N-TEKSTY-UI-B-20261222); English draft.

# src/ui/battleHudTheme.ts
bhte-grupuj = Group
bhte-konnica = Cavalry
bhte-piechota = Infantry
bhte-dystansowe = Ranged
bhte-lucznicy = Archers

# src/ui/scienceHubHud.ts
shhd-pn-t = Science pts/t
shhd-pn = Science pts
shhd-zablokowany = locked

# src/ui/unitRecruitCard.ts
urcd-mln = mln
urcd-tys = k

# src/ui/empireOverlayHud.ts
eohd-zamknij = Close
eohd-imperium = Empire:
eohd-kultury = Culture pts
eohd-miast = cities
eohd-progi-zasiegu = Range thresholds:
eohd-do-progu = To threshold
eohd-miasto = City
eohd-kultura = Culture
eohd-zasieg = Range
eohd-klik = Click
eohd-przy-minimapie-zasieg-na = next to the minimap = range on the map · dblclick = this panel.
eohd-kultura-imperium = Imperial culture
eohd-religia-panstwa = State religion:
eohd-prog-dominacji = Dominance threshold:
eohd-miasta-z-wlasna-wiara = % · cities with their own faith:
eohd-obca = foreign:
eohd-dominujaca = Dominant
eohd-udzial = Share
eohd-religia-imperium = Imperial religion

# src/ui/bottomBarHud.ts
bbhd-wymagaja = require
bbhd-decyzji = a decision.
bbhd-nie-mozesz-zakonczyc-tury = You cannot end the turn:
bbhd-czeka-na-decyzje = is waiting for a decision.
bbhd-czekaja-na-decyzje = are waiting for a decision.
bbhd-inne-czekaja-na-decyzje = more are waiting for a decision.
bbhd-kliknij-wykonaj-aby-przejsc = Click Execute to go to the first one.
bbhd-kliknij-aby-przejsc-do = Click to go to the first one.
bbhd-pokaz = Show
bbhd-blokuja-zakonczenie-tury = Blocking the end of turn
bbhd-wykonaj-2 = Execute
bbhd-zakoncz-ture = End turn
bbhd-tura = Turn

# src/ui/empireMiastaTable.ts
emte-miasto = CITY
emte-obyw = CIT.
emte-ludnosc = POPULATION
emte-wzrost = GROWTH
emte-praca = LABOUR
emte-pieniadz = MONEY
emte-zywnosc = FOOD
emte-surowce = RESOURCES

# src/ui/empireBalance.ts
ebe-bilans-ture = Balance / turn
ebe-praca = Labour
ebe-pieniadz = Money
ebe-nauka = Science
ebe-kultura = Culture
ebe-zywnosc = Food
ebe-skarbiec = Treasury
ebe-nauka-zapas = Science (stock)
ebe-epoka = Era
ebe-badana = Researching

# src/ui/hexContextTooltip.ts
hctp-odblok = unlock.

# src/ui/unitForeignPick.ts
ufpk-hp = HP

# src/ui/cityUnitPick.ts
cupk-hp = HP

# src/ui/mainMenu.ts
mmu-the-game = THE GAME

# src/ui/diplomacyNegotiationModal.ts
dnml-partner = Partner:
dnml-koszyk = (basket).
dnml-ponownie = again.

# src/ui/resourceColors.ts
rcs-praca = Labour
rcs-zywnosc = Food
rcs-skarbiec = Treasury
rcs-nauka = Science
rcs-kultura = Culture
rcs-religia = Religion

# src/ui/powerOverlayHud.ts
pohd-ranking = Ranking

# src/ui/empireDetailTypes.ts
edts-aktywne-spichlerze-krolewskie = Active Royal Granaries paying Salt: { $count }.
edts-solanka-zapasowa = Reserve salt works
edts-armia-poza-wlasnym-terytorium = An army outside its own territory consumes 1 Food pt/turn instead of 2 (empire bonus).
edts-nieaktywna-wymaga-co-najmniej = Inactive — requires at least one Royal Granary with access to Salt in the state storage (5 Salt/turn).
edts-spichlerz-krolewski-sol = Royal Granary · Salt

# src/ui/minimapHud.ts
mhd-zasieg-panstwa-klik = State range (click)
mhd-pokaz-trasy-handlowe-klik = Show trade routes (click)
mhd-minimapa-czeka-na-dane = Minimap — waiting for MAP data

# src/ui/hudChip6c.ts
hcc-brutto-gross-netto = GROSS { $gross } → NET

# src/ui/unitPanelHud.ts
uphd-hp = HP

# src/ui/buildStampToggle.ts
bste-informacja-o-wersji-builda = Build version information
bste-ukryj-informacje-o-wersji = Hide version information
bste-pokaz-informacje-o-wersji = Show version information

# src/ui/formatCompactNumber.ts
fcnr-dokladnie = Exactly:

# src/ui/perfReport.ts (R-CLAUDE-D5-I18N-RAPORT-CZASOW-20261231): map load timing report.
prr-title = === Civ — map loading time report ===
prr-date = Date: { $value }
prr-meta-size = size: { $label }
prr-meta-shape = shape: { $label }
prr-hexes-line = { $hexes } hexes · overlays { $overlays }
prr-error = ERROR buildScene: { $error }
prr-gen-head = GENERATOR (ms):
prr-river-off = {"  "}Rivers (gen): OFF
prr-river-main = {"  "}Rivers (gen): MAIN ONLY (riverGenPhase=main)
prr-river-main-medium = {"  "}Rivers (gen): MAIN + MEDIUM (riverGenPhase=main+medium)
prr-no-data = {"  "}(no data)
prr-sum = TOTAL: { $ms } ms
prr-scene-head = SCENE (ms):
prr-scene-hexes = Hexes: { $ms } ms
prr-scene-coast = Coast: { $ms } ms
prr-scene-overlays = Overlays: { $ms } ms
prr-scene-rivers = Rivers: { $ms } ms
prr-scene-tail = Finish: { $ms } ms
prr-sum-all = TOTAL (generator + scene): { $ms } ms
prr-hexes-detail-head = Hexes — sub-stages (ms):
prr-hexes-alloc = alloc={ $alloc } prisms={ $prisms } relief={ $relief }
prr-hexes-loop = styled={ $styled } coast={ $coast } desert={ $desert } fin={ $fin }
prr-overlays-detail-head = Overlays — sub-stages (ms):
prr-ov-a = scalMerge={ $merge } instances={ $instances }
prr-ov-b = collapsed={ $collapsed } skipMerged={ $skipMerged }
prr-ov-c = skipLight={ $skipLight }
prr-post-head = AFTER SCENE / WHOLE (ms):
prr-handoff = Handoff from worker (above gen phases): { $ms } ms
prr-post-scene = After scene / finishLoading: { $ms } ms
prr-wall = WALL-CLOCK (New game → hide overlay): { $ms } ms
prr-unmeasured = Unmeasured (wall − sum of phases): { $ms } ms
prr-steps-head = POST-SCENE — sub-steps (ms):
prr-sum-steps = TOTAL sub-steps: { $ms } ms
prr-build-stamp = Build stamp: { $stamp }
prr-title-short = Last map timings
prr-chip-title = Show the map loading timing report
prr-close = Close
prr-download = Download again
prr-file-size-default = map
prr-file-shape-default = world
prr-file-unknown = unknown
prr-file-prefix = civ-perf-report-
prr-date-locale = en-US
