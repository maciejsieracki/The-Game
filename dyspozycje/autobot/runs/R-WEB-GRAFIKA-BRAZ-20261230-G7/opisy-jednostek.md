# Opisy jednostek G7 (R-WEB-GRAFIKA-BRAZ-20261230-G7)

Napisane przed kodem. Styl i proporcje jak w F1041 (`kamien-roblox-g1.ts`) i G1 brązu (`braz-roblox-avatar.ts`,
kopia bajt w bajt z commita 9442d7bb0 — patrz raport).

## Wspólne

- Wzrost ok. 2,0 j.m. (skala 0,33·HEX_R), stopy na y = 0, przód = +Z, lewa ręka = +X (tarcza), prawa = −X (broń).
- Głowa 0,57 × 0,53 × 0,52 z twarzą z geometrii (oczy z błyskiem, brwi, nos, usta), grube zaokrąglone kończyny,
  pięść obejmuje trzonek. Brąz = osobny, błyszczący mesh; kolor gracza = osobny mesh (odcień 0,62 na węzłach i końcach).
- Żeton to 3 meshe (ciało, kolor gracza, brąz), geometrie wspólne dla wszystkich żetonów typu, LOD z dalekim zakresem.
- Zero żelaza i stali.

## 1. Piechota hetycka (Hetyci, włócznik, „piechota fortyfikacyjna Anatolii”)

Znaki rozpoznawcze (reliefy hetyckie — Brama Królewska w Hattusie, egipskie przedstawienia spod Kadesz):
**długie czarne włosy z grubym warkoczem na plecach**, **gładko ogolona twarz**, **buty z zadartymi czubkami**,
**tarcza ósemkowa**, brązowy hełm stożkowy z osłonami policzków i **długim ogonem pióropusza** spływającym na plecy.

- Sylwetka: stoi w lekkim wykroku, włócznia pionowo w prawej ręce, wyższa od głowy; tarcza ósemkowa (ok. 0,9 j.m.
  wysokości) z przodu po lewej, odchylona na zewnątrz, żeby twarz i tors były widoczne.
- Głowa: hełm — stożkowa czasza z brązu z żebrem, obręcz, dwa płaskie nausznice/policzki, nakarczek; na szczycie
  tulejka i pióropusz w kolorze gracza, spływający łukiem do łopatek. Czarne włosy spod hełmu, warkocz z
  obwiązaniami do pasa. Bez brody, spokojne usta.
- Strój: kremowa wełniana tunika do kolan z krótkimi rękawami; u dołu pas w czerwono-brązowe zygzaki (motyw
  anatolijski) i lamówka w kolorze gracza; **szeroki pas z brązowych płytek** z nitami; szarfa w kolorze gracza
  z węzłem z boku.
- Uzbrojenie: włócznia z liściastym brązowym grotem i tylcem, wiązania; sierpowaty toporek (brąz) za pasem na
  prawym biodrze; tarcza ósemkowa obszyta skórą, brązowy okuty brzeg, pole w kolorze gracza, brązowy pionowy
  grzbiet z umbem, łaty sierści.
- Buty: skórzane, z podniesionym, zawiniętym czubkiem i sznurowaniem.
- Kolor gracza: pióropusz, pole tarczy, szarfa, lamówka tuniki, obwiązanie włóczni.

## 2. Wojownik fenicki (Fenicjanie, lekka piechota; w grze typ Swordsman, zastępuje Wojownika z mieczem i tarczą)

Znaki rozpoznawcze: **purpura tyryjska**, **wysoka stożkowa czapka** (figurki z Byblos i Sydonu), **długa spiczasta
kręcona broda**, złoty (brązowy) kolczyk, **tarcza z malowanym „okiem”** jak na dziobach fenickich statków,
zwój liny i mieszek kupiecki.

- Sylwetka: smukły, wysoka czapka wydłuża go ponad inne; miecz w prawej ręce wysunięty w przód-bok, okrągła tarcza
  z okiem z przodu po lewej.
