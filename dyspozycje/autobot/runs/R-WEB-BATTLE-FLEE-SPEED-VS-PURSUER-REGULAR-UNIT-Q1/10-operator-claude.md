# 10-operator-claude — R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (runda 2/5, POMIAR, zero zmian gry)

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1
GOAL: zmierzyć na żywo (Chromium, scena bitwy 3D) zwykłego Wojownika uciekającego i ścigającego zwycięzcę; ustalić, czy uciekinier przekracza 50% normalnego ruchu (BŁĄD), czy różnica wynika z reguł pościgu (RÓŻNICA REGUŁ). Zero zmian w gra/src i gra/data.

## Wniosek w skrócie

1. BŁĄD limitu 50% NIE STWIERDZONY. Uciekinier nigdy nie przebył więcej niż floor(ruch × 0,5) w turze: Wojownik max 2 (limit z danych 2), Łucznik max 1, Konnica max 3 (limit 3). Przekroczeń: 0 w 5 966 jednostkoturach uciekinierów (wszystkie przypadki bez mutacji), a kontrola mutacyjna (pełny ruch uciekiniera) wykrywa 560 przekroczeń.
2. Zjawisko zgłoszone przez właściciela JEST w danych, ale NIE wynika z prędkości uciekiniera: w ok. 15% par (uciekinier — najbliższy zwycięzca w tej samej turze) uciekinier przebywa więcej heksów niż ścigający. Główna przyczyna to STOJĄCY zwycięzca: gdy jedyni pozostali wrogowie są już rozbici (routed), zwycięzca nie planuje żadnego ruchu (kind 'hold', 0 kroków), mimo że rozbici wrogowie żyją i uciekają. Sufit tempa linii NIE jest przyczyną: w każdym zmierzonym planie tych jednostek zatrzask wzwarcia jest aktywny (`_meleeLatched`=true), a sufit w `_paceCapFor` i `_lineAdvanceCap` przy aktywnym zatrzasku zwraca +∞.
3. Werdykt: RÓŻNICA REGUŁ (reguła pościgu — zwycięzca nie ściga rozbitych, rozstrzygnięcie kończy się dopiero na końcu bitwy). Wymaga decyzji właściciela, patrz sekcja DECISION_REQUIRED.

## Środowisko i uruchomienie

- Baza: `26aeac108` (kandydat r2 = origin/main e3463095e + harness r1/obrona). Worktree detached, `gra/node_modules` z `npm ci --ignore-scripts` (bez build/dev).
- Harness: `gra/tools/battle-flee-vs-pursuer-measure.cjs` (Node, Vite + Playwright/Chromium headless, swiftshader), wejście przeglądarkowe `gra/tools/battle-flee-vs-pursuer-browser-entry.ts/.html`, analiza `gra/tools/battle-flee-vs-pursuer-analyze.cjs`.
- Uruchomienie: `FVP_SEEDS=1,2,3,4,5 node tools/battle-flee-vs-pursuer-measure.cjs <RAW>` (w tle, nohup); analiza: `node tools/battle-flee-vs-pursuer-analyze.cjs <RAW>`.
- Wykonano 55 bitew (11 przypadków × 5 ziaren), 0 timeoutów, 0 błędów strony (`pageerror`). Czas bitwy 4–13 s.
- Wyniki surowe (JSON, kilkanaście MB) zostały w `/tmp/fvp-r2/out/` (poza repo); po integracji do sprzątania. Powtarzalna analiza: skrypt analizy na tych plikach.
- Poziom ustawień: harness nie ma suwaków (puli Pracy, trudności). Bitwa = PRESETS „maly” (4+4 warianty z parametrami `atk`/`def`), prędkość FF 9 (clamp). Uznano to za maksimum dostępne w harnessie. NIE ZMIERZONO innych poziomów.

## Co zmieniono (wyłącznie narzędzia pomiaru, zero gra/src i gra/data)

