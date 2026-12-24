# Zadania działów AutoBot 3D — po 20 na dział (orkiestrator, 2026-12-23)
Każda pozycja = mini-dispatch zatwierdzony przez orkiestratora. Dział przed startem pozycji zapisuje pełny `dyspozycje/autobot/runs/<ID>/00-dispatch.md` (KONTEKST / NAJPIERW stan PRZED + web pin 07d2fbd72 / GOAL / DOWÓD / ALLOWLISTA = dziedzina działu z DZIALY.md zawężona do tematu / BRAMKI), commituje go na swojej gałęzi tematu i dopiero wtedy uruchamia Workflow. ID: `R-CLAUDE-R3D-<Dn>-<SKROT>-<data>`.
Zasady wspólne: parytet 1:1 z webem (pin 07d2fbd72, czytaj najpierw web); czego web nie ma — raport „nie dotyczy” bez kodu; progi web_compare bez zmian; decyzja produktowa/progi → STATUS DECISION_REQUIRED w meldunku do orkiestratora (nie pytaj właściciela sam); jeden temat naraz; po FC push `rust-port-wip/claude-<dn>-<skrot>-fc` + meldunek (send_message do session_01Eq7NKGj1PasjUCd7VCtYbZ); sprzątanie po temacie. Kolejność = numeracja, chyba że pozycja czeka na inny dział (wtedy następna).

> Zasada (właściciel 2026-12-23): każdy przydział zadania podaje model. Nowe pozycje dopisywane przez orkiestratora mają przy sobie model, gdy odbiegają od modelu działu.

## D1 RENDERER (rust-port/renderer/**, tools/web_compare, lista high w rust-renderer.yml)

**MODEL dla wszystkich pozycji D1: OPUS, effort LOW (praca 3D).**
1. MALE-OBIEKTY — (już przydzielone) animals/high SSIM 0.8597 + margines negatywu metals.  ✅ ZROBIONE 2026-12-23 FC PASS (runda 4) -fc rust-port-wip/claude-d1-male-obiekty-fc@dd75ebd38
2. SFERA-INSTANCJI-CACHE — sfera InstancedMesh liczona raz jak three (computeBoundingSphere), nie co klatkę; obraz bez zmian.  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (runda 1) -fc rust-port-wip/claude-d1-sfera-instancji-cache-fc@39f220a8c
3. HIDE-DECOR-ZRODLO — jeden zbiór ukrytych heksów (frame.rs, session_map/objects.rs, view::solid_hidden_hexes) — po D3-HIDE-DECOR-ULEPSZENIA.  ▶ W TOKU 2026-12-23 R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223
4. SCENA-MIASTO-WZGORZE — scena web_compare z miastem i cudem na wzgórzu/górze (dowód obrazowy HIDE-DECOR).
5. SCENY-4 — mgła odkryta (dim), granice kilku państw, jednostka po ruchu (klatka końcowa).  ✅ ZROBIONE 2026-12-23 FC PASS (r2) -fc rust-port-wip/claude-d1-sceny-4-fc@c4d1b09d5
6. ZNISZCZENIE-MIASTA-DEKOR — web nie przywraca bryły po zniszczeniu miasta; parytet w rendererze.  ▶ W TOKU 2026-12-23 razem z poz. 3
7. CLAY-ROI — złoże gliny niewykrywane samo (SSIM 0.905): przyczyna, analiza jak PASKI-HIGH; decyzja o progu per obiekt → DECISION_REQUIRED.  ✅ FC PASS-WITH-NOTES (r2) 2026-12-24 dc292837; sprawdzenie po dołączeniu wip, potem -fc
8. RZEKI-SORT-HIGH — rzeki/tabliczki w high: porównanie ROI po SORT-PRZEZROCZYSTE, różnice > progu → przyczyna.  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1), scalone z wip, -fc rust-port-wip/claude-d1-rzeki-sort-high-fc@937e009c0
9. CIENIE-HIGH-ROI — cienie modeli miast/jednostek w high: ROI cieni vs web. + ciemne ukośne pasy na platformach cudów roquepertuse i osada_aschaffenburg w high, których web nie rysuje (znalezisko D1-21). + przyczyna wąskiego marginesu borders medium (border0@11,8>11,9, SSIM 0,9028, zapas +0,0028).  ▶ RUNDA 2 (kontrolna) 2026-12-23 po scaleniu z wip; r1 FC PASS-WITH-NOTES 05bd2276
10. MGLA-KRAWEDZ — przejście mgła/odkryte (krawędź heksów) vs web, ROI.  ↪ PRZEJĘTE przez orkiestratora 2026-12-23 R-CLAUDE-R3D-MGLA-KRAWEDZ-20261223 ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES r1, -fc a5a639c9f, na wip
11. ETYKIETY-SKALA-ZOOM — etykiety/plakietki przy min/max zoomie vs web (sceny z kamerą zoom).  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (runda 3) -fc rust-port-wip/claude-d1-etykiety-skala-zoom-fc@4fa40c737
12. CHMURY-PRESET — chmury w 3 presetach jakości vs web (scena clouds × presety). ↪ PRZEJĘTE 2026-12-23 przez orkiestratora (lokalny R-CLAUDE-R3D-CHMURY-PRESET-20261223, OPUS/low) ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES r1, wip 37f267b9a
13. WYBRZEZE-PIANA — kształt i kolor wybrzeży/płycizn vs web (ROI coast, high). ↪ PRZEJĘTE 2026-12-23 przez orkiestratora (lokalny R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223, OPUS/low) — FC PASS r1, czeka na runde 2 (konflikt list scen)
14. SIATKA-HEKSOW — linie siatki heksów (jeśli web je rysuje w 3D) — parytet lub nie dotyczy.  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (nie dotyczy, bez kodu) -fc rust-port-wip/claude-d1-siatka-heksow-fc@37dea5d01
15. PODSWIETLENIE-ZASIEGU-HIGH — dyski zasięgu/ataku w high vs web. + sprawdzić, czy zasięg kultury i religii jest rysowany w renderer/src/gpu (uwaga D1-14).  ⏸ WSTRZYMANE 2026-12-23 w rundzie 1: część zrobiła SCENA-STREFY; wznowienie po poz. 8 i 5
16. JEDNOSTKI-WARIANTY-ERA — modele jednostek zależne od ery/cywilizacji vs web (scena units-era).  ✅ ZROBIONE 2026-12-23 (lokalnie) test K1 + 3 sceny units_era, wip b0fa82d43
17. MIASTA-ROZMIAR — modele miast wg populacji/ery vs web (scena cities-size).  ↪ PRZEJĘTE przez orkiestratora 2026-12-23 R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223
18. CUDA-MODELE-ROI — wszystkie modele cudów na mapie vs web (scena wonders).  ✅ ZROBIONE 2026-12-23 (lokalnie) 4 sceny cudów web_compare, 19/19 zgodne, wip 83038a7e2
19. WYDAJNOSC-KLATKI-PROFIL — profil czasu klatki 168x120 (medium/high) po ostatnich zmianach, regresje > 10% → przyczyna. ↪ PRZEJĘTE 2026-12-23 (lokalny R-CLAUDE-R3D-WYDAJNOSC-KLATKI-20261223, OPUS/low) ✅ wip 8367eca48
20. WEB-COMPARE-RAPORT-ZBIORCZY — raport wszystkich scen × presetów (tabela MAE/SSIM frame+ROI) jako artefakt CI. ↪ PRZEJĘTE 2026-12-23 (lokalny R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223, OPUS/low) ✅ FC PASS r2
21. REFERENCJA-HIGH-LLVMPIPE — [OPUS/low] referencja web_compare high renderowana na llvmpipe zamiast SwiftShader; animals/high wraca na listę (pomiar 0,8980 → 0,9998).  ✅ ZROBIONE 2026-12-23 FC PASS (runda 3) -fc rust-port-wip/claude-d1-referencja-high-llvmpipe-fc@af6e9fd75
22. ULEPSZENIA-SESJA-OKNO — [OPUS/low] PILNE: okno map3d (gpu3d/scene.rs object_batches_with_units przez MapScene) rysuje ulepszenia, złoża i wioski z DTO sesji jak web; zgoda na scene.rs; blokuje integrację D3-1.  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (runda 2) -fc rust-port-wip/claude-d1-ulepszenia-sesja-okno-fc@251fc2548
23. OKNO-DEKOR-CUDA — [OPUS/low] okno map3d rysuje lasy/dżungle, wydmy/oazy i cuda (wonder_batches) z DTO sesji jak web; po D1-22.  ✅ ZROBIONE 2026-12-24 FC PASS-WITH-NOTES (r2) -fc rust-port-wip/claude-d1-okno-dekor-cuda-fc@4e45d2832
24. COAST-BRAMKA-WATERPOOL — [OPUS/low] bramka obrazu coast ma wykrywać zniknięcie waterPool (dziś tylko test CPU).  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1), scalone z poz. 8, -fc rust-port-wip/claude-d1-coast-waterpool-fc@b45f5fda8; integrować po poz. 8
25. GPU-TESTY-KOMUNIKATY-POMINIEC — [OPUS/low] gpu_battle_lights.rs:148 komunikat pominięcia do logu; atlas_gpu.rs:101 nieaktualny komunikat #[ignore].  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1), scalone z wip, -fc rust-port-wip/claude-d1-gpu-komunikaty-clouds-fc@0ecc78bc7; integrować przed poz. 8
26. OKNO-LISTA-PARTII-KOPIA — [OPUS/low] kopia buforowanej listy partii obiektów w oknie map3d (ok. 33 ms przy 3121 partiach na mapie 168x120, przy zmianie stanu, najechaniu i zoomie) bez pełnego kopiowania; obraz bez zmian; po D1-22 i D1-23 (uwaga FC D1-22).
27. TABLICZKA-I-ETYKIETY-OKNO — [OPUS/low] okno map3d jak web: trafianie kursorem w tabliczkę jednostki (pick) oraz podpięcie w src-tauri/src/gpu3d etykiet i reguł zoomu z poz. 11 (licznik ×N, głód, brak złota, pracownik, plony; chowanie małych części, gór i brzegu). Połączone z OKNO-ETYKIETY-ZOOM; uzgodnić z D2 (D2-34, D2-28); po poz. 11 i 23.
28. ZETON-ZNACZKI — [OPUS/low] znaki żetonu jednostki, których port nie rysuje: gwiazdki weterana i dowódcy, odznaki Koszar i Kuźni, ikona właściciela na plakietce, obwódka generała; jak web, pin 07d2fbd72 (z D1-11); po poz. 11.  ▶ RUNDA 2 (kontrolna) 2026-12-24 po scaleniu z poz. 7; r1 FC PASS-WITH-NOTES 50e01b62
29. SCENA-OBLEZENIE — [OPUS/low] scena web_compare oblężenia (luka 1, raport R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223); po poz. 11 i 5.
30. SCENA-SZLAKI — [OPUS/low] scena web_compare szlaków (luka 5, raport R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223).
31. SCENA-GENERAL-PIERSCIEN — [OPUS/low] scena web_compare pierścienia generała (luka 7, raport R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223); obwódka generała powstaje w poz. 28.  ▶ RUNDA 2 razem z poz. 28
32. SCENA-BUILD-HIGHLIGHT — [OPUS/low] scena web_compare podświetlenia budowy (luka 8, raport R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223).
33. SCENA-GALERA — [OPUS/low] scena web_compare galery (luka 9, raport R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223).
34. SCENA-SWINIE-OAZA — [OPUS/low] scena web_compare świń i oazy (luki 10–11, raport R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223).
35. SCENA-DROGI-SIEC — [OPUS/low] scena web_compare sieci dróg (luka 13, raport R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223).
36. WEB-COMPARE-CLOUDS-LOW-HIGH — [OPUS/low] narzędzia web_compare: run.sh w high z WEB_COMPARE_SCENES=all pada na clouds_low (scena bez MSAA); poprawne pomijanie lub osobna referencja, bez zmiany progów.  ✅ ZROBIONE 2026-12-23 razem z poz. 25
37. WZGORZE-KRAWEDZ-KADRU — [OPUS/low] w scenie general_ring_far przy lewej krawędzi kadru web rysuje bryłę wzgórza, a port płaski heks: przyczyna i naprawa (znalezisko D1-28).
38. TABLICZKA-ODBLASK — [OPUS/low] tło, paski i ramka tabliczki jednostki bez słabego odblasku światła, który web ma na tym samym materiale: pomiar i parytet (znalezisko D1-28); zmieni istniejące klatki.
39. PIERSCIEN-TRASA-KOLEJNOSC — [OPUS/low] na płaskim lądzie pierścień zaznaczenia i trasa rysują się w porcie w odwrotnej kolejności niż w webie (11 px medium, 13 px high; znalezisko D1-8): pozycja sortowania w f64; razem z poz. 15.  ⏸ razem z poz. 15
40. OKNO-NAKLADKI — [OPUS/low] okno map3d ma rysować jak web: szlaki handlowe, zasięg kultury i religii, okolicę miasta z plonami i pola robotników; MapScene ma gotowe grupy, brakuje eksportu do listy okna (znalezisko D1-23, zgoda orkiestratora 2026-12-24). Etykiety jednostek = poz. 27, obozy barbarzyńców czekają na pole w DTO (D3/D6).

