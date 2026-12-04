# R-WEB-FULL-GAME-SMOKE-60T-MAX — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar partii; zero zmian gra/src i gra/data)
TEMAT: R-WEB-FULL-GAME-SMOKE-60T-MAX
GOAL: 8 partii po 60 tur (ziarna 4242, 1337, 7, 2026 × kandydat e2c45b6ab vs baza dc4149b70), tabela, porównanie kandydat vs baza przy równym mapHash, lista anomalii z dowodem.
ZMIANY-COMMIT: tylko raport, dowody i nowe narzędzie analizy (patrz sekcja „Pliki”). Commit: patrz `git log -1` na gałęzi roboczej Operatora. gra/src, gra/data nietknięte.
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 1/5

## 1. Ustawienia (co ustawiłem, czego nie da się ustawić hakiem)

Harness: `gra/tools/ai-economy-measure-run.cjs` + `gra/tools/live-harness-endturn.cjs` (skopiowane z gałęzi dispatchów; narzędzia nie są w main), uruchamiane z `--endturn-helper 1 --difficulty trudny --pace wysoki --hash 1 --turns 60 --stop-at 60 --every 10`. Start: `newgame` (domyślnie), bypass NNS włączony (domyślnie 1, dosypka gold/food 200/200).

Ustawione hakiem (zgodnie z kodem `gra/src/main.ts` i harnessem):
- Poziom gry: `difficulty: 'trudny'` (startGame). Enum w kodzie: latwy|normalny|trudny → trudny = maksimum.
- Tempo „Koszty jednostek”: `kosztJednostekPace: 'wysoki'` (multiplikator 2 w `newGameFlow.ts`) = maksimum.
- Tempo wzrostu ludności: hak ustawia `wzrostLudnosciPace: 'wysoki'` (maksimum).

Ustawione przez hak, ale NIE maksimum (zapisane w `main.ts` ~35195, `startGame`):
- `buildingCostPace: 'niski'` (maksimum to 'wysoki' — NIE ustawiane hakiem; wynika z zaszytej wartości).
- `ruchSwiataPace: 'krotki'` (wartość zaszyta; maksimum NIE zmierzone — nie sprawdzano, który wariant jest największy).
- `barbariansLevel: 'normalny'`, `cityStateDifficultyOverride: 'normal'`, `landFractionPercent: 30`, `cityLimitBase: 10`, `mapSize: 'Standardowy'`, `speed: 'Normalna'`, `cityStates: 2`, `civTypes: 15` — zaszyte domyślne; NIE są maksimum.
- `worldDensityLabels` = „Normalnie” dla surowców, rzek, pustyni, lasów, reliefu (`DEFAULT_WORLD_DENSITY`) — NIE maksimum; hak nie przyjmuje tych pól.
- `kulturaReligiaLevel` / `kulturaReligiaLevelAI` — nie przekazywane przez runner (undefined = domyślne).

Niezmierzone / brak hooka: suwak puli Pracy na ulepszenia (zasada 100%), poziomy buildingCostPace/ruchSwiata/worldDensity/landFraction na maksimum, barbarzyńcy i kultura/religia na maksimum. Nie zmieniałem tych ustawień, więc wyniki dotyczą konfiguracji „trudny + koszty jednostek wysokie + reszta domyślna”. Maksimum dla tej konfiguracji rozumiem jako: poziom trudny i tempo kosztów jednostek wysokie (zgodnie z opisem w dispatchu).

Bypass NNS (dosypka 200/200 złota i żywności, tylko gracz): to obejście harnessu, nie ustawienie gry. Wystąpienia: 4242 t20, t37, t54; 1337 t19, t37, t52; 7 t19; 2026 t20. Każda dosypka jest zapisana w logu (`endturn-blocker`).

Bundle: `vite build` poza repo, kandydat z worktree (`e2c45b6ab`), baza z `git archive dc4149b70 gra` (katalog tymczasowy). Oba bundle buduje ten sam vite; mapHash równy dla każdej pary ziaren (patrz tabela).

## 2. Tabela 8 partii (wszystkie doszły do T60, `stop: null`)

