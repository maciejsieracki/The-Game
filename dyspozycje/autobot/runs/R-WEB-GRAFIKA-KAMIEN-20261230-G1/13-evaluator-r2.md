STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G1
GOAL: Wojownik, Oszczepnik, Łucznik i Zwiadowca z grafiką na poziomie wzorcowego wojownika; po integracji port Rust 1:1.

ZMIANY/COMMIT: oceniany 33267007d35cd8f73c370c87699704e72483cf48 (łańcuch 0eca8e685 -> 9ab7a411b -> 33267007d).
Evaluator nie zmieniał kodu i nie commitował. Nowe pliki tylko w tym katalogu runu (ten raport, evaluator-r2/).
- Zakres wobec bazy: kod tylko gra/src/render/kamien-bazowe-opus5.ts i nowy gra/src/render/kamien-roblox-g1.ts,
  reszta to katalog runu. Zgodne z allowlistą. git diff --check czysto.

## Ustalenia rundy 1 - zweryfikowane niezależnie, oba naprawione
- Ucho: klina przy włosach nie ma.
- Opaska: własny test promieniowy (punkty, w których przed opaską, do 0.045 j.m., coś stoi):
  Wojownik 178/576 -> 4/576, Oszczepnik 183/574 -> 10/574 (pozostałe to pojedyncze trafienia i warkocz z tyłu).
  Na renderach bocznych opaska jest ciągła.
- Poprawka spoza ustaleń (rzemień Zwiadowcy we włosach): 55/940 punktów w bryłach włosów w r1 -> 0/940.

## Do poprawy przez Obronę (drobne, w zakresie tematu)
1. gra/src/render/kamien-bazowe-opus5.ts:244-249 (head(), krótka broda; u Łucznika od :851). Na obu policzkach
   widać oderwaną sześciokątną brązową plamę. To kosmyki i=1 oraz i=n-2 (n=11), potwierdzone pokolorowaniem:
   początek i koniec leżą w głowie (rd-0.035), wystaje tylko środek i nic go nie łączy z brodą. Kosmyki i=2
   oraz i=n-3 czytają się jak osobne kulki na żuchwie. Oczekiwane: broda ciągła (połączyć z masą brody lub
   bokiem włosów albo pominąć skrajne kosmyki przy !full), bez zmiany pełnej brody Wojownika i Zwiadowcy.
   Widoczne na zbliżeniach (yaw 320, 350, 90, 115); w widoku gry (d=1.5, elev 40) ledwo dostrzegalne.
   Było już w r1. Dowody: evaluator-r2/lucznik-broda.png, evaluator-r2/lucznik-broda-kolory.png.
2. gra/src/render/kamien-bazowe-opus5.ts:95 i :99 (arm(); Zwiadowca :953 i :963, upper C.hideLt). Rękaw
   0.21x0.22 i przedramię 0.195x0.205 przecinają się prawie współpłaszczyznowo: postrzępiony, ząbkowany szew na
   łokciu. Oczekiwane: czyste zakończenie rękawa (np. mankiet-pierścień na łokciu). Widoczne tylko z bliska.
   Dowód: evaluator-r2/zwiadowca-lokiec.png.

## Uwagi bez wymogu poprawki
- Kosmyk potylicy na skroni czyta się jak sześciokątny płat włosów (evaluator-r2/boki-glow-r2.png).
- Zwiadowca: górne części ramion przechodzą przez boczne pasma płaszcza z trawy (ok. :926, do 0.1 j.m.).
  Wygląda jak ramię wychodzące spod płaszcza.
- Z rundy 1 bez zmian: nausznik Łucznika jako płaski prostokąt, kępki czapy Zwiadowcy jak ćwieki.
- Opisy jednostek są skrótowe i powstały po kodzie (dispatch chciał przed). Nie da się tego naprawić wstecz.
- Harness Operatora/Obrony ma ścieżki bezwzględne tej sesji.

