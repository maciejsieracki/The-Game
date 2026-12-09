STATUS: PASS-WITH-NOTES
DOMAIN: GAME/TESTY (diagnoza testów kreatora; zmiany wyłącznie w gra/tools)
TEMAT: R-WEB-TESTDEBT-WIZARD-4-RED-TESTS-DIAG-Q1
GOAL: dla każdego z 4 czerwonych testów kreatora nowej gry ustalić W (wada testu) / G (kandydat błędu gry) / E (środowisko); naprawić W minimalnie, bez zmian w gra/src.
BAZA: 19084dc2bd27850eaa9ff0e5312c98910f141292 (origin/main), worktree wf_2fba34c3-b82-1, detach.

## Wyniki (przed -> po), liczby z surowego wyjścia uruchomień

| Test | Przed | Po | Werdykt | Dowód |
|---|---|---|---|---|
| newgame-adv-tooltip-test | 29 pass / 1 fail (3x pageerror "Unexpected token '<'") | 30 pass / 0 fail | W (harness) | index.html zwracany pod każdą ścieżką, w tym audio-pack-N.js |
| newgame-bottom-navigation-test | 265 pass / 5 fail (zero console.error; 5 viewportów; 3x 404) | 270 pass / 0 fail | W (harness) | serwer testu zwracał 404 dla audio-pack-N.js |
| newgame-menu-reorder-layout-test | FAIL: advanced window has 14 rows (19 !== 14) | PASS (6 konfiguracji viewport/zoom) | W (stała nieaktualna) | 19 wierszy .adv-row w DOM |
| newgame-sett-grid-layout-test | 6 pass / 8 fail | 64 pass / 10 fail | W (część) + G-kandydat (część) | patrz niżej |

### Przyczyny W
1. adv-tooltip i bottom-navigation: build od 41d2b9f74 (R-WEB-BUILD-SPLIT-AUDIO-SIDECAR-Q1) wydziela audio do trzech klasycznych skryptów `<script src="audio-pack-1..3.js">` obok index.html (potwierdzone: grep w dist/index.html). Serwery HTTP obu testów oddawały index.html pod każdą ścieżką (adv-tooltip: SyntaxError) albo 404 (bottom-navigation) i nie znały plików-sąsiadów. Gra działa poprawnie (audio-sidecar-test sprawdza to osobno). Poprawka testowa: serwer oddaje audio-pack-N.js z katalogu buildu. Asercja "zero console.error/pageerror" NIE osłabiona.
2. menu-reorder: stała 14 wierszy zaawansowanych jest nieaktualna. Obecna lista daje 19 unikalnych etykiet (advancedSettingRows plus wiersze dodane przez późniejsze tematy, m.in. "Szczegółowość świata" z bb99f9d88 i "Wymagaj rozpatrzenia ofert handlowych" z 1aa97f560). Poprawka: 14 -> 19 (liczba i komunikat).
3. sett-grid: (a) liczba kart w siatce to 14, nie 13. Dodatkowe wiersze "Administratorzy" (ed0675270, 6721d9bac) i "Odkrywanie mapy klawiszem F (tryb testowy)" (2f62d0c35) są w SETT_MAIN_GRID_KEYS. Poprawka: 13 -> 14 w asercjach liczby i geometrii. (b) asercja "wszystkie klasy === 'srow'" nie uwzględnia markera stanu `np-changed` (6721d9bac), który dodaje się do zmienionych wierszy. Poprawka: sprawdzenie `split(' ').includes('srow')`.

### Kandydat błędu gry (G), NIE poprawiony (gra/src poza zakresem tematu)
- G-1 (wizualny): dwa ostatnie wiersze siatki kroku 4 ("Administratorzy", "Odkrywanie mapy klawiszem F") mają kartę wysoką na 101 px zamiast 90 px, a kontrolki (strzałki i wartość) są 11 px niżej niż w pozostałych 12 kartach. Pomiar przy ustawieniach domyślnych (1920x1080), [etykieta, offset kontrolek, wysokość karty, offset wartości]: 12 kart = [49, 90, 54.5]; "Administratorzy" = [49, 101, 60]; "Odkrywanie..." = [60, 101, 65.5]. Skutek dla gracza: dwie kontrolki w dolnym wierszu nie są wyrównane w pionie z resztą siatki. Do decyzji orkiestratora (poprawka layoutu w gra/src albo zaakceptowanie różnicy).
- G-2 (do potwierdzenia, nie ustalono jako błąd): w stanach ze zmienionym ustawieniem (Super Huge, 5 AI) odstęp "siatka -> Twój start" wynosi 36,98 px zamiast 16 px. Różnica 21 px jest prawdopodobnie napisem pod siatką pojawiającym się przy odchyleniu od domyślnych (zamierzone wg 6721d9bac). Źródła w DOM nie ustalono; asercja (c) pozostawiona bez zmian.
- Efekt: sett-grid zostaje CZERWONY (10 asercji: offset kontrolek i wartości w 4 miejscach oraz rytm w 3 miejscach). Świadomie, bo wynik wynika z G-1/G-2, a nie z wady testu.

### Uwagi dla orkiestratora (poza zakresem)
- Tryb testowy klawisza F ("Odkrywanie mapy klawiszem F (tryb testowy)") jest widoczny w głównej siatce kroku 4 dla gracza; do potwierdzenia, czy zamierzone.
- `npx tsc --noEmit` w gra/: 1 błąd, poza allowlistą, nieruszany: src/ui/eventViewport.ts(38,24) TS2488 (NodeListOf bez Symbol.iterator). Błąd występuje na bazie 19084dc2b (gra/src nie zmieniano).
- Nie uruchomiono pełnego przebiegu wszystkich gra/tools/*wizard*/*sett*/*adv* ani "5 bramek referencyjnych" (lista bramek nie była w dispatchu): NIE_ZMIERZONO.
- Testy zapisują screenshoty do dyspozycje/autobot/runs/R-WEB-NEWGAME-MENU-REORDER-Q1/evidence; przywrócono je do stanu z git (nie są częścią zmiany).

## ZMIANY/COMMIT
Allowlista (wykonane): gra/tools/newgame-adv-tooltip-test.cjs, gra/tools/newgame-bottom-navigation-test.cjs, gra/tools/newgame-menu-reorder-layout-test.cjs, gra/tools/newgame-sett-grid-layout-test.cjs, dyspozycje/autobot/runs/R-WEB-TESTDEBT-WIZARD-4-RED-TESTS-DIAG-Q1/10-operator-claude.md. gra/src: BEZ ZMIAN.

## TESTY
- Surowe wyniki: patrz tabela (przed/po). Logi po zmianie w scratchpad: after-adv-tooltip.log, after-bottom-navigation.log, after-menu-reorder-layout.log, after2-sett.log.
- tsc: 1 błąd pre-existing (patrz wyżej).

## BLOKADY
- sett-grid czerwony (G-1, G-2): wymaga decyzji orkiestratora, nie jest wadą testu.
- Brak pełnego sweepu *wizard*/*sett*/*adv* oraz listy "5 bramek referencyjnych" (NIE_ZMIERZONO).

## RUNDY
1/5. Ostatni werdykt: PASS-WITH-NOTES (Operator). Decyzja wymagana: G-1 (layout dwóch kart), orkiestrator/właściciel.

## NASTĘPNY KROK
Evaluator: sprawdzić diagnozę W/G i minimalność poprawek testowych. Orkiestrator: decyzja G-1 i G-2; ewentualnie osobny temat R-WEB-NEWGAME-ROW-ALIGN (poza tym tematem).

## DEPLOY/PUSH: NIE WYKONANO
