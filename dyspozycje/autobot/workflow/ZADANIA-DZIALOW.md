# Zadania działów AutoBot 3D — po 20 na dział (orkiestrator, 2026-12-23)
Każda pozycja = mini-dispatch zatwierdzony przez orkiestratora. Dział przed startem pozycji zapisuje pełny `dyspozycje/autobot/runs/<ID>/00-dispatch.md` (KONTEKST / NAJPIERW stan PRZED + web pin 07d2fbd72 / GOAL / DOWÓD / ALLOWLISTA = dziedzina działu z DZIALY.md zawężona do tematu / BRAMKI), commituje go na swojej gałęzi tematu i dopiero wtedy uruchamia Workflow. ID: `R-CLAUDE-R3D-<Dn>-<SKROT>-<data>`.
Zasady wspólne: parytet 1:1 z webem (pin 07d2fbd72, czytaj najpierw web); czego web nie ma — raport „nie dotyczy” bez kodu; progi web_compare bez zmian; decyzja produktowa/progi → STATUS DECISION_REQUIRED w meldunku do orkiestratora (nie pytaj właściciela sam); jeden temat naraz; po FC push `rust-port-wip/claude-<dn>-<skrot>-fc` + meldunek (send_message do session_01Eq7NKGj1PasjUCd7VCtYbZ); sprzątanie po temacie. Kolejność = numeracja, chyba że pozycja czeka na inny dział (wtedy następna).

## D1 RENDERER (rust-port/renderer/**, tools/web_compare, lista high w rust-renderer.yml)
1. MALE-OBIEKTY — (już przydzielone) animals/high SSIM 0.8597 + margines negatywu metals.
2. SFERA-INSTANCJI-CACHE — sfera InstancedMesh liczona raz jak three (computeBoundingSphere), nie co klatkę; obraz bez zmian.
3. HIDE-DECOR-ZRODLO — jeden zbiór ukrytych heksów (frame.rs, session_map/objects.rs, view::solid_hidden_hexes) — po D3-HIDE-DECOR-ULEPSZENIA.
4. SCENA-MIASTO-WZGORZE — scena web_compare z miastem i cudem na wzgórzu/górze (dowód obrazowy HIDE-DECOR).
5. SCENY-4 — mgła odkryta (dim), granice kilku państw, jednostka po ruchu (klatka końcowa).
6. ZNISZCZENIE-MIASTA-DEKOR — web nie przywraca bryły po zniszczeniu miasta; parytet w rendererze.
7. CLAY-ROI — złoże gliny niewykrywane samo (SSIM 0.905): przyczyna, analiza jak PASKI-HIGH; decyzja o progu per obiekt → DECISION_REQUIRED.
8. RZEKI-SORT-HIGH — rzeki/tabliczki w high: porównanie ROI po SORT-PRZEZROCZYSTE, różnice > progu → przyczyna.
9. CIENIE-HIGH-ROI — cienie modeli miast/jednostek w high: ROI cieni vs web.
10. MGLA-KRAWEDZ — przejście mgła/odkryte (krawędź heksów) vs web, ROI.
11. ETYKIETY-SKALA-ZOOM — etykiety/plakietki przy min/max zoomie vs web (sceny z kamerą zoom).
12. CHMURY-PRESET — chmury w 3 presetach jakości vs web (scena clouds × presety).
13. WYBRZEZE-PIANA — kształt i kolor wybrzeży/płycizn vs web (ROI coast, high).
14. SIATKA-HEKSOW — linie siatki heksów (jeśli web je rysuje w 3D) — parytet lub nie dotyczy.
15. PODSWIETLENIE-ZASIEGU-HIGH — dyski zasięgu/ataku w high vs web.
16. JEDNOSTKI-WARIANTY-ERA — modele jednostek zależne od ery/cywilizacji vs web (scena units-era).
17. MIASTA-ROZMIAR — modele miast wg populacji/ery vs web (scena cities-size).
18. CUDA-MODELE-ROI — wszystkie modele cudów na mapie vs web (scena wonders).
19. WYDAJNOSC-KLATKI-PROFIL — profil czasu klatki 168x120 (medium/high) po ostatnich zmianach, regresje > 10% → przyczyna.
20. WEB-COMPARE-RAPORT-ZBIORCZY — raport wszystkich scen × presetów (tabela MAE/SSIM frame+ROI) jako artefakt CI.

