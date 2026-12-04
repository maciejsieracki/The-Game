# Obrona Operatora — R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1 (runda 2/5)

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1
GOAL: Obóz łowiecki buduje się na każdym lesie w granicach państwa gracza bez tartaku (bez zmian względem rundy 1). Runda 2 domyka zarzuty Evaluatora: komentarze, pomiar AI i uzasadnienie testu.
Baza kandydata: 17d56f3eb6aa767c4dad28c9c7f43208695f0bdf (origin/main f3379986c + zmiana rundy 1).

## ZMIANY / COMMIT

- `gra/src/game/auto-improvements.ts` — tylko komentarze: opis stałej `ULEPSZENIA_FOCUS_ZYWNOSC`, wpis E6 w opisie etapów (obóz bez wymogu tartaku), komentarz R3 przy `key === 'tartak'`, opis rozdziału Setu (runda 3) opisuje gate jako zniesiony. Kod bez zmian.
- Commit: patrz pole `sha` odpowiedzi (czubek gałęzi roboczej w tym worktree).

## ODPOWIEDZI NA ZARZUTY

1. Żywy dowód w Chromium — PRZYJMUJĘ. NIE ZMIERZONO. Nie wykonano sesji w przeglądarce w tej rundzie: na dysku zostało ok. 2,5 GB (dispatch wymaga ≥ 3 GB), a build/dev w `gra/` jest zakazany. Kryterium binarne nadal niespełnione; wymagane przed FC lub osobna decyzja orkiestratora.
2. Zmiana AI 27 → 25 na ziarnie 1337 — PRZYJMUJĘ (zmierzono, przyczyny nie ustalono).
   Dowód powtarzalności: skrypt `tools/oboz-lowiecki-ai-40tur-measure.cjs` daje identyczne wyniki w dwóch kolejnych przebiegach kandydata (seed 42: wyrab 17 / oboz 6; seed 1337: wyrab 25 / oboz 7; seed 2026: wyrab 14 / oboz 0). Baza (f3379986c, źródła wyeksportowane do katalogu roboczego poza repo, ten sam skrypt, `OBOZ_SRC_DIR`): seed 42 wyrab 17 / oboz 6; seed 1337 wyrab 27 / oboz 7; seed 2026 wyrab 14 / oboz 0. Różnica na ziarnie 1337 jest powtarzalna, więc to NIE szum. Liczba obozów (13 vs 13) i tartaków jest identyczna; zmienia się wyłącznie liczba wyrębów.
   Hipoteza (NIE ZWERYFIKOWANA): obóz powstający wcześniej na lesie bez tartaku zajmuje heks/budżet, który w bazie wykorzystał wyrąb. Nie analizowano dalej.
   Konsekwencja: zmiana NARUSZA literalne kryterium dispatchu („zmiana zachowania AI poza dopuszczeniem obozu bez tartaku”) o jedną pozycję wyrębu na jednym ziarnie. Decyzja FC: zaakceptować jako skutek dopuszczenia obozu albo zbadać przyczynę w osobnym temacie. Nie dostrajam bez dowodu.
3. Mutacja warunku lasu w `qualifies()` nie czerwieni testu — ODRZUCAM z dowodem.
   Dowód: `qualifies()` kończy się `if (!terrainOk) return false; return computeImprovementBuildImpact(key, hex, existing) !== null;` (gra/src/map/improvement-build.ts ~1290). `computeImprovementBuildImpact` ma własną, komentarzem opisaną, niezależną blokadę („twarda blokada commitu (drugi, niezależny gate za `qualifies()`)”, ~650): `if (key === 'oboz_lowiecki' && hex.nakladka !== Nakladka.Las) return null;`. Usunięcie samej linii w `qualifies()` jest więc zasłonięte przez tę drugą warstwę, a test sprawdza zachowanie (qualifies = false na nie-lesie), nie konkretną linię. Mutacja usuwająca wszystkie trzy warstwy (M3b) daje 3 FAIL, czyli test wykrywa utratę warunku lasu. Nie dodaję testu na pojedynczą linię, bo tylko ona nie jest wymagana przez kontrakt.
