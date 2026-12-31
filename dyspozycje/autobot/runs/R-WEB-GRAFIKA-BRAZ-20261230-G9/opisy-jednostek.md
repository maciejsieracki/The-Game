# R-WEB-GRAFIKA-BRAZ-20261230-G9 — opisy jednostek (spisane przed kodem)

Wspólne: styl avatara Roblox jak F1041 (zaokrąglone „klocki”, gładkie cieniowanie, twarz z geometrii, kolor
w wierzchołkach, warsztat `kamien-ksztalty-g3.ts`, 2–4 meshe na żeton). Jednostki autorskie j.a.
(1 j.a. = 0,30·HEX_R). Przód modelu = +Z (zwrot, który widok bitwy zakłada dla każdej jednostki), Y w górę,
podstawa na y = 0, korzeń grupy bez obrotu. Obie jednostki mają w danych `Kultura: null`, więc mają jeden
wygląd dla wszystkich cywilizacji i nie dzielą modelu z żadną inną jednostką.

Kolor gracza w obu jest osobnym materiałem (pełny + przyciemniony), w kilku miejscach widocznych z przodu,
z boku, z tyłu i z góry.

## 1. Galera (epoka brązu, Morze Śródziemne; długa łódź wiosłowa mykeńsko-egejska)

Dane: jedyna jednostka morska, ruch 4, atak/obrona 4, walka taranem i abordaż.

- **Sylwetka:** długi, wąski kadłub (ok. 0,96·HEX_R razem z taranem, 0,22·HEX_R szerokości kadłuba, ok. 0,55
  z wiosłami), niskie śródokręcie, wysoko zadarte dziób i rufa; z daleka czyta się jako: taran, czworokątny
  wydęty żagiel, grzebień wioseł, rząd tarcz, zawinięty ogon rufowy.
- **Kadłub:** klockowe klepki w trzech pasach o różnych barwach: smołowane czarnobrązowe dno, ciepłe deski
  śródburcia (na przemian jaśniejsze i ciemniejsze), ciemna listwa odbojowa z kołkami; górny pas burty w
  **kolorze gracza** z jasną listwą nadburcia. Pokład z osobnych desek, podwyższone platformy na dziobie
  i rufie.
- **Dziób:** zakrzywiona w górę dziobnica z brązową nasadką i zwieńczeniem; **oko apotropaiczne** po obu
  stronach (białko, niebieska tęczówka, źrenica, brązowa brew); **trójzębny brązowy taran** przy linii wody
  z brązową tuleją i nitami; spieniona woda przed taranem.
- **Rufa:** **aplustre** — trzy wygięte deski rozchodzące się w wachlarz i zawijające ku przodowi, koniec w
  kolorze gracza; wiosło sterowe na prawej burcie (drzewce, poprzeczny rumpel, szerokie pióro).
- **Maszt i żagiel:** maszt z rozwidloną głowicą i reją w poprzek; wydęty (łukowy) lniany żagiel z pionowymi
  pasami w kolorze gracza i okrągłym emblematem (słońce z brązu), lina dolna, sztagi do dziobu i rufy, szoty
  z rogów żagla; proporzec gracza na topie (najwyższy punkt ok. 0,72·HEX_R, poniżej tabliczki).
- **Wiosła:** po 6 na burtę, drzewce z piórem, dulki na nadburciu, pióra przy wodzie, lekka piana; wszystkie
  w tym samym takcie.
- **Tarcze:** po 5 na burtę, okrągłe, ze skóry z brązowym umbem i nitami, na przemian w kolorze gracza
  i skórzane.
- **Załoga:** po 6 wioślarzy na burtę (klockowe postacie: tors, głowa z oczami i ustami, włosy, ramiona na
  drzewcu wiosła, przepaska gracza na czole, na przemian włosy i lniana czapka; siedzą twarzą ku rufie, czyli
  tyłem do kierunku płynięcia); **sternik** na rufie (tunika gracza, ręka na rumplu); **bębniarz** (nadaje
  rytm) na ławce przed platformą rufową, twarzą do wioślarzy, z bębnem na stojaku i pałeczkami;
  **wojownik na dziobie** w hełmie z brązu z pióropuszem gracza, z włócznią i tarczą, patrzy przed siebie.
