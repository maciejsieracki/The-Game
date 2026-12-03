STATUS: PASS-WITH-NOTES (diagnostyka wykonana w Chromium; wynik: NIE_ODTWORZONO zacięcia w „awaitingFirstPlayerCity”; w obu realnych biegach utrata jedynego miasta gracza kończy grę przegraną i pokazuje ekran KLĘSKA. Nie potwierdzono BŁĘDU GRY na tej ścieżce.)
DOMAIN: GAME (diagnostyka; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-PLAYER-LAST-CITY-LOST-STUCK-Q1
GOAL: ustalić, czy po utracie jedynego miasta gracza gra zawsze kończy się porażką (checkDefeat / ekran porażki), czy zatrzymuje się w awaitingFirstPlayerCity; oraz kto i jak zabiera miasto gracza.
ZMIANY/COMMIT: nowy `gra/tools/last-city-lost-diag-natural.cjs` (allowlista `gra/tools/last-city-lost-diag-*.cjs`) oraz `runs/R-WEB-PLAYER-LAST-CITY-LOST-STUCK-Q1/` (ten raport + `dane/` z 2 pliki JSONL, 2 zrzuty, SHA256SUMS). Baza: 4aadd3f019be81610f315391e6a8477006969167 (origin/main, FALA 953). `git diff --name-only 4aadd3f01 -- gra/src gra/data` = pusto.

## 1. Wynik w jednym zdaniu

Na bazie 4aadd3f, seed 4242, ustawienia maksymalne, w dwóch biegach (bez fortu i z wymuszonym fortem) barbarzyńcy (owner -1) zabierają jedyne miasto gracza w t20→t21 i gra od razu przechodzi w `isGameOver: true` z ekranem KLĘSKA; `awaitingFirstCity` jest wtedy `false`. Stan „awaitingFirstPlayerCity” przy 0 miastach i bez końca gry NIE wystąpił — nie odtworzono go tą ścieżką.

## 2. Mechanizm (kod, bez zmian)

- Reguła przegranej: `gra/src/game/victory.ts:214` `checkDefeat` = `kiedysMial && isEliminated(gracz)`; `kiedysMial` = `playerEverOwnedCityByOwner.has(HUMAN_OWNER_PRIMARY)`.
- Bramka tury: `gra/src/game/first-player-city.ts:19` `isAwaitingFirstPlayerCity = !playerEverOwnedCity && brak miasta właściciela 0`. Stan „awaiting” przy utracie jedynego miasta jest więc możliwy TYLKO gdy zbiór `playerEverOwnedCityByOwner` nie zawiera właściciela 0. Zbiór jest dodawany przy zakładaniu miasta (`gra/src/main.ts:17996`), przy przejęciu przez siege (`main.ts:19404`) i przy bitwie (`main.ts:41818`).
- Kandydat do zbadania (NIE zweryfikowany w biegu): ścieżki czyszczenia zbioru `main.ts:51508, 51838, 52092, 52333, 52881` oraz odtwarzania przy wczytaniu `main.ts:52876-52900` (heurystyka „ma miasto teraz” + pole `meta.playerEverOwnedCityByOwner`). Gdyby zapis/wczytanie zgubiło wpis właściciela 0 po utracie miasta, gra wpadałaby w `awaiting` bez porażki. Ten wariant NIE był testowany (brak wczytania w biegu).
- Ekran porażki po zdobyciu miasta poza końcem tury: `main.ts:39319` `sprawdzPrzegranaPoUtracieMiasta` (ta sama reguła).
- Zmiany w `victory.ts`, `first-player-city.ts`, `loss-counters.ts` między bazą FORTPERF (108246343) a 4aadd3f: brak (`git log 108246343..4aadd3f` pusty dla tych plików i dla zbioru właścicieli).

## 3. Próby (tura po turze, dane w `dane/`)

Skrypt: `gra/tools/last-city-lost-diag-natural.cjs <katalog_poza_repo> [tury]`, wariant z wymuszonym fortem: zmienna `FORCE_FORT=1`. Build: bundle Vite do katalogu poza repo (przez skrypt pomocniczy `test-hook-setcitylimit-live-bundle.cjs`). Chromium headless, jedna przeglądarka naraz, bez wznowień.

| Próba | Ustawienia | Start | Utrata miasta | Wynik | Plik |
|---|---|---|---|---|---|
| N1 natural | seed 4242, Trudny, bez fortu | t1: 1 miasto gracza | t19→t20: miasto owner -1 (barbarzyńcy), `playerCities` 1→0 | `isGameOver: true` przy t20, `awaitingFirstCity: false`, ekran KLĘSKA | `dane/natural-nofort.jsonl`, `dane/natural-gameover-t20.png` |
| N2 forced fort | jak N1 + `forceFortLive(0)` po założeniu miasta | t1: 1 miasto | t20→t21: miasto owner -1, `playerCities` 1→0 | `isGameOver: true` przy t21, `awaitingFirstCity: false` | `dane/forcedfort.jsonl`, `dane/forcedfort-gameover-t21.png` (NIE OBEJRZANE) |

Tura po turze (N1): t1–t19 `playerCities` = 1, owners `{0:1}`, `awaitingFirstCity: false`, brak `isGameOver`. Bloki endTurn to tylko `endTurnInProgress` oraz `prognoza skarbca/spichlerza < 0 (NNS)` (obsługiwane przez bramkę harnessu, patrz niżej). Zero pageerror w obu biegach.

Obejrzany zrzut N1 (`dane/natural-gameover-t20.png`): ekran „KLĘSKA — Twoje imperium upadło”, przyciski „Wczytaj grę”, „Wróć na mapę”, „Rozpocznij od nowa”, statystyka „1 utracone miasto / 2 utracone jednostki”. Nad ekranem widać wciąż modal „Tworzenie świata 6/10 · Rzeki — główne · Upłynęło 0:17” (pasek postępu). Ten modal jest zapewne pozostałością harnessu (start gry), ale NIE zweryfikowałem tego; to kandydat do sprawdzenia, nie wniosek.

## 4. Rozstrzygnięcie

- KRYTERIUM: ODTWORZONO JAKO „porażka działa” na ścieżce naturalnej (barbarzyńcy zdobywają jedyne miasto → KLĘSKA + isGameOver) w 2/2 biegach. Zacięcia `awaitingFirstPlayerCity` przy 0 miastach NIE_ODTWORZONO.
- Werdykt: NIE ma dowodu BŁĘDU GRY na tej ścieżce. Stan z FORTPERF (`awaiting` + 0 miast, brak końca gry, bloki „endturn-timeout”) pozostaje NIE_ODTWORZONY. Najbardziej prawdopodobne źródła do sprawdzenia: (a) różnica bazy (FORTPERF = 108246343, ta runda = 4aadd3f; w pliku FORTPERF nie widać ekranu porażki, bo przed FALĄ 953 ekran nie miał wyjścia „Wróć na mapę”, ale to nie tłumaczy braku gameOver); (b) wczytanie zapisu (round-trip) lub ścieżka czyszczenia zbioru właścicieli (`main.ts:51508-52900`) — nieprzetestowane; (c) wyścig w harnessie w bramce NNS, bo FORTPERF wymuszała bramkę co turę (`prepareEndTurnGate`).
- Przyczyna utraty miasta gracza w t19–t21: barbarzyńcy (owner -1), poziom barbarzyńców trudny; zdobycie miasta bez bitwy gracza w tym biegu (`battles: 0` w każdej turze). Czy to zgodne z zamierzoną trudnością: NIE OCENIANO (decyzja balansowa, poza zakresem diagnostyki).
- ARTEFAKT HARNESSU vs ZAMIERZONE: w tym biegu ścieżka nie używa haków porażki (`__defeatTestDebug` tylko do odczytu, `?civTest=1` + `startNewGame` = realny doStartGame; `foundFirstCity` = realne zakładanie miasta). Gracz nie jest autopilotem w sensie haka; tury kończą się przez `__civTest.endTurn` (realny końcowy check tury). Helpery `closeCivWelcome`, `prepareEndTurnGate` (podnoszą skarbiec/spichlerz do progów bramki NNS), `rejectAwaitingAiOffers`, `acceptForcedPeace` są harnessowe — wpływ na utratę miasta NIE zbadany.

## 5. Odstępstwa od dispatchu (jawnie)

- Ustawienia maksymalne: difficulty Trudny, kosztJednostek wysoki (x4), dyplomacja trudna, kultura/religia trudny, barbarzyńcy trudny (ustawione w `advanced`). `civTypesCount` ustawione na 4 (jak w VLIVE3), NIE 14 — dispatch wymagał 14; NIE ZMIERZONO przy 14. Nie odczytano wartości z `getSettings` w tym skrypcie.
- Punkt (b) dispatchu („formularz nowej gry, bez haków, gracz traci miasto przez zdobycie, bez hooków”): wykonano przez `startNewGame` (realny doStartGame z `?civTest=1`), NIE przez formularz UI. Haki startu i founding pozostały (jak w VLIVE3).
- Nie wykonano pomiaru ON vs OFF ani 3 powtórzeń; dwa biegi to zakres diagnostyki, nie statystyka.
- Nie odtwarzano zapisu/wczytania (round-trip) w tym biegu.

## 6. Procesy i sprzątanie

- Chromium: każdy bieg zamknięty przez `browser.close()` w `finally`; brak obcych procesów zabijanych.
- Bundle w `/tmp/claude-0/op-r1/` (poza repo), do usunięcia po integracji. `gra/node_modules` zainstalowany przez `npm ci --ignore-scripts` w worktree (nie w repo, nie commitowany).
- Komendy: `npm run build` / `npm run dev` NIE uruchamiane; `git add -A` NIE użyte.

## UWAGI-DLA-ORKIESTRATORA

1. Kandydat do osobnego tematu (NIE naprawiać bez potwierdzenia): zweryfikować round-trip zapisu/wczytania po utracie miasta przez gracza (`main.ts:52876-52900` oraz czyszczenie zbioru w `main.ts:51508, 51838, 52092, 52333`). Test: start, utrata jedynego miasta przez barbarzyńców, zapis, wczytanie, `awaitingFirstCity` i `isGameOver`. To jedyna znana ścieżka, która może dać stan „awaiting” bez porażki.
2. Kandydat: zrzut N1 pokazuje modal „Tworzenie świata” nad ekranem KLĘSKA — sprawdzić, czy to pozostałość harnessu, czy realny błąd UI przy porażce.
3. FORTPERF (R-WEB-MEASURE-FORTRING-PERF-Q2) nie jest tu powtórzony w pełni; wyniki tej rundy NIE rozstrzygają jego zacięć (różna baza i brak round-tripu).
4. Zakres tego tematu: decyzja, czy zacięcie z FORTPERF było artefaktem bramki NNS, czy błędem, wymaga biegu FORTPERF na bazie 4aadd3f z zapisem danych tura po turze.

NASTĘPNY KROK: Evaluator: sprawdzić, czy `dane/*.jsonl` potwierdzają tabelę z sekcji 3 (`playerCities`, `isGameOver`, tura utraty) oraz obejrzeć `dane/forcedfort-gameover-t21.png`. Orkiestrator: decyzja o tytule UWAGI-1 (round-trip) jako osobnym temacie.
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 1/5