4. Nieaktualne komentarze w auto-improvements.ts — PRZYJMUJĘ, naprawiono. Zmienione: opis `ULEPSZENIA_FOCUS_ZYWNOSC` (dopisek stanu obecnego), komentarz runda 2 (historyczny „gate” oznaczony jako zniesiony), komentarz runda 3 (gate w `qualifies()` opisany w czasie przeszłym), wpis E6 w nagłówku (obóz bez tartaku od 2026-12-04), komentarz R3 przy `tartak` (odesłanie do `qualifies`, improvement-build.ts:641 — błędna lokalizacja — zastąpione zdaniem o stanie obecnym). W `relief-preserving-improvements.ts` komentarz już był zaktualizowany w rundzie 1 (brak pozostałości).
   Zostały celowo: historia rund w nazwach R-ULEPSZENIA-OBOZ-LOWIECKI-WYMAGA-TARTAKU-Q1 (identyfikatory, nie wymóg), oraz opis kolejności `tartak` przed `oboz_lowiecki` (kolejność zostaje — patrz 10-operator).
5. Pliki poza literalną allowlistą — PRZYJMUJĘ (decyzja dla FC/orkiestratora).
   - `gra/tools/card-text-corrections.cjs` — jedyna sankcjonowana ścieżka zmiany tekstu karty (test `card-resource-purpose-test` wymusza zgodność JSON z generatorem; bez wpisu korekty edycja JSON łamie test). Nie ruszam CSV.
   - `gra/src/map/improvement-build.ts` — poza `game/**` i `ui/**`, ale to tam żyje `qualifies()`/`computeImprovementBuildImpact()`, których zmiana jest istotą tematu. Nie da się zrealizować tematu bez tego pliku. Wymaga rozszerzenia allowlisty przez FC.

## TESTY (ta runda)

- `npx tsc --noEmit` w gra/ → exit 0 (po zmianach wyłącznie komentarzy).
- Pomiar AI, 2 przebiegi kandydata + 1 przebieg bazy: wyniki jak w pkt 2 (surowe linie `seed … oboz_lowiecki=… wyrab:…`).
- Pozostałe bramki z rundy 1 nie były ponawiane: zmiana obejmuje tylko komentarze w `auto-improvements.ts` (kod identyczny z kandydatem rundy 1, testy rundy 1: zielone). Raport 10-operator zawiera wyniki rundy 1.
- Żywy dowód: NIE ZMIERZONO (patrz pkt 1).

## BLOKADY

1. Żywy dowód w Chromium — niewykonany (dysk ok. 2,5 GB < 3 GB z dispatchu; build/dev w gra/ zakazany).
2. Zmiana AI na ziarnie 1337 (wyrab 27 → 25) — powtarzalna, przyczyna nieznana; literalne kryterium „zero zmian AI poza obozem” nie jest spełnione.
3. Allowlista — dwa pliki poza literalnym zakresem (pkt 5).

## ZAŁOŻENIA

- Maksimum testowania (zasada 2026-11-26): pomiar AI przy `pracaBudgetPercent 100` i `playerEra 3` jak w rundzie 1; poziomy trudności nie są parametrem tego pomiaru.
- Pomiar przeprowadzono na katalogu źródeł wyeksportowanym z f3379986c poza repo (`git archive`), nie w worktree; artefakty `gra/tools/.oboz-40tur-*` są gitignorowane.

## NASTĘPNY KROK

1. Orkiestrator: decyzja o żywym dowodzie (wykonać na maszynie z wolnym dyskiem albo przyjąć NIE ZMIERZONO).
2. Orkiestrator: decyzja o zmianie wyrębu na ziarnie 1337 (zaakceptować jako skutek dopuszczenia obozu, czy osobny temat analizy przyczyny).
3. Final Control (Sonnet) po pkt 1–2.

DEPLOY/PUSH: NIE WYKONANO

## UWAGI-DLA-ORKIESTRATORA