## D2 OKNO (src-tauri/src/gpu3d/**, frontend-v2 tylko wywołania 3D)

**MODEL dla wszystkich pozycji D2: OPUS, effort LOW (praca 3D).**
1. ✅ ZROBIONE 2026-12-23 (merge 98b619ace) FOCUSHEX-UI — (już przydzielone) wywołania FocusHex z UI jak web.
2. KAMERA-PODAZANIE — czy web prowadzi kamerę za ruchem jednostki; parytet lub nie dotyczy. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d2-kamera-podazanie-fc@a7c2848f0
3. ZAZNACZENIE-CEL-RUCH — po ruchu: zaznaczenie celu, clearPathRoute jak web (SFX: tylko jeśli front ma audio). ✅ ZROBIONE 2026-12-23 FC PASS -fc rust-port-wip/claude-d2-zaznaczenie-cel-fc@f68b99f0e
4. PLAKIETKI-HOVER-PICK — najechanie/klik plakietek miast w oknie 3D jak web. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d2-plakietki-fc@c519b72c9
5. GPU-SKALOWANIE — skalowanie na GPU zamiast CPU readback przy pixel ratio < DPI. runda 2 od Obrony (runda 1 FC PASS-WITH-NOTES; konflikt z D2-28/29/34) ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (runda 2) -fc rust-port-wip/claude-d2-gpu-skalowanie-fc@a5a0757b8
6. WYCIEK-RESIZE — bezpośredni licznik buforów po 20 zmianach rozmiaru. ▶ W TOKU 2026-12-23 16:01 UTC R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223
7. FRONT-PRZELACZNIK-B — 3D domyślne, przełącznik 2D/3D w UI jak ustalono (bez natywnej próby). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d2-przelacznik-b-fc@85128744a
8. BITWA-F — akcje i klatki walki z silnika do okna bitwy (po D3-BITWA-DTO, jeśli potrzebne). Zakres obejmuje też klawisze bitwy V H I P M R, Ctrl+M, Esc, spację oraz pauzę (z D2-29). ▶ W TOKU 2026-12-23 20:07 UTC R-CLAUDE-R3D-D2-BITWA-F-20261223
9. ULEPSZENIA-BUDOWA-OKNO — modele ulepszeń w trakcie budowy i zmiana po turze w oknie (po D3-ULEPSZENIA-BUDOWA-DTO).
10. KLAWIATURA-KAMERA — skróty klawiszowe kamery (WASD/strzałki/zoom) jak web. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d2-klawiatura-kamera-fc@9c61b9e45
11. KURSOR-TRYBY — kursor nad mapą wg trybu (ruch, atak, budowa) jak web.
12. TOOLTIP-HEKSA-3D — podpowiedź heksa po najechaniu w oknie 3D (dane jak hexContextTooltip web).
13. MENU-KONTEKSTOWE — prawy klik na heksie/jednostce jak web.
14. MINIMAPA-KAMERA — minimapa ↔ kamera 3D (klik przesuwa kamerę, prostokąt widoku) jak web.
15. FOCUS-UTRATA-OKNA — zachowanie pętli przy utracie fokusu/minimalizacji (pauza klatek jak web rAF).
16. DOUBLE-CLICK-I-DRAG — przeciąganie mapy i dwuklik jak web (progi z weba).
17. EKRAN-LADOWANIA-3D — stan ładowania okna 3D (pierwsza klatka) jak web loading.
18. BLEDY-GPU — obsługa utraty urządzenia GPU (device lost) i fallback do 2D jak web context lost.
19. ZRZUT-EKRANU — zrzut okna 3D (jeśli web ma screenshot) lub nie dotyczy. ✅ ZROBIONE 2026-12-23 FC PASS (nie dotyczy, bez kodu) -fc rust-port-wip/claude-d2-zrzut-ekranu-fc@749cef05d
20. TEST-E2E-OKNA — test integracyjny pętli okna: nowa gra → ruch → koniec tury → klatki bez błędów (bez natywnego uruchamiania). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d2-test-e2e-okna-fc@399bedc01
21. CAMERAFOCUS-MONTAZ-MAIN — podpięcie cameraFocus i paneli w frontend-v2/src/main.ts (OPUS/low). ✅ ZROBIONE 2026-12-23 FC PASS -fc rust-port-wip/claude-d2-montaz-main-fc@3f15e101f
22. CAMERAFOCUS-TEST-CI — cameraFocus.test.mjs w frontend-v2.yml (HAIKU/high). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d2-camerafocus-ci-fc@078fc3913
23. KOMENTARZE-ROUTE-CMD — nieaktualne komentarze: runtime.rs:631-633 i lib.rs przy gpu3d_input (OPUS/low).
24. SKOK-PO-SEQ — skok kamery według last_player_move.seq zamiast różnicy klatek (OPUS/low).
25. NASTEPNA-ARMIA — skok do następnej armii po wyczerpaniu ruchu, web main.ts:44203 (OPUS/low).
26. KLAWISZE-FOKUS-MAIN — [OPUS/low] klawisze kamery, gdy fokus ma okno main (jak web; uwaga D2-10). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d2-klawisze-main-fc@0b929acf4
27. KLAWISZ-W-BITWIE — [OPUS/low] KeyDown naciśnięty w trakcie bitwy zapamiętany jak web (test w runtime.rs do zmiany). ✅ ZROBIONE 2026-12-23 FC PASS -fc rust-port-wip/claude-d2-klawisz-bitwa-fc@0f393136d
28. KLAWISZE-SKOKU-OKNO-3D — [OPUS/low] spacja/Esc/N w oknie 3D i zmiana miasta w panelu jak web. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (runda 2) -fc rust-port-wip/claude-d2-klawisze-skoku-fc@f967bdc0c
29. KAMERA-BITWY-KLAWIATURA — [OPUS/low] sterowanie kamerą bitwy z klawiatury jak web. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d2-kamera-bitwy-fc@503978e93
30. ZDARZENIE-STANU-DO-MAIN — [OPUS/low] okno 3D wysyła do main zdarzenie o zmianie stanu; minimapa i lista armii odświeżają się po ruchu w oknie 3D (uwaga D2-21). ▶ W TOKU 2026-12-23 20:32 UTC R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223
31. MONTAZ-TEST-CI — [HAIKU/high] main.cameraFocus.test.mjs w frontend-v2.yml (uwaga D2-21). Dołączyć też mapWindowKeys.test.mjs (z D2-28).
32. MONTAZ-TESTY-3 — [OPUS/low] testy: podświetlenie zaznaczonej armii po montażu, usunięcie paneli na ekranie błędu startu, odświeżenie minimapy przy otwarciu listy (uwaga D2-21).
33. GEN-STATUS-EKRAN — [HAIKU/high] (przeniesione z D5-34) po „Utwórz” od razu ekran generowania jak web 07d2fbd72 gra/src/ui/newGameFlow.ts:2219 (buildGenVisual, pierścień, „Generowanie świata…”, GEN_STATUS[0]); usunąć roboczy krok „Podsumowanie nowej sesji Rust” (frontend-v2 newGameFlow.ts:2342). Zaktualizować expected-newgame-diffs.json (RUST_START_STEP), skrypty natywne/harness klikające po tekście, repin-ui3-manifest.json, pl/en ftl. Start po integracji D5-10 i D5-19.
34. KLIK-LEWY-MAPA — [OPUS/low] PRIORYTET: lewy klik w mapę okna 3D (zaznaczenie jednostki/miasta/heksa) jak web; map_target gotowy, brak położenia w MouseUp (camera.rs, input.js). (z D2-4) na wip 2bd7c4077
35. PANEL-MIASTA-PLAKIETKI — [OPUS/low] okno 3D chowa plakietki przy otwartym panelu miasta jak web (stan panelu z main do okna). (z D2-4)
36. KLAWISZ-TRZYMANY-ZMIANA-OKNA — [OPUS/low] niski priorytet; najpierw sprawdzić web: klawisz kamery trzymany przy przejściu między oknami i Alt+Tab (uwaga D2-26).
37. BITWA-KLAWISZE-CODE — [OPUS/low] pole `code` (położenie klawisza) w input.js i WindowInput; klawisze kamery bitwy czytają `code` jak web, zgodnie przy innym układzie klawiatury i AltGr (z D2-29).
38. BITWA-MYSZ — [OPUS/low] kółko i przeciąganie myszą w bitwie: podpięcie BattleView::on_wheel i drag_pan jak web (z D2-29).
39. BITWA-PASKI-DO-KAMERY — [OPUS/low] paski nad jednostkami obracają się do kamery bitwy jak web battleScene.ts:9258, :9289 (renderer billboard_all, brak wywołania w oknie) (z D2-29).
40. BITWA-STRZALKI-PANEL-MIASTA — [OPUS/low] panel miasta otwarty pod bitwą zabiera strzałki lewo/prawo jak web (publiczna metoda w camera.rs) (z D2-29).
41. BITWA-MINIMAPA-KAMERA — [OPUS/low] minimapa bitwy przesuwa kamerę bitwy jak web battleScene.ts:11835-11875 (z D2-29).
42. TESTY-GPU3D-BEZ-ADAPTERA — [OPUS/low] niski priorytet, po poz. 37: 18 testów gpu3d (scene.rs, runtime.rs, present.rs, plate_pick.rs) po cichu pomija się bez adaptera; przy REQUIRE_GPU=1 mają dawać błąd, jak w kroku CI tauri-gpu3d.yml (z D5-35).
43. OKNO-MIASTO-CZY-JEDNOSTKA — [OPUS/low] WYSOKI PRIORYTET, po D2-34: klik własnego miasta z jednostkami w oknie 3D otwiera okno wyboru „miasto czy jednostka” jak web (frontend-v2 ui/cityUnitPick.ts); dziś nie da się zaznaczyć jednostki stojącej w mieście, także startowych (z D2-34). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d2-miasto-jednostka-fc@35db9059f
44. SZTURM-PRZYCISK — [OPUS/low] po poz. 8: przycisk szturmu miasta we froncie wysyła StartSiegeStorm, 1:1 z webem (pin 07d2fbd72); dziś nikt nie wysyła tej komendy (z D2-8).
45. BITWA-PANELE — [OPUS/low] po poz. 8: panele HTML bitwy jak web (statystyki oddziałów, ekran końca, łup), 1:1 z webem (pin 07d2fbd72) (z D2-8).
46. WYBOR-MIASTO-JEDNOSTKA-PARYTET — [OPUS/low] okno wyboru „miasto czy jednostka” zamyka się na końcu tury tylko wtedy, gdy robi to web, a Spacja z okna 3D przy otwartym wyborze działa jak w webie (z D2-43, uwagi 2 i 3).