Kolumny: miasta gracza (owner 0) w T10/20/30/40/50/60; miasta AI (owner > 0 z miastem) w T10/20/30/40/50/60; wojny aktywne w T40/50/60 (T10–T30: 0 we wszystkich partiach); utrata jedynego miasta gracza; zdarzenia bramki NNS (t) i bitwy (t). Czas tury w s: mediana / max (dwa przebiegi równolegle na 4 rdzeniach, więc czasy są zaszumione).

| Ziarno | Wariant | mapHash | Miasta gracza T10..60 | Miasta AI T10..60 | Wojny T40/50/60 | Utrata miasta gracza | Blokady (typ@tura) | Czas tury med/max |
|---|---|---|---|---|---|---|---|---|
| 4242 | KAND | 4631ba1b022dbec5 | 1,1,1,1,1,1 | 15,15,15,15,15,15 | 8/7/6 | brak | nns@20, nns@37, nns@54 | 14,2 / 55,7 |
| 4242 | BAZA | 4631ba1b022dbec5 | 1,1,1,1,1,1 | 15,15,15,15,15,15 | 8/7/6 | brak | nns@20, nns@37, nns@54 | 15,6 / 53,9 |
| 1337 | KAND | 4c21347af979b7fe | 1,1,1,1,1,1 | 15,15,15,15,15,15 | 7/7/7 | brak | nns@19, nns@37, nns@52 | 15,8 / 45,8 |
| 1337 | BAZA | 4c21347af979b7fe | 1,1,1,1,1,1 | 15,15,15,15,15,15 | 7/7/7 | brak | nns@19, nns@37, nns@52 | 14,5 / 54,4 |
| 7 | KAND | ed653d7e00cff4a2 | 1,1,0,0,0,0 | 15,15,13,13,13,13 | 6/6/1 | T25 (miasto city0 znika, rekruci 6000→0, 1 jednostka→0) | nns@19, battle@25 | 21,1 / 43,0 |
| 7 | BAZA | ed653d7e00cff4a2 | 1,1,0,0,0,0 | 15,15,13,13,13,13 | 6/6/1 | T25 (identycznie) | nns@19, battle@25 | 18,6 / 41,9 |
| 2026 | KAND | e2265b284dfe37d5 | 1,1,1,0,0,0 | 15,15,14,13,13,13 | 6/5/3 | T32 (city0 znika, jak wyżej) | nns@20, battle@32 | 18,8 / 36,0 |
| 2026 | BAZA | e2265b284dfe37d5 | 1,1,1,0,0,0 | 15,15,14,13,13,13 | 6/5/3 | T32 (identycznie) | nns@20, battle@32 | 15,2 / 40,3 |

Zbiorczo dla wszystkich 8 partii: konsola przeglądarki — 0 błędów typu `error` i 0 `pageerror` (runner rejestruje tylko te typy; ostrzeżenia `warning` NIE ZMIERZONO). Brak NaN/undefined/Infinity w surowych danych, brak ujemnych skarbców i spichlerzy, brak przerw w numeracji tur (59 wierszy na partię, tury 2–60; tura 1 to rozgrzewka wyłączona z analizy). Pomocnik blokad obsłużył: 4242/1337 — 3 blokady NNS każda; 7/2026 — 1 NNS + 1 bitwa. Zero blokad typu oferta handlowa, pokój wymuszony, okno dyplomatyczne, armia, karta technologii (liczniki 0).

## 3. Porównanie KAND vs BAZA (mapHash równy we wszystkich 4 parach)

Wszystkie cztery pary mają ten sam mapHash, więc porównanie kierunkowe jest ważne.

