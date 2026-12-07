STATUS: PASS-WITH-NOTES
DOMAIN: GAME (plan + pomiar; bez zmian kodu gry)
TEMAT: R-WEB-MAP-QUALITY-CHANGES-WORLD-DETAIL-DENSITY-PLAN-Q1
GOAL: raport projektowy: czy ustawienie „jakość mapy” może zmieniać sam świat (gęstość szczegółów), co dokładnie rośnie i jaki jest koszt czasu.
ZMIANY/COMMIT: tylko allowlista runs/R-WEB-MAP-QUALITY-CHANGES-WORLD-DETAIL-DENSITY-PLAN-Q1/** (10-operator-claude.md, pomiary/czas-generowania-standard-baza.md). Brak zmian w gra/, gra-robocza/, WERSJE.md, rust-port/.
TESTY: nie uruchamiano testów gry (brak zmian kodu). Pomiar: 3 ziarna (1, 2, 3) × Standardowy × Kontynenty, sekwencyjnie, bundel esbuild z kopii gra/src poza repo; wyniki total ms: 57 985 / 30 934 / 50 454. Load average 9,73 → 8,72 (4 rdzenie). Szczegóły: pomiary/czas-generowania-standard-baza.md.
BLOKADY: (1) plik FAKTY-5-jakosc-mapy-ziarno.md wskazany w dispatchu NIE istnieje ani na origin/main, ani na gałęzi dispatchu — ustalenia oparte na kodzie; (2) plik DODATEK-claude (00-dispatch-DODATEK-claude.md) NIE istnieje na gałęzi dispatchu — zadanie wzięte z 00-dispatch.md; (3) kandydaci gęstości NIE zmierzeni (wymagają zmian w kopii); (4) poziomy niska/średnia/wysoka NIE zmierzone osobno — nie wpływają na generator; (5) pomiar pod obciążeniem (load ~9 na 4 rdzeniach), rozrzut riversMain 6–28 s między ziarnami.
RUNDY: 1/5
NASTĘPNY KROK: decyzja właściciela o kierunku (A/B/C poniżej) przez turniej C-018; po wyborze — osobny temat implementacji z pomiarem czystym (bez obciążenia, powtórki).
DEPLOY/PUSH: NIE WYKONANO

## 1. Inwentarz — gdzie żyje ustawienie „jakość” i co zmienia dziś

- Kreator (gra/src/ui/newGameFlow.ts): wiersz „Jakość renderu mapy 3D — niska / średnia / wysoka (GPU)” (`map_quality`, ok. l. 2157), etykieta „Jakość grafiki” w podsumowaniu (ok. l. 2535). Wartość wybrana w kreatorze → `mapQuality` w parametrach nowej gry (ok. l. 2465–2470).
- Mapowanie (gra/src/map/newGameMapDefaults.ts): `QualityTier = low|medium|high`; `bundledMapQualityPreset(tier)` zwraca tę samą wartość dla `renderQuality` i `mapDetailQuality` (l. 181–182). Domyślnie renderQuality = eStartRenderQualityBundled(), mapDetailQuality = 'high'.
- Wejście do silnika (gra/src/main.ts ok. l. 2274–2300): z parametrów nowej gry, z zapisu (`mapQuality` / legacy `mapDetailQuality`/`renderQuality`, save.ts l. 466–470) lub z query `?mapQuality=`.
- Render (gra/src/render/mapRenderStyle.ts): `resolveRenderPreset` — dla stylu roblox: `mapDetailQuality=low` → robloxLite = true; `medium` → robloxLite tylko gdy hexCount > 3000; mapy > 8000 hexów zawsze robloxLite. `renderQuality` steruje antialias, pixelRatio, cieniami (shadowMapSize), mgłą. `mapDetailQuality` jest też przekazywany do `setImprovementDetailQuality` (gra/src/render/scene.ts ok. l. 1627; robloxImprovements.ts) — szczegółowość ulepszeń/dekoracji 3D.
- Generator (gra/src/map/generator.ts, gen-helpers.ts, clusters.ts, freshwater.ts): ŻADEN plik w gra/src/map/ nie odwołuje się do jakości poza newGameMapDefaults.ts. Sygnatura `generujSwiat(seed, rozmiar, typ, genOpts, onProgress)` nie przyjmuje poziomu jakości.

Wniosek z inwentarza: dziś jakość zmienia TYLKO wygląd i koszt renderu 3D (GPU, dekoracje, cienie, tryb robloxLite). Świat (ten sam seed + ten sam typ + te same genOpts) jest identyczny dla niskiej, średniej i wysokiej. Zgodne z FAKTY-5 opisanym w dispatchu (nie mogę go zweryfikować, bo plik nie istnieje w repo).

## 2. Kandydaci „gęstości szczegółów terenu” (bez suwaków gęstości świata)

Pominięte z założenia: gęstość rzek (Mało/Normalnie/Dużo) i pustynia — to suwaki gęstości świata z R-WEB-MAP-WORLD-DENSITY-TEST.

Kandydaci zauważeni w kodzie (do wyboru przez właściciela; NIE zmierzeni, poza pomiarem czasu całego generowania):

- K1 — szerokość pierścienia wybrzeża (`coastWidth`, domyślnie 2; gen-helpers.ts ok. l. 5050–5084). Im większa, tym więcej płycizny/plaży między lądem a morzem. Gracz zobaczy: grubsze, bardziej łagodne krawędzie lądów (niska 1 pierścień, wysoka 2–3). Koszt: więcej heksów o terenie wybrzeża, ale brak zmiany liczby lądów.
- K2 — małe zamknięte wody w lądzie (gen-helpers.ts ok. l. 4523: usuwanie „jezior-morza” w środku lądu; freshwater.ts tylko klasyfikuje jeziora topologicznie, nie ma osobnego terenu). Próg usuwania steruje liczbą małych wodnych enklaw. Gracz zobaczy: niska — mniej jezior i mniej dziur w lądzie; wysoka — więcej małych jezior. Koszt: niewielki, ale zmienia ujścia rzek. Uwaga: K2 NIE jest zweryfikowany parametrycznie — wymaga przeglądu kodu przed decyzją.
- K3 — drobne płaty łąk/lasu/wzgórz (fazy relief i forest w gen-helpers.ts; clusters.ts to rozmieszczenie miast cywilizacji, NIE tereny — nie używać jako źródła). Liczba i promień małych enklaw NIE zostały zidentyfikowane jako pojedynczy parametr. Pomiar fazy: relief ~2,5 s, forest 75–120 ms (z 30–58 s całości). Koszt szacowany jako mały dla samej fazy, ale kaskada na rzeki nie jest zmierzona.

Ograniczenie: każdy z K1–K3 zmienia też rzeki i osady (kaskada). Zakres zmian dla każdego wymaga osobnej analizy i pomiaru.

## 3. Pomiar kosztu czasu (sekwencyjnie, baza 032cc1cc5)

| ziarno | total ms | riversMain ms | riversFill ms | relief ms |
|---|---|---|---|---|
| 1 | 57 985 | 14 253 | 33 148 | 2 744 |
| 2 | 30 934 | 6 229 | 15 198 | 2 629 |
| 3 | 50 454 | 28 092 | 13 714 | 2 464 |

- Poziomy niska/średnia/wysoka: identyczny czas z konstrukcji (brak wejścia jakości w generatorze). NIE ZMIERZONO osobno.
- Kandydaci K1–K3: NIE ZMIERZONO. Wymagają wersji kopii z przełącznikiem; plan na osobny temat implementacyjny lub pomiarowy po decyzji.
- Obciążenie maszyny (load ~9 na 4 rdzeniach) znacznie zawyża i rozrzuca czas (riversMain 6–28 s); do decyzji potrzebny pomiar czysty, z kilkoma powtórkami.

## 4. Determinizm i zapisy

- Ten sam seed + ten sam typ + te same genOpts = ta sama mapa, niezależnie od jakości. Zmiana jakości NIE zmienia mapy (dziś). Jeśli właściciel wybierze K1–K3, zmiana jakości STANIE SIĘ zmianą mapy — zamierzona, ale wymagająca komunikatu w kreatorze i testu determinizmu dla każdej wartości.
- Stare zapisy: wersja 3 zapisuje `mapSnapshot` (zgodnie z OLDSAVES, refs/keep/OLDSAVES-fc). Odczyt snapshotu nie przelicza mapy, więc stare zapisy NIE zmienią się po wdrożeniu K1–K3. Wyjątek: uszkodzony snapshot → regeneracja (wtedy nowy świat, cicho).
- Ostrzeżenie: SEED1ND (kandydat 86932f8fd, nie wdrożony) zmienia świat każdego ziarna. Gdyby był wdrożony przed K1–K3, pomiary tu opisane należałoby powtórzyć.

## 5. Rekomendacja — warianty do pytania ABC (turniej C-018 przed pokazaniem właścicielowi)

Wszystkie warianty dotyczą TYLKO kontroli jakości. Nie ma wariantu wymagającego zmian w rozgrywce.

- A) Jakość zmienia tylko wygląd (stan obecny). Gracz: bez zmiany mapy, lepsza/gorsza grafika. Za: zero kosztu czasu generowania, zero zmian zapisów, brak regresji testów. Za: nic nie zmienia w świecie, pytanie właściciela o „gęstość” pozostaje bez odpowiedzi. Przeciw: rozczarowanie oczekiwaniem z pytania. Konsekwencja implementacyjna: brak. Testy: bez zmian.
- B) Jakość steruje K1 (szerokość wybrzeża: 1/2/3 pierścienie). Gracz: niska — ostre brzegi, wysoka — łagodne plaże. Za: najmniejszy zakres (jeden parametr, znany pomiar), mała liczba nowych heksów. Za: zmienia wszystkie mapy przy innej jakości; wymaga komunikatu w kreatorze i testów wybrzeża. Konsekwencja implementacyjna: przekazanie tieru do generujSwiat/genOpts, zapis jakości w mapSnapshot. Testy: testy wybrzeża i determinizmu dla 3 tierów; pomiar czasu (oczekiwany mały wzrost).
- C) Jakość steruje K1+K3 (wybrzeże + drobne enklawy łąk/lasu/wzgórz). Gracz: wysoka — bogatsza mozaika terenu i wybrzeże. Za: najbardziej widoczna różnica w świecie. Przeciw: kaskada na rzeki i relief, wyższy koszt czasu (relief + rzeki), konieczność pomiaru przed wdrożeniem. Konsekwencja implementacyjna: przebudowa kilku faz pipeline, nowe testy regresji. Testy: pełny zestaw map-gen-regression i pomiar czasu na 3+ ziarnach.

Rekomendowane: A jako stan wyjściowy do decyzji; jeśli właściciel chce widocznej zmiany świata — B (najmniejszy zakres, mierzalny koszt). C dopiero po pomiarze czystym K3.

Pytanie do właściciela (język skutku, bez nazw plików): „Czy jakość mapy ma zmieniać sam kształt świata? Jeśli tak — czy wystarczy linia brzegu (łagodniejsze plaże na wysokiej jakości), czy także drobne płaty łąk i lasów?” — do przepuszczenia przez turniej C-018 przed wysłaniem.
