# R-WEB-GRAFIKA-BRAZ-20261230-G8 — opisy jednostek (spisane przed kodem)

Źródła: `gra/data/units.json` (nazwy PL/EN, `Typ`, `Uwagi`, `Historia`), dotychczasowe modele
(`jednostki-p57-wlocznie-machiny.ts` — Impi, `jednostki-p2-inka.ts` — topornik i procarz,
`jednostki-p8b-rozni.ts` — champi, `units.ts` — uThulwana i Królewska Gwardia), wzorzec stylu
`kamien-bazowe-opus5.ts` / `kamien-roblox-g1.ts` (F1041).

## Zasady wspólne

- Styl avatara Roblox jak w F1041: duża głowa (ok. 1/4 wzrostu), zaokrąglone bryły, malowana twarz
  (białka, tęczówki, błysk, brwi, nos, usta), pięści obejmujące broń, gładkie cieniowanie, bez tekstur.
- Wzrost ciała ok. 2.0 j. modelu (ok. 0.66 HEX_R), stopy na y = 0, przód +Z, lewa ręka = +X
  (tarcza), prawa = -X (broń). Nakrycie głowy może wystawać ponad 2.0.
- Żeton: 2 meshe (kolory wierzchołków / kolor gracza), geometrie wspólne dla wszystkich graczy,
  wersja daleka (LOD) w tym samym buforze, jak F1041.
- Ozdoby leżą NA powierzchni (opaski, włosy i naszywki liczone z kształtu głowy i tułowia), żeby
  nic nie wisiało w powietrzu i nic nie przebijało.
- Kolor gracza widoczny z przodu, z tyłu i z kamery gry (52°).
- Sześć sylwetek różni się przede wszystkim: nakryciem głowy, tarczą, bronią i pozą.

## Zulusi (skóra ciemnobrązowa, boso, nagi tors)

### 1. Impi — młody pułk, szybka piechota włócznicza
- **Poza:** wypad do przodu (lewa noga wykroczna), biodra nisko; pchnięcie iklwa od dołu.
- **Głowa:** krótkie czarne włosy; opaska `umqele` z futra wydry (ciemny brąz) z koralikową nicią
  w kolorze gracza; klapki `amabheqe` przy policzkach; pęk długich, opadających ku tyłowi CZARNYCH piór
  (wikłacz — pióra młodych pułków). Twarz: okrzyk bojowy (otwarte usta, zęby), ściągnięte brwi,
  biała kreska pod oczami.
- **Tors:** nagi; na piersi ukośny rzemień i naszyjnik z koralików.
- **Biodra:** pas `umutsha`; z przodu fartuch `isinene` z kręconych ogonków (pasma futra) i płat w kolorze
  gracza; z tyłu szeroki płat cielęcej skóry `ibheshu` z obszyciem w kolorze gracza.
- **Ozdoby:** białe kity `amashoba` (krowie ogony) na ramionach i pod kolanami, opaski w kolorze gracza.
- **Broń:** `iklwa` — krótki, gruby drzewiec, bardzo szeroki i długi brązowy grot z żebrem, owijka przy
  nasadzie; w prawej. Za pasem maczuga `iwisa` (knobkerrie) z kulistą głowicą.
- **Tarcza:** duża owalna `isihlangu` ze skóry bydlęcej CIEMNEJ z białymi łatami (znak młodego pułku),
  przez środek dwa pionowe rzędy przeplecionych pasków skóry (w kolorze gracza), z tyłu drzewiec
  `umgobo` wystający nad i pod tarczę, na czubku kita z futra w kolorze gracza.

### 2. uThulwana (Białe Tarcze) — elitarny pułk żonatych weteranów (super)
- **Poza:** wyprostowana, dumna; tarcza po lewej, iklwa pionowo w prawej, lekki rozkrok.
- **Głowa:** `isicoco` — czarny, woskowany pierścień na czubku głowy (znak żonatego); opaska z lamparciej
  skóry (żółta w czarne cętki) z klapkami; JEDNO długie pióro żurawia rajskiego (szaroniebieskie) z przodu
  i kępy białych strusich piór po bokach. Twarz z krótką brodą, spokojna.
- **Tors:** nagi; szeroki kołnierz z białych ogonów krowich opadający na pierś i plecy (`umnqwazi`/
  `amashoba`), naszyjnik `iziqu` z drewnianych paciorków (odznaka odwagi).
- **Biodra:** gęsta spódniczka z ogonków (biało-brązowa), tylny płat lamparci.
- **Ozdoby:** bujne białe kity na ramionach, przy nadgarstkach i pod kolanami.
- **Tarcza:** BIAŁA, większa niż u Impi (od kostek po brodę), nieliczne rude łaty, paski w kolorze gracza,
  drzewiec z kitą.