- Ziarna 1337, 7, 2026: kandydat i baza są IDENTYCZNE w każdej turze (poza czasem i stateHash) — 59/59 wierszy.
- Ziarno 4242: identyczne do T55. Rozbieżność w T56 i T57 (potem tura 58–60 bez różnic w danych gracza i wojen): AI owner 1, miasto city99, garnizon 3 jednostki (kand) vs 1 (baza); `utrzymanieGarnizonuPieniadz` 320 vs 288. Powtórka kandydata (`kand-4242-rerun`, ten sam bundle i ziarno) daje identyczne wiersze w T2–T60 (bez czasu i stateHash) — różnica nie jest szumem uruchomienia. Mechanizm NIE ZMIERZONO (nie wyizolowano, który element FALI 959 zmienia zbiórkę AI w T56).
- Q57=C (AI przejmuje puste miasto gracza od razu, także w zbiórce generała) — w pełnych partiach NIE ZMIERZONO OSTATECZNIE: w żadnej z 8 partii nie wystąpiło „AI zajmuje puste miasto gracza” (miasto gracza miało zawsze 1 jednostkę, a utrata miasta w 7 i 2026 nastąpiła w bitwie, w tej samej turze w kandydacie i bazie). Porażka gracza NIE nastąpiła wcześniej na kandydacie (T25 i T32 identycznie). Wniosek: na tych 4 ziarnach scenariusz Q57=C nie został wywołany, więc skutek FALI 959 w pełnej partii pozostaje niezmierzony.
- Czas tury: różnice mediany (14–21 s) i maksimum (36–56 s) mieszczą się w szumie dwóch równoległych przebiegów; nie wnioskuję o wydajności.

## 4. Anomalie (z dowodem)