- Hook na `_launchAutoBatchResolution` (każda jednostka w każdej fali AUTO, także stojąca): rodzaj planu (hold/move/attack), planowane kroki, pula ruchu, pozycja, sąsiedzi wrodzy, odległość do najbliższego wroga, `_meleeLatched`, `_meleeContactNow()`, `openDir` (czy istnieje krok zmniejszający dystans do najbliższego ŻYWEGO NIEROZBITEGO wroga: open/jednostka/teren/brak), liczba rozbitych wrogów żywych i ich dystans.
- `_paceCapFor` i `_lineAdvanceCap` NIE są wywoływane z hooka (mają skutki uboczne: cache, `stall`); sufit oceniany warunkiem czysto odczytowym (`paceCapPossible`).
- Parametry: `force=<Nazwa>&forceRound=N` (rozbicie pierwszej żywej jednostki tej nazwy przez `_startRout`), `mut=fullflee` (MUTACJA KONTROLNA: `_fleeMovePointsFor` zwraca pełny ruch — tylko w harnessie w przeglądarce, nie w kodzie gry), `teren` = ziarno układu pola (`'bf:'+teren`).
- Analiza: pary liczone z planów tej samej tury (najbliższy niebity zwycięzca po pozycji, bez siebie i bez rozbitych); limit wyliczany z DANYCH (`units.json` „Ruch w bitwie (heksy)” × `combat-params.json` ucieczka.mnoznik_ruchu, floor, min 1), nie z pola gry.

## Przypadki i wyniki (liczby z `analysis-r2c.txt`, 5 ziaren każdy)

Limity z danych: Wojownik 4 × 0,5 = 2; Łucznik 3 → 1; Konnica 7 → 3. Pole: „Rzeka” (kod 3 wg enum BTerrain) = 50% heksów we WSZYSTKICH przypadkach; Równina 45–47%; Las 2%; Wzgórza 1–2%. Patrz ograniczenia.

| # | Przypadek | uciekinier (jednostkotury z ruchem) | śr./max kroków uciekiniera | przekroczenia limitu z danych | zwycięzca z ruchem: śr./max | pary | uciekinier > para | główne powody (tury uciekinier > para) |
|---|---|---|---|---|---|---|---|---|
| A | W14 vs W14, Równina | Wojownik atk 862 / def 322 | 1,90 / 2 | 0 | 3,21 / 4 | 1178 | 198 | stoi, brak żywych niebitych wrogów (119); cios (71); ruch krótszy (7) |
| B | W14 vs W14, ziarno „Las” | 620 / 685 | 1,75 / 2 ; 1,78 / 2 | 0 | 2,91 / 4 | 1301 | 163 | stoi, brak żywych niebitych wrogów (41); cios (109) |
| C | W14 vs W14, ziarno „Wzgórza” | 639 / 417 | 1,89 / 2 ; 1,89 / 2 | 0 | 3,20 / 4 | 1054 | 165 | stoi, brak żywych niebitych wrogów (52); stoi, krok otwarty (17); cios (93) |
| D | K8 (atak) vs W14 (obrona) | Wojownik def 27 | 1,89 / 2 | 0 | Konnica 4,61 / 7 | 27 | 13 | cios (13) |
| E | W14 (atak) vs K8 (obrona) | Wojownik atk 55 | 1,75 / 2 | 0 | Konnica 4,47 / 7 | 55 | 3 | cios (2); stoi (1) |
| F | W14 vs W14, rozbicie Warrior od tury 2 | Warrior atk 584 / def 499 | 1,89 / 2 ; 1,91 / 2 | 0 | 3,19 / 4 | 1078 | 154 | cios (114); stoi, brak żywych niebitych (34) |
| G | W14 vs K8, rozbicie Horseman (obrona) od tury 2 | Horseman def 17 | 3,00 / 3 (limit 3) | 0 | 4,61 / 7 | 86 | 4 | stoi, brak żywych niebitych (3) |
| I | K8 (atak) vs W14, rozbicie Horseman (atak) od tury 2 | Horseman atk 17 | 2,88 / 3 (limit 3) | 0 | 4,58 / 7 | 50 | 19 | cios (19) |
| H | MUTACJA pełny ruch uciekiniera, rozbicie Warrior | Warrior atk 423 / def 229 | 3,53 / 4 ; 3,63 / 4 | **361 (atk) / 199 (def)** | 3,34 / 4 | 645 | 233 | cios (139); stoi, brak żywych (43); ruch krótszy (42) |
| J | powtórzenie A (kontrola powtarzalności) | 566 / 554 | 1,88 / 2 ; 1,90 / 2 | 0 | 3,18 / 4 | 1118 | 176 | stoi, brak żywych niebitych (60); cios (114) |
| K | TRYB RĘCZNY (istniejący harness FLEE-MANUAL), Warrior rozbity w turze 1 | 5 ziaren: maks. na rundę = 2 w każdym (limit 2) | — | 0 | — | — | — | — |

