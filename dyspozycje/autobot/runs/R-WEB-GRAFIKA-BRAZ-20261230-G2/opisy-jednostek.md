# R-WEB-GRAFIKA-BRAZ-20261230-G2 — opisy jednostek (przed kodem)

Wzorzec stylu: F1041 (commit a3e12ef35), grupa G3 (Łuczniki egipski i sumeryjski, Rydwan na wołach).

## Wspólne dla trzech jednostek

- Bryły: warsztat `kamien-ksztalty-g3.ts` (plik wspólny, tylko import, bez zmian). Zaokrąglone „klocki", gładkie cieniowanie, kolor w wierzchołkach.
- Jednostka autorska „j.a." = 0,30·HEX_R (ta sama co u łuczników i wołów z F1041), więc skala figur zgadza się między epokami.
- Człowiek: duża zaokrąglona głowa (klocek 0,62 x 0,56 x 0,56 j.a.), twarz z geometrii (białka, tęczówki, źrenice z błyskiem, powieki, brwi, nos, usta, uszy), pięści obejmujące broń, osobne palce u stóp lub sandały.
- Kolor gracza: osobne materiały bez koloru w wierzchołkach (kolor gracza i jego ciemniejszy odcień).
- Metal tylko tam, gdzie uzasadnia go epoka brązu (groty, okucia, wędzidło, sztylet). Żadnego żelaza.
- Żeton po scaleniu: najwyżej 4 meshe / 4 materiały (matowy, brąz, kolor gracza, kolor gracza ciemny); budżet do 30 tys. trójkątów (limit przyjęty w F1041).
- Front = +Z, lewa ręka = +X, podstawa na y = 0, korzeń w skali 1. Nazwy eksportów bez zmian.

## 1. Łucznik nubijski (kultura Egipt, zastępuje Łucznika)

- Sylwetka: szczupły, wyprostowany łucznik w pełnym naciągu; dominanta to DŁUGI prosty łuk prosty (self bow) od ziemi do ponad głowę, wyraźnie wyższy niż u Egipcjanina z epoki kamienia; nad głową jedno pionowe pióro.
- Proporcje: głowa duża (klocek 0,62 j.a.), tułów węższy u pasa niż w barkach, nogi w wykroku (lewa do przodu), czubek łuku ok. 2,3 j.a., pióro ok. 2,45 j.a.
- Skóra: ciemna, ciepły brąz (0x74462a, cień 0x4c2b19); oczy z jasnymi białkami, ciemne brwi, czerwonobrązowe usta.
- Głowa: krótkie kręcone włosy (gęste drobne loki na kopule), skórzana opaska (0x4a331b), jedno strusie pióro (kremowe 0xeae3d2 z ciemną końcówką 0x8c7c64) pionowo z prawej strony opaski; kolczyk z kości słoniowej.
- Strój: skórzana przepaska biodrowa (0xb48c58, cień 0x7c5c36) z frędzlami (0x5a3f24) i węzłem na boku; boso, rzemyk na kostkach; goły tułów; na szyi sznur paciorków z muszli.
- Broń i chwyt: łuk z ciemnego drewna (0x6f4e2c) z owijkami ze ścięgna (0xd8cba8), napięta jasna cięciwa; lewa pięść na majdanie, prawa na cięciwie przy piersi (twarz odsłonięta); strzała z BRĄZOWYM grotem liściastym (jedyny metal); karwasz skórzany na lewym przedramieniu; bransoleta kościana na prawym.
- Kołczan: ciemna skóra (0x6b4a28), skośnie na plecach, rzemień przez pierś i plecy, strzały z lotkami.
- Tarcza: mała tarcza z bydlęcej skóry (0x8a3a26, ciemniejsza obwódka 0x5a2416, jaśniejsze łaty, szew pionowy) przewieszona nisko na plecach.
- Kolor gracza: szarfa na biodrach nad przepaską z dwoma końcami z boku oraz lotki wszystkich strzał.
- Tył: włosy, węzeł opaski, kołczan ze strzałami, tarcza, węzeł szarfy, frędzle przepaski.

## 2. Konnica (epoka brązu)

