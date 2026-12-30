STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G1
GOAL: Wojownik, Oszczepnik, Łucznik i Zwiadowca z grafiką na poziomie wzorcowego wojownika; po integracji port Rust 1:1.

ZMIANY/COMMIT: 33267007d35cd8f73c370c87699704e72483cf48 (worktree /tmp/claude-0/s/652261097068/gk-G1, gałąź wip-gk-G1, rodzic 9ab7a411be4b9323a4fce76977a69ea79b7be119)
- gra/src/render/kamien-bazowe-opus5.ts (jedyny zmieniony plik kodu, +17/-14).
- Katalog runu w commicie: zrzuty/obrona-r2/ (6 arkuszy), pomiary/opaska-test-r2.json, harness/obrona-r2/, odświeżone zrzuty/*-przed-po.png, kolory-gracza.png i pomiary/stats.json.

## Ustalenie 1 (ucho) - naprawione
Uszy usunięte w całości z head(), dla wszystkich 4 jednostek. Wybrany wariant "w całości schowane":
odsłonięcie ucha wymagałoby przebudowy kosmyków potylicy i baków brody. Na zbliżeniach (yaw +/-80, 100, 130,
siatka pełna i daleka) klina ani jasnego kwadratu ucha nie ma. Jasne pola między kosmykami w wersji dalekiej
to bok twarzy.

## Ustalenie 2 (opaska) - naprawione
- Boczne kosmyki i grzywka leżą nad opaską, start czubkowych kosmyków podniesiony, górny odcinek kosmyków
  potylicy schodzi pod opaskę.
- Warkocz Oszczepnika odsunięty za opaskę, z nasadą nad nią; węzeł opaski bez końcówek (tylko Oszczepnik)
  usunięty, bo leżał pod warkoczem.
Test promieniowy (900 punktów na opasce; liczba punktów, gdzie przed opaską jest coś innego; promień startuje
0.045 j.m. nad opaską), pełna / daleka:
  Wojownik    przed 258 / 170   po 0 / 0
  Oszczepnik  przed 277 / 216   po 33 / 15 (warkocz wiszący za opaską; przy zasięgu 0.02 wynik 0 / 0)
  Wojownik przy zasięgu 0.02 po: 0 / 0.
Z tyłu kita Wojownika i warkocz Oszczepnika nadal ZASŁANIAJĄ fragment opaski (ok. 172-194 st.), bo zwisają
przed nią. To zamierzone, nie przenikanie. Przy zasięgu 0.3 u Oszczepnika jest też trafienie 240-244 st.
(obiektu nie identyfikowałem; poza strefą dotyku).

## Poza dwoma ustaleniami (ta sama klasa wady)
Zwiadowca: rzemień czapki pod brodą wchodził w kosmyk i wychodził niżej. Przesunięty na zewnątrz włosów.
Sprawdzone tylko wzrokowo (boki, przód, tył, pełna i daleka).

## Zmiana wyglądu do wiadomości FC
Grzywka Wojownika i Oszczepnika jest krótsza (kończy się nad opaską, wcześniej schodziła na czoło przez nią).
Sylwetki, broń, kolory i maxY bez zmian.

TESTY:
- tsc 5.6.3 strict na kamien-bazowe-opus5.ts i kamien-roblox-g1.ts: 0 błędów. Pełny tsc gra/ w tej rundzie:
  NIE_ZMIERZONO.
- git diff --check: czysto.
- gra/tools na kopiach poza repo, przed (9ab7a411b) i po, identycznie: memory-static geometry 18/0,
  material 7/0, model 6/0, unit-renderer-overlay-sync 17/0, unit-static-merge 9/0,
  unit-deferred-reveal-dim 19/0, battle-side-colors-3d OK, battle-cap-500 59 asercji PASS.
- Harness (esbuild + Playwright, SwiftShader), trójkąty pełna / daleka: Wojownik 28870/9948,
  Oszczepnik 19350/6522, Łucznik 20788/7606, Zwiadowca 23284/8083; po 2 meshe.
- Koszt klatki, 200 żetonów d=9: 274 ms po (pierwotna grafika 92 ms), 314 draw calli. Prawdziwe GPU:
  NIE_ZMIERZONO.
- Uruchomiona gra w przeglądarce: NIE_ZMIERZONO (zakaz npm run build/dev).

Dowody: zrzuty/obrona-r2/glowa-<jednostka>.png (wiersze "przed" = runda 1, "po" = ta runda; pełna i daleka),
opaska-wojownik.png i opaska-oszczepnik.png (8 stron). Harness ma ścieżki bezwzględne tej sesji
(źródło: /tmp/claude-0/s/652261097068/scratchpad/g1-obrona).

BLOKADY: brak. Kontrola bezpieczeństwa Claude Code zablokowała jedno polecenie z rm (dowiązanie node_modules
w mojej kopii testowej w scratchpadzie, ścieżka ze zmiennych). Nie usuwałem; utworzyłem świeże kopie. Katalogi
g1-obrona/gracopy i gracopy-baza zostały w scratchpadzie.

UWAGI: drobne uwagi Evaluatora (nausznik Łucznika, kępki czapy Zwiadowcy, skrótowe opisy) bez zmian.
Worktree tematu pozostawione.

RUNDY: 2/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
