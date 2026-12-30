STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G1
GOAL: Wojownik, Oszczepnik, Łucznik i Zwiadowca z grafiką na poziomie wzorcowego wojownika; po integracji port Rust 1:1.
ZMIANY/COMMIT: oceniany 9ab7a411be4b9323a4fce76977a69ea79b7be119 (baza 0eca8e685 = dzisiejszy origin/main). Evaluator nie zmieniał kodu i nie commitował.
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO

## Werdykt
Jakość ogólna jest bardzo wysoka i porównywalna ze wzorcem; zakres, testy i liczby operatora potwierdzone.
FAIL dotyczy wyłącznie kryterium dispatchu "nic nie przenika": dwa przenikania brył we włosach (mała poprawka).

## Ustalenia do naprawy (dowody: evaluator-r1/*.png)
1. Ucho przebija włosy. gra/src/render/kamien-bazowe-opus5.ts:204-205 (uszy w head()) i kosmyki potylicy w hair()
   (skrajne kąty a = PI +/- 1.7, szerokość 0.1). Ucho skórne jest całkowicie schowane pod kosmykiem, a ze środka
   włosów po obu stronach głowy wystaje sam jaśniejszy klin (detal C.skinDk, x = +/-0.322). Potwierdzone
   przemalowaniem na magentę w kopii roboczej. Widać u Wojownika, Oszczepnika i Zwiadowcy.
   Oczekiwane: ucho w całości widoczne przed włosami (kosmyki omijają ucho) albo w całości schowane (bez klina).
2. Kosmyki przebijają opaskę. kamien-bazowe-opus5.ts:288-291 (boczne kosmyki, x = q*0.3, y = 0.25-i*0.07,
   w 0.068) względem headband() :307-310 (promień 0.308, y 0.14 +/- 0.045). Na niebieskiej opasce po obu
   bokach leży ciemny trapez włosów. Widać u Wojownika i Oszczepnika; psuje też czytelność koloru gracza.
   Oczekiwane: opaska ciągła dookoła głowy (kosmyki nad/pod opaską albo pod jej promieniem).
Po poprawce: zrzuty boczne z bliska (yaw ok. +/-100 st.) wszystkich 4 jednostek, pełna i daleka siatka.

## Uwagi drobne (nie blokują; do decyzji Obrony)
- Łucznik: nausznik czapki (:861) wygląda z boku i z tyłu jak płaski ciemny prostokąt doczepiony do włosów.
- Zwiadowca: kępki na czapie niedźwiedziej czytają się z bliska jak ćwieki/kropki bardziej niż futro.
- Opisy jednostek zapisane po kodzie (operator to przyznał) i są skrótowe wobec "bardzo szczegółowy przed kodem".
- Koszt klatki w SwiftShader rośnie ok. 2.5-3.4x przy 200 żetonach; bitwa do 500 na stronę (dalekie LOD
  6.5-10 tys. trójkątów na figurkę) i prawdziwe GPU: NIE_ZMIERZONO. Limit 30 tys. trójkątów spełniony.
- Harness w katalogu runu ma ścieżki bezwzględne sesji.

## TESTY (własne, świeży worktree)
- Zakres: 2 pliki w gra/src/render (kamien-bazowe-opus5.ts, nowy kamien-roblox-g1.ts z przyrostkiem grupy)
  i katalog runu; zgodne z allowlistą. git diff --check czysto.
- tsc --noEmit całego gra/: baza 0 błędów, po 0 błędów.
- Mapowanie: 75 wpisów units.json, 0 wyjątków; do nowych modeli trafiają tylko 4 jednostki G1.
- Trójkąty pełna/daleka: Wojownik 29110/9972, Oszczepnik 19634/6538, Łucznik 21028/7630, Zwiadowca 23524/8107;
  2 meshe; maxY 0.69-0.72 HEX_R. stats.json operatora odtworzony (mesze, trójkąty, draw calle, maxY identyczne).
- LOD: d<=5 pełna, d>=6 daleka; po rysowaniu drawRange wraca do pełnej.
- Koszt klatki (200 żetonów, mediana): d=9 98 -> 329 ms, d=20 111 -> 276 ms; draw calle 2352 -> 314, 3200 -> 400.
- Zrzuty własne: miniatura unitMiniPreview 80x80 (bez obcięcia), łódka (attachEmbarkBoat), przyciemnienie 0.45,
  widoki z góry i ukośne, zbliżenia. Poza ustaleniami 1-2 nie znalazłem wad; broń w dłoniach.
- gra/tools, baza i po, te same wyniki: memory-static geometry 18/0, material 7/0, model 6/0,
  overlay-sync 17/0, unit-static-merge 9/0, deferred-reveal-dim 19/0, battle-side-colors OK, battle-cap-500 59,
  general-hex-ring 28/0, super-rzym-grecja 92/0, city-map-badge 62/0, commander-star 12/0,
  build-highlight 39/0, 7 testów rozstawienia bitwy OK.
  Padają tak samo na bazie i po (nie z tego tematu): unit-card-3d-preview-coverage i
  unit-info-card-entitycard-migration (brak loadera .webp), army-stack-limit, rebel-war-regression,
  hotseat-etap6e, ambush-deploy-identity (SKIP bez AMBUSH_BASE_GRA).
- Gra uruchomiona (npm run dev/build) i prawdziwe GPU: NIE_ZMIERZONO (zakaz).

BLOKADY: brak.
NASTĘPNY KROK: Obrona (ustalenia 1-2), potem Final Control.