## Kryteria dispatchu
- Styl wobec wzorca: spełnione (Wojownik bliski wzorcowi, pozostałe w tym samym języku; porównane z
  wzorce/wojownik-fable-opus-sonnet.png).
- Broń w dłoni, młot dwustronny, naramiennik po stronie tarczy: spełnione. Test liczbowy przenikania broni
  (próg 0.012 j.m.): młot, atlatl, zapasowe oszczepy, tarcza 0; przy łuku tylko złącza i karwasz-włosy 0.018.
- "Nic nie przenika": spełnione poza punktem 2 i uwagą o płaszczu.
- Kolor gracza czytelny: tak (niebieski, czerwony, żółty).
- Tył dopracowany: tak.
- Budżet: pełna/daleka Wojownik 28870/9948, Oszczepnik 19350/6522, Łucznik 20788/7606, Zwiadowca 23284/8083;
  po 2 meshe. Zgodne z raportem Obrony. Przed: 87/71/84/81 meshy, 1016-1198 trójkątów.
- LOD przełącza się w moim harnessie między d=6 a d=8 i wraca. Helper nie ustawia castShadow.
- Zrzuty przed/po przód i tył dla 4 jednostek: są (obejrzane wszystkie cztery).

TESTY (własny worktree i kopie poza repo; baza 0eca8e685 vs 33267007d):
- Pełny tsc --noEmit gra/ (5.9.3): baza 0 błędów, po 0 (Obrona tego nie mierzyła).
- gra/tools, identycznie przed i po: memory-static-geometry-pool 18/0, material-pool-pixel 7/0,
  model-pool-pixel 6/0, memory-unit-static-merge 9/0, unit-renderer-overlay-sync 17/0,
  unit-deferred-reveal-dim 19/0, battle-side-colors-3d OK, battle-cap-500 PASS 59, general-hex-ring-outline 28/0,
  city-map-badge 62/0, commander-star-emblem 12/0, battle-commander-star 17/0, reset 10/0,
  improvement-build-highlight 39/0, ambush-deploy-geometry 20/0, ambush-deploy-scene 26/0,
  battle-undeployed-units 37/0, battle-deploy-cavalry-flanks PASS 536, ambush-c-shape 50/0,
  battle-dead-unit-disappearance PASS, zelazo-super-rzym-grecja-real-render 92/0.
- Padają tak samo na bazie i po (zastane lub środowisko): unit-card-3d-preview-coverage i
  unit-info-card-entitycard-migration (brak loadera .webp), army-stack-limit, rebel-war-regression,
  r-bitwa-kolory-gracz-przeciwnik-q1, r-bitwa-etykieta-tozsamosc-strony-real-render (brak headless_shell-1228),
  hotseat-etap6e (git show); ambush-deploy-identity SKIP.
- Mapowanie 75 wpisów units.json na prawdziwym buildUnitModel: tylko 4 jednostki G1 trafiają do nowych builderów;
  bez błędów.
- Koszt klatki, 200 żetonów, SwiftShader, 4 rdzenie współdzielone:
  d=9 baza 192 ms (123 740 tr., 9005 draw calli) -> po 351 ms (969 630 tr., 240);
  d=20 baza 222 ms (222 200 tr.) -> po 283 ms (1 607 950 tr., 400).
  Baza w moim harnessie jest BEZ scalania statycznego, więc wobec gry jest zawyżona; Obrona podała 92 -> 274 ms.
  Kierunek: koszt na SwiftShaderze wyraźnie rośnie. Prawdziwe GPU i bitwa na 500: NIE_ZMIERZONO.
- Gra uruchomiona w przeglądarce: NIE_ZMIERZONO (zakaz npm run build/dev w gra/).

BLOKADY: brak.
RUNDY: 2/5
NASTĘPNY KROK: Obrona (punkty 1-2, ten sam model co Operator), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
