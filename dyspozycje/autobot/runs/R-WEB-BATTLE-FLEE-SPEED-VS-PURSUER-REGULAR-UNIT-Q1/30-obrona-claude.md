# 30-obrona-claude — R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (obrona Operatora, runda 1 -> poprawka)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1
GOAL: poprawić pomiar po zarzutach Evaluatora (kandydat 357bd93ca; raport 0c94624835), zmierzyć na żywo zwykłego Wojownika uciekającego i wygrywającego atakującego oraz rozstrzygnąć BŁĄD vs RÓŻNICA REGUŁ, o ile dane na to pozwalają. Zero zmian w gra/src i gra/data.

## Odpowiedzi na zarzuty

1. (maxPerRound uciekiniera liczony po wszystkich rundach) — PRZYJĘTE i naprawione. Harness `gra/tools/battle-flee-vs-pursuer-measure.cjs` liczy teraz `maxRoutedPerRound` i rundy WYŁĄCZNIE z ruchów `routed=true`. Surowe wyjście poprawionego przebiegu (30 bitew skip): maksimum uciekiniera = 2 (Wojownik), 1 (Łucznik). Stare liczby z r1 (max 4 w konsoli) pochodziły z błędnej sumy po rundach przed zrootowaniem i są wycofane.
2. (zwycięzcy stojący poza próbką; H1 obalona zbyt pochopnie; pytanie (2) nierozstrzygnięte) — PRZYJĘTE. Zwycięzcy STOJĄCY w kontakcie nadal nie są rejestrowani (hook na `_doMove`), a sufit tempa (PACE/`_lineAdvanceCap`) nie był wyłączany. Dlatego: H1 zmieniam z OBALONA na NIE ROZSTRZYGNIĘTA; pytania (2) BŁĄD vs RÓŻNICA REGUŁ nie rozstrzygam w zakresie „różnica reguł” (patrz sekcja Wniosek). Nie wprowadzam sztucznej tezy. Pomiar stojących wymaga nowej instrumentacji (r3).
3. (fleeCap samoodniesieniowy, brak mutacji) — PRZYJĘTE częściowo. Dodano niezależną kontrolę: limit z DANYCH = max(1, floor(`Ruch w bitwie (heksy)` z data/units.json × `ucieczka.mnoznik_ruchu` z data/combat-params.json)) — `ponad_dane` = 0 we wszystkich scenariuszach. Nie wykonano mutacji combat-params (zmiana kodu gry jest zakazana w tej rundzie): NIE ZMIERZONO, czy kontrola wykryje regres mnożnika w grze.
4. (kryterium binarne niespełnione: teren, tabela per tura, tryb ręczny, H4/H7) — PRZYJĘTE jako niespełnione. Tabela per tura z pozycją przed/po i punktami przyznanymi/wydanymi NIE została wygenerowana (hook nie zapisuje punktów przyznanych ani limitów). Teren: tylko Równina (harness nie ma innego parametru terenu). Tryb ręczny (H5): NIE ZMIERZONO. H4 (civ/teren): tylko Równina. H7: NIE ZMIERZONO.
5. (wąskie pokrycie klas) — PRZYJĘTE częściowo. Dodano przypadki: Wojownik (atak) vs Łucznik (obrona, ucieka Łucznik) oraz Wojownik:20 (atak) vs Konnica:4 (obrona). Łucznik ucieka (57 jednostkotur, 1 krok, limit 1). KONNICA NIE UCIEKŁA W ŻADNYM przebiegu (5 ziaren w każdym z dwóch przypadków, także przy przegrywającej konnicy 4 vs 20): NIE ZMIERZONO jako uciekinier. Konnica jako uciekinier pozostaje otwarta.
6. (pliki .ts/.html poza allowlistą *.cjs) — PRZYJĘTE, bez zmiany. Wejście przeglądarkowe jest wymagane przez hook; wymaga decyzji orkiestratora o poszerzeniu allowlisty albo akceptacji (`gra/tools/battle-flee-vs-pursuer-browser-entry.{ts,html}`).
7. (H2: ścieżka midwave nie zmierzona) — PRZYJĘTE. Werdykt H2: OBALONA tylko dla ścieżek skip i watch; ścieżka `?inject=midwave` NIE ZMIERZONA.

## Środowisko i bramki

