# R-WEB-GRAFIKA-BRAZ-20261230-G5 — opisy jednostek (spisane przed kodem)

Źródła: `gra/data/units.json` (pola `Uwagi`, `Historia`, `Opis`, `Nacja`, statystyki), dotychczasowe modele
(`gra/src/render/jednostki-p4-melee.ts`, `units.ts` — `buildMedjay`), wzorzec stylu z F1041 (`kamien-roblox-g1.ts`).

## Zasady wspólne

- Styl avatara Roblox jak w F1041: duża głowa (ok. 1/4 wzrostu), zaokrąglone bryły, twarz z brwiami, tęczówką
  i błyskiem, wyraźne palce, sandały z rzemieniami. Gładkie cieniowanie, bez tekstur.
- Wzrost ciała ok. 2.0 j. modelu (ok. 0.66 HEX_R), stopy na y = 0, przód +Z, lewa ręka = +X (tarcza/łuk),
  prawa = -X (broń).
- Brąz i złoto w osobnym, połyskliwym meshu; kolor gracza w osobnym meshu (materiał = kolor gracza).
- Żeton: najwyżej 3 meshe (ciało / kolor gracza / metal), geometrie wspólne, LOD daleki w tym samym buforze.
- Kolor gracza widoczny z przodu, z tyłu i z kamery gry (52°).
- Sześć sylwetek musi się różnić przede wszystkim: nakryciem głowy, kształtem tarczy i bronią.

## 1. Wojownik mykeński (Grecja)

- **Sylwetka:** ciężki, „opancerzony”; najszersze barki w grupie i wielka tarcza ósemkowa po lewej.
- **Hełm z kłów dzika:** skórzana czapa stożkowata, 4 poziome rzędy zakrzywionych płytek z kłów, w kolejnych
  rzędach łuk skierowany na przemian w lewo i w prawo; na szczycie tulejka z kitą w kolorze gracza;
  skórzane policzki z rzędem małych kłów.
- **Pancerz (wzór z Dendry):** brązowy kirys, wysoki kołnierz-gorget, duże zaokrąglone naramienniki, trzy
  brązowe obręcze na biodrach (spódnica płytowa), brązowe nagolennice.
- **Strój:** ochrowa tunika, lamówka w kolorze gracza, sandały.
- **Broń:** brązowy miecz typu Naue II (liściasta klinga z żebrem, rękojeść z okładziną z kości) w prawej ręce,
  wzniesiony do pchnięcia; pochwa na rzemieniu przez pierś.
- **Tarcza:** ósemkowa, od kolan po bark, wypukła, obita skórą wołową w jasne i ciemne łaty (jak na freskach),
  brązowe obrzeże, żebro pionowe, w talii pas i medaliony w kolorze gracza.
- **Twarz:** broda bez wąsów (moda mykeńska), długie ciemne włosy na karku.

## 2. Wojownik Sherden (Ludy Morza, najemnik)

- **Sylwetka:** rogaty hełm z dyskiem — znak rozpoznawczy z reliefów z Medinet Habu; długi miecz wzniesiony.
- **Hełm:** brązowa bania, obręcz z nitami, dwa rogi wygięte w półksiężyc, na szczycie trzpień z dużym dyskiem
  zwróconym licem do przodu, nakarczek.
- **Pancerz:** skórzany, z poziomymi pasami (płyty na piersi), naramiennik, karwasze.
- **Strój:** tunika morski turkus, kilt z dłuższym trójkątnym klinem pośrodku i chwostem (jak na reliefach),
  lamówki, chwost i szarfa w pasie w kolorze gracza (szarfa dodana po pomiarze widoku z tyłu).
- **Broń:** długi prosty miecz z brązu — szeroka nasada, długie trójkątne ostrze z żebrem, rękojeść z gałką;
  trzymany wysoko do cięcia z góry.
- **Tarcza:** okrągła, lico w kolorze gracza, obrzeże brązowe, pierścień brązowych guzów i umbo.
- **Twarz:** wąsy i krótka bródka, zacięta mina.

## 3. Wojownik z khopesh (Egipt)

- **Sylwetka:** lekka, egipska; sierpowaty miecz wysoko nad ramieniem, tarcza o kształcie łuku (płaski dół).
- **Nakrycie:** niebieska korona wojenna (khepresh) — zachowana, żeby nie rozbić pary z „Wojownikiem z żelaznym
  khopesh”; złota opaska, złote krążki, kobra (ureusz) na czole, wstęgi na karku.