- Głowa: wysoka stożkowa czapka z kremowego filcu z pasem w kolorze gracza i dwiema purpurowymi obwódkami,
  zaokrąglony czubek z brązowym guzem (zawinięty koniec z pierwszego szkicu dawał „czapkę krasnala” i został
  usunięty po obejrzeniu zrzutu); czarne kręcone włosy po bokach i na karku; długa broda w trzech rzędach loków, zwężona ku dołowi, wąsy;
  kolczyk z brązu przy uchu.
- Strój: purpurowa tunika do kolan z fioletowym ciemniejszym obszyciem i frędzlami w kolorze gracza; lniany napierśnik
  (jasny, pikowany w pionowe pasy) na szelkach z brązową płytką na piersi; skórzany pas, szarfa gracza; na lewym
  biodrze zwój konopnej liny, na prawym mieszek z rzemieniem. Sandały.
- Uzbrojenie: krótki liściasty miecz z brązu (klinga z ością), jelec i głowica z brązu; **zmiana względem starego
  modelu**: stary trzymał włócznię, a w units.json jednostka ma typ Swordsman i zastępuje Wojownika z mieczem i
  tarczą (historia: „włócznia lub miecz”).
- Tarcza: okrągła, pole w kolorze gracza, brązowy brzeg i koncentryczny pierścień, na środku białe „oko” ze
  źrenicą i ciemną kreską (oculus), nity.
- Kolor gracza: pole tarczy, pas czapki, szarfa, frędzle tuniki.

## 3. Piechota induska (Harappa, włócznik; „wyrównana obrona i atak”)

Znaki rozpoznawcze (figurka „Króla-Kapłana”, terakoty z Mohendżo-Daro): **przepaska na czole z okrągłym krążkiem**,
**włosy w węźle z tyłu**, **broda bez wąsów**, **chusta przez lewe ramię z motywem trójlistka**, dużo bransolet
i naszyjnik z karneolu, bawełniane dhoti, bose stopy.

- Sylwetka: w głębokim wykroku, włócznia w prawej ręce trzymana nisko, grotem w przód-górę (pchnięcie); mała
  okrągła tarcza pleciona po lewej. Lżejszy i niższy w zarysie niż strażnik.
- Głowa: ciemniejsza karnacja, czarne włosy gładko do tyłu i węzeł, opaska z krążkiem z brązu i karneolu w środku,
  końce opaski na karku (kolor gracza), krótka broda pod brodą bez wąsa.
- Strój: nagi tors (mięśnie), chusta z ukośnym biegiem z lewego barku pod prawe ramię, z rzędem trójlistków w
  kolorze gracza; białe dhoti z fałdami i przeplotem między nogami; szeroka szarfa gracza; opaski na ramionach z
  brązu, rzędy bransolet na przedramionach, bransoletki na kostkach.
- Uzbrojenie: włócznia z liściastym brązowym grotem z żebrem; tarcza pleciona (spirala trzciny), brzeg ze skóry,
  środek w kolorze gracza z brązowym guzkiem.
- Kolor gracza: trójlistki, szarfa, końce opaski, środek tarczy, wstążka włóczni.

## 4. Strażnik bram Harappy (Harappa, włócznik; „obrona > atak”)

Znaki rozpoznawcze: **wielka wysoka tarcza z motywem muru z wypalanej cegły** (miasta-plany z bramami),
**turban z karneolowym klejnotem**, pikowany skórzany kaftan, włócznia oparta pionowo jak u wartownika,
topór z miedzi za pasem.

- Sylwetka: szeroka, statyczna postawa w rozkroku; tarcza od kolan do brody zasłania lewą stronę; włócznia pionowo,
  tylcem przy stopie — „brama zamknięta”.
- Głowa: biały zawój z trzech skrętów, pas w kolorze gracza i klejnot z karneolu w brązowej oprawie nad czołem;
  pełna krótka czarna broda, zacięte usta.
