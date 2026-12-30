# R-WEB-GRAFIKA-KAMIEN-20261230-G3 — raport Evaluatora, runda 1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G3
GOAL: Łucznik egipski, Łucznik sumeryjski i Rydwan (woły) w grze webowej mają grafikę o jakości wzorcowego wojownika (potem ROBOCZA i port Rust 1:1).
ZMIANY/COMMIT: brak (Evaluator nie poprawia i nie commituje). Oceniany `65a39b69f253f363bfe286c1ac254eb79e6f3c0a`, baza `0eca8e685`.

## Do naprawy przez Obronę

1. **Oszczep woźnicy przechodzi przez prawe ramię (łokieć i przedramię).**
   `gra/src/render/braz-rydwan-woly-opus5.ts:322-334`. Dolny odcinek drzewca (chwyt − 0,62 wzdłuż `axis`) biegnie
   przez łokieć i wychodzi pod nim. Potwierdzone punktami wewnątrz bryły ramienia (świat j.a. ok. -0,56, 1,33, -0,29)
   i na zbliżeniu (`11-evaluator-r1-zoom-rydwan.png`, górny rząd). Wymaganie dispatchu: „broń w dłoni, nic nie przenika”.
   Oczekiwane: inna poza ramienia (np. łokieć poza linią drzewca, przedramię bliżej poziomu) albo przesunięty chwyt;
   drzewce dotyka tylko pięści.
2. **Kołczan oszczepów wchodzi w zad woła od strony -X.**
   `braz-rydwan-woly-opus5.ts:377` (`qb = (-0.3, 0.52, 0.19)`, `qt = (-0.37, 0.98, 0.2)`, promień do 0,086) kontra
   `ox()` (elipsoida zadu `z = 0.36`, `rz = 0.13`, x = -0,37). 13 z 41 próbek tylnej ścianki kołczana leży wewnątrz woła;
   widać to na zbliżeniu (dolny rząd). Oczekiwane: żadna część kołczana ani obręczy nie leży w wole ani w plecionce.
3. **Widok bitwy: 3-4 razy więcej wywołań rysowania niż najcięższa jednostka dotąd.**
   Buildery zwracają 354 / 303 / 435 osobnych meshy (było 86 / 95 / 108). `src/battle/battleScene.ts`
   (`:4666`, `:4836`, `:5573`, `:18549`) wywołuje `buildUnitModel` BEZ `mergeUnitStaticParts`, więc scalanie działa
   tylko na mapie strategicznej. Maksimum przed zmianą wśród 75 jednostek z units.json: 149 meshy (mediana 40).
   Zmierzone (40 figur, 1280x720, SwiftShader, mediana 15 klatek):

   | Jednostka | mapa: calls / ms, przed -> po | bitwa (bez scalania): calls / ms, przed -> po |
   |---|---|---|
   | Łucznik egipski | 801 / 32 -> 121 / 190 | 3441 / 56 -> 14161 / 323 |
   | Łucznik sumeryjski | 721 / 32 -> 121 / 146 | 3801 / 58 -> 12121 / 234 |
   | Rydwan (woły) | 721 / 39 -> 161 / 194 | 4321 / 78 -> 17401 / 326 |

   Operator zmierzył tylko ścieżkę mapy. Dispatch wymaga scalania siatek. Poprawka mieści się w allowliście:
   scalić w builderze przed `return m.root` (`kamien-lucznicy-opus5.ts:472`, `:584`; `braz-rydwan-woly-opus5.ts:416`),
   np. wywołaniem `mergeUnitStaticParts(m.root, m.root.userData['perTokenGeos'])` (sam plik wspólny bez zmian)
   albo z cache scalonej geometrii w module. Wtedy sprawdzić: surowe meshe <= 4, LOD (`getMergedPartLod`) zachowany,
   zwalnianie geometrii (bitwa i miniatura już zwalniają `perTokenGeos`), trzy testy `memory-static-*`,
   koszt mapy bez pogorszenia. Tego wariantu nie testowałem.

## Uwagi (nie blokują)
- Cięciwa w widoku z przodu przecina twarz (oko, usta) u obu łuczników, choć opis przed kodem (`05-opisy-r1.md`)
  zakładał odsłoniętą twarz. Z kamery gry prawie niewidoczne. Poprawić, jeśli da się bez psucia pozy.
- Ogolona głowa Sumeryjczyka z tyłu i z góry czyta się jak czapka (Operator sam to zgłosił).

## TESTY (własny worktree i harness)
- Zakres diffu: 3 pliki (`kamien-ksztalty-g3.ts` nowy, `kamien-lucznicy-opus5.ts`, `braz-rydwan-woly-opus5.ts`) = allowlista.
  `git diff --check` rc=0. Gałąź nie jest na remote. Worktree `gk-G3` czysty.
- Buildery gry: `units.ts:1621`, `:2197`, `:2412` — potwierdzone.
- `tsc --noEmit -p gra`: 0 błędów (Operator miał NIE_ZMIERZONO dla pełnego `gra/`).
- Trójkąty 28964 / 24604 / 29946, meshe surowe 354 / 303 / 435, po scaleniu 3 / 3 / 4: zgodne z raportem Operatora.
  Stopy/koła na y = 0, korzeń w skali 1, `perTokenGeos` puste, brak NaN.
- `memory-static-geometry-pool-test` 18/0, `memory-static-model-pool-pixel-test` 6/0,
  `memory-static-material-pool-pixel-test` 7/0, `rydwan-konnica-x2-test` PASS,
  `unit-renderer-overlay-sync-test` 17/0, `unit-deferred-reveal-dim-real-render-test` 19/0.
- `unit-card-3d-preview-coverage-test`: nie buduje się (brak loadera `.webp` w narzędziu) — poza zakresem G3, wynik NIE_ZMIERZONO.
- Zrzuty przed/po, 8 azymutów + zbliżenia: duży skok jakości, styl zgodny ze wzorcem, broń łuczników w dłoniach,
  tył dopracowany, kolor gracza czytelny (niebieski, czerwony, żółty).
- Tabela LOD Operatora i koszt na prawdziwym GPU: NIE_ZMIERZONO. Tauri nie uruchamiano.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona G3 (punkty 1-3), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