## D2 OKNO (src-tauri/src/gpu3d/**, frontend-v2 tylko wywołania 3D)
1. FOCUSHEX-UI — (już przydzielone) wywołania FocusHex z UI jak web.
2. KAMERA-PODAZANIE — czy web prowadzi kamerę za ruchem jednostki; parytet lub nie dotyczy.
3. ZAZNACZENIE-CEL-RUCH — po ruchu: zaznaczenie celu, clearPathRoute jak web (SFX: tylko jeśli front ma audio).
4. PLAKIETKI-HOVER-PICK — najechanie/klik plakietek miast w oknie 3D jak web.
5. GPU-SKALOWANIE — skalowanie na GPU zamiast CPU readback przy pixel ratio < DPI.
6. WYCIEK-RESIZE — bezpośredni licznik buforów po 20 zmianach rozmiaru.
7. FRONT-PRZELACZNIK-B — 3D domyślne, przełącznik 2D/3D w UI jak ustalono (bez natywnej próby).
8. BITWA-F — akcje i klatki walki z silnika do okna bitwy (po D3-BITWA-DTO, jeśli potrzebne).
9. ULEPSZENIA-BUDOWA-OKNO — modele ulepszeń w trakcie budowy i zmiana po turze w oknie (po D3-ULEPSZENIA-BUDOWA-DTO).
10. KLAWIATURA-KAMERA — skróty klawiszowe kamery (WASD/strzałki/zoom) jak web.
11. KURSOR-TRYBY — kursor nad mapą wg trybu (ruch, atak, budowa) jak web.
12. TOOLTIP-HEKSA-3D — podpowiedź heksa po najechaniu w oknie 3D (dane jak hexContextTooltip web).
13. MENU-KONTEKSTOWE — prawy klik na heksie/jednostce jak web.
14. MINIMAPA-KAMERA — minimapa ↔ kamera 3D (klik przesuwa kamerę, prostokąt widoku) jak web.
15. FOCUS-UTRATA-OKNA — zachowanie pętli przy utracie fokusu/minimalizacji (pauza klatek jak web rAF).
16. DOUBLE-CLICK-I-DRAG — przeciąganie mapy i dwuklik jak web (progi z weba).
17. EKRAN-LADOWANIA-3D — stan ładowania okna 3D (pierwsza klatka) jak web loading.
18. BLEDY-GPU — obsługa utraty urządzenia GPU (device lost) i fallback do 2D jak web context lost.
19. ZRZUT-EKRANU — zrzut okna 3D (jeśli web ma screenshot) lub nie dotyczy.
20. TEST-E2E-OKNA — test integracyjny pętli okna: nowa gra → ruch → koniec tury → klatki bez błędów (bez natywnego uruchamiania).