Uwagi do tabeli:
- Konnica NIE uciekła naturalnie w przypadkach D i E (5 + 5 ziaren). Rozbicie wymuszone (G: Konnica obrony, I: Konnica ataku) daje uciekającą Konnicę: 3 heksy/turę = limit z danych (3), 0 przekroczeń (G: 17 jednostkotur; I: 17 jednostkotur).
- Przypadek K: uciekinier Wojownik (normal 4, zasięg ucieczki 2) — maks. 2 kroki na rundę w każdym z 5 ziaren.
- „Stoi, brak żywych niebitych wrogów” = plan zwycięzcy z `openDir = brak-zywych-niebitych-wrogow` i `rozbici wrogowie zywi = tak`. Udział takich planów w stojących zwycięzcach: A 61/63, B 37/40, C 38/60, D 4/4, E 6/6, F 23/26, G 8/8, I 3/3, H 16/19, J 41/43.
- NIEWYJAŚNIONE: część stojących zwycięzców ma OTWARTY krok ku najbliższemu niebitemu wrogowi (`openDir = open`) i mimo to stoi (C: 16 przy żyjących rozbitych + 6 bez rozbitych; F: 2; H: 2; J: 2; B: 1; A: 1). Wszystkie z `zatrzask=true`. Przyczyna nie jest sufitem tempa; nie rozstrzygnięta.
- Pozostałe stojące przy `openDir = jednostka` (zajęte pole przez sojusznika): B 2, H 1, J 0 — zablokowanie przez własne jednostki.

## Rozkład kroków zwycięzców i pościg (dla odpowiedzi na pytanie właściciela)

- Zwycięzca, który się rusza, przebywa średnio 3,2 heksa/turę (Wojownik), max 4; Konnica 4,5 (max 7) — zgodnie z planem.
- Uciekinier przebywa 1,9 heksa/turę (Wojownik), zawsze w stronę swojej krawędzi: 13 493 kroki uciekinierów, 0 w bok, 0 do przodu (kierunek ucieczki).
- Pary (uciekinier vs najbliższy niebity zwycięzca w tej samej turze): 12–17% par, uciekinier przebywa więcej niż para. Wg powodów w przypadku A: 119 z 198 to zwycięzca STOJĄCY przy braku żywych niebitych wrogów; 71 to zwycięzca BIJĄCY (kind 'attack' — zwycięzca walczy wręcz z innym wrogiem, nie goni uciekiniera); 8 to ruch krótszy niż pula z powodu braku wroga do gonienia.
- Zwycięzcy stojący bez kontaktu (plany `hold`): 0 z sąsiadem wrogim (kontakt wrecz) we wszystkich przypadkach; w większości (patrz lista udziałów w sekcji przypadków) brak żywego niebitego wroga; `zatrzask = true` we wszystkich planach stania i krótszego ruchu. Sufit tempa nie jest przyczyną; część stania (opisana powyżej jako NIEWYJAŚNIONE) pozostaje nierozstrzygnięta.
- BATTLEREG (boczne kroki, zgłoszenie „biegają na boki”): w danych 7 418 z 15 362 kroków zwycięzców (ok. 48%) zmienia wiersz bez zmiany kolumny (ruch „w bok” względem kierunku natarcia); uciekinierzy: 0 kroków w bok. To jest zjawisko zwycięzców (BATTLEREG), NIE ucieczki: nie jest tym samym zjawiskiem co ucieczka uciekiniera.

## Hipotezy H1–H7 (werdykty po r2)