- **Broń:** iklwa w prawej, knobkerrie za pasem.
- **Sztandar (znak super jednostki):** włócznia-sztandar na plecach z proporcem w kolorze gracza
  i białym ogonem na grocie.

## Inkowie (skóra miedziana, sandały `usuta` z rzemieniami, czarne proste włosy)

### 3. Wojownik z toporem — ofensywna piechota
- **Poza:** zamach toporem znad prawego barku, lewa z małą tarczą z przodu, wykrok.
- **Głowa:** pleciony trzcinowo-drewniany hełm (okrągły, z obręczą), z kitą z piór w kolorze gracza;
  włosy z boków i z tyłu pod hełmem; pod brodą rzemień.
- **Strój:** bordowa tunika `unku` bez rękawów do kolan, ochrowy pas z rombami (tocapu), dolny pas
  w kolorze gracza; pikowany bawełniany napierśnik (przeszycia pionowe); pas `chumpi`; z tyłu krótki
  płaszcz w kolorze gracza.
- **Broń:** brązowy topór na długim trzonku: szerokie półksiężycowe ostrze z jaśniejszą krawędzią
  i kolec z tyłu, rzemienne owinięcia.
- **Tarcza:** mała prostokątna z drewna, pole w kolorze gracza z schodkowym wzorem, frędzle u dołu.

### 4. Procarz (Huaracoc) — lekki dystans
- **Poza:** proca `huaraca` kręcona nad głową (prawa ręka w górze), łuk sznurów z kamieniem w kieszeni;
  lewa ręka wysunięta do przodu (celowanie); szeroki zakrok.
- **Głowa:** czerwona opaska `llautu`, druga, zapasowa proca owinięta wokół czoła (andyjski zwyczaj),
  biało-czarne pióro z tyłu; długie czarne włosy.
- **Strój:** krótsza, lekka tunika ochrowa z pionowymi pasami, brzeg w kolorze gracza, pas tkany;
  chusta-peleryna `lliclla` w kolorze gracza przez lewe ramię i plecy, zapięta szpilą `tupu`.
- **Ekwipunek:** torba z kamieniami (`chuspa`) na lewym biodrze na pasku przez pierś, klapka w kolorze
  gracza, widać okrągłe pociski; w torbie kilka kamieni wystaje.
- **Proca:** pleciony dwubarwny sznur (biały/brązowy) z szeroką kieszenią i kamieniem.

### 5. Gwardzista z champi — elita, tylko maczuga gwiaździsta
- **Poza:** champi wzniesione oburącz w prawej ręce w skos nad bark, mała tarcza w lewej.
- **Głowa:** złota opaska z krążkiem na czole, trzy pióra (kolor gracza w środku, turkusowe po bokach);
  duże złote krążki uszne (`orejones`).
- **Strój:** słynna inkaska tunika wojskowa w czarno-białą SZACHOWNICĘ, czerwony karczek w kształcie V
  zastąpiony kolorem gracza, dolny pas w kolorze gracza; napierśnik skórzany, pas turkusowy.
- **Broń:** `champi` — długi trzonek z ciemnego drewna, masywna brązowa głowica: piasta i sześć
  grubych promieni (gwiazda) oraz kolec na czubku; bez ostrza i bez oszczepów.
- **Tarcza:** okrągła mała (`pullcanca`), pole w kolorze gracza, brązowy umbo i obręcz, frędzle.

### 6. Królewska Gwardia — super, synowie arystokracji (orejones)
- **Poza:** straż przyboczna na baczność: długa halabarda pionowo w prawej, wysoka tarcza w lewej.
- **Głowa:** wachlarz wysokich piór (czerwone, turkusowe, żółte, w kolorze gracza) na złotej koronie
  z zębami, złoty krążek na czole; ogromne złote krążki uszne.
- **Strój:** bogata tunika czerwono-złota z rzędem kwadratów tocapu, złoty słoneczny pektorał
  z promieniami, złote naramienniki i bransolety, złote nagolenniki; DŁUGI płaszcz `yacolla`
  w kolorze gracza od barków po łydki.
- **Broń:** długi drzewiec z brązowo-złotą głowicą: topór półksiężycowy + gwiazda + grot; za pasem
  ofiarny nóż `tumi`.
- **Tarcza:** wysoka prostokątna, pole w kolorze gracza ze złotą ramą i wzorem tocapu, frędzle.
- **Sztandar:** znak super jednostki — proporzec z piór na drzewcu halabardy (w kolorze gracza).