## D3 SILNIK-DTO (rust-port/engine/src/**, src-tauri/src/render_payload.rs, dekoder DTO we froncie gdy format się zmienia)

**MODEL: pozycje 1–19 OPUS, effort LOW (praca 3D); pozycja 20 (raport obozów) HAIKU, effort HIGH.**
1. HIDE-DECOR-ULEPSZENIA — (już przydzielone). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES r2 -fc rust-port-wip/claude-d3-hidedecor-ulepszenia-r2-fc@6fb9960e9 (zastępuje a00dc6464), na wip 2bd7c4077
2. ULEPSZENIA-BUDOWA-DTO — stan budowy ulepszeń (postęp, typ) w DTO jak web. ⛔ BLOK cel nieosiągnięty: silnik nie ma budowy, cofnięcia ani wycinki ulepszeń (potrzebny temat D6); rozpoznanie FC PASS-WITH-NOTES 2026-12-23 -fc rust-port-wip/claude-d3-ulepszenia-budowa-fc@8a2c55dc2
3. BITWA-DTO — akcje/klatki walki w odpowiedzi silnika dla okna bitwy (dane jak web battle). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES r3 -fc rust-port-wip/claude-d3-bitwa-dto-fc@c289b8786, na wip 2bd7c4077
4. RUCH-SCIEZKA-SPRAWDZENIE — po integracji RUCH-SCIEZKA z sesji głównej: kontrakt movePath w bridge_contract i dekoderze frontu. ✅ ZROBIONE 2026-12-23 FC PASS -fc rust-port-wip/claude-d3-ruch-sciezka-fc@cfef76c38, na wip 552b823b9
5. BUNT-OBLEZENIE-SILNIK — bunt/oblężenie wywołane przez silnik (nie wstrzyknięte w DTO) w teście render. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (oblężenie z silnika dowiedzione; buntu żywa sesja nie liczy → D6) -fc rust-port-wip/claude-d3-bunt-oblezenie-fc@66fc70f54
6. MGLA-DTO-ROZMIAR — rozmiar DTO mgły przy 168x120 po wszystkich dodatkach; limit testu. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d3-mgla-rozmiar-fc@97ecb861a
7. DTO-DELTA — przyrostowe aktualizacje render_session (tylko zmienione heksy) jeśli web odświeża częściowo.
8. ZLOZA-ERA-DTO — złoża zależne od ery (widoczność wg technologii gracza) w DTO jak web. ▶ W TOKU 2026-12-23 21:43 UTC R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223 runda 4/5
9. GRANICE-DTO-PODPIS — podpis zmian granic w DTO (dla cache GRANICE-CACHE), zgodnie z webem. ✅ ZROBIONE 2026-12-23 bez pracy: podpis granic jest już w rendererze i kliencie (decyzja orkiestratora)
10. WIOSKI-ZNIKANIE — zdjęcie wioski po wejściu jednostki → DTO (jak web). ↪ D6-31 (decyzja orkiestratora 2026-12-23)
11. CUDA-PLAC-BUDOWY-DTO  [KOREKTA 2026-12-23: web NIE chowa dekoru na placu budowy (main.ts:5358); cel = tylko DTO placu budowy] — plac budowy cudu i postęp w DTO.
12. JEDNOSTKI-ERA-DTO — wariant modelu jednostki (era/cywilizacja) w DTO.
13. MIASTA-ROZMIAR-DTO — populacja/era miasta do wyboru modelu w DTO.
14. DROGI-DTO — drogi/linie kolejowe w DTO, jeśli web je rysuje w 3D.
15. RELIGIA-STREFY-DTO — strefy religijne/kulturowe dla przełączników granic, jeśli web je ma.
16. CLIPPY-MSRV-BRIDGE — incompatible_msrv engine/src/bridge.rs:34 (blokuje clippy src-tauri).
17. BRIDGE-CONTRACT-3D — test kontraktu wszystkich komend 3D mostu (nazwy, pola, wersja).
18. SEJW-STAN-3D — elementy stanu potrzebne 3D zapisywane/odczytywane w sejwie (round-trip). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d3-sejw-stan-3d-fc@e7f05ee3e, na wip 15a78eaa2
19. DTO-BENCH — benchmark serializacji render_session 168x120 (czas, rozmiar) z progiem regresji.
20. OBOZY-SILNIK — obozy barbarzyńców w stanie sesji: TYLKO raport zakresu (gameplay — start kodu po zgodzie właściciela przez orkiestratora). ↪ D6-8/9 (decyzja orkiestratora 2026-12-23)
21. LAS-UKRYTE-ULEPSZENIA — [OPUS/low] solid_hidden_hexes do ForestPlacement::from_dto (uwaga FC D3-1).
22. BRYLA-PO-USUNIECIU — [OPUS/low] web nie przywraca bryły po wycince/usunięciu ulepszenia w trwającej sesji; parytet (z D1-6).
23. PODSWIETLENIE-BUDOWY-ZLOZA-RZEKI — [OPUS/low] podświetlenie budowy uwzględnia złoża i rzeki jak web (render_frame.rs:1473, 1516). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d3-podswietlenie-budowy-fc@06131e3a1, na wip c621cd825
24. RENDER-PAYLOAD-WYSPY — [OPUS/low] V2: rzeki jako indeksy + słownik hexState; limit 500 000 B dla każdego typu świata (start i późna gra, 4 seedy); dekodery we froncie. Decyzja orkiestratora 2026-12-23. Przed D3-7. ⏸ W KOLEJCE runda 2 (krok CI harness:mapa-duza, po D3-8 r4); r1 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d3-render-payload-wyspy-fc@a4b95aec3
25. KARTA-JEDNOSTKI-DTO — [HAIKU/high] UnitCardDto: treść karty jednostki jak web (atak, obrona, pancerz, obrażenia, zasięg) dla HUD widoku sesji. Najpierw web (pin 07d2fbd72), potem DTO. Z tabeli montażu D2-21. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES r3 -fc rust-port-wip/claude-d3-karta-jednostki-dto-fc@fa77073e7, na wip 4b4be6424
26. PANEL-MIASTA-DTO — [HAIKU/high] CityPanelDto (plony, żywność, kolejka, budynki) i zasięg miasta (cityRangeForPopulation). Najpierw web (pin 07d2fbd72), potem DTO; czego silnik nie liczy → zgłosić jako D6. Z tabeli montażu D2-21. ▶ W TOKU 2026-12-23 21:44 UTC R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223 runda 2/5
27. WYDARZENIA-TURY-DTO — [HAIKU/high] lista wydarzeń tury z heksem (SidePanelEvent.action, centerCamera). Najpierw web (pin 07d2fbd72), potem DTO; zdarzenia nieobecne w silniku → zgłosić jako D6. Z tabeli montażu D2-21.
28. DYPLOMACJA-LISTA-DTO — [HAIKU/high] DiploCivListLinesDto z progiem relacji (tier), zaufaniem i respektem oraz lista poznanych państw. Najpierw web (pin 07d2fbd72), potem DTO. Z tabeli montażu D2-21.
29. NAKLADKI-ZLOZ-DTO — [HAIKU/high] nakładki gliny, koni, bydła, owiec i lam w DTO sesji jak web (pin 07d2fbd72). Po D4-21 (stan). Z ustaleń D1-22.
30. EPOKA-GRACZA-DTO — [HAIKU/high] epoka gracza po awansie dociera do DTO i odsłania złoża późniejszych epok; dziś silnik podaje stale epokę startu (turn_war_epoch.rs:118 owner_era_facts), web liczy ją z badań i cudów (main.ts:2521-2540). Najpierw web, potem zakres; awans epoki w stanie silnika = D6. Po D3-8.
31. PLAKIETKA-PRODUKCJA — [HAIKU/high] plakietka miasta dostaje bieżącą budowę i tury do końca jak web (pin 07d2fbd72); dziś production = None (render_frame.rs:979-987), więc rozwinięcie po najechaniu (D2-4) nie pokazuje produkcji. Po D3-8 (ten sam plik); kolejka gracza nieobecna w stanie = D6-29. ⛔ BLOK czeka na D6-29 PRODUKCJA-REKRUTACJA-GRACZA; całość jednym tematem, bez częściowego podpinania (decyzja orkiestratora 2026-12-23)
32. HEXSTATE-IMPROVEMENT-KEY — [HAIKU/high] hexState.improvementKey niesie ostatnią warstwę ulepszenia jak web (main.ts:16281, pin 07d2fbd72); dziś zawsze null (render_frame.rs snapshot_map_of). Najpierw zmierzyć, kto czyta to pole i czy zmienia obraz. Po D3-8, D3-23 i D3-24 (te same pliki). Z D3-18 (K3), decyzja orkiestratora 2026-12-23.
33. WYDAJNOSC-TRYB-BUDOWY — [OPUS/low] GetRenderFrame w trybie budowy przy 168x120 zajmuje ponad 200 ms na klatkę, poza nim ok. 25 ms (pomiar D3-23); cel: zbliżyć się do 25 ms bez zmiany wyniku (r3d_podswietlenie_budowy i reszta testów bez zmian). Najpierw profil. Start na najbliższe wolne miejsce, na bazie z D3-23. Decyzja orkiestratora 2026-12-23. ▶ W TOKU 2026-12-23 23:41 UTC R-CLAUDE-R3D-D3-WYDAJNOSC-TRYB-BUDOWY-20261223

