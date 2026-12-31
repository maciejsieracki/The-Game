STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: Uzupełnić spis paneli (K1b) o imperium i naukę z plik:linia, tak aby dla czterech paneli (miasto, imperium, dyplomacja pełna, nauka) był dowód montażu lub braku montażu. Bez zmian kodu gry. Pozycje 2 i 3 z rundy 4 pozostają otwarte (zgodnie z ustaleniami FC), pozycja 1 z rundy 4 (nazwy silnika) to decyzja właściciela.

ZMIANY/COMMIT:
- Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-panel-miasta, gałąź claude-wip/d5-panel-miasta. Worktree nie usunięty.
- Źródło dispatchu: `git show origin/rust-port-wip/civ3-claude-20261220:dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/00-dispatch.md` NIE istnieje (fetch wykonany, ścieżka brak w FETCH_HEAD). Użyto pliku `00-dispatch.md` z lokalnej gałęzi `claude-wip/d5-panel-miasta` (zawiera dopisek rundy 2, z którym zgodny jest zakres tej rundy).
- Zmiana w tej rundzie: tylko ten raport (`26-operator-r5.md`). Spis poniżej jest weryfikacją z kodu, nie zmianą kodu.
- Nie zmieniano: `locales/*`, `src-tauri/frontend-v2/src/*`, `tools/*`, `gra/`, `WERSJE.md`. Nie dodawano `15-evaluator-r2.md`, `16-obrona-r2.md`, `23-evaluator-r4.md` (nieśledzone, nie z tej rundy).
- Commit: `git add` konkretnego pliku raportu, bez `git add -A`. SHA w polu `commit` wyniku.
- Brak push, merge, PR, deployu, zmian w gra/. Nie uruchamiano natywnej aplikacji Tauri, `npm run build`/`dev`, cargo (CARGO_TARGET_DIR nie był użyty, nic do usunięcia).

SPIS PANELI ZAMONTOWANYCH / NIEZAMONTOWANYCH (K1b, stan kodu na HEAD gałęzi, weryfikacja grepem po `src-tauri/frontend-v2/src` bez plików testowych):

1. Panel miasta gracza — ZAMONTOWANY
   - `src/main.ts:34` import `createCityPanelHost` z `./controller/cityPanelHost.ts`
   - `src/main.ts:365` `const cityPanelHost = createCityPanelHost({...})`
   - `src/main.ts:325` otwarcie z listy miast (`cityPanelHost.open(cityId)`), `:389` `openCityPanel`, `:438`/`:665` `refresh`, `:486` `redraw`
   - Ładowanie leniwe: `src/controller/cityPanelHost.ts:61` (`import('./cityPanelMount')`), sekcje: `src/controller/cityPanelSections.ts`.

2. Panel imperium — NIEZAMONTOWANY
   - Moduł główny: `src/ui/empireDetailPanel.ts:4396` `export function mountEmpireDetailPanel(snapFn)` — brak wywołania w `src` (poza definicją i testami).
   - Warstwa nakładek: `src/ui/empireOverlayHud.ts:81` `showCultureOverlay`, `:109` `showReligionOverlay`, `:132` `hideEmpireOverlay` — wywoływane tylko z `src/ui/hud.ts` (`:1668`, `:1693`, `:1698`, import `:110-112`).
   - `src/ui/hud.ts:2105` `showHud` i `:2156` `updateHud` — brak wywołań w `src` poza `hud.ts`. `src/main.ts` nie importuje `hud.ts`.
   - Jedyny import `hud.ts` poza nim: `src/controller/k09aWiring.ts:25` (`setMapHudChromeSuppressed`), ładowany przez `cityPanelWiring` (nie montuje panelu imperium).
   - Barrel `src/ui/portLevel1a.ts:25` (`export * as empireOverlayHud`) i `src/ui/portHudEmpire.ts:13` — bez importerów.

