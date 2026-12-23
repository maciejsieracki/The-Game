# FINAL CONTROL r1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223
GOAL: każdy wyzwalacz fokusu, którego panel ma dziś w porcie komplet danych, działa od kliknięcia lub klawisza do przesunięcia kamery 3D, tak jak w web.

ZMIANY/COMMIT: oceniony stan `3f15e101f625f0552deca5d7732f6247b682905d`; Final Control nie zmienił kodu i nie commitował.
- merge-base z bazą = `c52d09bc247ec36b7cd7859a1d2b319f2a1afdaf` (zgodny z dispatchem).
- Zakres: 9 plików, wszystkie z allowlisty (`main.ts`, `cameraFocus.ts`, nowy `cameraFocusPanels.ts`, nowy `main.cameraFocus.test.mjs`, po 2 klucze `session.ftl` pl/en, katalog runa). Panele `src/ui`, Rust i `gra/` nietknięte.

## Zarzuty
Brak zarzutów, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0 / 0 / 0).

## Kryteria końca
1. PRAWDA. Tabela montażu obejmuje wszystkie 21 sytuacji z `tabela-focus.md`: 3 MONTUJĘ, reszta z wskazanym brakiem, celowo niepodłączona albo już zrobiona. Sprawdzone w Rust: nie ma typów `CityPanelDto`, `UnitCardDto` ani `DiploCivListLinesDto`; `EngineCommand` do `GetFieldPower` i `PlayableUnit` nie mają auto-eksploracji; `CityViewDto` nie ma zasięgu miasta; `advance_turn` czyści zaznaczenie.
2. PRAWDA. Minimapa, lista armii (medalion paska) i Spacja są zamontowane w widoku sesji przeniesionymi panelami. Dane pochodzą z `render_session`, `get_state`, `select_unit`, `clear_selection`. Kolejka Spacji, wpisy listy i dane minimapy porównane z web @07d2fbd72 (`army-cycle.ts`, `next-active-unit.ts`, `buildPlayerArmyListEntries`, `minimap.ts`): zgodne w zakresie pól, które stan ma. `FOG_EXPLORED_BRIGHTNESS = 0.175` to stała rysunkowa web (`game/visibility.ts:31`), nie dana gry.
3. PRAWDA. Test uruchamia faktyczny `main.ts` i sprawdza `gpu3d_input` z q, r oraz brakiem `dist` (web zachowuje w tych trzech miejscach bieżący dystans). Po założeniu miasta, wczytaniu i nowej grze każda akcja daje dokładnie jeden skok.
4. PRAWDA. Mutacje własne, wynik niżej.
5. PRAWDA. `onMarchStep` nie ma wywołania w montażu.
6. PRAWDA. Pełny zestaw testów zielony; zmiana języka odświeża panele.
7. Nie dotyczy: trzy pozycje mają komplet danych.

TESTY (świeży worktree na ocenianym SHA, z `src-tauri/frontend-v2`):
- `node --test $(find src tools -name '*.test.mjs')`: 229/229
- `npx tsc --noEmit`: 0
- `npm run test:i18n`: 7/7
- `check-no-logic-imports`: 298 plików, 0 trafień
- `git diff --check`: czysto
- Mutacje na `main.cameraFocus.test.mjs` (11 testów), liczba czerwonych: bez `mount` 10; bez kliku minimapy 2; bez wyboru armii 4; bez nasłuchu klawisza 5; podwójny nasłuch klawisza 6; bez `redraw` 1.
- Cargo: pominięte, dispatch go nie wymaga.
- Obraz: obejrzane istniejące zrzuty `4-armia-zaznaczona.png`, `5-angielski.png`, `minimap-zoom.png` oraz `live.mjs` i `live.log` (Chromium z prawdziwym silnikiem Rust, katalog `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223/`). Próby w przeglądarce nie powtarzałem. Ruchu kamery w natywnym oknie 3D nikt nie sprawdził; dowód kończy się na wywołaniu `gpu3d_input`.

## Obserwacje (bez poprawki przed integracją)
- Minimapa odświeża znaczniki przy budowie widoku i przy otwarciu listy armii, a nie po każdym ruchu w oknie 3D. Klik i skok kamery są mimo to poprawne.
- Spacja na kontrolce osiągniętej klawiszem Tab zostaje przy kontrolce; web przełącza wtedy armię. Różnica jest opisana w kodzie i przetestowana.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na gałąź FC i integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
