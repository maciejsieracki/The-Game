STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G1
GOAL: Wojownik, Oszczepnik, Łucznik i Zwiadowca w grze webowej z grafiką na poziomie wzorcowego wojownika; po integracji port Rust 1:1.

ZMIANY/COMMIT: oceniany ce0554a563e3a4551922c9ed76a981c93e98371f (0eca8e685 -> 9ab7a411b -> 33267007d -> ce0554a56).
Final Control nie zmieniał kodu i nie commitował. Nowy plik tylko ten raport.
- merge-base z origin/main = 0eca8e68586312d3f60f8262f24dfb3e4e92df1b = aktualny origin/main = baza z dispatchu.
- Zakres wobec bazy: 34 pliki; kod tylko gra/src/render/kamien-bazowe-opus5.ts i nowy gra/src/render/kamien-roblox-g1.ts,
  reszta to katalog runu G1. Zgodne z allowlistą. units.ts i pliki wspólne bez zmian. git diff --check czysto.

## Werdykt
Kryteria końca spełnione, tezy raportów Operatora, Obrony i Evaluatora zgodne z moim pomiarem. Nie znalazłem fałszywej
tezy ani wady wymagającej kolejnej rundy. Zostają uwagi drobne (niżej).

## Zweryfikowane punkt po punkcie (własny harness, buildery z 0eca8e685, 33267007d i ce0554a56)
- Mapowanie przez categoryOf + buildUnitModel: 75 wpisów units.json, 0 błędów, do nowych modeli trafiają dokładnie 4.
- Trójkąty pełna / daleka, po 2 meshe (także po mergeUnitStaticParts): Wojownik 28870/9948, Oszczepnik 19350/6522,
  Łucznik 20800/7582, Zwiadowca 24844/8683. Przed: 1198/1016/1138/1092 przy 87/71/84/81 meshach (17/16/15/16 po
  scaleniu). maxY 0.687-0.718 HEX_R, minY 0. Limit ok. 30 tys. spełniony.
- Wojownik i Oszczepnik: bufory identyczne w rundzie 2 i 3 (skróty); Łucznik i Zwiadowca zmienione.
- LOD: d <= 5 pełna, d >= 6 daleka, po rysowaniu drawRange wraca do pełnej, raycast trafia. 2 draw calle na figurkę.
- Kolor gracza: dwa żetony różnych graczy zachowują własne kolory i dzielą geometrie; perTokenGeos puste.
- Broda Łucznika (runda 3): oderwanych plam nie ma (yaw 320, 350, 0, 40, 90, 115); pełne brody bez zmian w kodzie.
- Łokieć Zwiadowcy (runda 3): ząbkowanego szwu nie ma, rękaw kończy się mankietem.
- Ucho i opaska (runda 2): na bokach klina ucha nie ma, opaska ciągła.
- Styl wobec wzorca, młot dwustronny w dłoni, naramiennik po stronie tarczy, broń w dłoniach, tył dopracowany, kolor
  gracza czytelny (niebieski, czerwony, żółty): spełnione. Wojownik jest bardzo bliski wzorcowi.
- Strzała na cięciwie i cięciwa Łucznika nie przecinają brył głowy (test przecięć trójkątów).
- Zrzuty przed/po przód i tył dla 4 jednostek są w katalogu runu (harness, zgodnie z Dopiskiem 1).

## Uwagi (bez wymogu kolejnej rundy)
1. Łucznik, nie zgłoszone wcześniej: końcówki strzał i lotek w kołczanie wchodzą w dolne końce kosmyków potylicy
   (kamien-bazowe-opus5.ts, sculptLucznik / hair()). Tak samo w rundzie 2. Z bliska od tyłu wygląda jak lotki schowane
   pod włosami, bez postrzępionych krawędzi; w widoku gry niewidoczne. Przed portem Rust 1:1 można przy okazji odsunąć.
2. Karwasz i ramię ręki naciągającej wchodzą w prawe kosmyki potylicy (znane z rundy 2, 0.018 j.m.).
3. Bez zmian z poprzednich rund: nausznik Łucznika jako płaski ciemny prostokąt, kępki czapy Zwiadowcy jak ćwieki,
   płaszcz z trawy wchodzi w ramiona, goły łokieć to dwie przecinające się bryły, krótka broda z bliska jak pas.
4. Opisy jednostek powstały po kodzie (dispatch chciał przed). Odstępstwo procesowe, nie do naprawienia wstecz.
5. Koszt klatki rośnie (niżej). Prawdziwe GPU i bitwa 500 na stronę do sprawdzenia po deployu na ROBOCZĄ.

## TESTY (świeży worktree, three/esbuild/tsc poza repo, tsc 5.9.3)
- Pełny tsc --noEmit gra/: 0 błędów.
- gra/tools na ce0554a56: memory-static geometry 18/0 (z --gra), material-pool-pixel 7/0, model-pool-pixel 6/0,
  memory-unit-static-merge 9/0, merge-index 24/0, web-memory-leaks 69/0, unit-renderer-overlay-sync 17/0,
  unit-deferred-reveal-dim 19/0, battle-side-colors-3d OK, battle-cap-500 59 asercji PASS, city-map-badge 62/0,
  commander-star-emblem 12/0, battle-commander-star 17/0, reset 10/0, general-hex-ring-outline 28/0,
  battle-dead-unit-disappearance PASS, battle-undeployed-units 37/0, super-rzym-grecja 92/0,
  owner-emblem-ring-civ-color 15/0, render-unit-sharpness-guard PASS.
- Nie budują się (brak loadera .webp, błąd w src/ui i assets spoza tematu): unit-card-3d-preview-coverage,
  unit-info-card-entitycard-migration, unit-detail-card-entitycard-migration. Na bazie ich w tej rundzie nie uruchamiałem.
- memory-growth-visual-parity i memory-static-ascii-bundle: nie uruchomione (wymagają zbudowanych dist).
- Koszt klatki, 200 żetonów, scalanie włączone, SwiftShader, maszyna obciążona (load ok. 7-9), mediana z 9 klatek,
  2 powtórzenia: d=9 136-137 -> 323-419 ms (2352 -> 314 draw calli, 168 tys. -> 1.31 mln tr.);
  d=20 118-139 -> 296-303 ms (3200 -> 400, 222 tys. -> 1.64 mln). Czas zlecenia po stronie CPU 13-21 -> 2-4 ms.
- Gra uruchomiona w przeglądarce i prawdziwe GPU: NIE_ZMIERZONO (zakaz npm run build/dev w gra/).

BLOKADY: brak.
RUNDY: 3/5
NASTĘPNY KROK: integracja orkiestratora (kod z ce0554a56), potem deploy na ROBOCZĄ. Uwaga: raporty 10-16 i katalogi
evaluator-r1..r3 leżą jako nieśledzone w /home/user/The-Game, nie ma ich w ce0554a56 - dołączyć przy integracji.
Skrypty w harness/ mają ścieżki bezwzględne tej sesji. Mój worktree fc-AFIKA-KAMIEN-20261230-G1-r3 usunięty.
DEPLOY/PUSH: NIE WYKONANO