3. Dyplomacja (pełny panel) — NIEZAMONTOWANY
   - `src/ui/diplomacyPanel.ts:336` `showDiplomacyPanel`, `:507` `showDiploPairSummary` — brak wywołań w `src`.
   - Moduły powiązane: `src/ui/diplomacyNegotiationModal.ts`, `src/ui/diplomacyTradeBasket.ts`, `src/ui/diplomacyAudience.ts` — importowane tylko między sobą; barrel `src/ui/portLevel2.ts:20` (`export * as diplomacyPanel`) i `src/ui/portCycles.ts:12` (`export * as diplomacyNegotiationModal`) — bez importerów.
   - Z `diplomacyPanel.ts` korzysta tylko `tierLabel` (`:135`) w `src/ui/diploListHud.ts:6` i `src/controller/diploList.ts:18` (funkcja pomocnicza, nie montaż panelu).
   - Montowana jest LISTA dyplomacji (inny komponent): `src/main.ts:167` import `createDiploListPanel` z `./controller/diploListMount.ts`, `:311` wywołanie; `src/controller/diploListMount.ts:188` `createDiploListHud(...)` przy `open()`.
   - Placeholder dyplomacji z rundy 4 (FC): w `src/controller/diploListMount.ts`, `diploList.ts`, `main.ts`, `cityListMount.ts` grep na `placeholder|zastępcz|stub` nie daje trafień. Oznaczam jako NIEZAMONTOWANY pełny panel (`diplomacyPanel.ts`), a nie jako placeholder.

4. Nauka — NIEZAMONTOWANA
   - `src/ui/scienceHubHud.ts:297` `createScienceHubHud` — brak wywołań w `src`.
   - `src/ui/sciencePicker.ts:1571` `showSciencePicker`, `:1579` `showSciencePickerDocked` — brak wywołań w `src` poza modułem; importowane tylko typy i funkcje pomocnicze (`techToSlug` `:219`, `techNameFromSlug` `:232`) przez `src/ui/entityCards/registry.ts:24` i `src/ui/techTreeView.ts:23`.
   - `src/ui/techTreeView.ts` — bez importerów poza barrelem `src/ui/portLevel2.ts:21` (`export * as techTreeView`), a barrel `src/ui/portCycleC4.ts:13,15` (`sciencePicker`, `scienceHubHud`) — bez importerów.
   - `src/main.ts` nie zawiera żadnego importu modułów nauki.

Wniosek dla K1b: w `src/main.ts` zamontowane są trzy elementy: panel miasta (`:34`, `:365`), lista miast (`:168`, `:319`), lista dyplomacji (`:167`, `:311`). Panele imperium, dyplomacji pełnej i nauki nie mają ścieżki montażu z `main.ts` ani z zamontowanego panelu miasta. Komentarz `src/main.ts:161` („Other panels stay unmounted”) jest zgodny z kodem.

TESTY:
- Brak zmian kodu w tej rundzie, więc bramki nie były ponownie uruchamiane. Zakres `git diff --check` i `git status` sprawdzony po zapisie raportu (patrz sekcja poniżej).
- Dla odniesienia: wyniki rundy 4 (ocena EVAL-4): typecheck, check, test:i18n, harness:i18n, harness:newgame zielone; `node --test src/main.cityPanel.test.mjs` 27/27 + 1 skip (dump bez `D5_DUMP_FILE`); tools 280/275/0/5 skip; KOD-EN 122/122; mutacja czerwona.

BLOKADY:
1. (FC rundy 4, pkt 1) Nazwy z danych silnika (Rzym, Wojownik, Zwiadowca, stolarnia) zostają po polsku w EN. Dane poza allowlistą tematu. Decyzja właściciela.
2. (FC rundy 4, pkt 2) Test PL/EN nie obejmuje `k01b-r-prod` (EN `Output:`, `src/ui/cityPanel/k01b-r.ts:301`), bo fixture CITY_WITH_UNITS nie ma budynku-konwertera. Do domknięcia w kolejnej rundzie albo jawna akceptacja zakresu. Nie blokuje tej rundy (FC).
3. (FC rundy 4, pkt 4) Zakres pomiaru to jeden stan miasta (bez konwerterów i kolejki produkcji). Decyzja właściciela.
4. Wartość EN `Output:` oraz `Production` (zamiast `Prod.:`) wymaga akceptacji właściciela; wizualna weryfikacja układu w przeglądarce nie była wykonana.

RUNDY: 5/10 (limit nie osiągnięty).

NASTĘPNY KROK: Final Control rundy 5 sprawdza spis (K1b) względem kodu (sekcje 1–4 powyżej). Ustalenia 2–4 pozostają jako decyzje właściciela lub kolejna runda z fixture. Orkiestrator integruje tylko po decyzji właściciela i po Final Control.

DEPLOY/PUSH: NIE WYKONANO