- **Poza `atak`:** wiosła w zamachu ku rufie, żagiel pełniejszy.

## 2. Wieża oblężnicza (epoka brązu, Bliski Wschód)

Dane: nie atakuje; podjeżdża pod mur i daje piechocie wejście na koronę (HP 900).

- **Sylwetka:** wysoka, lekko zwężająca się ku górze drewniana wieża na czterech dużych kołach, najwyższa z
  machin (ok. 0,74·HEX_R z pomostem i proporcem); z daleka czyta się jako: koła, trzy kondygnacje, uchylony
  pomost zrzutowy z przodu, blanki na szczycie, proporzec.
- **Podwozie:** ciężkie belki, dwie osie, **4 pełne koła trójdzielne** (deski z widocznymi spoinami,
  poprzeczne listwy, obręcz ze skóry surowej z brązowymi ćwiekami, brązowa piasta).
- **Korpus:** 4 pochylone słupy narożne, na każdej kondygnacji wieniec belek z wystającymi czopami i
  wiązaniami. **Przód** obity mokrymi skórami (łaty w trzech odcieniach, zszyte rzemieniem, przybite
  brązowymi gwoździami) przeciw ogniowi. **Boki** z pionowych desek z okienkami strzelniczymi. **Tył**
  otwarty: drabina przez wszystkie kondygnacje, krzyżulce, pomosty pięter widoczne od środka.
- **Szczyt:** pomost górny nadwieszony (machikuły na wspornikach), drewniany parapet z **zębami blanek**.
- **Pomost zrzutowy:** szeroka kładka z desek z listwami antypoślizgowymi, zawiasy u krawędzi szczytu,
  uchylona do przodu i gotowa do opuszczenia, dwie liny do słupków, brązowe haki na końcu do zaczepienia
  o blanki.
- **Kolor gracza:** wielka płachta z jasnym obszyciem na przodzie, tarcze na bokach i parapecie (na przemian
  z jasnymi), proporzec na maszcie, tuniki i przepaski załogi.
- **Załoga:** na szczycie **łucznik** (naciągnięty łuk, strzała) i **włócznik** z tarczą gotowy przy pomoście;
  w okienku boku widoczna głowa strzelca; z tyłu **dwóch pchaczy** pochylonych nad drągiem, stopy na ziemi.

## Korekty po obejrzeniu zrzutów (przed commitem)

- Galera: 6 wioseł i 5 tarcz na burtę (zamiast 7 i 4) — przy 7 parach rzędy głów zlewały się w jedną bryłę.
- Galera: bębniarz przeniesiony sprzed masztu na rufę (przed masztem zasłaniał go żagiel i nie siedziałby twarzą
  do wioślarzy).
- Galera: wachlarz aplustre leży w płaszczyźnie burty (czytelny z boku), nie rozkłada się na boki.
- Galera (obrona r1): sztag rufowy kończy się w środkowej desce aplustre i przechodzi nad głową sternika; ta deska
  jest wyższa i zawija się nad jego głową (przedtem jej koniec wchodził w tył głowy).
- Galera (obrona r1): wojownik na dziobie stoi obok osi (po lewej burcie, +X), a nie na środku — środkiem idzie
  sztag dziobowy; włócznię trzyma po prawej stronie liny, tarczę po lewej; w pozie `atak` wysuwa się o 0,06 j.a.
  do przodu.
- Galera (runda 2): deski pokładu, obie platformy i ich progi zwężają się wg linii kadłuba i kończą w grubości
  poszycia; wojownik stoi 0,03 j.a. dalej od dziobu niż w rundzie 1, stopy ma zsunięte ku osi względem tułowia
  i z krótszym wykrokiem (w `atak` jeszcze bliżej osi), sternik ma węższy rozstaw. Pokład, platformy i nogi
  załogi mieszczą się w obrysie zewnętrznego poszycia w obu pozach (asercje w `braz-g9-modele-test.cjs`).
- Wieża (runda 3): cały model przeskalowany o 0,91 (wysokość 0,740·HEX_R; tabliczka jednostki zostaje czytelna,
  a z kamery gry wieża nie przewyższa na ekranie Katapulty); na licu
  pomostu zrzutowego dodany pas w kolorze gracza i okucia z brązu.