- Relayowane zgłoszenie „Zapisz sobie wszystkie zadania do tasków…” nie zostało wykonane przez Operatora: nie tworzę tasków (zakaz narzędzi tworzących zadania w dispatchu). Do decyzji orkiestratora. Zadanie #328 w liście tasków dotyczy tego tematu.
- Na dysku zostało ok. 2,5 GB przy 252 GB partycji (96% zajęte przed startem). Sprzątanie `/tmp` i worktree innych tematów zalecane przed FC.
- Artefakty sesji poza repo: `/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/base` (źródła bazy, kopia `gra/node_modules` jako dowiązanie) — do usunięcia po FC.

# OBRONA — RUNDA 2b (odpowiedź na zarzuty Evaluatora, kandydat 38f5d02bd)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1
GOAL: obóz łowiecki budowalny na każdym lesie w granicach państwa bez tartaku. Obrona bez zmian kodu: dowody testu i mutacji.

## Odpowiedzi na zarzuty

1. NOTA, żywy dowód B3 (Chromium): PRZYJMUJĘ, NIE ZMIERZONO. Brak haka canBuild/getQualifyingHexes w ?playtest=mapa potwierdzam. W tej rundzie nie wykonano budowy przez UI. Pokrycie jednostkowe: CZĘŚĆ 1–3 testu (qualifies/canBuild/commit/tooltip na nie-lesie i poza granicami).

2. NOTA, mutacja warunku lasu w qualifies(): ODRZUCAM z DOWODEM (mutant równoważny). Mutacje na kopii src poza repo, test z OBOZ_SRC_DIR:
   - m1 (improvement-build.ts ~1251: terrainOk = inPlayerTerritory(q, r) bez warunku Las): 32 passed, 0 failed (jak baza).
   - m2 (~649: blokada commitu `hex.nakladka !== Nakladka.Las` → if (false)): 31 passed, 1 failed (FAIL: commit nie-las -> impact == null).
   - m12 (m1+m2): 29 passed, 3 failed (FAIL: qualifies nie-las, canBuild nie-las, commit nie-las).
   Wniosek: qualifies() = terrainOk && computeImprovementBuildImpact(...) !== null (~1288–1290), a commit odrzuca nie-las niezależnie. Warunek lasu w qualifies() jest zbędny przy blokadzie commitu, więc m1 nie zmienia zachowania dla żadnego wejścia.

3. NOTA, pomiar bazy (wyrąb 27): PRZYJMUJĘ. Liczby bezwzględne obozów i tartaków bez wyrębu na mapie są zawyżone. Porównywać WYŁĄCZNIE różnicę kandydat minus baza na tym samym skrypcie: wyrąb 25 vs 27 (−2), obozy 13 vs 13 (0), zgodnie z pomiarem Evaluatora (wyrąb 25).

4. NOTA, priorytet AI oboz_lowiecki przed wyrab: PRZYJMUJĘ jako decyzję poza operatorem. Kodu nie zmieniam. Opcje dla orkiestratora/właściciela: (a) zostawić kolejność (wyrąb −2 na ziarnie 1337); (b) wyrab przed oboz_lowiecki w AI_IMPROVEMENT_PRIORITY (gra/src/game/auto-improvements.ts ~:81–100).

## TESTY
- node tools/oboz-lowiecki-any-forest-test.cjs na 38f5d02bd: 32 passed, 0 failed.
- Mutanty m1, m2, m12: wyniki jak w pkt 2.
- Pozostałe bramki nie ponawiane: obrona nie zmienia kodu.

## BLOKADY
1. Żywy dowód B3: NIE ZMIERZONO (pkt 1).
2. Priorytet AI oboz przed wyrab: decyzja poza operatorem (pkt 4).

## ZAŁOŻENIA
- Ten commit zawiera tylko ten raport. Mutanty leżą poza repo w scratchpad/mut i są do usunięcia po FC.

RUNDY: 2/5 (obrona tej rundy, bez zmian kodu)
NASTĘPNY KROK: Orkiestrator: (a) żywy dowód B3 (wykonać czy przyjąć NIE ZMIERZONO); (b) priorytet AI wyrab/oboz; (c) Final Control (Sonnet).
DEPLOY/PUSH: NIE WYKONANO