## D3 SILNIK-DTO (rust-port/engine/src/**, src-tauri/src/render_payload.rs, dekoder DTO we froncie gdy format się zmienia)
1. HIDE-DECOR-ULEPSZENIA — (już przydzielone).
2. ULEPSZENIA-BUDOWA-DTO — stan budowy ulepszeń (postęp, typ) w DTO jak web.
3. BITWA-DTO — akcje/klatki walki w odpowiedzi silnika dla okna bitwy (dane jak web battle).
4. RUCH-SCIEZKA-SPRAWDZENIE — po integracji RUCH-SCIEZKA z sesji głównej: kontrakt movePath w bridge_contract i dekoderze frontu.
5. BUNT-OBLEZENIE-SILNIK — bunt/oblężenie wywołane przez silnik (nie wstrzyknięte w DTO) w teście render.
6. MGLA-DTO-ROZMIAR — rozmiar DTO mgły przy 168x120 po wszystkich dodatkach; limit testu.
7. DTO-DELTA — przyrostowe aktualizacje render_session (tylko zmienione heksy) jeśli web odświeża częściowo.
8. ZLOZA-ERA-DTO — złoża zależne od ery (widoczność wg technologii gracza) w DTO jak web.
9. GRANICE-DTO-PODPIS — podpis zmian granic w DTO (dla cache GRANICE-CACHE), zgodnie z webem.
10. WIOSKI-ZNIKANIE — zdjęcie wioski po wejściu jednostki → DTO (jak web).
11. CUDA-PLAC-BUDOWY-DTO — plac budowy cudu i postęp w DTO.
12. JEDNOSTKI-ERA-DTO — wariant modelu jednostki (era/cywilizacja) w DTO.
13. MIASTA-ROZMIAR-DTO — populacja/era miasta do wyboru modelu w DTO.
14. DROGI-DTO — drogi/linie kolejowe w DTO, jeśli web je rysuje w 3D.
15. RELIGIA-STREFY-DTO — strefy religijne/kulturowe dla przełączników granic, jeśli web je ma.
16. CLIPPY-MSRV-BRIDGE — incompatible_msrv engine/src/bridge.rs:34 (blokuje clippy src-tauri).
17. BRIDGE-CONTRACT-3D — test kontraktu wszystkich komend 3D mostu (nazwy, pola, wersja).
18. SEJW-STAN-3D — elementy stanu potrzebne 3D zapisywane/odczytywane w sejwie (round-trip).
19. DTO-BENCH — benchmark serializacji render_session 168x120 (czas, rozmiar) z progiem regresji.
20. OBOZY-SILNIK — obozy barbarzyńców w stanie sesji: TYLKO raport zakresu (gameplay — start kodu po zgodzie właściciela przez orkiestratora).

## D4 MAPGEN (rust-port/engine/src/mapgen/**, start sesji z generatorem; decyzja właściciela 2026-12-23)
Źródło prawdy: web pin 07d2fbd72 (gra/src/mapgen/*, gen-helpers.ts); plan: raport MAPGEN-PARYTET-ROZPOZNANIE i MAPGEN-C w dyspozycje/autobot/runs/. Każdy moduł bajt-w-bajt (te same RNG/seed → identyczna mapa), test porównania z wynikiem webu dla stałych seedów.
1. STAN-MAPGEN — rozpoznanie: które moduły mapgen/* są wiernie przeniesione, które przełączone w sesji, lista luk z liniami (tylko odczyt).
2. M07C — dokończenie modułu M07C (wg planu MAPGEN-C/PARYTET).
3. M07D — dokończenie M07D.
4. M07E1 — dokończenie M07E1 (jeśli niedomknięte).
5. M18 — moduł M18 wg planu.
6. GENOPTS-GENERATE — pełne genOpts → generate_map (wszystkie opcje z kreatora jak web).
7. TERENY-8 — 8 terenów w PlayableTerrain + forest, migracja „Forest” (Q54 / MAPGEN-E1).
8. RZEKI-ZLOZA-PLONY — wpływ rzek/złóż na plony i ruch jak web (MAPGEN-D2-B).
9. WIOSKI-ZDEJMOWANIE — zdejmowanie wiosek przy generacji/starcie jak web.
10. CIV-PM-COUNT — civTypesCount/cityStatesCount przekazane do generatora jak web.
11. START-HEX — findBestPlayerStartHex wiernie + test seedów.
12. SEED-0 — seed 0 = losowy jak web, deterministyczność pozostałych.
13. PRZELACZENIE-SESJI — sesja używa wyłącznie wiernego generatora (usunięcie starej ścieżki), sejw round-trip.
14. MAPA-ZLOTA-SEEDY — test złotych map: 5 seedów × 3 rozmiary — hash mapy = web.
15. WYDAJNOSC-GEN — czas generacji 168x120 vs web, regresje → przyczyna.
16. PLAN-P6-25 — aktualizacja numerów linii tabeli mapgen w planie (dokument).
17. KONTYNENTY-WYSPY — tryby lądu (landFraction/worldDensity) — porównanie z webem dla skrajnych wartości.
18. BIOMY-KLIMAT — rozkład biomów/klimatu vs web (statystyka na seedach).
19. ZLOZA-ROZKLAD — rozkład złóż vs web (statystyka na seedach).
20. RAPORT-PARYTET-MAPGEN — końcowy raport parytetu generatora (tabela modułów, seedy, hash).