- Strój: długa biała bawełniana tunika do łydek z karneolowym pasem u dołu; skórzana kamizela pikowana w romby
  (brązowe nity); pas z brązową klamrą, szarfa gracza; naszyjnik karneol-turkus; sandały i opaski na łydkach.
- Uzbrojenie: włócznia z grotem i tylcem z brązu; topór miedziany za pasem; tarcza prostokątna z zaokrąglonym
  szczytem, drewniana rama, pole z cegieł (dwa odcienie gliny, spoiny), poziomy pas w kolorze gracza, brązowe
  guzy w rogach, uchwyt od tyłu.
- Kolor gracza: pas na turbanie, pas na tarczy, szarfa.

## 5. Halabardnik Shang (Chiny, „sztylet-topór ge; lamelarny pancerz lakier-czerwony + chiński hełm”)

Znaki rozpoznawcze (brązy z Anyang): **ge — poziome ostrze osadzone poprzecznie z trzonem (nei) wystającym z
drugiej strony**, **hełm z brązu z maską taotie na czole** i tulejką na pióropusz, czerwona laka, pas z
kwadratowym meandrem (leiwen), okrągłe lustro z brązu na piersi.

- Sylwetka: w wykroku, ge trzymany oburącz po skosie przed ciałem, ostrze wysoko po prawej, obok głowy.
- Głowa: hełm — czasza z brązu z żebrem, maska taotie (szerokie czoło, para oczu i rogów), nausznice, nakarczek w
  czerwonej lace; tulejka i pióropusz w kolorze gracza. Czarne włosy, cienki wąs i mała bródka.
- Strój: lamelkowy pancerz (rzędy czerwonych płytek z czarnym wiązaniem), lustro z brązu, naramienniki lamelkowe,
  ciemna szata do kolan z jasnym meandrem przy dole, czarne buty; szarfa gracza.
- Uzbrojenie: długie drzewce (czerwona laka), ostrze ge z żebrem i nei z tyłu, wiązania, kita gracza pod ostrzem,
  okucie dolne z brązu. Bez tarczy (jak w poprzednim modelu).
- Kolor gracza: pióropusz, kita ge, szarfa, obszycie naramienników.

## 6. Hu Ben Wei — Gwardia Tygrysa (Chiny, SUPER-jednostka, gwardia przyboczna)

Znaki rozpoznawcze: **kaptur z tygrysiej skóry** (uszy, pręgi, biały pysk i kły nad czołem), **płaszcz ze skóry
tygrysa** z ogonem, **halabarda ji** (grot włóczni + boczne ostrze sierpowe), **tarcza z pyskiem tygrysa**,
**sztandar na plecach** (znak super-jednostki).

- Sylwetka: szersza i wyższa niż zwykła piechota: sztandar na plecach sterczy nad głową, ji pionowo w prawej ręce,
  tarcza z tygrysem po lewej.
- Głowa: kaptur tygrysi pomarańczowy z czarnymi pręgami, uszy z białym środkiem, oczy i pysk nad czołem, dwa kły
  opadające na skronie; brązowa obręcz. Groźne brwi, krótka czarna bródka.
- Strój: czarny lakowany pancerz lamelkowy z brązowymi płytkami i czerwonym wiązaniem, naramienniki w tygrysie
  pręgi, czerwona szata z meandrem, brązowe karwasze i nagolenniki, czarne buty; szarfa gracza.
- Uzbrojenie: ji — drzewce, brązowy grot, sierpowe ostrze boczne, czerwony i graczowy chwost; tarcza prostokątna o
  zaokrąglonych rogach, pole w kolorze gracza, duży pomarańczowy pysk tygrysa z pręgami, kłami i oczami.
- Sztandar: drzewce za plecami, chorągiew w kolorze gracza z czarnymi pręgami i brązowym grotem na szczycie.
- Kolor gracza: chorągiew, pole tarczy, szarfa, chwost ji, obszycie płaszcza.