## D4 MAPGEN (rust-port/engine/src/mapgen/**, start sesji z generatorem; decyzja właściciela 2026-12-23)

**MODEL dla pozycji D4: OPUS, effort LOW (generator map pod 3D); pozycja tylko o zasadach gry bez wpływu na mapę → HAIKU, effort HIGH (powód w dispatchu).**
Źródło prawdy: web pin 07d2fbd72 (gra/src/mapgen/*, gen-helpers.ts); plan: raport MAPGEN-PARYTET-ROZPOZNANIE i MAPGEN-C w dyspozycje/autobot/runs/. Każdy moduł bajt-w-bajt (te same RNG/seed → identyczna mapa), test porównania z wynikiem webu dla stałych seedów.
1. STAN-MAPGEN — rozpoznanie: które moduły mapgen/* są wiernie przeniesione, które przełączone w sesji, lista luk z liniami (tylko odczyt).  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d4-stan-mapgen-fc@2e0b4d063
2. M07C — dokończenie modułu M07C (wg planu MAPGEN-C/PARYTET).  ✅ ZROBIONE przed działem D4, potwierdzone przez FC poz. 1 2026-12-23: na wip edbd939e9, 4d129b5ea
3. M07D — dokończenie M07D.  ✅ ZROBIONE przed działem D4, potwierdzone przez FC poz. 1 2026-12-23: na wip beb6d2649, d63449b49
4. M07E1 — dokończenie M07E1 (jeśli niedomknięte).  ✅ ZROBIONE przed działem D4, potwierdzone przez FC poz. 1 2026-12-23: na wip 0f7e9f60d, b812be34e
5. M18 — moduł M18 wg planu.  ✅ ZROBIONE przed działem D4, potwierdzone przez FC poz. 1 2026-12-23: na wip 7404302d1, 09d087b3e
6. GENOPTS-GENERATE — pełne genOpts → generate_map (wszystkie opcje z kreatora jak web).  ✅ ZROBIONE 2026-12-23 FC PASS (runda 2) na wip 552b823b9, -fc rust-port-wip/claude-d4-genopts-generate-fc@d3f913b66
7. TERENY-8 — 8 terenów w PlayableTerrain + forest, migracja „Forest” (Q54 / MAPGEN-E1).  ▶ W TOKU 2026-12-23 14:38 UTC R-CLAUDE-D4-TERENY-8-20261223
8. RZEKI-ZLOZA-PLONY — wpływ rzek/złóż na plony i ruch jak web (MAPGEN-D2-B). Bez zapisu gliny/koni w stanie i bez ery złóż: to poz. 21 i 22.
9. WIOSKI-ZDEJMOWANIE — zdejmowanie wiosek przy generacji/starcie jak web. Bez marszu AI do wiosek: to poz. 23.
10. CIV-PM-COUNT — civTypesCount/cityStatesCount przekazane do generatora jak web. + „Trudność miast-państw: Wyłączone” ma blokować powstanie PM jak web (uwaga STAN-MAPGEN).
11. START-HEX — findBestPlayerStartHex wiernie + test seedów.  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES na wip 2bd7c4077, -fc rust-port-wip/claude-d4-start-hex-fc@9731ca97e
12. SEED-0 — seed 0 = losowy jak web, deterministyczność pozostałych.  ✅ ZROBIONE przed działem D4, potwierdzone przez FC poz. 1 2026-12-23: na wip e1a488996
13. PRZELACZENIE-SESJI — sesja używa wyłącznie wiernego generatora (usunięcie starej ścieżki), sejw round-trip.
14. MAPA-ZLOTA-SEEDY — test złotych map: 5 seedów × 3 rozmiary — hash mapy = web.  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (runda 2) na wip 2bd7c4077, -fc rust-port-wip/claude-d4-mapa-zlota-seedy-fc@546196a29
15. WYDAJNOSC-GEN — czas generacji 168x120 vs web, regresje → przyczyna. Główny cel: przyczyna skoku czasu przy 60–80% lądu na kontynentach (z pomiaru poz. 26: Malenki do ok. 20 min, przy 20–50% lądu 2–5 s); web zmierzyć na tych samych ustawieniach, żeby rozstrzygnąć: parytet czy błąd portu. Kolejność: zaraz po poz. 7 i 25.
16. PLAN-P6-25 — aktualizacja numerów linii tabeli mapgen w planie (dokument).  ✅ ZROBIONE 2026-12-23 FC PASS (runda 2) na wip 2bd7c4077, -fc rust-port-wip/claude-d4-plan-p6-25-fc@7e79a51c4
17. KONTYNENTY-WYSPY — tryby lądu (landFraction/worldDensity) — porównanie z webem dla skrajnych wartości.
18. BIOMY-KLIMAT — rozkład biomów/klimatu vs web (statystyka na seedach).
19. ZLOZA-ROZKLAD — rozkład złóż vs web (statystyka na seedach).
20. RAPORT-PARYTET-MAPGEN — końcowy raport parytetu generatora (tabela modułów, seedy, hash).
21. ZLOZA-NAKLADKA-STAN — złoża zapisane w webie tylko w nakładce (glina, konie; ok. 25% złóż) trafiają do stanu sesji, sejwu i mapy 3D jak web (luka L5 ze STAN-MAPGEN; po poz. 6, przed 8).
22. ZLOZA-ERA-META — ensureDepositEraMeta po generacji jak web main.ts:44973: cyna bez zlozeMinEra dostaje erę, także w danych dla renderu (luka L8; po poz. 6).
23. AI-WIOSKI — zwiadowcy, jednostki bojowe i miasta-państwa AI idą do wiosek jak web game/ai.ts:1371,4427,4601,5754 (część AI luki L7; po poz. 9).
24. NAZWY-MIAST-KLASTER — nazwy miast startowych sesji = web: jeden globalny zbiór użytych nazw (cluster-spawn.ts:408-416) zamiast zbioru per cywilizacja; najpierw pomiar na seedach, naprawa tylko przy różnicy (kandydat K3; po poz. 11).  ✅ ZROBIONE 2026-12-23 FC PASS (runda 2) na wip 2bd7c4077, -fc rust-port-wip/claude-d4-nazwy-miast-klaster-fc@5bba5e869
25. RELIEF-SEEDY — [HAIKU/high] mapa portu różni się od webu kilkoma heksami reliefu na części seedów (Malenki/wyspy/555001/40%/relief high; Standardowy/wyspy/1/20%): przyczyna i naprawa, test z tymi seedami (uwaga z FC poz. 11; po poz. 6 i 14).  ▶ W TOKU 2026-12-23 17:43 UTC R-CLAUDE-D4-RELIEF-SEEDY-20261223
26. MACIERZ-CYWILIZACJI — [HAIKU/high] pomiar na wielu seedach: ile cywilizacji i miast-państw mieści się z zapasem dla każdej wielkości mapy × udziału lądu × typu (kontynenty/wyspy); wynik to tabela w repo (dane + raport) jako podstawa limitów kreatora dla map mniejszych niż Normalna, od Normalnej w górę bez limitu. Bez zmian kreatora. Decyzja właściciela 2026-12-23, zatwierdzone odstępstwo od webu (REJESTR-RUST.md); przed poz. 13.  ▶ W TOKU 2026-12-23 14:32 UTC R-CLAUDE-D4-MACIERZ-CYWILIZACJI-20261223
27. START-GRACZ-PIERWSZY — [HAIKU/high] gracz wybiera miejsce pierwszy, potem rozmieszczane są pozostałe cywilizacje; gdy którejś zabraknie miejsca, po założeniu pierwszego miasta gracz dostaje komunikat (Fluent pl i en), ile cywilizacji się nie zmieściło. Decyzja właściciela 2026-12-23, zatwierdzone odstępstwo od webu (REJESTR-RUST.md); po poz. 6 i 24, przed 13.
28. LIMITY-KREATORA — limity liczby cywilizacji i miast-państw w kreatorze dla map mniejszych niż Normalna według tabeli z poz. 26; start dopiero po akceptacji tabeli.
29. GRACZ-BEZ-KLASTRA — Standardowy/wyspy 20–40% lądu przy 0 miast-państw nie daje klastra gracza (5 z 5 seedów w pomiarze poz. 26); sprawdzić z pinem, naprawa tylko przy różnicy.
30. RYWALE-FILTR-ODLEGLOSCI — miasta rywali tego samego typu co gracz przechodzą do planu startu bez filtra odległości (start_position.rs:458, 512); sprawdzić z pinem, naprawa tylko przy różnicy.

## D5 CI-NARZEDZIA-I18N

**MODEL dla wszystkich pozycji D5: HAIKU, effort HIGH (praca nie-3D).**
1. CI-ODCZYT-STAN — odczyt wszystkich workflow CI na tipie wip (gh api check-runs), lista czerwonych z przyczyną.  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES merge 3ff2efc16
1a. WF-SCIEZKI — skrypt Workflow bez stałych ścieżek i trailerów, modele z args, kolejność i liczenie rund wg R-PROC §3c, README (dodatkowy przydział orkiestratora). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r3) -fc rust-port-wip/claude-d5-wf-sciezki-fc@598793b7d
2. CI-TESTY-WOLNE — skrócenie p6_8i_pick (>3,5 min) i p6_k5loop_wiring_a_pin bez #[ignore] (Q67). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r2) -fc rust-port-wip/claude-d5-ci-testy-wolne-fc@b359c6c73 (p6_8i_pick skrócony; k5loop → D6-22)
3. ENV-VULKAN — mesa-vulkan-drivers w CI dla testów gpu renderera (zamiast pomijania). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r3) -fc rust-port-wip/claude-d5-env-vulkan-fc@b968db9db, CI 51310139479 zielone (jeden przebieg)
4. CI-BRIDGE-CONTRACT-B — odczyt CI po naprawie bridge_contract.rs:1520. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1) -fc rust-port-wip/claude-d5-ci-bridge-contract-b-fc@5e6950b63350c1cfcaaa947bf501063ce3c1e817
5. CI-CACHE-CARGO — cache cargo/target w workflow (czas i dysk runnera). ▶ W TOKU 2026-12-24 R-CLAUDE-D5-CI-CACHE-CARGO-20261224 (baza: wip + poz. 49, 37, 24) Uwzględnić też pakiety apt (tauri-gpu3d 51445199290: 28 min samego pobierania, limit 30 min).
6. CI-DYSK-STRAZNIK — kontrola dysku runnera i czyszczenie target między krokami. ⏸ po poz. 24 (zmienia czas i rozmiar target)
7. ENV-SKRYPT-WERYFIKACJA — skrypt startowy środowiska (webkit2gtk-driver, tauri-driver) zweryfikowany na świeżym kontenerze (Q6). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1) -fc rust-port-wip/claude-d5-env-skrypt-fc@1865b20b5; środowisko zmienione za zgodą właściciela, sprawdzone na świeżym kontenerze (63 s)
8. HARNESS-DYSK — automatyczne czyszczenie starych binarek testowych (Q42) jako skrypt tools/. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r2) -fc rust-port-wip/claude-d5-harness-dysk-fc@579913bec2a1df2
9. I18N-TEST-PL-EN — test przełączenia języka w harnessie, brak brakujących kluczy (Q79). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r2) -fc rust-port-wip/claude-d5-i18n-test-pl-en-fc@419b5ced3
10. I18N-MANIFEST-2 — codemod + drugi manifest (ECHO F1). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r5) -fc rust-port-wip/claude-d5-i18n-manifest-2-fc@0576b393d
11. KOD-EN-REGULA — lint/CI polskich znaków w nowych liniach kodu (Q77). ✅ ZROBIONE 2026-12-23 (r6, przyjęte decyzją orkiestratora, wariant A; FC FAIL tylko za zdanie raportu, usunięte) -fc rust-port-wip/claude-d5-kod-en-regula-fc@22332c188, CI 51358716368 zielone
12. I18N-TEKSTY-UI-B — dokończenie (jeśli otwarte) wyciągania tekstów UI. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r5) -fc rust-port-wip/claude-d5-teksty-ui-b-fc@e3c762065, CI 51403603320 zielone
13. I18N-EN-PRZEGLAD — kompletność en.ftl vs pl.ftl (klucze, placeholdery). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1) -fc rust-port-wip/claude-d5-i18n-en-przeglad-fc@a43552883 (lista decyzji właściciela w raporcie)
14. CI-WINDOWS-ODCZYT — odczyt tauri-windows.yml i rust-engine Windows, czerwone → przyczyna. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r4) -fc rust-port-wip/claude-d5-ci-windows-odczyt-fc@32bfa4500 (RAPORT.md); ustalenie: src-tauri z cechą gpu3d nie kompiluje się na Windows → poz. 32
15. CI-RENDERER-CZAS — czas joba renderera po 17 scenach × 2 presety; podział na równoległe joby jeśli > limitu. ✅ BEZ ZMIAN 2026-12-23: warunek podziału nie zachodzi. Max z 8 przebiegów po ENV-VULKAN: linux 17,5 min (limit 30), msrv 16,8 (25), web-compare 7,1 (45); joby już są równoległe.
16. ACTIONLINT-WSZYSTKIE — actionlint dla wszystkich workflow w CI. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r2) -fc rust-port-wip/claude-d5-actionlint-fc@c0d09d49c
17. FMT-CLIPPY-WSZYSTKIE — jeden krok fmt+clippy dla wszystkich crate'ów (engine, renderer, src-tauri, view-model). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1) -fc rust-port-wip/claude-d5-fmt-clippy-fc@34b0eb79f, CI 51351663340 zielone
18. CARGO-LOCK-SPOJNOSC — --locked we wszystkich krokach, spójność lockfile'ów. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1) -fc rust-port-wip/claude-d5-cargo-lock-fc@3e55584ee
19. HARNESS-NEWGAME-CI — harness:newgame jako krok CI (jeśli stabilny). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r2) -fc rust-port-wip/claude-d5-harness-newgame-ci-fc@3dadf85a6, CI 51340959578 zielone
20. RAPORT-CI-ZBIORCZY — dokument stanu CI (zielone/czerwone, czasy, koszty) w dyspozycje.
21. WF-SCIEZKI-2 — [HAIKU/high] FC mierzy każde kryterium K i dostaje ścieżkę wytworu; pełne pole report bez pliku nie zatrzymuje przebiegu; start od samego FC.  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1) -fc rust-port-wip/claude-d5-wf-sciezki-2-fc@9f58949fd0bd8fe34a74fd6f37a6c6b04c9e775a
22. I18N-HARNESS-CI — [HAIKU/high] npm run harness:i18n jako krok frontend-v2.yml. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1) -fc rust-port-wip/claude-d5-i18n-harness-ci-fc@4abbedc5a
23. I18N-ODSWIEZANIE-WIDOKOW — [HAIKU/high] widoki po polsku po przełączeniu na EN. Pomiar: z 86 wyjątków 7 usunięto (lista armii), 71 dotyczy 16 widoków, których main.ts jeszcze nie montuje (strażnik czerwieni po ich wpięciu), 8 kreatora nowej gry (czyta teksty przy każdym otwarciu; wariant B, decyzja techniczna D5 2026-12-23). Naprawione: dojście klawiaturą do zakrytego przełącznika języka, gubione przewinięcie i fokus listy armii. ✅ ZROBIONE 2026-12-24 FC PASS-WITH-NOTES (r3) -fc rust-port-wip/claude-d5-odswiezanie-fc@88c939a71, CI w całości zielone
24. TESTY-ENGINE-BINARKI — [HAIKU/high] PILNE: scalić rust-port/engine/tests/*.rs (601 binarek, pełny cargo test 60–75 min) w kilka binarek (moduły w main.rs na grupę); dowód: identyczna lista i liczba testów przed/po, czas przed/po. Bez #[ignore] i osłabiania testów. (zgłoszenie D6) ▶ W TOKU runda 4 (ocena): generator sam wykrywa pliki z `crate::`; pełny test 5099/0, -fc rust-port-wip/claude-d5-testy-engine-binarki-fc@ec3bff22d (z wip i D3-23), CI w toku; czeka na Evaluatora i Final Control, nie integrować przed FC.
25. I18N-ODMIANA-PL — [HAIKU/high] fpl-units/-cities/-queues w pl/ui-values.ftl:12–32 na kategorie one/few/many/other („22 jednostki”); świadome odstępstwo od webu za decyzją właściciela 2026-12-23, wpisać w raporcie i w wyjątkach bramki bajtowej. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r2) -fc rust-port-wip/claude-d5-odmiana-pl-fc@0bc1f376b
26. I18N-EN-GB — [HAIKU/high] ujednolicenie locales/en do pisowni brytyjskiej (Labour, Defence, favourable…), decyzja właściciela 2026-12-23; test pilnujący pisowni.
27. I18N-NUMER-ZGLOSZENIA — [HAIKU/high] usunąć „(P-PRACA-ULEPSZENIA-…)” z bmhd-zakres-0-max-ulepszenia i bmhd-p-praca-ulepszenia-reczny w PL i EN; odstępstwo od webu za decyzją właściciela 2026-12-23. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1) -fc rust-port-wip/claude-d5-numer-zgl-fc@2dfd846dc; CI czerwone tylko przez k2-epoka (poz. 42), scalenie mimo tego: decyzja orkiestratora
28. I18N-PARITY-CI — [HAIKU/high] tools/i18n-parity.test.mjs jako krok frontend-v2.yml. Rozszerzone: wszystkie testy frontendu i npm run check w CI. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d5-parity-ci-fc@82dfd949d; CI 280/280 testów, czerwone tylko przez k2-epoka (poz. 42), scalenie mimo tego: decyzja orkiestratora
29. I18N-CUDZYSLOWY-SRC — [HAIKU/high] 2 polskie cudzysłowy w EN (sld-overwrite-1, bmhd-technologia): zamykający znak jest w src/.
30. WF-RAPORT-TRESC — [HAIKU/high] PILNE: etap z treścią w polu report, ale bez pliku, jest zaliczany i oznaczany; REPORT-MISSING tylko przy pustej treści. ✅ BEZ NOWEJ PRACY: zawiera to poz. 21 WF-SCIEZKI-2, na wip od 486803194 (missingReports + zapisz-raporty.mjs). Działy mają używać skryptu z wip, nie starszej kopii.
31. FMT-CLIENT-TESTY — [HAIKU/high] cargo fmt --check w rust-port/client pada na tests/advance_turn_cpu_snapshot.rs:29 i tests/empty_map_frame_rejection.rs:1; CI nie ma fmt dla client. ✅ ZROBIONE w poz. 17
32. CARGO-LOCK-UJEDNOLICENIE — [HAIKU/high] PILNE: src-tauri/Cargo.lock i lockfile'y crate'ów, które linkuje, na te same wersje (serde_json, serde, log, wgpu/naga, zerocopy…; pełna lista w raporcie poz. 18, lockdiff-before.txt); strażnik rozjazdu. Zakres rozszerzony 2026-12-23: src-tauri --features gpu3d nie kompiluje się dla x86_64-pc-windows-msvc (10 błędów w wgpu-hal dx12; hipoteza: gpu-allocator związany z windows 0.61.3, a wgpu-hal z 0.62.2; w lockfile renderera jest tylko 0.62.2) → naprawić lockiem i dodać kontrolę w CI. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1) -fc rust-port-wip/claude-d5-lock-ujed-fc@c7c67df21, CI Windows 51360421309 zielone (gpu3d kompiluje się)
33. I18N-PIN-RESZTA — [HAIKU/high] 10 plików z adaptacjami, które mają źródło w webie, ale nie są w żadnym manifeście (diplomacyAcceptanceBalance, diplomacyTradeBasket, improvement/technology/unitAdapter, preBattle, scienceHubHud, sciencePicker, techDiscoveryNotice, techTreeView): objąć bramką bajtową. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r3) -fc rust-port-wip/claude-d5-pin-reszta-fc@aff69b6b9, CI 51434648718 zielone (po FC dopisany do CI pin weba 07d2fbd72); 186 linii weba bez odpowiednika w porcie: k4-kandydaci.txt
34. GEN-STATUS-PORT — [HAIKU/high] ekran generowania świata: web rysuje pierścień, tytuł „Generowanie świata…” i GEN_STATUS[0], port tego nie rysuje (src/ui/newGameFlow.ts renderGenStep, web gra/src/ui/newGameFlow.ts:2218). Sprawdzone 2026-12-23: port ma w tym miejscu dodatkowy krok „Podsumowanie nowej sesji Rust” z przyciskiem startu (web startuje od razu i pokazuje animację generowania); opisane w expected-newgame-diffs.json, ale bez zapisanej decyzji właściciela. ↪ PRZENIESIONE do D2-33 GEN-STATUS-EKRAN.
35. CI-GPU3D-E2E — [HAIKU/high] krok CI dla testu new_game_move_end_turn_frames (D2-20, src-tauri, cecha gpu3d) na mesa/lavapipe jak ENV-VULKAN. Bez adaptera GPU test pomija się z czytelnym komunikatem, ale w CI krok ustawia REQUIRE_GPU=1 i wtedy brak adaptera = błąd, nie pominięcie. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1) -fc rust-port-wip/claude-d5-ci-gpu3d-e2e-fc@8fd08151b, CI 51353914472 zielone
36. HARNESS-GPU3D-PUNKT4 — [HAIKU/high] tools/native-harness/run-gpu3d-proba.mjs:106–109: po D2-26 (5e9e17008) main przyjmuje klawisze WASD, więc sonda „w” z main nie jest już odrzucana; zmienić na zdarzenie nadal niedozwolone z main (np. mouseUp). Tylko skrypt; próba natywna wyłącznie za zgodą. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1) -fc rust-port-wip/claude-d5-gpu3d-punkt4-fc@db656ab02
37. MSRV-DEKLARACJA — [HAIKU/high] src-tauri/Cargo.toml deklaruje rust-version 1.77.2, a rust-port/engine/src/bridge.rs:34 używa funkcji z Rust 1.95 (wyciszone clippy::incompatible_msrv w src-tauri/src/lib.rs). Ustalić najniższą działającą wersję wszystkich crate'ów, uzgodnić deklaracje i zdjąć wyciszenie. ⏳ CZEKA NA CI: FC PASS-WITH-NOTES (r2) -fc rust-port-wip/claude-d5-msrv-fc@7aab4c646; wspólna wersja 1.88
38. BRIDGE-CONTRACT-CJS — [HAIKU/high] tests/bridge_contract.cjs:86 wymaga nieaktualnej listy komend; dostosować bez osłabienia i włączyć do CI (zgłoszenie D3). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r2) -fc rust-port-wip/claude-d5-bridge-cjs-fc@ad57d015e, CI 51406381876 zielone; integrować PRZED poz. 24
39. RENDERER-WYZWALACZ-ENGINE — [HAIKU/high] engine_inputs (web_compare) zależy od civ-engine, a zmiany w rust-port/engine/** nie uruchamiają jego CI (zgłoszenie D1); lekki osobny job albo wyzwalacz. ✅ ZASTĄPIONA przez poz. 49 (ten sam cel; decyzja techniczna orkiestratora 2026-12-23: ścieżka w rust-renderer.yml zamiast osobnego joba)
40. I18N-ODMIANA-RESZTA — [HAIKU/high] 55 dalszych kluczy PL z błędną odmianą po liczbie (lista w raporcie poz. 25, 14-operator-r2.md); wymaga przekazywania liczby zamiast String(n) w src/. ▶ W TOKU runda 5, 2026-12-23 19:04 UTC R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223 (baza: wip + poz. 28, 27, 41, 12); po FC r3 dział znalazł regresję („1,2 tys. osoby” zamiast „osób”), poprawiane
41. I18N-TEKSTY-TECHNICZNE — [HAIKU/high] teksty dla gracza z nazwami z kodu, np. edpl-grupy-wg-building-group („Grupy wg `BUILDING_GROUP_ORDER` (building-upgrades.ts)”) oraz skrót „P-A” (pow-subtitle, edpl-pkt-kanon-p-a). Właściciel 2026-12-23: wariant A, usunąć „P-A” („punkty obiektywne”, „pkt (bez mnożnika epoki)”); pozostałe tylko jako lista A/B/C. ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r1) -fc rust-port-wip/claude-d5-teksty-tech-fc@8bc9d8c9b (po poz. 27); lista 103 tekstów z nazwami z kodu w raporcie, decyzja A/B/C u właściciela
42. HARNESS-NEWGAME-STABILNOSC — [HAIKU/high] PILNE: krok harness:newgame w CI pada losowo na zrzucie k2-epoka (3 z 15 przebiegów, także na gałęziach D1 i 3D). ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES (r2) -fc rust-port-wip/claude-d5-newgame-stab-fc@d7a57fd69, CI 51413901487 zielone, 60/60 pełnych przebiegów bez awarii (51414002553); przyczyna: losowe rysowanie górnego paska przez Chromium 153, naprawa: pełne przerysowanie przed zrzutem
43. I18N-TEKSTY-SILNIK — [HAIKU/high] przegląd ok. 191 pól DTO silnika pod kątem polskich tekstów pokazywanych w EN (lista 15-przeglad-dto-r3.tsv z poz. 12); tłumaczenie po stronie UI, zmiany DTO tylko jako lista dla D3/D6. ⏸ po poz. 12 i 40.
44. I18N-NAZWY-Z-KODU — [HAIKU/high] 103 teksty dla gracza z nazwami z kodu (lista: raport poz. 41, 10-operator-r1.md, sekcja K4). Właściciel 2026-12-23: wariant B, nazwy z kodu zastąpić zwykłymi słowami gracza (np. „Tworzenie nowej gry…”, „strata z korupcji = handel brutto × …”), PL i EN; odstępstwa od weba jawnie na liście i18n-web-divergence.json. ⏸ start przy wolnym miejscu, po FC poz. 40 (te same pliki tekstów i ta sama lista odstępstw).
45. CI-ODCZYT-PACZKI — [HAIKU/high] CI na wip po paczkach z 23.12. ✅ ZROBIONE 2026-12-24: f596948ec i c621cd825 bez czerwonych testów, rust-engine zielony na Linuksie i Windows (51445199194, 51459139628), gpu3d zielony (51459139392). Czerwony tylko Rust lint c621cd825 (brak kontroli engine_inputs), naprawia poz. 49.
46. I18N-EN-PRZEGLAD-2 — [HAIKU/high] przegląd językowy tekstów EN dodanych przez poz. 12 (sens względem PL i weba, terminy zgodne z resztą locales/en, zmienne). ⏸ po poz. 44 (te same pliki); pisownia brytyjska osobno w poz. 26.
47. HARNESS-KARTA-JEDNOSTKI — [HAIKU/high] scena harnessu i18n dla karty jednostki z D3-25 (UnitCardDto) w PL i EN, z przełączeniem języka. ⏸ po montażu karty w UI i po poz. 23 (ten sam harness).
48. KREATOR-PO-BLEDZIE — [HAIKU/high] src-tauri/frontend-v2/src/main.ts: gdy otwarcie kreatora nowej gry skończy się błędem, zmienna `flow` nie jest zerowana i kreatora nie da się otworzyć ponownie bez przeładowania (znalezione w poz. 23, błąd wcześniejszy). Naprawa z testem. ⏳ CZEKA NA CI: FC PASS-WITH-NOTES (r2) -fc rust-port-wip/claude-d5-kreator-blad-fc@a9e920d05 (zawiera poz. 23, integrować po niej). Ekran błędu tworzenia gry bez drogi powrotu: pytanie A/B/C u właściciela.
49. CI-RENDERER-SCIEZKI-SILNIK — [HAIKU/high] dopisać `rust-port/engine/**` do paths w rust-renderer.yml: sceny web_compare borders_multi, unit_moved, unit_march (D1-5) budują wejścia przez civ-engine (tools/web_compare/engine_inputs), więc zmiana API silnika może je zepsuć bez czerwonego CI. Dłuższe CI przyjęte przez orkiestratora. Obejmuje też czerwony Rust lint na wip c621cd825 (51459139336): crate engine_inputs bez fmt/clippy. ✅ ZROBIONE 2026-12-24 FC PASS-WITH-NOTES (r1) -fc rust-port-wip/claude-d5-renderer-silnik-fc@f78959718, CI zielone (42c751425; potem tylko raporty)

## D6 ROZGRYWKA (silnik: zasady gry; parytet 1:1 z webem, decyzje produktowe → DECISION_REQUIRED)

**MODEL dla wszystkich pozycji D6: HAIKU, effort HIGH (praca nie-3D).**
PILNE. WORK-TAX-ZERO — znak zera w edge_tax_for_work_amount_bitexact (CI silnika czerwone)  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d6-work-tax-zero-fc@0b29204f6
1. STAN-ROZGRYWKA — rozpoznanie otwartych tematów gameplay (TURA-AI-D, USTAW-*, SESJA, sejw) z rejestrów i runs/, lista luk vs web (tylko odczyt).  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d6-stan-rozgrywka-fc@edaac3529
2. TURA-AI-D-B4 — reszta tury AI po B3 (B3 scalone na wip: 4540a9b8).  ▶ W TOKU 2026-12-23 08:04 UTC R-CLAUDE-D6-WOJNA-HAMULEC-20261223 (część B4-A, runda 3/5, Final Control; sprawdzone 2026-12-23 21:58 UTC)
3. TURA-AI-D-RESZTA — pula Nauki AI, zakup, marchGuard, powerRank, civAiProfile, flanking, decideAIDiplomacy, oblężenie/szturm AI (wg rozpoznania, po kawałku).
4. USTAW-ADV-A — victoryMode, rivals/off, pace w sesji (Q9).  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d6-ustaw-adv-a-fc@e8111beab
5. USTAW-ADV-B — koszty, ruch, battleAlwaysManual (Q9-B).
6. USTAW-SZYBKOSC-TRUDNOSC-B — (Q18).
7. USTAW-JAKOSC-B — nit playable.rs:144-145 + klucze top-level sejwu jak web (Q46).
8. OBOZY-BARBARZYNCOW — obozy w stanie sesji: spawn/tick w advance_turn jak web, sejw (zgoda właściciela 2026-12-23 na prace spoza 3D).
9. BARBARZYNCY-JEDNOSTKI — barbarzyńcy jako jednostki stanu sesji (ai_auto_siege.rs:21) jak web.
10. SAVE-MIGRACJA-ID-A — migracja id w sejwach (po DATA-ID).  ⛔ BLOK decyzja właściciela 2026-12-23: bez migracji przed wydaniem
11. SAVE-MIGRACJA-ID-B.  ⛔ BLOK decyzja właściciela 2026-12-23: bez migracji przed wydaniem
12. DATA-ID-B — units/civs id tylko w entity-ids.json (G3).
13. TILE-YIELD-DTO — plony kafla i Moc pola + nazwa miasta w CityViewDto (Q64).
14. ASYNC-QUERY-DEFAULT — udział lądu w biegu (Q41) — weryfikacja testem silnika.
15. I18N-TEKSTY-SILNIK — komunikaty/błędy silnika → klucze Fluent (Q76).
16. ZASADY-WALKA-PARYTET — formuły walki vs web (test tabelaryczny na pinie).  Kandydaci do sprawdzenia na pinie (z D3 BITWA-DTO): (1) zwrot atakującego w stanie walki zmienia się 160 ms później niż w webie, możliwy wpływ na łuk trafienia; (2) trafienie wieży w okrążoną jednostkę w trakcie jej aktywacji gubi 10 morale.
17. ZASADY-PRODUKCJA-PARYTET — produkcja/wzrost miast vs web (test tabelaryczny).
18. ZASADY-NAUKA-PARYTET — koszty i drzewo technologii vs web.
19. ZASADY-DYPLOMACJA-PARYTET — dyplomacja AI vs web.
20. SYMULACJA-100-TUR — test symulacji 100 tur AI vs AI bez paniki, deterministyczny seed, statystyki.
21. ULEPSZENIA-BUDOWA-SILNIK — [HAIKU/high] PILNE (blokuje D3-2): komendy budowy/cofnięcia ulepszenia i wieloturowa wycinka lasu jak web (main.ts:16172-16173, 16199-16200: start, 3 tury, koniec, cofnięcie, wcześniejszy koniec przez założenie miasta), zapis map.improvements, stan w sejwie.  ▶ W TOKU 2026-12-23 08:40 UTC R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223 (runda 2/5, Obrona; sprawdzone 2026-12-23 21:58 UTC)
22. PROFIL-SILNIKA-K5LOOP — [HAIKU/high] profilowanie obliczeń silnika w p6_k5loop_wiring_a_pin (165–178 s CPU) i przyspieszenie bez zmiany wyników (z D5-2).
23. MARSZE-KONIEC-TURY — [HAIKU/high] silnik kontynuuje zaplanowane marsze w advance_turn jak web runPlannedMarchesAtPlayerEndTurn/applyMarchSegmentInstant (main.ts:31684-31700); dziś execute_march_segment_for_unit tylko z plan_march_to (playable_movement.rs:902).
24. MAX0-AUDYT — [HAIKU/high] ~110 linii .max(0.0) w 34 plikach silnika (najwięcej diplomacy.rs) — czy -0 dociera do wyników/JSON; gdzie tak, js_max0 jak web Math.max. Lista: runs/R-CLAUDE-D6-WORK-TAX-ZERO-20261223/logs/k5-candidates.txt.
25. SZTURM-ODZNACZENIE — [HAIKU/high] po szturmie zakończonym zdobyciem/remisem web odznacza jednostkę; silnik nie (siege_battle_apply::finish). (uwaga D2-3)  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d6-szturm-odznaczenie-fc@7eafd1710
26. MARSZ-STOP-MGLA — [HAIKU/high] zatrzymanie marszu na granicy mgły jak web + powód zatrzymania w PlayerMoveRecord (po D6-23). (uwaga D2-3)
27. AUDYT-MECHANIKI-GRACZA — [HAIKU/high] co z listy D2-21 już jest w porcie, szkice dispatchów.  ✅ ZROBIONE 2026-12-23 FC PASS-WITH-NOTES -fc rust-port-wip/claude-d6-audyt-mechaniki-gracza-fc@19ee1749f
28. AUTO-EKSPLORACJA — [HAIKU/high] auto-eksploracja jednostek jak web (z D2-21).
29. PRODUKCJA-REKRUTACJA-GRACZA — [HAIKU/high] produkcja i rekrutacja gracza (po poz. 17).  ▶ W TOKU 2026-12-23 14:05 UTC R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (część a: komendy kolejki budowy, runda 1/5, Final Control; sprawdzone 2026-12-23 21:58 UTC)
30. BUNT-MIASTA — [HAIKU/high] bunt miasta jak web.
31. NAGRODY-Z-WIOSEK — [HAIKU/high] nagrody z wiosek jak web.  Zakres obejmuje też zniknięcie wioski z mapy po nagrodzie (przejęte z D3-10; checkVillageRewardAt, main.ts:31794): pole wioski wyzerowane i pamięć złupionych wiosek w sejwie (lootedVillageHexKeys), żeby wczytanie jej nie przywracało.
32. UKONCZENIE-CUDU — [HAIKU/high] zdarzenie ukończenia cudu.
33. HOT-SEAT — [HAIKU/high] drugi fotel gracza (hot seat) jak web.
34. PORZADEK-W-TURZE — [HAIKU/high] compute_order_lane w turze sesji jak web (z D3-5), zmiana testu, który przypina lukę; po poz. 17 albo wcześniej, jeśli nie koliduje plikami.
35. OBLEZENIE-KOMENDY-GRACZA — [HAIKU/high] „oblegaj” i „odstąp” w moście jak web.
36. AWANS-EPOKI — [HAIKU/high] epoka gracza z badań i cudów jak web main.ts:2521-2540 (dziś turn_war_epoch.rs:118 zwraca epokę startu); odblokowuje D3-30; po poz. 17 albo wcześniej, jeśli nie koliduje plikami.
37. OBLEZENIE-ODEJSCIE — [HAIKU/high] jednostka oblegająca miasto nie może odejść zwykłym MoveUnit: silnik odrzuca rozkaz jak web (main.ts:31230), dziś odchodzi, a wpis oblężenia zostaje (z D3); razem z poz. 35 albo po niej.
38. MARSZ-ATAK-BITWA — [HAIKU/high] WYSOKI PRIORYTET: po odcinku marszu z atakiem bitwa rusza od razu jak web tryLaunchMarchAttack (main.ts:31132-31143, 31663, 44184: cel istnieje, widoczny, odległość ≤ 1; plan skasowany z force); dziś silnik ustawia tylko attack_pending, a plan zostaje (playable_movement.rs, test p4_1h_move_q6.rs przypina lukę). Z D2, widoczne po D2-34; przed poz. 23 (te same pliki).
39. DATA-REPIN-JEDNOSTKI — [HAIKU/high] WYSOKI PRIORYTET: rust-port/engine/data/units.json i dane pochodne do pinu 07d2fbd72 (DEC-10, wektory tylko z generatorów). Pomiar 2026-12-23: 75 jednostek, 35 różnych; liczby walki tylko Falanga (5/10/2 → 7/12/4), Moc pola 9, technologia 27, epoka 2. Diff wszystkich, potem testy walki i GetFieldPower; bez gra/ (z D3).
40. PANCERZ-BONUS-BUDYNKI — [HAIKU/high] pancerzBonusProc w stanie jednostki, sejwie i przy narodzinach jak web (unit-building-bonuses.ts:363-415, main.ts:4513, 39851); dziś tylko w adapterze bitwy, render_frame.rs:331 zapisuje brak. Potrzebne karcie jednostki D3-25.
41. ULEPSZENIA-FORT-STADNINA — [HAIKU/high] budowa fortu, posterunku i stadniny przez gracza jak web (main.ts:16735-16790: węzeł fortu, mgła, 50 koni); dziś jawna odmowa; po poz. 21.  Warunek (z D4): stadnina poza złożem koni wymaga własnej stadniny na sąsiednim heksie (improvement-build.ts:1149 na pinie) i komunikat getStadninaBuildBlockReason; w porcie brak.  Po dodaniu warunku stadniny test r3d_podswietlenie_budowy (D3-23) celowo sczerwienieje: w tym samym temacie usunąć z niego wyjątek known_rule_gap (z FC D3-23).
42. AI-BUDOWA-ULEPSZEN — [HAIKU/high] AI buduje ulepszenia jak web (main.ts:42934-42962, las AI znika od razu, bez stanu wycinki); po poz. 41.
43. ULEPSZENIA-LISTA-BLOKADY — [HAIKU/high] listTypes (lista ulepszeń do panelu budowy z powodem blokady) i getImprovementLockHint jak web; po poz. 41 (z D4).
44. SEJW-UŁAMKI — [HAIKU/high] zapis i odczyt nie zmienia ułamków (np. HP): serde_json w rust-port/engine, rust-port/client i src-tauri bez cechy float_roundtrip, renderer i view-model (testy) już ją mają; test zapis → odczyt co do bitu (z D3-18, K1).
45. SEJW-OBLĘŻENIA-PO-WCZYTANIU — [HAIKU/high] po wczytaniu zdjąć nieważne oblężenia jak web (validateActiveSieges w restoreGameFromSave, main.ts:47326); w porcie validate_active_sieges istnieje (ai_auto_siege.rs:155), ale odczyt go nie woła (z D3-18, K2).
46. SEJW-W-TRAKCIE-BITWY — [HAIKU/high] zapis podczas bitwy dozwolony jak web (Ctrl+S bez blokady bitwy, main.ts:44013; zapisywany jest stan mapy, nie przebieg bitwy); dziś save_snapshot odmawia (playable.rs:2636, DL-SLB-1), test klienta siege_battle_client.rs do dostosowania (z D3-18, K6).