- Sylwetka: mały krępy koń bułany z krótkimi nogami i dużym łbem, jeździec w wełnianej tunice z krótką włócznią pionowo w prawej ręce; koń w lekkim kroku (jedna przednia noga uniesiona). Ustawienie 3/4 (obrót wewnętrzny 1,02 rad jak w poprzedniej wersji).
- Proporcje: grzbiet konia ok. 1,2 j.a., czubek czapki ok. 2,45 j.a., grot włóczni ok. 2,9 j.a.; jeździec w skali 0,86 (jak woźnica z F1041); stopy zwisają poniżej linii brzucha.
- Koń: sierść bułana (0xb08a52), jaśniejszy brzuch, ciemne pęciny i pręga grzbietowa (0x6d4c26), krótka stojąca grzywa-szczotka i ogon (0x3a2917), kopyta 0x3a2c1c; wyraźne oczy z błyskiem, chrapy, stojące uszy, grzywka.
- Rząd: czaprak (derka) z popręgiem, napierśnik, poślisnik do ogona; BEZ strzemion i BEZ siodła z łękami; uzda (nachrapnik, pas policzkowy, nagłówek) z brązowym wędzidłem i dwoma pierścieniami, wodze do LEWEJ dłoni.
- Jeździec: wełniana tunika do połowy uda (0xc2a066, fałdy i rąbek 0x977a48), krótkie rękawy, pas skórzany (0x6b4a28) z brązową klamrą, gołe łydki, sandały z rzemieniami; filcowo-skórzana czapka, pełna kopuła (0xa07c4e); krótkie ciemne włosy i mała broda.
- Broń: krótka włócznia (drewno 0x7a5c3a) z brązowym grotem liściastym w tulejce i oplotem rzemiennym; brązowy sztylet w skórzanej pochwie przy lewym biodrze.
- Kolor gracza: czaprak z dużymi płachtami na bokach konia (dobrze widoczny z góry), ciemniejsze lamówki, opaska na czapce.
- Tył: czaprak, poślisnik, ogon, plecy jeźdźca z pasem, węzeł opaski.
- Zakazy: strzemiona, siodło z drzewem, ostrogi, podkowy, żelazo, zbroja, pióropusz.

## 3. Taran okuty (epoka brązu)

- Sylwetka: niska, ciężka machina na CZTERECH grubych kołach tarczowych, nad nią dwuspadowy dach ze skór na kozłach w kształcie litery A, kłoda z dużą brązową głowicą wystaje daleko przed dach.
- Proporcje: szerokość ok. 1,3 j.a., kalenica ok. 1,75 j.a., proporzec ok. 2,3 j.a., kłoda ok. 1,9 j.a. długości; koła o promieniu 0,3 j.a.
- Koła: pełne, trójdzielne (dwie widoczne spoiny na licu), opona z surowej skóry, wystająca piasta z brązowym pierścieniem, stałe osie; ŻADNYCH szprych.
- Rama: ociosane belki (0x7a5c3a) i ciemniejsze (0x4a3018), brązowe okucia w czterech narożnikach, wiązania rzemienne w węzłach.
- Kłoda: gładko ociosana (0x6d5232), brązowe opaski; głowica: tępa brązowa nasadka (0xbe8b3e, cień 0x8a5f28) z pierścieniem zaciskowym i czterema brązowymi langietami; BEZ baraniego łba.
- Zawieszenie: dwie skórzane kołyski wokół kłody, liny do kalenicy.
- Dach: dwie połacie ze skór w dwóch odcieniach (0x9a6a42, 0x7a5232) z łatami i szwami, kalenica i łaty, zwisy z przodu i z tyłu, boczna płachta; BEZ wieży.
- Wleczenie: z przodu dyszel z poprzeczką, z tyłu dwa drągi do pchania z poprzeczką.
- Załoga: brak (jak w poprzedniej wersji i w taranie kamiennym).
- Kolor gracza: proporzec na maszcie z tyłu, płachta na burcie +X (to samo miejsce co przedtem), dwa oploty na kłodzie (te same miejsca co przedtem).
- Tył: otwarty koniec z kłodą, drągi do pchania, maszt z proporcem.