- H1 (sufit tempa linii/PACE dławi pościg do 1–2 heksów): OBALONA dla zmierzonych przypadków. Wszystkie plany ruchu i stania zwycięzców po zatrzasku miały `zatrzask=true`; wtedy `_paceCapFor` zwraca +∞ (`if (cache.contact || this._meleeLatched) return POSITIVE_INFINITY`, battleScene.ts ~8565–8570), a `_lineAdvanceCap` także (`if (this._meleeLatched) return POSITIVE_INFINITY`, ~8600). Sufit NIE dławi pościgu w tych przypadkach. Zastrzeżenie: sufit przed pierwszym wzwarciem (zatrzask=false) NIE był wydzielony w analizie (brak takich planów w zmierzonych danych).
- H2 (ponowne rozbicie w turze daje drugi zapas ruchu): OBALONA dla ścieżki `skip` i rozbicia wymuszonego przez `_startRout` (F, G, I): maks. kroków uciekiniera w turze = limit. Ścieżka `?inject=midwave` NIE ZMIERZONA.
- H3 (ruch uciekiniera w dodatkowej fazie tury): OBALONA dla kroków przez `_doMove` (max 2 na rundę w przypadkach bez mutacji). Przesunięcia bez `_doMove` NIE ZMIERZONE. Kontrola: w mutacji H (bez limitu) max 4 na rundę — harness widzi nadmiar, więc brak nadmiaru w A–J nie wynika z ślepoty pomiaru.
- H4 (civMovementMultiplier / teren inaczej dla uciekiniera i ścigającego): NIE POTWIERDZONA dla uciekinierów na Równinie i w polach B/C: `normal` = bazowy ruch z danych we wszystkich zmierzonych uciekinierach (Wojownik 4, Konnica 7). Koszt terenu per typ i różnica dla ścigającego NIE ZMIERZONE (las 2%, wzgórza 1–2%, patrz ograniczenia).
- H5 (tryb ręczny: uciekinier ma pełny ruch): OBALONA. Przypadek K (istniejący harness FLEE-MANUAL): maks. 2 kroki na rundę we wszystkich 5 ziarnach (limit 2).
- H6 (minimum 1 heks / zaokrąglenie w dół dla małego ruchu): zaokrąglenie w dół POTWIERDZONE (4→2, 7→3, 3→1). Minimum 1 przy floor = 0 NIE ZMIERZONE (żadna jednostka w danych nie ma wyniku 0).
- H7 (wizualna prędkość większa niż logiczny ruch): NIE ZMIERZONO (harness liczy heksy logiczne z `_doMove`).

## Kontrola reguły 50% niezależna od gry

- Limit wyliczany z danych (units.json × combat-params.json), nie z `_fleeMovePointsFor`.
- Mutacja kontrolna H (w przeglądarce: `_fleeMovePointsFor` = pełny ruch): kontrola danych wykrywa 361 + 199 jednostkotur powyżej limitu (przy 0 w przypadkach bez mutacji). Kontrola działa (wykrywa regres mnożnika w grze, o ile mnożnik w grze zostałby zmieniony na 1,0 w czasie wykonania; NIE ZMIERZONO bezpośrednio mutacją `combat-params.json` w pliku — zmiana pliku gry jest zakazana w tej rundzie).

## Powtarzalność pomiaru (NIEDETERMINIZM — do zgłoszenia)

- Ta sama konfiguracja (przypadek A i J, przebieg b): seed 3 — A: atakujący wygrywa, 20 rund, 924 kroki; J: obrońca, 19 rund, 962 kroki. Seed 4 — A: obrońca, 955; J: atakujący, 948. Seed 1 — A (przebieg b) 1108 kroków, A (przebieg c, ten sam kod harnessu co b) 914 kroków. Zatem wyniki pojedynczych bitew skip NIE są bit-w-bit powtarzalne przy tym samym ziarnie i kodzie.
- Statystyki na poziomie kroków uciekiniera (max 2, średnia 1,9) są stabilne między przebiegami; wyniki pojedynczych bitew (kto wygrał, liczba rund) NIE są stabilne.
- Przyczyna NIE ZMIERZONA (podejrzenie: zależność od czasu rzeczywistego w przeglądarce/animacjach w trybie skip; nie sprawdzono). Do ustalenia przez obsługę determinizmu (kandydat do audytu NONDET).

## Ograniczenia pomiaru (jawnie)

- TEREN: parametr `teren` zmienia tylko ziarno układu pola; w danych udział lasu i wzgórz to 1–2%, a 50% pola to „Rzeka” (kod 3 w enum BTerrain — nieprzejezdna wg komentarza). Trzy przypadki A/B/C NIE są trzema różnymi terenami. Wymóg „≥3 tereny” NIE SPEŁNIONY. Udział 50% rzeki wymaga weryfikacji (czy to rzeka, czy błąd mapowania kodu).
- Tryb ręczny: jeden scenariusz (K), bez poleceń gracza (tylko rozbicie w turze 1). Pełny pomiar ręczny NIE ZMIERZONY.
- Konnica jako uciekinier naturalnie: NIE ZDARZYŁO SIĘ w żadnym przypadku; zmierzona tylko przy wymuszonym rozbiciu (G, I).
- Zwycięzcy stojący w wzwarciu: teraz rejestrowani (plany `hold`), ale zjawisko „stoi przy wrogu w kontakcie” wystąpiło 0 razy w zmierzonych przypadkach.

## DECISION_REQUIRED (RÓŻNICA REGUŁ, nie BŁĄD limitu)