- Baza: worktree na `357bd93ca` (kandydat), `npm ci --ignore-scripts` w gra/ (bez `npm run build/dev`).
- Pomiar live: Chromium headless, Vite, `node tools/battle-flee-vs-pursuer-measure.cjs`. Skip: 6 przypadków × 5 ziaren = 30 bitew; watch (tryb AUTO sceniczny): 5 przypadków × 2 ziarna = 10 bitew (przebieg przed dodaniem 6. przypadku — watch nie obejmuje Konnicy-uciekiniera).
- Błędy strony: 0 we wszystkich 40 bitwach (`errors` puste), 0 timeoutów.
- Wyniki surowe i analiza: `/tmp/fvp-obrona/out/raw-r2-skip.json`, `/tmp/fvp-obrona/out/raw-r2-watch.json`, `/tmp/fvp-obrona/out/analysis-skip.txt` (poza repo; do sprzątnięcia po integracji). Analiza odtwarzalna z repo: `node tools/battle-flee-vs-pursuer-analyze.cjs <RAW_JSON>` (`gra/tools/battle-flee-vs-pursuer-analyze.cjs`, dodany w tej rundzie).
- Poziom ustawień: harness nie ma suwaków trudności ani puli Pracy; bitwa testowa = PRESETS „maly”, teren Równina, prędkość FF 9 (clamp). Uznano to za poziom maksymalny dostępny w harnessie. NIE ZMIERZONO innych poziomów.

## Wyniki (skip, 30 bitew; liczby z `analysis-skip.txt`)

Limit z danych: Wojownik = floor(4×0,5) = 2; Łucznik = floor(3×0,5) = 1; Konnica = floor(7×0,5) = 3 (nie zmierzona jako uciekinier).

| Przypadek | uciekinier | jednostkotury zrootowane | kroki/tura (średnio) | max/tura | ponad limit danych | zwycięzca (ruch) kroki/tura (średnio) | max zwycięzcy |
|---|---|---|---|---|---|---|---|
| W14 vs W14 | Wojownik (atak) | 784 | 1,90 | 2 | 0 | Wojownik (obrona) 3,17 | 4 |
| W14 vs W14 | Wojownik (obrona) | 396 | 1,89 | 2 | 0 | Wojownik (atak) 2,97 | 4 |
| K8 (atak) vs W14 | Wojownik (obrona) | 23 | 1,96 | 2 | 0 | Konnica (atak) 4,50 | 7 |
| W20 (atak) vs W10 | Wojownik (atak) | 255 | 1,92 | 2 | 0 | Wojownik (atak) 3,34 | 4 |
| W20 (atak) vs W10 | Wojownik (obrona) | 358 | 1,89 | 2 | 0 | — | — |
| W14 vs K8 | Wojownik (atak) | 55 | 1,75 | 2 | 0 | Konnica (obrona) 4,47 | 7 |
| W14 vs Łucznik10 | Łucznik (obrona) | 57 | 1,00 | 1 | 0 | Wojownik (atak) 2,89 | 4 |
| W14 vs Łucznik10 | Wojownik (atak) | 22 | 1,95 | 2 | 0 | — | — |
| W20 vs K4 | Wojownik (atak) | 101 | 1,90 | 2 | 0 | Konnica (obrona) 4,31 | 7 |

Rozkład kroków w turze (tylko jednostkotury z ruchem): uciekinierzy: 1 krok 268, 2 kroki 1783, powyżej 2: 0. Zwycięzcy nie-zrootowani: 1 krok 296, 2 kroki 360, 3 kroki 389, 4 kroki 1218, 5–7 kroków 223. Zwycięzcy z 1–2 krokami to 656 z 2486 jednostkotur z ruchem (~26%) — NIE WYJAŚNIONE (kontakt, zablokowanie czy sufit tempa; pomiar nie rejestruje stojących).

Watch (AUTO sceniczny, 2 ziarna, 5 przypadków): uciekinier Wojownik max 2 we wszystkich przypadkach; zwycięzca Wojownik średnio 3,0–3,5, max 4; Łucznik uciekinier 1 krok. Wynik zgodny ze skip.

## Hipotezy H1–H7 (po poprawce)

- H1 (sufit tempa linii/PACE dławi pościg do 1–2 heksów): NIE ROZSTRZYGNIĘTA. Zwycięzcy poruszający się osiągają 3–4 (Wojownik) i 4–7 (Konnica), ale ~26% ich jednostkotur z ruchem to 1–2 kroki, a sufitu nie wyłączano i stojących nie mierzono. Poprzedni werdykt „OBALONA” WYCOFANY.
- H2 (re-root daje drugi zapas ruchu w turze): OBALONA dla ścieżek skip i watch (0 przypadków uciekiniera >2 w turze, także w rundach z przejściem na zrootowanie). Ścieżka `?inject=midwave` NIE ZMIERZONA.
- H3 (ruch uciekiniera w dodatkowej fazie): OBALONA dla ruchów przez `_doMove` (max 2). Przesunięcia bez `_doMove` NIE ZMIERZONE.
- H4 (civMovementMultiplier/teren inaczej dla uciekiniera i ścigającego): NIE POTWIERDZONA na Równinie (normal = floor-baza z danych we wszystkich przypadkach, `normal_neq_dane` = 0, Rzym i Grecja). Teren inny NIE ZMIERZONO.
- H5 (tryb ręczny FLEE-MANUAL daje uciekinierowi pełny ruch): NIE ZMIERZONO.
- H6 (minimum 1 heks / zaokrąglenie w dół dla małego ruchu): zaokrąglenie w dół POTWIERDZONE (4→2, 3→1 dla Wojownika i Łucznika). Minimum 1 przy floor = 0 NIE ZMIERZONO (żadna jednostka w danych nie ma floor = 0). Konnica (7→3) NIE ZMIERZONA jako uciekinier.
- H7 (wizualna prędkość większa niż logiczny ruch): NIE ZMIERZONO (harness liczy heksy logiczne).

