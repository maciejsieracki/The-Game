STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G1
GOAL: Wojownik, Oszczepnik, Łucznik i Zwiadowca z grafiką na poziomie wzorcowego wojownika; po integracji port Rust 1:1.

ZMIANY/COMMIT: ce0554a563e3a4551922c9ed76a981c93e98371f (worktree /tmp/claude-0/s/652261097068/gk-G1, gałąź wip-gk-G1,
rodzic 33267007d35cd8f73c370c87699704e72483cf48)
- gra/src/render/kamien-bazowe-opus5.ts (jedyny zmieniony plik kodu, +29/-1).
- Katalog runu w commicie: zrzuty/obrona-r3/ (6 arkuszy), odświeżone lucznik-przed-po.png i zwiadowca-przed-po.png,
  pomiary/stats.json i crowd.json, harness/obrona-r3/.

## Ustalenie 1 (broda Łucznika) - naprawione
- Krótka broda pomija skrajne kosmyki (i = 0, 1, n-2, n-1), czyli usunięte są plamy na policzkach.
- Dodany ciągły pas brody wzdłuż żuchwy od boków włosów przez brodę; pozostałe kosmyki (w tym i=2 i i=n-3)
  wyrastają z niego, a nie wiszą osobno.
- Pełna broda Wojownika i Zwiadowcy: kod bez zmian (oba warunki tylko przy !full).
- Sprawdzone na yaw 320, 350, 0, 40, 90, 115, siatka pełna i daleka.
- Do wiadomości FC: krótka broda czyta się teraz jako cienki pas wokół żuchwy z kosmykami na podbródku.

## Ustalenie 2 (łokieć Zwiadowcy) - naprawione
- Dla ramienia z rękawem (upper; w tym pliku tylko Zwiadowca) rękaw kończy się 0.14 j.m. przed łokciem
  mankietem-pierścieniem; dalej jest goła skóra. Materiał rękawa nie przecina się już z przedramieniem.
- Zmiana wyglądu: rękawy Zwiadowcy są krótsze niż w rundzie 2 (wcześniej sięgały łokcia).
- Na gołym łokciu bryły ramienia i przedramienia nadal się przenikają (jak u pozostałych jednostek); kolor jest
  ten sam, więc z bliska widać najwyżej lekką różnicę cieniowania.
- Ramiona bez rękawa: kod dający geometrię bez zmian.

TESTY (baza = 33267007d; kopie poza repo):
- Pełny tsc --noEmit gra/ (5.9.3) po zmianie: 0 błędów.
- git diff --check: czysto.
- gra/tools, identycznie przed i po: memory-static-geometry-pool 18/0, material-pool-pixel 7/0, model-pool-pixel 6/0,
  memory-unit-static-merge 9/0, unit-renderer-overlay-sync 17/0, unit-deferred-reveal-dim 19/0,
  battle-side-colors-3d OK, battle-cap-500 59 asercji PASS, city-map-badge 62/0, commander-star-emblem 12/0,
  battle-commander-star 17/0, general-hex-ring-outline 28/0, battle-commander-star-reset 10/0,
  battle-dead-unit-disappearance PASS.
- Trójkąty pełna / daleka (po 2 meshe):
  Wojownik 28870/9948 (bez zmian), Oszczepnik 19350/6522 (bez zmian),
  Łucznik 20788/7606 -> 20800/7582, Zwiadowca 23284/8083 -> 24844/8683. Budżet 30 tys. zachowany.
- Koszt klatki, 200 żetonów, SwiftShader, scalanie włączone, maszyna współdzielona: d=9 pierwotna grafika 151 ms
  -> po 313 ms (314 draw calli); d=20 97 ms -> 291 ms (400). Czasy między rundami mocno się różnią (szum),
  porównanie z rundą 2 niemiarodajne. Prawdziwe GPU i bitwa na 500: NIE_ZMIERZONO.
- Dowód wizualny: harness esbuild + Playwright (prawdziwe buildery). Gra uruchomiona w przeglądarce:
  NIE_ZMIERZONO (zakaz npm run build/dev w gra/).

Dowody: zrzuty/obrona-r3/broda-lucznik.png, broda-zblizenie.png, broda-pelna.png, lokiec.png,
lokiec-zblizenie.png, widok-gry.png (wiersze "przed" = runda 2, "po" = ta runda). Harness ma ścieżki
bezwzględne tej sesji (źródło: /tmp/claude-0/s/652261097068/scratchpad/g1-obrona-r3).

BLOKADY: brak.
UWAGI: uwagi Evaluatora bez wymogu poprawki (kosmyk na skroni, ramiona przez płaszcz z trawy, nausznik Łucznika,
kępki czapy, skrótowe opisy) bez zmian. Worktree tematu pozostawione.
RUNDY: 3/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
