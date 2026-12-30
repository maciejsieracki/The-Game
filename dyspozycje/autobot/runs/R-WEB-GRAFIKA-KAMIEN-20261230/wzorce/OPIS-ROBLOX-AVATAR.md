# Wojownik epoki kamienia jako nowoczesny avatar Roblox

## Referencja stylu: ref/styl-referencja.png (obejrzyj ją najpierw)
Bierzesz z niej TYLKO styl renderu i budowy postaci. Nie kopiuj tych dwóch postaci, ich strojów, logo, napisów ani tła — tworzysz własnego wojownika.
- Proporcje Roblox: duża głowa o mocno zaokrąglonych krawędziach, krępy tułów, ręce i nogi to bryły o zaokrąglonych krawędziach ("klocki po obróbce"), dłonie jako zwarte pięści. Wrażenie figurki LEGO, ale miękkiej.
- Gładkie cieniowanie (zaokrąglone boxy / RoundedBox z własnej geometrii, walce, kapsuły), NIE ostre kostki i nie flatShading na całości.
- Twarz namalowana wyraźnie: duże oczy z błyskiem, brwi z charakterem, usta / lekki uśmiech lub grymas bojowy.
- Włosy i broda jako duże, stylizowane kosmyki o objętości (nie płaskie klocki).
- Ubrania wyglądają naturalnie: są osobną warstwą na ciele, mają grubość, fałdy, mankiety, kołnierz, szwy, miękkie futro w kępkach.
- Materiały czyste, miękkie światło, wyraźny kontrast elementów.

## Postać (obowiązkowo wszystko)
- Poza bojowa: lewa noga w przód, lekki skręt tułowia.
- BROŃ: dwustronny kamienny MŁOT BOJOWY (nie maczuga, nie siekiera): drewniany trzonek i kamienna głowica z dwoma obuchami po obu stronach, przywiązana skrzyżowanymi rzemieniami, owijka na uchwycie. Prawa ręka uniesiona; broń trzymana W DŁONI — pięść obejmuje trzonek, koniec trzonka wystaje poniżej dłoni.
- Lewa ręka: okrągła drewniana tarcza z desek z obręczą, nitami, guzem (umbem) i dwoma szewronami; nie może zasłaniać całego tułowia.
- Wyraźny futrzany NARAMIENNIK na barku ręki z tarczą, widoczny z przodu i z tyłu, proporcjonalny (nie zasłania torsu).
- Brązowe włosy (z tyłu związane), broda, opaska na czole z końcami z tyłu, czerwone pręgi na policzkach.
- Skórzana tunika na jedno (lewe) ramię z poszarpanym dołem; prawy bark nagi.
- Naszyjnik z 5 kłów; pas z kościaną klamrą, mieszek i nóż w pochwie (mają być widoczne); przepaska biodrowa z przodu i z tyłu.
- Karwasze, owijki na łydkach, skórzane buty z futrzanymi mankietami.
- Plecy dopracowane: szwy, łata, rzemień tarczy.
- Kolor drużyny `const TEAM = '#B3261E'`: opaska, przepaska, szewrony.

## Technika
- `model.js` w Twoim katalogu: `export default function build(THREE) { ... return group; }` (three.js 0.160, bez dodatkowych importów, stopy na y=0, przód do +Z, ok. 2.0 wysokości, do ok. 30 tys. trójkątów).
- Render: `cd ../../harness && node render.mjs ../roblox2/<twój_katalog>` → `render.png` (przód i tył). Obejrzyj i popraw. Maksymalnie 3 rendery.
- Zaglądaj tylko do swojego katalogu i ../ref; nie do cudzych prac ani repozytorium gry.
- Na koniec 2–3 zdania: co wyszło słabiej.
