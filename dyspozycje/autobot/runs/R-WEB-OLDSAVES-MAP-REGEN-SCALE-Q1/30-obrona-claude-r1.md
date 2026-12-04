# R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1 — raport Operatora, obrona (runda 2/5)

STATUS: PASS-WITH-NOTES (eksperyment (b) wykonany na żywo; zarzuty 1–4 odpowiedziane, zarzut 4 odrzucony z dowodem)
DOMAIN: GAME (pomiar; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1
GOAL: ustalić, które zapisy gracza odtwarzają mapę z ziarna po poprawce generatora (SEED1ND r3) i jaki jest skutek dla gracza; pytanie Q59 pozostaje decyzją właściciela.
KANDYDAT (wejście obrony): a00e6ef3020154ea973a9d3228d610c19f9ab209 (baza 86932f8fd7e1c6b3a2aff5e194562f3fb84f0d66, origin/main dc4149b70)
BAZA EKSPERYMENTU: origin/main dc4149b70 (zapis źródłowy) oraz kandydat a00e6ef30 (wczytanie). Gra w gra/src identyczna między 86932f8 a a00e6ef (diff zawiera tylko raport Operatora).

## Odpowiedzi na zarzuty Evaluatora

### Zarzut 1 — brak eksperymentu live i tabeli (kryterium b): PRZYJMUJĘ, wykonano
Dodane narzędzia (allowlista gra/tools/oldsaves-map-*.cjs):
- `gra/tools/oldsaves-map-live.cjs` — Chromium headless (Playwright, `?civTest=1&civSeed=4242`), fazy `save` / `load` / `pause`.
- `gra/tools/oldsaves-map-compare.cjs` — porównanie `mapSnapshot` zapisu źródłowego z mapą żywą po wczytaniu (odczyt przez ponowny zapis tym samym serializerem `serializeMapForSave`).

Przebiegi (bundle zbudowane `vite build --outDir` poza repo: `/tmp/claude-0-oldsaves/base-dist` z dc4149b70, `/tmp/claude-0-oldsaves/cand` z a00e6ef30):
1. Zapis źródłowy na BAZIE: seed 4242, stolica założona, quickSave → `base-save.json` (zapis v3, `hasMapSnapshot: true`, 42 miasta, 56 jednostek).
2. Eksperyment: zapis bazy z USUNIĘTYM `mapSnapshot`, wczytany z MENU (świeża strona, `loadSlot` = `loadGameFromSlot(slot,false)`) na KANDYDACIE.
3. Kontrola: zapis bazy Z `mapSnapshot`, wczytany na KANDYDACIE.
4. Referencja: zapis KANDYDATA z mapSnapshot → usunięcie pola → wczytanie na KANDYDACIE (sprawdza, czy sam kandydat jest deterministyczny dla tego ziarna).
5. Pauza: zapis bazy bez `mapSnapshot` wczytany Z PAUZY w trwającej grze na KANDYDACIE, przez produkcyjną `loadGameFromSlot(slot,true)` (hak civTest `__detHarness.loadJsonAsPauseLoad`).

Tabela (20160 heksów na mapie 168×120; porównanie zawsze z `mapSnapshot` zapisu źródłowego lub referencyjnego; surowe dane: `evidence/cmp-*.json`):

| Przebieg | heksy różne | teren | nakladka (las/łąka…) | wioska | rzeka (rzekaObecna) | krawędzie rzek | sieć rzek (heksy base/wczyt.) | miasta na wodzie po wczytaniu | miasta zmienione teren | jednostki na wodzie | miasta/jednostki po wczytaniu |
|---|---|---|---|---|---|---|---|---|---|---|---|
| EKSPERYMENT: base bez mapSnapshot, menu, kandydat | 6343 (31,46%) | 24 | 925 | 174 | 3697 | 6235 | 2911 / 3225 (wspólne 1167; tylko base 1744; tylko wczyt. 2058) | 0 (0 też w mapie bazy) | 0 | 0 | 42 / 56 |
| KONTROLA: base Z mapSnapshot, menu, kandydat | 0 | 0 | 0 | 0 | 0 | 0 | 2911 / 2911 | 0 | 0 | 0 | 42 / 56 |
| REFERENCJA: kandydat bez mapSnapshot vs zapis kandydata | 0 | 0 | 0 | 0 | 0 | 0 | 3225 / 3225 | 0 | 0 | 0 | 42 / 56 |
| PAUZA: base bez mapSnapshot, z pauzy, kandydat (vs zapis kandydata) | 19 | 0 | 19 | 0 | 0 | 0 | 3225 / 3225 | 0 | 0 | 0 | 42 / 56 |

Wynik decyzji wczytania (produkcyjne funkcje, zwrócone przez hak): z menu — przebudowa mapy z generatora (eksperyment); z pauzy — `rebuildByMode=false`, `mapDiffers=false` (mapa żywa zostaje, generator nie jest wołany).

Komunikaty i błędy: w każdym przebiegu brak pageerror; jedyne błędy konsoli to 2× HTTP 404 (identyczne w KONTROLI i EKSPERYMENCIE, zasób nie związany z mapą — NIE ZBADANO którego zasobu). Skanowanie DOM po wczytaniu (regex `mapa|niezgod|zapis|wczyt|błąd|generator|ziarn`) nie znalazło żadnego widocznego komunikatu o niezgodności mapy, ani w eksperymencie, ani w kontroli. Zrzuty: `evidence/exp.png` (eksperyment), `evidence/ctrl.png` (kontrola).

Wniosek z tabeli: wczytanie zapisu bez mapSnapshot z MENU NIE zrywa zapisu (42 miasta i 56 jednostek jak w zapisie, tura 1), NIE stawia miast na wodzie i NIE zmienia terenu pod miastami/jednostkami, ALE podmienia sieć rzek i część lasów/wiosek na mapie na nową (ok. 31% heksów). Kontrola (z mapSnapshot) daje zero różnic, więc różnice pochodzą z poprawki generatora, a nie z samego mechanizmu zapisu.

### Zarzut 2 — wniosek skali oparty na lekturze kodu: PRZYJMUJĘ, zmierzone
Skutek dla gracza w narażonej ścieżce (zmierzony na jednym ziarnie, 4242, zapis w turze 1): cicha zmiana sieci rzek (ok. 6200 krawędzi rzek i ok. 3700 heksów z flagą rzeki), zmiana nakładek (925 heksów; w próbce pauzy głównie las), wiosek (174). Brak miast w morzu, brak zmiany terenu pod miastami (0 z 42) i jednostkami (0 z 56). Zmierzone dla jednego ziarna i jednego zapisu w turze 1; NIE ZMIERZONO dla innych ziaren i tur.

Skala populacji zapisów (wniosek w słowach gry): w grze zapis produkowany jest tylko przez `buildSaveGameSnapshot` (`mapSnapshot: serializeMapForSave(map)` bezwarunkowo, main.ts ok. l.43267), więc każdy zapis wytworzony przez grę od formatu 3 niesie mapę. Zapisy formatu 1 i 2 są odrzucane przy wczytaniu (`IncompatibleSaveFormatError`, save.ts ok. l.712–722, potwierdzone w raporcie Operatora r1 i Evaluatora). Narażone są więc WYŁĄCZNIE zapisy v3, których `mapSnapshot` jest uszkodzony lub nieobecny (ręczna edycja pliku, uszkodzenie) — liczba takich zapisów generowanych przez grę: 0; liczba u graczy: NIE ZMIERZONO (brak telemetrii).

Warianty dla właściciela (bez wyboru przez Operatora; decyzja należy do Q59):
- A: bez zmian — zapis bez poprawnej mapy zostaje odtworzony z NOWEGO generatora po cichu (stan jak w eksperymencie).
- B: ostrzeżenie przy wczytaniu zapisu z uszkodzonym/brakującym mapSnapshot („mapa zostanie odtworzona od nowa; rzeki i lasy mogą się różnić”); wymaga nowego tekstu UI i testu ścieżki z menu.
- C: odrzucenie takiego zapisu komunikatem, jak zapisów starego formatu; wymaga decyzji, czy gracz traci taką grę.
Migracja (np. odtworzenie mapy starym generatorem) nie jest potrzebna dla zapisów generowanych przez grę, bo ich nie ma.

### Zarzut 3 — ścieżka wczytania z pauzy bez testu: PRZYJMUJĘ, wykonano
Przebieg PAUZA (tabela): hak `__detHarness.loadJsonAsPauseLoad` woła produkcyjną `loadGameFromSlot(slot,true)`; zwrócone decyzje `rebuildByMode=false`, `mapDiffers=false` (potwierdzają analizę: dla niepoprawnego snapshotu `liveMapDiffersFromSave` zwraca false, generator nie jest wołany). Wynik: 42 miasta, 56 jednostek, 0 błędów, brak zmiany terenu i rzek względem mapy żywej kandydata. Jedyna różnica: 19 heksów „las” → „brak” (nakladka), których przyczyny NIE ZBADANO (prawdopodobnie stan żywej sesji sprzed wczytania, inny niż w przebiegu referencyjnym — pomiar nie izolował tej różnicy; nie wpływa na rzeki ani miasta).

### Zarzut 4 — brak wykluczenia zapisów v3 z innym fmt snapshotu: ODRZUCAM z dowodem
- `git log --oneline -S"fmt: 1" -- gra/src/map/mapSnapshot.ts` → PUSTO. Nigdy w historii nie było `fmt: 1` w tym pliku.
- `git log --oneline -S"fmt: 2" -- gra/src/map/mapSnapshot.ts` → 3759ed1dc (runda 2, 2026-08-10), ta sama wersja zapisu wprowadzona już z mapSnapshot.
- `serializeMapForSave` zwraca na stałe `fmt: 2` (mapSnapshot.ts ok. l.278); jedyny pisarz to ten serializer. Zapis wygenerowany przez grę nie może mieć fmt innego niż 2.
- `isValidMapSnapshot` (l.368: `s.fmt !== 2` → false) odrzuca każdy inny fmt jako niepoprawny — trafia wtedy w ścieżkę z generatorem, tak jak w eksperymencie. Jedyny sposób powstania takiego zapisu to ręczna edycja pliku, czyli zakres wariantu A–C wyżej.

## ZMIANY/COMMIT
- Nowe pliki (allowlista): `gra/tools/oldsaves-map-live.cjs`, `gra/tools/oldsaves-map-compare.cjs`.
- Dowody: `dyspozycje/autobot/runs/R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1/evidence/` — zapisy źródłowe i wczytane jako `*.json.gz` (base-save, cand-save, exp/ctrl/cand/pause resave), wyniki `exp-stripped.json`, `ctrl-withsnap.json`, `cand-stripped.json`, `pause-stripped.json`, tabele `cmp-*.json`, zrzuty `exp.png`, `ctrl.png`.
- Zero zmian w gra/src i gra/data. Bundle eksperymentu zbudowane poza repo (`/tmp/claude-0-oldsaves/`, do usunięcia po commicie).

## TESTY
- Bundle: `vite build` (bez `npm run build`), baza dc4149b70: EXIT 0 (21,95 s); kandydat a00e6ef30: EXIT 0 (21,01 s).
- Eksperymenty live: save (base) OK, load(kontrola) OK, load(eksperyment) OK, load(referencja kandydata) OK, pause OK — `pageErrors` 0 we wszystkich, `resaveOk` true we wszystkich.
- Porównania: patrz tabela; liczby z surowego wyjścia `oldsaves-map-compare.cjs`.
- NIE ZMIERZONO: inne ziarna, inne tury, dłuższe gry, wczytanie z innych slotów/IDB FSA autosave; gęstość rzek: w gra/src nie znaleziono suwaka gęstości rzek (grep `riverDensity|gestoscRzek|rzekiGestosc`: pusto), więc „maksimum” = domyślne parametry `startGame({seed})`. Ustawienia maksymalne tam, gdzie gra je udostępnia, nie zostały zmienione, bo nie ma innego pokrętła w tej ścieżce.
- Bramki tsc/map-gen-regression: nie uruchamiane (zero zmian kodu gry; kandydat = baza w gra/src poza SEED1ND).

## BLOKADY
- Brak. Commit podpisany zwykłą konfiguracją (bez `--no-gpg-sign`); jeśli podpis nie działa, raport kończy się INFRA.

## RUNDY
2/5. Poprzedni werdykt Evaluatora r1: FAIL (zarzut b). Ten raport: odpowiedź na 4 zarzuty.

## NASTĘPNY KROK
Evaluator r2 (Sonnet) sprawdza: tabelę i evidence; decyzja właściciela Q59 (wariant A/B/C dla zapisów z uszkodzonym lub brakującym mapSnapshot) — nie blokuje zamknięcia pomiaru. Opcjonalnie NIE ZMIERZONO: 2. ziarno i tura > 1 przed decyzją o FALI.

## UWAGI-DLA-ORKIESTRATORA
- Kandydat w worktree wymaga `gra/node_modules` (npm ci --ignore-scripts, zainstalowane w worktree, ignorowane przez git).
- Wynik pomiaru zmienia wniosek z raportu r1 w jednym punkcie: nie „miasto w morzu”, tylko cicha zmiana rzek i lasów (31% heksów) przy zachowaniu miast i terenu pod nimi.
- Zarzut 4 (fmt) — odrzucony: v3 ma zawsze fmt 2, fmt 1 nigdy nie istniało w historii.
- Znaleziska poza zakresem: 2× HTTP 404 w konsoli przy każdym wczytaniu (identyczne w kontroli) — nie zbadane, do zgłoszenia, jeśli orkiestrator uzna za istotne.

DEPLOY/PUSH: NIE WYKONANO