- **Twarz:** gładko ogolona, oczy obwiedzione czarną kreską (kohl), krótkie czarne włosy nie wystają: równy
  czepiec na potylicy tuż nad powierzchnią głowy; pod koroną niebieski czepiec (nad opaską nie widać skóry).
- **Strój:** szeroki kołnierz usekh (złoto, turkus, kolor gracza), skrzyżowane skórzane pasy z brązowymi łuskami
  na torsie, biały plisowany kilt (shendyt) z trapezowym fartuchem, pas i poła w kolorze gracza, sandały.
- **Broń:** khopesh — rękojeść, prosty trzon, szeroki sierpowaty łuk z ostrzem na wypukłej stronie i czubkiem
  zawiniętym do tyłu (jeden wyraźny kształt, nie ciąg klocków).
- **Tarcza:** egipska — zaokrąglony wierzch, płaski dół, skóra wołowa z łatami, pas w kolorze gracza, brązowy
  guz.
- **Kolor gracza:** fartuch, pas z połami, pas na tarczy, wstawki kołnierza.

## 4. Medżaj (Gwardia Faraona) — super-jednostka

- **Rola wg danych:** łucznik dystansowy („Podstawowa broń to łuk”, w zwarciu krótkie włócznie, pałki, sztylety).
  Dotychczasowy model trzymał khopesz i tarczę — nie pasował do gry. Nowy trzyma łuk.
- **Sylwetka:** wysoki, dostojny gwardzista: dwa strusie pióra, lamparcia skóra przez ramię, długi łuk w lewej,
  krótka włócznia w prawej (postawa warty).
- **Głowa:** karnacja nubijska, krótkie kręcone włosy, szeroka złota diadema z klejnotem w kolorze gracza,
  dwa białe pióra z czubkami w kolorze gracza, duże złote kolczyki-obręcze; bez brody.
- **Strój:** szeroki złoty kołnierz usekh z pasami w kolorze gracza, lamparcia skóra z łbem na lewym barku
  i ogonem z tyłu, złote bransolety na ramionach, nadgarstkach i kostkach, długi biały kilt z fartuchem
  w kolorze gracza i złotym obrzeżem, sandały ze złotymi sprzączkami.
- **Broń:** łuk refleksyjny (dwa wygięcia, złote okucia, napięta cięciwa), kołczan na plecach z lotkami
  w kolorze gracza, krótka włócznia z brązowym grotem, pałka z gruszkowatą głowicą i sztylet za pasem.
- **Odróżnienie od Łucznika nubijskiego:** złoto, lampart, dwa pióra, włócznia, kilt do kolan i sandały
  zamiast skórzanej przepaski, bosych stóp i jednego pióra.

## 5. Wojownik tyrreński (Tursza, przodkowie Etrusków)

- **Sylwetka:** abordażowy rębacz: szpiczasty hełm z grzebieniem, wielki topór oburącz nad prawym barkiem.
- **Hełm:** wysoki, szpiczasty, brązowy, z gałką, grzebień przód–tył w kolorze gracza, policzki.
- **Pancerz:** okrągły brązowy napierśnik-medalion (kardiofylaks) na skórzanych pasach, szeroki skórzany pas.
- **Strój:** tunika morski granat, lamówka w kolorze gracza, sandały, opaski na ramionach.
- **Broń:** oburęczny topór z brązu — długie stylisko, szerokie półksiężycowate ostrze, obuch, chwost w kolorze
  gracza pod głowicą.
- **Tarcza:** okrągła, przewieszona na plecach, lico w kolorze gracza, brązowe obrzeże i guzy.
- **Twarz:** pełna broda, groźne brwi.

## 6. Wojownik szekelesz (Szekelesz, włócznik)

- **Sylwetka:** obronny włócznik: miękka czapka z frędzlami opadającymi na kark, żebrowany napierśnik,
  długa włócznia trzymana poziomo przy biodrze, okrągła tarcza z jednym umbem.
- **Nakrycie:** skórzana czapka, szeroka opaska w kolorze gracza z medalionami, wieniec skórzanych frędzli
  dookoła tyłu i boków głowy (nad twarzą odsłonięte).
- **Pancerz:** napierśnik z ukośnych pasów w kształcie odwróconego V (żebra), brązowe naramienniki.
- **Strój:** tunika morska zieleń, kilt z frędzlami, sandały.
- **Broń:** włócznia z brązowym liściastym grotem i tylcem, pchnięcie podręczne.
- **Tarcza:** okrągła, lico w kolorze gracza z jasnym pierścieniem, brązowe obrzeże i umbo.
- **Twarz:** same wąsy, bez brody.