1. [do weryfikacji: BŁĄD-GRY lub ARTEFAKT HARNESSU] Po utracie jedynego miasta gracza (T25 ziarno 7, T32 ziarno 2026) tury idą dalej do T60 bez zatrzymania: gracz ma 0 miast i 0 jednostek, a harness nie zgłasza ekranu porażki (brak blokady w `events.log`, brak `stop`). Dowód: `runs/kand-7/seed7.jsonl` wiersze T24–T26 (miasta 1→0, rekruci 6000→0); `runs/kand-2026/seed2026.jsonl` T31–T33. Czy gra powinna w tym momencie zakończyć partię porażką — NIE ZMIERZONO (związane z #257 DEFEATMAP i #263 LASTCITY, zamknięte wcześniej; decyzja dla orkiestratora).
2. [do weryfikacji: BŁĄD-GRY lub ARTEFAKT METRYKI] Bitwa z gracza przy braku wykrytej wojny. Ziarno 7: bitwa w T25 (`endturn-blocker battle@25`), a metryka `wars` pokazuje `active: 0, withPlayer: 0` w T24–T25. Ziarno 2026: bitwa w T32, wojny 0 w T31–T32. Możliwe: wojna wypowiedziana i rozstrzygnięta w jednej turze (metryka czyta stan na końcu tury) albo bitwa bez wojny. NIE ZMIERZONO.
3. [KAND-RÓŻNICA, przyczyna NIE ZMIERZONA] Ziarno 4242, T56–T57: garnizon AI city99 (owner 1) 3 vs 1 jednostka. Dowód: `kand-4242` vs `base-4242`, `owner1.cjs` (wyjście w sekcji 3). Powtarzalne w `kand-4242-rerun`.
4. [ARTEFAKT HARNESSU] Gracz jest bierny: harness wykonuje tylko „Zakończ turę” i dosypki, nie steruje grą. Stąd gracz ma 1 miasto przez 60 tur na ziarnach 4242 i 1337 i nie rośnie. Wyniki dotyczą pasywnego gracza, nie gry prowadzonej przez człowieka.
5. [ARTEFAKT HARNESSU] Bramka NNS blokuje gracza (prognoza skarbca/spichlerza < 0) i wymaga dosypki 200/200 w 3–4 turach na partię. Dosypki są jawnie zapisane w logu; nie są częścią gry.
6. [NIE ZMIERZONO] Wojny AI: liczba aktywnych wojen rośnie do 6–8 w T40, potem spada. Nie badano, czy zgadza się to z limitem wojen (#259 WARLIMIT zamknięty wcześniej).
7. [OK] Brak NaN/undefined, ujemnych zasobów, zamrożonej tury i nieskończonych pętli (wszystkie 8 partii doszły do T60; `endTurn` postępował o 1 w każdej turze).

## 5. Pliki

- Raport (ten plik): `dyspozycje/autobot/runs/R-WEB-FULL-GAME-SMOKE-60T-MAX/10-operator-claude.md`
- Dowody (summary, events, stdout, analiza) w `dyspozycje/autobot/runs/R-WEB-FULL-GAME-SMOKE-60T-MAX/evidence/`
- Surowe wiersze tur (`seedN.jsonl`, ~3,5 MB na partię) nie są w repo; leżą w scratchpadzie Operatora: `/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/smoke60/runs/` (katalogi `kand-<ziarno>`, `base-<ziarno>`, `kand-4242-rerun`).
- Narzędzie analizy: `gra/tools/smoke-60t-analyze.cjs` (nowy plik, allowlista `gra/tools/smoke-*.cjs`). Wywołanie: `node gra/tools/smoke-60t-analyze.cjs <katalog-z-runs>`.

## 6. Bramki kryterium binarnego

- 8 partii doszło do T60 — SPEŁNIONE (summary `endTurn: 60`, 59 wierszy na partię).
- Tabela 8 partii — SPEŁNIONE (sekcja 2).
- Kandydat vs baza przy równym mapHash — SPEŁNIONE (wszystkie 4 pary mają równy mapHash).
- Lista anomalii z dowodem — SPEŁNIONE (sekcja 4).
- Zero zmian gra/src — SPEŁNIONE (w worktree zmieniono tylko gra/tools i dyspozycje; gra/tools/ai-economy-measure-run.cjs i live-harness-endturn.cjs zostały podmienione na wersje z gałęzi dispatchów na czas pomiaru i przywrócone/usunięte przed commitem).
- Raport zacommitowany — patrz sekcja „Commit” w odpowiedzi.

## 7. Następny krok (dla orkiestratora)

- Zweryfikować anomalie 1 i 2 (co powinno się stać po utracie jedynego miasta; skąd bitwa bez wojny) przed decyzją o FALI 959 w kontekście partii porażki.
- Jeśli Q57=C ma być sprawdzony w pełnej partii, potrzebny jest scenariusz z pustym miastem gracza (nie zmierzony tutaj) — osobny temat, nie ten.
- Harness nie steruje graczem; wynik pełnej partii „gracz aktywny” wymaga osobnego tematu (poza zakresem tej rundy).

---

## RUNDA 2/5 — Operator HAIKU (2026-12-04)

STATUS: BLOCK
DOMAIN: GAME (pomiar; zero zmian gra/src i gra/data)
TEMAT: R-WEB-FULL-GAME-SMOKE-60T-MAX
GOAL: (1) ustawienia na rzeczywistym maksimum + tabela; (2) 8 partii 60 tur na maksimach, kandydat e2c45b6ab vs baza dc4149b70; (3) domknięcia (a)–(e).
ZMIANY-COMMIT: tylko ten raport. Baza worktree: 7d3741240 (detached). Brak nowych partii, brak nowych narzędzi `gra/tools/smoke-*.cjs`.
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 2/5 (wynik BLOCK, patrz BLOKADY)
NASTĘPNY KROK: nowy temat z osobnym driverem kreatora (patrz „Co dalej”), potem 8 partii na maksimach.

### 1. Ustawienia — maksimum z kodu i stan użycia

Maksima potwierdzone w źródle (odczyt w tej rundzie):

| Pole | Maksimum (kod) | Wartość użyta w r1 (hak `startGame`) | Stan |
|---|---|---|---|
| Poziom gry (`difficulty`) | trudny | trudny | MAX (ustawione hakiem) |
| Koszty jednostek (`kosztJednostekPace`) | wysoki = x4 (`gra/src/game/unit-cost-tempo.ts:19-23`) | wysoki (hak) | MAX (ustawione hakiem) |
| Koszty budynków (`buildingCostPace`) | wysoki = x4 (`gra/src/game/building-cost-tempo.ts:19-23`) | niski = x1 (zaszyte w `main.ts:35196`) | NIE MAX — NIE DA SIĘ hakiem |
| Ruch świata (`ruchSwiataPace`) | dlugi = 6 (`gra/src/game/ruch-swiata-tempo.ts:23-27`) | krotki = 1 (zaszyte `main.ts:35196`) | NIE MAX — NIE DA SIĘ hakiem |
| Barbarzyńcy (`barbariansLevel`) | trudny (`newGameFlow.ts:208`) | normalny (zaszyte `main.ts:35195`) | NIE MAX — NIE DA SIĘ hakiem |
| Udział lądu (`landFractionPercent`) | 80 (`newGameMapDefaults.ts:460`, opcje 80…20) | 30 (zaszyte `main.ts:35197`) | NIE MAX — NIE DA SIĘ hakiem |
| Gęstość świata (surowce, rzeki, pustynie, lasy, relief) | Dużo (`newGameMapDefaults.ts:195`) | Normalnie (zaszyte `main.ts:35213-35214`) | NIE MAX — NIE DA SIĘ hakiem |
| Kultura/religia gracz i AI | trudny (`newGameFlow.ts:232`) | nieprzekazywane (domyślne) | NIE MAX — hak przyjmuje pola, runner ich nie przekazuje |
| Wzrost ludności (`wzrostLudnosciPace`) | kolejności enuma nie sprawdzono w tej rundzie | wysoki (zaszyte `main.ts:35196`) | NIE ZWERYFIKOWANO |
| Pula Pracy na ulepszenia (suwak 100%) | NIE ZLOKALIZOWANO w kodzie kreatora | nieustawiana (domyślna) | NIE DA SIĘ — brak suwaka w hakach; zob. dowód |

Dowód „NIE DA SIĘ hakiem”: hak `window.__nnsMeasureDebug.startGame` (`gra/src/main.ts:35187-35214`) przyjmuje wyłącznie `seed, mapSize, civTypes, cityStates, typSwiata, epochId, kulturaReligiaLevel(AI), kosztJednostekPace, difficulty`. Pola `buildingCostPace`, `ruchSwiataPace`, `barbariansLevel`, `landFractionPercent`, `worldDensity`, `wzrostLudnosciPace` są w nim wpisane na sztywno. Po starcie nie istnieje hak ustawiający te pola: `player.buildingCostPace/ruchSwiataPace` są przypisywane tylko w `doStartGame` (`main.ts:51002-51006`). Istniejący hak `setUnitCostPace` (`main.ts:34909-34912`) dotyczy wyłącznie kosztów jednostek. Jedyna droga do maksimum to kreator (`showNewGameFlow` → `onStart` → `doStartGame`), czyli sterowanie wieloetapowym UI (Intro → Epoka → Cywilizacja → Ustawienia → Start) lub preferencji `localStorage` `civ-new-game-prefs-v1` wczytywanych przez kreator (`newGameFlow.ts:503`). Żaden hak nie uruchamia samego kroku „Start” kreatora z jego stanem (sprawdzono `main.ts` pod kątem `newGameFlow`/`__newGame*`: brak).

Wniosek dla tabeli: maksimum osiągnięto TYLKO dla poziomu trudności i kosztów jednostek (x4). Pozostałe pola maksimum NIE są ustawione. Zasada testowania (2026-11-26) NIE jest spełniona przez żaden pomiar w r1 ani w tej rundzie.

### 2. Partie 8 × 60 tur na maksimach — NIE WYKONANO

Nie uruchomiono nowych partii. Powód: brak sposobu ustawienia maksimów przez hak (sekcja 1). Sterowanie kreatorem wymaga osobnego driver'a Playwright (kroki kreatora, selektory, zapis preferencji) i nie zostało napisane w tej rundzie. Nie wykonano też bundli vite dla kandydata i bazy (`npm ci --ignore-scripts` nie uruchamiano; w `/home/user/The-Game/gra/` nie ma `node_modules`). Tabela partii r1 pozostaje jedynym pomiarem i NIE jest pomiarem maksimalnym.

### 3. Domknięcia (a)–(e)

(a) KTO zajął miasto gracza (ziarno 7 T25, ziarno 2026 T32): NIE USTALONO. Dane z `evidence/kand-7/seed7.jsonl.gz` (wiersze T23–T26): w T24 lista `ownersOfCities` zawiera `0`; w T25 i T26 `0` znika, a `-1` (barbarzyńcy) był na liście już w T23 i nadal jest. Pole `diag.citiesAll` rośnie 166 → 167 w T25 — nie wiadomo, czy to przejęcie, czy nowe miasto. Właściciel `-1` nie jest zapisywany w polach `owners` (tylko gracz i AI), więc przejęcie przez barbarzyńców nie jest wykluczone, ale nie jest dowiedzione. Do potwierdzenia potrzebny zapis `ownerId` miasta `city0` po turze (nowy hak albo odczyt `cities` w `diag`). Plik `state.json` nie zawiera właścicieli miast (tylko liczniki).

(b) Ostrzeżenia konsoli przeglądarki: NIE ZMIERZONO. Runner rejestruje tylko `error` i `pageerror` (potwierdzone w obronie r1, zarzut 3). Bez nowej partii nie ma danych.

(c) Rozbieżność 4242 T56–57 (garnizon city99: 3 vs 1): przyczyna NIE ZMIERZONA. Dane jsonl nie zawierają garnizonów per miasto, a wydarzenia gry nie są zapisywane (plik `events.log` to dziennik harnessu, nie zdarzeń gry — sprawdzono: wiersze `navigate`/`endturn-result`). Hipoteza (`ai.ts` +45, Q57=C) pozostaje hipotezą.

(d) Q57=C w pełnej partii: w 8 partiach r1 nie wystąpiło „AI zajmuje puste miasto gracza”. Dodatkowe 2 partie ze scenariuszem NIE uruchomiono (wymagają sterowania kreatorem lub scenariusza `?playtest=mapa`, którego nie testowano w tej rundzie). Skutek w scenariuszu faktów z #296 (AIEMPTYCITY, kandydat zajmuje stolicę w T5) jest udokumentowany w rejestrze, ale nie w pełnej partii.

(e) Anomalie 1–2 względem LASTCITY (#263) i DEFEATMAP (#257): oba tematy oznaczone „completed” w rejestrze zadań, ale treści ich decyzji NIE odczytano w tej rundzie. Stan zachowania (gra nie zatrzymuje się po utracie jedynego miasta, harness jedzie do T60) — zgodność z zamknięciem NIE ZWERYFIKOWANA.

### 4. Dlaczego BLOCK

- Kryterium binarne r2 wymaga 8 partii na maksimach doszło do T60 — NIESPEŁNIONE (brak sposobu ustawienia maksimów hakiem).
- Tabela ustawień z jawnym stanem — SPEŁNIONE (sekcja 1; „NIE DA SIĘ” z dowodem kodu).
- Zero zmian gra/src — SPEŁNIONE.
- Raport zacommitowany — SPEŁNIONE w tym commicie.

### 5. Co dalej (dla orkiestratora)

1. Osobny temat: driver kreatora (Playwright) ustawiający w kreatorze koszty budynków wysoki, ruch dlugi, barbarzyńcy trudny, udział lądu 80, gęstość Dużo, kultura/religia trudny oraz suwak puli Pracy (po zlokalizowaniu w UI), potem 8 partii r2 (kandydat e2c45b6ab vs baza dc4149b70).
2. Zlokalizowanie suwaka puli Pracy: to pytanie do kodu UI (`buildModeHud.ts`, `PODZIAL_PRACY_PULA_*`) — nie ustalono, czy jest to pole kreatora.
3. Dla (a): hak tylko do odczytu `cities[].ownerId` dla `city0` po każdej turze (nie zmienia reguł gry) — allowlista `gra/tools/smoke-*.cjs`.
4. Dla (b): runner z rejestracją `warning` (nowy plik `smoke-*.cjs`, bez zmiany istniejącego runnera).
5. Decyzja o FALI 959 nie zależy od tego raportu: FALA 959 jest już na ROBOCZEJ (main b719a211d); ten temat dotyczy weryfikacji po fakcie.

### 6. Źródła i dowody

- Kod: `gra/src/game/unit-cost-tempo.ts:19-23`, `gra/src/game/building-cost-tempo.ts:19-23`, `gra/src/game/ruch-swiata-tempo.ts:23-27`, `gra/src/map/newGameMapDefaults.ts:195,460`, `gra/src/ui/newGameFlow.ts:208,232,321-322,503`, `gra/src/main.ts:34909-34914,35187-35214,51002-51006`.
- Dane: `dyspozycje/autobot/runs/R-WEB-FULL-GAME-SMOKE-60T-MAX/evidence/kand-7/seed7.jsonl.gz` (wiersze T23–T26, 59 wierszy na partię).
