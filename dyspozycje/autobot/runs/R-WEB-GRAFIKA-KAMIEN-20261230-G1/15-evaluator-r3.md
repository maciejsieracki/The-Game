STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G1
GOAL: Wojownik, Oszczepnik, Łucznik i Zwiadowca z grafiką na poziomie wzorcowego wojownika; po integracji port Rust 1:1.

ZMIANY/COMMIT: oceniany ce0554a563e3a4551922c9ed76a981c93e98371f (łańcuch 0eca8e685 -> 9ab7a411b -> 33267007d -> ce0554a56).
Evaluator nie zmieniał kodu i nie commitował. Nowe pliki tylko w tym katalogu runu (ten raport, evaluator-r3/).
- Zakres wobec bazy 0eca8e685 (34 pliki): kod tylko gra/src/render/kamien-bazowe-opus5.ts i nowy
  gra/src/render/kamien-roblox-g1.ts, reszta to katalog runu G1. Zgodne z allowlistą. units.ts bez zmian.
- git diff --check: czysto.

## Poprawki rundy 3 - zweryfikowane
1. Broda Łucznika: oderwanych plam na policzkach nie ma; pas brody łączy boki włosów z kosmykami na podbródku
   (yaw 320, 350, 0, 40, 90, 115, siatka pełna i daleka). Warunki w kodzie działają tylko przy !full.
2. Łokieć Zwiadowcy: postrzępiony szew rękawa zniknął; mankiet-pierścień kończy rękaw czysto na obu ramionach,
   także w wersji dalekiej.
- Wojownik i Oszczepnik: geometria i kolory identyczne z rundą 2 (porównane skróty buforów).

## Uwagi (bez wymogu poprawki)
- Krótka broda Łucznika z bliska czyta się jak cienki pas (rzemień) wzdłuż żuchwy, z gołą skórą między wąsem a
  pasem. W widoku gry wygląda jak broda. Obrona sama to zgłosiła.
- Goły łokieć Zwiadowcy: dwie bryły skóry nadal się przecinają, kontur widać przy bardzo dużym zbliżeniu
  (d=0.55); ta sama budowa co u pozostałych gołych ramion.
- Zwiadowca: boczne pasma płaszcza z trawy wchodzą w górne części ramion; wygląda jak ramię spod płaszcza.
- Bez zmian z poprzednich rund: nausznik Łucznika jako płaski prostokąt, kępki czapy jak ćwieki, opisy jednostek
  skrótowe i zapisane po kodzie, ścieżki bezwzględne w harness/.

## Kryteria dispatchu (własny pomiar)
- Styl i poziom szczegółu: spełnione, duży skok wobec wersji przed (porównane przód, boki, tył, góra, widok z góry 40 st.).
- Broń w dłoni, młot dwustronny, naramiennik po stronie tarczy, tył dopracowany: spełnione.
- Kolor gracza czytelny: tak (niebieski, czerwony, żółty).
- Trójkąty pełna / daleka, po 2 meshe: Wojownik 28870/9948, Oszczepnik 19350/6522, Łucznik 20800/7582,
  Zwiadowca 24844/8683 (przed: 1198, 1016, 1138, 1092 przy 87/71/84/81 meshach). maxY 0.687-0.718 HEX_R.
  Limit ok. 30 tys. spełniony; zgodne z raportem Obrony i pomiary/stats.json.
- Koszt klatki, 200 żetonów, SwiftShader, maszyna obciążona (load ok. 10), baza scalona mergeUnitStaticParts:
  d=9 257 ms (2276 draw calli, 161 tys. tr.) -> 420 ms (299, 1.23 mln);
  d=20 163 ms (3200, 222 tys.) -> 389 ms (400, 1.64 mln).
  Koszt w programowym renderze rośnie ok. 1.6-2.4x; czasy bezwzględne mało miarodajne. Prawdziwe GPU i bitwa
  na 500: NIE_ZMIERZONO.
- Zrzuty przed/po przód i tył: są w katalogu runu (harness, zgodnie z Dopiskiem 1).

## TESTY (własny świeży worktree, three/esbuild/tsc w osobnym katalogu w scratchpadzie)
- Pełny tsc --noEmit gra/ (5.9.3): 0 błędów.
- gra/tools na ce0554a56: memory-static geometry 18/0, material 7/0, model 6/0, memory-unit-static-merge 9/0,
  merge-heap 3/0, unit-renderer-overlay-sync 17/0, unit-deferred-reveal-dim 19/0, battle-side-colors-3d OK,
  battle-cap-500 PASS 59, city-map-badge 62/0, commander-star-emblem 12/0, battle-commander-star 17/0, reset 10/0,
  general-hex-ring-outline 28/0, battle-dead-unit-disappearance PASS, battle-undeployed-units 37/0,
  zelazo-super-rzym-grecja-real-render 92/0.
- unit-card-3d-preview-coverage: nie buduje się (brak loadera .webp w tym teście; błąd w plikach spoza tematu,
  poprzednie rundy zmierzyły to samo na bazie; w tej rundzie bazy nie powtarzałem).
- Dowód wizualny: własny harness esbuild + Playwright z builderami z ce0554a56, 33267007d i 0eca8e685.
- Gra uruchomiona w przeglądarce: NIE_ZMIERZONO (zakaz npm run build/dev w gra/).

BLOKADY: brak.
RUNDY: 3/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