Stan faktyczny do decyzji: gdy w bitwie zostają tylko rozbici wrogowie, zwycięzca nie planuje ruchu za nimi (zatrzask wzwarcia wyłącza sufity tempa, więc przyczyną nie jest tempo). Rozbity wróg ucieka 2 heksy/turę do swojej krawędzi; na końcu bitwy (`_resolveRemainingRouted`, battleScene.ts ~10943–10956) jest „dogoniony” tylko wtedy, gdy mieści się w zasięgu ruchu+zasięgu zwycięzcy (manhattan ≤ MP + zasięg), inaczej „uciekł z pola”.

Pytanie dla właściciela (wariant = skutek dla gracza, bez proponowania):
- A: pościg nie podlega sufitowi tempa — zwycięzca goni rozbitych wrogów pełnym ruchem zamiast stać. Skutek: ścigający dogania uciekających w trakcie bitwy (ok. 3 heksy/turę), mniej ucieczek „z pola”.
- B: uciekinierzy też podlegają sufitowi tempa linii — rozbici uciekają wolniej niż 50% normalnego ruchu w pobliżu wrogów. Skutek: ucieczka trwa dłużej, rozbici rzadziej uciekają z pola, ale ucieczka jest wolniejsza niż dziś.
- C: zostawić jak jest. Skutek: zwycięzca przy samych rozbitych stoi; uciekinier idzie 2 heksy/turę i ucieka z pola, o ile zasięg końcowy go nie dosięga.

Każdy wariant opisuje zmianę zachowania gracza; implementacja i testy NIE są wykonane w tej rundzie (zero zmian gra/src i gra/data).

## Co było wcześniej (r1 → r2)

- r1 (obrona): maksimum uciekiniera poprawione (tylko z `routed=true`), dodano kontrolę z danych i przypadki Łucznika i Konnicy. Zwycięzcy stojący NIE byli rejestrowani — w r2 hook na plany fal AUTO to usuwa.
- Poprzedni werdykt „H1 OBALONA” z r1 został wycofany w obronie r1 i tu potwierdzony dla przypadków z zatrzaskiem.

## TESTY

- `npm ci --ignore-scripts` w gra/: zakończone (71 pakietów). Bez build/dev.
- Pomiar: 55 bitew, 0 timeoutów, 0 pageerrors.
- `node tools/battle-flee-vs-pursuer-analyze.cjs` uruchomiony na surowych danych r2 (wynik w `/tmp/fvp-r2/out/analysis-r2c.txt`, poza repo).
- Bramki repo (testy jednostkowe/E2E gry) NIE uruchamiane: runda pomiarowa, zero zmian gra/src i gra/data.
- NIE ZMIERZONO: powtarzalność bit-w-bit (przyczyna), inne tereny (koszt), tryb ręczny z poleceniami, H7, minimum 1 heks, midwave.

## BLOKADY

- Brak: pomiar wykonany. Decyzja właściciela (DECISION_REQUIRED) blokuje dalszą pracę kodową.
- Niedeterminizm skip (wyniki pojedynczych bitew nie są powtarzalne) — osobny temat diagnostyczny.

## RUNDY

2/5 (runda 2 Operatora, po obronie r1). Zużyte: 1 runda pomiarowa r1 + obrona + ta runda.

## NASTĘPNY KROK

Orkiestrator: (1) przekazać właścicielowi pytanie DECISION_REQUIRED (A/B/C powyżej); (2) zgoda na poszerzenie allowlisty jest już spełniona (pliki `gra/tools/battle-flee-vs-pursuer-*.{cjs,ts,html}`); (3) osobny temat diagnostyczny: niedeterminizm harnessu/bitwy skip; (4) osobny temat pomiarowy: teren (weryfikacja 50% „Rzeki” i prawdziwe ziarna terenu) oraz Konnica-uciekinier naturalnie; (5) po decyzji — r3 jako implementacja wybranego wariantu (osobna runda kodowa, allowlista gra/src/battle).

UWAGI-DLA-ORKIESTRATORA:
- Kolizja z BATTLEREG (boczne kroki): dane potwierdzają, że boczne kroki są po stronie zwycięzców (48% ich kroków), nie uciekinierów (0%).
- Pliki surowe JSON (`/tmp/fvp-r2/out/raw-r2c-skip.json`, `summary-r2c.json`) nie są w repo; po integracji usunąć `/tmp/fvp-r2`.
- Nie zmieniano `WERSJE.md`, `gra-robocza/`, `rust-port/`. Nie wykonano deployu ani push na main.

DEPLOY/PUSH: NIE WYKONANO
