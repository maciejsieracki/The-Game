STATUS: PASS-WITH-NOTES
DOMAIN: GAME (plan + pomiar; bez zmian kodu gry)
TEMAT: R-WEB-MAP-QUALITY-CHANGES-WORLD-DETAIL-DENSITY-PLAN-Q1
GOAL: raport projektowy dla właściciela: czy jakość mapy ma zmieniać sam świat (gęstość szczegółów), co dokładnie się zmienia i jaki jest koszt czasu. Obrona: poprawiono raport po zarzutach Evaluatora; pomiar wykonano ponownie, odtwarzalnie.
ZMIANY/COMMIT: allowlista runs/R-WEB-MAP-QUALITY-CHANGES-WORLD-DETAIL-DENSITY-PLAN-Q1/**:
  - 30-obrona-claude.md (ten plik, nowy)
  - pomiary/czas-generowania-standard-baza.md (przepisany: nowy pomiar, stare liczby wycofane)
  - pomiary/build.cjs, pomiary/run.sh (skrypty pomiaru, odtwarzalne)
  - pomiary/wyniki.jsonl, pomiary/wyniki-json.jsonl, pomiary/przebieg.log (surowe wyniki i logi)
  Brak zmian w gra/, gra-robocza/, WERSJE.md, rust-port/. Commit: patrz sekcja DEPLOY/PUSH.
TESTY:
  - Nie uruchamiano testów gry (brak zmian kodu gry).
  - Pomiar (sekwencyjny, 4 rdzenie, load1 7,5–9,4 — pod obciążeniem): Standardowy x Kontynenty, ziarna 1, 2, 3, genOpts = maksimum (relief/rivers/forest/desert = high). Warianty: base, k1w3 (wybrzeże 3 pierścienie), k1w1 (wybrzeże 1 pierścień), k2b (wyłączone usuwanie wód śródlądowych, granica dolna). 12 przebiegów, wszystkie rc=0.
    Czas całkowity, średnia z 3 ziaren: base 48 807 ms; k1w3 67 899 ms (+39%); k1w1 45 706 ms (−6%); k2b 48 623 ms (−0,4%).
    Faza riversFill (średnia): base 24 974 ms; k1w3 43 447 ms; k1w1 22 244 ms; k2b 24 955 ms. Faza coast: 420 / 591 / 413 / 396 ms.
    Surowe liczby: pomiary/wyniki.jsonl. Szczegóły: pomiary/czas-generowania-standard-baza.md.
  - Stare liczby 57 985 / 30 934 / 50 454 ms wycofane (nieodtwarzalne, Evaluator zarzut 2).
BLOKADY:
  1. Pomiar pod obciążeniem (load1 7,5–9,4 na 4 rdzeniach); rozrzut tego samego wariantu między ziarnami do ±30%; faza relief waha się ±15% między wariantami, choć nie powinna. Przed decyzją o FALI potrzebny pomiar czysty, ≥6 ziaren, powtórki.
  2. Poziomy niska/średnia/wysoka nie wchodzą do generatora (quality nie jest wejściem generujSwiat). Zmierzono jako szerokość wybrzeża 1/2/3 (K1), nie jako wartości jakości.
  3. K2 jako projekt nie istnieje (brak progu w kodzie); zmierzono tylko granicę dolną (wyłączenie kroku).
  4. K3 odrzucony (patrz sekcja 2): dubluje istniejące suwaki gęstości; nie mierzony.
  5. Pytanie do właściciela nie zostało zadane. Wymaga turnieju C-018 przed pokazaniem (sekcja 5).
  6. Konflikt do osobnej decyzji (nie w tym pytaniu): jedna wartość „Jakość renderu mapy 3D (GPU)” steruje też światem (sekcja 1, zarzut 8). Wymaga osobnego pytania.
RUNDY: 2/5 (runda 1: 10-operator-claude.md; runda 2: ta obrona)
NASTĘPNY KROK: Evaluator r2 (Sonnet) weryfikuje: (a) pomiar — skrypt i liczby z wyniki.jsonl; (b) przeliczenie średnich; (c) odpowiedzi na zarzuty 1–8. Potem turniej C-018 dla pytania (sekcja 5), oraz osobne pytanie o konflikt GPU/świat.
DEPLOY/PUSH: NIE WYKONANO

---

## 0. Odpowiedzi na zarzuty Evaluatora

| nr | zarzut | decyzja | dowód |
|---|---|---|---|
| 1 | brak pomiaru K1–K3 i poziomów; wymówka o kopii sprzeczna z dispatchem | PRZYJĘTE. Zmierzono K1 (1 i 3 pierścienie), K2 (granica dolna) na 3 ziarnach, poziom maksimum. K3 odrzucono (zarzut 5). Wymówka o kopii wycofana: kopia jest poza repo, dispatch tego wymaga. | pomiary/wyniki.jsonl: 12 linii, rc=0 w pomiary/przebieg.log |
| 2 | pomiar nieodtwarzalny; brak skryptu, logu, genOpts i poziomu maksimum | PRZYJĘTE. Dodano build.cjs, run.sh, surowe logi; genOpts i maksimum zapisane. Stare liczby wycofane. | pomiary/build.cjs, pomiary/run.sh, pomiary/przebieg.log |
| 3 | K1 to nie kosmetyka; pominięto niezmiennik „min. 2 pierścienie” i zależność od ujść rzek | PRZYJĘTE. Wybrzeże to teren rozgrywki: płytkie morze jest nieprzejezdne dla jednostek lądowych (units/setup.ts:402, wpis Infinity), handel morski korzysta z Morze ∪ Wybrzeże (game/trade-routes.ts:615–617), bitwa buduje pas wody z Wybrzeża (battle/battle-terrain.ts:271–274). Niezmiennik: gen-helpers.ts ok. l. 4981–4984 (min. 2 heksy dookoła lądu) i generator.ts:441–442. Kaskada na rzeki zmierzona: riverPaths przy k1w3 718 (średnio) vs 715 base; faza riversFill +18,5 s. | cytaty w zarzucie; pomiary/czas-generowania-standard-baza.md, wniosek 1 |
| 4 | K2: „próg usuwania” jest nieprawdziwy; removeInlandWaterPools kasuje wszystkie wody śródlądowe | PRZYJĘTE. Opis K2 poprawiony: brak regulatora; krok kasuje każdą zamkniętą wodę w lądzie. Na ziarnie 2 krok nie zmienia mapy (identyczne liczby z base), na 1 i 3 zmienia. | gen-helpers.ts:4287–4300 (findInlandWaterHexes → Łąka, bez progu); pomiary, wniosek 4 |
| 5 | K3 dubluje worldDensity.relief/forest; Operator nie wskazał parametru; wariant C na nim stoi | PRZYJĘTE. K3 usunięty jako kandydat. Wariant C przebudowany (sekcja 5). | generator.ts:344–346 (reliefTier, forestTier z worldDensity), użycie :628–629, :731 |
| 6 | rekomendacja A sprzeczna z Q96=C | PRZYJĘTE. Wariant A (sam wygląd) wycofany z listy wariantów pytania. Q96=C = jakość zmienia świat, to przyjęte założenie. | 00-dispatch.md: DECYZJA Q96=C |
| 7 | format wariantów (CLAUDE.md §2–3): min. 2 za/2 przeciw, żargon, rekomendacja pierwsza z dopiskiem, pytanie mylące | PRZYJĘTE. Sekcja 5 przepisana: język skutku, 2 za i 2 przeciw na wariant, konsekwencje implementacyjne i testowe, rekomendowany pierwszy z „(Rekomendowane)”, mechanizmy tylko w linii „Szczegóły”. | sekcja 5 |
| 8 | determinizm/zapisy: brak weryfikacji save.ts; brak Workera; nie nazwano konfliktu jednej wartości | PRZYJĘTE z korektą (patrz niżej) | sekcja 6 |

---

## 1. Inwentarz (poprawiony)

- Kreator: wiersz „Jakość renderu mapy 3D” (GPU) w ui/newGameFlow.ts (ok. l. 2157); wartość → `mapQuality` nowej gry (ok. l. 2465–2470).
- Preset: map/newGameMapDefaults.ts:181–182 — `bundledMapQualityPreset(tier)` zwraca tę samą wartość dla `renderQuality` i `mapDetailQuality`. Domyślna wartość `DEFAULT_RENDER_QUALITY` pochodzi z danych (data/e-start-params-loader.ts:80–84, pole `render_quality_bundled`, domyślnie medium), nie z wykrycia sprzętu.
- Wejście silnika: main.ts ok. l. 2274–2300; zapis: game/save.ts:466–470 (`mapQuality`, legacy `mapDetailQuality`/`renderQuality`); wczytanie: main.ts:2287–2289 (`mapQualityTierFromSave`: `mapQuality`, potem legacy, potem domyślnie `'medium'`).
- Generator: żaden plik w map/ nie czyta poziomu jakości (sygnatura generujSwiat bez tego parametru).
- Generacja odbywa się w DWÓCH miejscach: wątek główny (map/mapGenAsync.ts:95 wywołuje generujSwiat z yieldami) i Worker (map/genWorker.ts:34 wywołuje generujSwiat z genOpts). Każda zmiana generatora zależna od jakości musi przechodzić przez genOpts w obu ścieżkach (WORKERDIFF, #312, dotyczy tej samej dwuścieżkowości).
- Wniosek bez zmian: dziś jakość zmienia tylko wygląd i koszt renderu 3D; świat jest ten sam dla każdego poziomu.

## 2. Kandydaci (po korekcie)

- K1 — szerokość pasa wybrzeża (`thickenCoastAndSmoothInlets(..., coastWidth)`, generator.ts:432; obecnie 2). ZMIERZONE: 1 i 3 pierścienie. Skutki: zmiana podziału wody na Morze i Płytkie morze (wysoka: Morze −21%, płytkie +11%; niska: Morze +32%, płytkie −16%), zmiana układu rzek (kaskada), brak zmiany liczby lądów. Gracz: wysoka — szersza płycizna wzdłuż brzegów, więcej ujść i przebiegów rzek w innych miejscach.
- K2 — wody śródlądowe (`removeInlandWaterPools`, gen-helpers.ts:4287). NIE MA progu w kodzie; projekt K2 wymaga nowego parametru i zmiany wywołań usuwania wód (gen-helpers.ts:4371, 4374, 4953, 4960, 5017 oraz wywołania purgeInlandWaterForMultiLandTyp w generator.ts). Zmierzona tylko granica dolna (wyłączenie kroku): czas bez zmian; mapa zmienia się na ziarnach 1 i 3. NIE ZMIERZONO: projekt progu.
- K3 — ODRZUCONY. Drobne łąki/lasy/wzgórza to te same mechanizmy, co `worldDensity.relief` i `worldDensity.forest` (generator.ts:344–346). Dublowanie suwaków jest zakazane dispatchem.

## 3. Pomiar kosztu czasu

Patrz pomiary/czas-generowania-standard-baza.md (tabela, fazy, odtworzenie). Skrót (średnia z ziaren 1–3, load 7,5–9,4):

| wariant | całość | vs base | riversFill | coast |
|---|---|---|---|---|
| base | 48,8 s | — | 25,0 s | 0,42 s |
| K1 wysoka (3 pierścienie) | 67,9 s | +39% | 43,4 s | 0,59 s |
| K1 niska (1 pierścień) | 45,7 s | −6% | 22,2 s | 0,41 s |
| K2 granica dolna (wyłączone) | 48,6 s | −0,4% | 25,0 s | 0,40 s |

Wniosek: koszt K1 wysokiej to kaskada na fazę rzek (riversFill), nie sam pas wybrzeża (+0,2 s). Liczby pod obciążeniem; wzrost +39% jest wyraźny, ale jego dokładna wielkość wymaga pomiaru czystego.

## 4. Determinizm i zapisy

- Ten sam seed + typ + genOpts = ta sama mapa. Zmiana jakości dziś NIE zmienia mapy. Jeśli wybrany zostanie K1 lub K2, jakość STANIE SIĘ częścią genOpts w obu ścieżkach (wątek główny i Worker), a test determinizmu musi objąć każdy poziom.
- Zapisy: zapis v3 zawiera mapSnapshot (zgodnie z OLDSAVES, refs/keep/OLDSAVES-fc = 43d8f0d0c). Wczytanie z snapshotu nie regeneruje mapy, więc stare zapisy nie zmienią się po wdrożeniu. Wyjątek: uszkodzony snapshot → regeneracja.
- Legacy zapis bez `mapQuality` i bez pól legacy: wczytanie daje 'medium' (main.ts:2287–2289). NIE ZMIERZONO: test wczytania takiego zapisu w przeglądarce.
- SEED1ND (kandydat 86932f8fd, niewdrożony) zmienia świat każdego ziarna; pomiary tej rundy trzeba powtórzyć, jeśli wejdzie przed K1/K2.

## 5. Warianty do pytania ABC (przed pokazaniem właścicielowi: turniej C-018)

Rekomendacja: wariant B.

Pytanie (język gry, wersja robocza): „Jakość mapy już zmienia świat. Które części świata ma zmieniać — tylko szerokość płytkiej wody przy brzegach, czy także małe jeziora w głębi lądu?”

- B) Jakość zmienia szerokość pasa płytkiej wody przy brzegach: niska — 1 pas, średnia — 2 (jak dziś), wysoka — 3. (Rekomendowane)
  - Co zobaczy gracz: na wysokiej wyraźnie szersze płytkie wody przy lądach i mniej głębokiego morza (ok. −21% pełnego morza); na niskiej odwrotnie.
  - Za: jeden parametr, znany koszt, ląd bez zmian (liczba lądów praktycznie stała).
  - Za: najmniejsza zmiana gry; zmiana mierzalna i łatwa do cofnięcia.
  - Przeciw: wysoka wydłuża generowanie (ok. +39% pod obciążeniem; do potwierdzenia pomiarem czystym).
  - Przeciw: na niskiej łamie zapisaną zasadę minimum dwóch pasów brzegu, więc trzeba ją świadomie zmienić.
  - Konsekwencja implementacyjna: poziom jakości przechodzi do opcji generatora w wątku głównym i w Workerze; zmiana jednej stałej w generatorze; zapis poziomu już istnieje (mapQuality).
  - Konsekwencja testowa: aktualizacja testów wybrzeża i regresji map; nowy test determinizmu dla trzech poziomów; pomiar czasu na ≥6 ziarnach.
  - Szczegóły: coastWidth 1/2/3, thickenCoastAndSmoothInlets, invariant gen-helpers 4981–4984, genOpts w mapGenAsync/genWorker.
- C) Jak B, plus na wysokiej jakości zostają małe jeziora w głębi lądu (dziś zawsze usuwane).
  - Co zobaczy gracz: na wysokiej — dodatkowe małe jeziora wewnątrz kontynentów; na niskiej i średniej jak dziś.
  - Za: większe zróżnicowanie krajobrazu, dostęp do wody w głębi lądu.
  - Za: wpływa też na wodę dla gracza (zasada dostępu do wody, freshwater.ts).
  - Przeciw: nieobliczony koszt czasu (projekt progu nie istnieje, NIE ZMIERZONO).
  - Przeciw: jeziora mogą zmieniać ujścia rzek i ich zakończenia (zasady ujść z gen-helpers).
  - Konsekwencja implementacyjna: nowy parametr progu i zmiana wywołań usuwania wód (gen-helpers i generator); przegląd zasad ujść rzek.
  - Konsekwencja testowa: testy wód śródlądowych i ujść rzek, dodatkowe testy freshwater i determinizmu; nowy pomiar czasu.
  - Szczegóły: removeInlandWaterPools, purgeInlandWaterForMultiLandTyp, freshwater.ts jezioro, ujścia rzek.

Wariant A (tylko wygląd) wycofany: sprzeczny z decyzją Q96=C.

Osobne pytanie (NIE zadane w tej rundzie): czy wybór jakości w kreatorze, nazwany „Jakość renderu 3D (GPU)”, ma zmieniać świat także wtedy, gdy gracz wybiera ją ze względu na wydajność. Dziś jedna wartość steruje obu.

## 6. Zarzut 8 — korekta

- Potwierdzone: brak własnej weryfikacji save.ts w rundzie 1 — uzupełnione (sekcja 4).
- Korekta: „Brak Workera” był BŁĘDEM. genWorker.ts istnieje i wywołuje generujSwiat z genOpts (genWorker.ts:34). Dyspozycja poprawki obejmuje obie ścieżki.
- Potwierdzone: jedna wartość dla renderu i świata (newGameMapDefaults.ts:181–182). Konflikt nazwany w sekcji 5 (pytanie osobne).
- Potwierdzone: legacy fallback do 'medium' (main.ts:2287–2289).

## 7. Stan i ograniczenia

- Repo: worktree na 362210d60 (detached), allowlista tylko w runs/<ID>/**.
- Kopie pomiarowe i bundle w katalogu roboczym poza repo; nie przechowywane w repo.
- Brak wyników testów gry (brak zmian kodu).
- Commit: patrz sekcja DEPLOY/PUSH w sekcji nagłówkowej.