## Odpowiedź na pytanie (2): BŁĄD czy RÓŻNICA REGUŁ?

- BŁĄD (uciekinier przekracza 50% normalnego ruchu): NIE STWIERDZONY. Wszystkie jednostkotury zrootowane mieszczą się w limicie z danych (Wojownik ≤2, Łucznik ≤1), 0 przekroczeń w 2051 jednostkotur uciekinierów (skip) i 663 (watch).
- RÓŻNICA REGUŁ (zwycięzca wolniejszy od uciekiniera z powodu sufitu tempa): NIE ROZSTRZYGNIĘTA. Zjawisko „zwycięzca 1–2 kroki w turze” (~26% jego jednostkotur z ruchem) istnieje, ale przyczyna nie jest zmierzona. Żadnej przesłanki do DECISION_REQUIRED z wariantami A/B/C na razie nie ma: nie wiadomo, czy sufit tempa jest przyczyną.
- Zgłoszenie właściciela („uciekają szybciej niż atakujący, który wygrywa”) NIE ZOSTAŁO ODTWORZONE w średniej ani w maksimum dla zmierzonych przypadków: uciekinier Wojownik zawsze ≤ 2, zwycięzca Wojownik średnio ~3,2 gdy się rusza. Wrażenie może pochodzić z rund, w których zwycięzca stoi lub idzie 1–2 kroki.

## Ruch w bok (BATTLEREG)

Bez zmian względem r1: uciekinierzy idą wyłącznie ku swojej krawędzi (0 kroków w bok). Ruch w bok występuje u zwycięzców. Nie dotyczy uciekania.

## Zarzut dodatkowy: plik `battle-flee-vs-pursuer-analyze.cjs`

Dodany analizator liczb (tylko odczyt surowego JSON z rawMoves, limit z danych). Pozwala odtworzyć tabelę z repo, bez skryptów w scratchpadzie.

## Co wymaga decyzji orkiestratora (nie wykonane)

- Zgoda na poszerzenie allowlisty o `gra/tools/battle-flee-vs-pursuer-browser-entry.{ts,html}`.
- Runda 3 (pomiar, zero zmian gry): rejestracja zwycięzców stojących (kontakt, przyczyna zatrzymania, sufit tempa), tryb ręczny (H5), teren inny niż Równina (H4), konnica jako uciekinier, mutacja combat-params dla niezależności kontroli (zarzut 3).
- Dopóki nie ma danych o stojących, tematu nie kwalifikuję jako BŁĄD ani RÓŻNICA REGUŁ.

## TESTY

- `npm ci --ignore-scripts` w gra/: zakończone (bez build/dev).
- Pomiar skip: 30 bitew, 0 błędów strony, 0 timeoutów. Pomiar watch: 10 bitew, 0 błędów, 0 timeoutów.
- Bramki repo (testy jednostkowe/E2E gry) NIE URUCHAMIANO: runda pomiarowa, zero zmian gra/src i gra/data.
- `git diff --check`: czysto.
- NIE ZMIERZONO: tryb ręczny, teren inny niż Równina, Konnica jako uciekinier, stojący zwycięzcy, wizualna prędkość, ścieżka midwave, mutacja mnożnika.

## BLOKADY

- Stojący zwycięzcy nie są rejestrowani przez hook `_doMove` — bez tego pytanie (2) nie jest rozstrzygalne.
- Allowlista: pliki .ts/.html poza dosłowną allowlistą (zarzut 6).

## RUNDY

2/5 (obrona runda 1 po r1 Operatora). Werdykt Evaluatora r1 zaadresowany punkt po punkcie. Zużyte: 1 runda obrony.

## NASTĘPNY KROK

Orkiestrator: decyzja o poszerzeniu allowlisty; następna runda Operatora (pomiar stojących, tryb ręczny, Konnica-uciekinier, teren), zero zmian gry.

## UWAGI-DLA-ORKIESTRATORA

- Konnica nie uciekła w żadnym z 2 przypadków, w których przegrywała (w tym 4 vs 20): wymaga osobnego scenariusza (np. przegrywająca konnica przy większej przewadze wroga) w r3.
- Pliki wyników surowych w /tmp/fvp-obrona/ (poza repo) do sprzątnięcia po integracji; katalog node_modules w worktree (gra/) do usunięcia przy sprzątaniu worktree.

DEPLOY/PUSH: NIE WYKONANO
