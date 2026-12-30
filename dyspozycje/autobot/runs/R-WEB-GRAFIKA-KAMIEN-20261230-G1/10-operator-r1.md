STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G1
GOAL: Wojownik, Oszczepnik, Łucznik i Zwiadowca w grze webowej z grafiką na poziomie wzorcowego wojownika; po integracji port Rust 1:1.

ZMIANY/COMMIT: 9ab7a411be4b9323a4fce76977a69ea79b7be119 (worktree /tmp/claude-0/s/652261097068/gk-G1, gałąź wip-gk-G1, baza 0eca8e685)
- gra/src/render/kamien-bazowe-opus5.ts: 4 buildery przerzeźbione od nowa (nazwy i sygnatury eksportów bez zmian).
- gra/src/render/kamien-roblox-g1.ts: NOWY plik pomocniczy grupy (prymitywy, wypiek, LOD).
- dyspozycje/autobot/runs/R-WEB-GRAFIKA-KAMIEN-20261230-G1/: opisy-jednostek.md, zrzuty/, pomiary/, harness/.
- Plików wspólnych (units.ts, unitStaticMerge.ts i inne) nie ruszano.

Który builder woła gra (potwierdzone w kodzie i przez przejście wszystkich 75 wpisów gra/data/units.json przez
categoryOf + buildUnitModel; pomiary/mapping.json):
- Wojownik: buildNamedUnit po nazwie, units.ts:1611 -> buildWojownikOpus5 (także domyślny fallback kategorii).
- Łucznik, Oszczepnik, Zwiadowca: gałęzie 'lucznik', 'oszczepnik', 'zwiadowca' w buildCategoryModel.
- Wszystkie są w kamien-bazowe-opus5.ts; żadna inna jednostka z units.json nie trafia do tych builderów.

Budowa modeli: żeton = 2 meshe (kolory w wierzchołkach + osobny mesh w kolorze gracza), geometrie wypiekane raz na
typ i wspólne. userData.perTokenGeos jest puste, jak w innych modułach opus5 z singletonami. mergeUnitStaticParts
pomija te meshe (własny onBeforeRender). Poniżej 105 px wysokości figurki na ekranie rysowana jest wersja daleka
(przełączenie drawRange); domyślny zakres to pełna siatka, więc picking działa na pełnej.
Skala: najwyższy punkt 0.69-0.72 HEX_R (przed: 0.65-0.83), poniżej paska HP tabliczki (0.82).

Runda poprawek po pierwszej wersji (wg zrzutów i wzorca):
1. Łucznik: cięciwa przechodziła przez policzek; linia strzału odsunięta od twarzy (odstęp cięciwy od bryły głowy
   0.10-0.16 j.m., strzały 0.14 j.m., policzone).
2. Oszczepnik: oszczep w miotaczu był z przodu widoczny tylko od czoła; skierowany w górę i na zewnątrz.
3. Wydajność: daleka wersja jako osobna, rzadsza siatka (ok. 26 tys. -> 10 tys. trójkątów u Wojownika).

TESTY:
Pomiar w harnessie (esbuild + Playwright, Chromium z programowym WebGL/SwiftShader, te same buildery przez
oryginał i nową wersję, światło wg stylu roblox).
Na figurkę (trójkąty pełna / daleka; draw calle po scaleniu jak w UnitRenderer):
  Wojownik    przed 1198, 17 draw calli   po 29110 / 9972, 2
  Oszczepnik  przed 1016, 16              po 19634 / 6538, 2
  Łucznik     przed 1138, 15              po 21028 / 7630, 2
  Zwiadowca   przed 1092, 16              po 23524 / 8107, 2
200 żetonów w kadrze 1200x900 (mediana czasu klatki, CPU):
  kamera d=9:  przed 2352 draw calli, 168 tys. tr., 106 ms    po 314, 1.29 mln, 287 ms
  kamera d=20: przed 3200 draw calli, 222 tys. tr., 91 ms     po 400, 1.61 mln, 249 ms
  bez scalania (ścieżka bitwy), d=9: przed 11313 draw calli, 173 ms   po 314, 278 ms
Pamięć geometrii: 3.4 MB łącznie na 4 typy (wspólne dla wszystkich żetonów). Pierwsze zbudowanie 4 typów ok. 0.3 s
jednorazowo w tym środowisku.
tsc 5.6.3 strict na obu plikach (tsconfig poza repo): 0 błędów. git diff --check: czysto.
Istniejące testy z gra/tools, uruchomione na kopii w scratchpadzie, PRZED i PO:
  memory-static-geometry-pool-test   18/0 i 18/0
  memory-static-material-pool-pixel   7/0 i 7/0
  memory-static-model-pool-pixel      6/0 i 6/0
  unit-renderer-overlay-sync         17/0 i 17/0
  unit-card-3d-preview-coverage      nie buduje się w obu wariantach (esbuild testu bez loadera .webp)
Dowód wizualny: zrzuty/*-przed-po.png (przód, 3/4, tył, tył 3/4, oba boki, widok gry d=5 i d=10) oraz
zrzuty/kolory-gracza.png (4 kolory graczy).

BLOKADY: brak.

UWAGI / NIE_ZMIERZONO:
- Koszt klatki rośnie: w programowym renderze przy 200 żetonach ok. 2.7x, mimo 7-8x mniej draw calli. Czas na
  prawdziwym GPU: NIE_ZMIERZONO.
- Zrzuty pochodzą z harnessu, nie z uruchomionej gry (zakaz npm run build/dev w gra/). Tabliczki, pierścienie,
  przyciemnienie i widok bitwy w grze: NIE_ZMIERZONO.
- Przenikanie brył sprawdzone wzrokowo z 6 stron; liczbowo tylko cięciwa i strzała Łucznika.
- Opisy jednostek: projekt był ustalony przed kodowaniem, ale plik opisy-jednostek.md zapisano po powstaniu kodu
  (dispatch wymagał opisu przed kodem).
- harness/ ma ścieżki bezwzględne scratchpadu tej sesji i kopię oryginału (.PRZED.ts) poza repo; do odtworzenia
  trzeba je podmienić (oryginał: git show 0eca8e685:gra/src/render/kamien-bazowe-opus5.ts).
- disposeKamienBazoweOpus5Geometries nie ma wywołującego (jak przed zmianą).
- Do portu Rust: źródłem są oba pliki (rzeźba + prymitywy), nie tylko kamien-bazowe-opus5.ts.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (ocena wizualna zrzutów względem wzorca, koszt klatki).
DEPLOY/PUSH: NIE WYKONANO
