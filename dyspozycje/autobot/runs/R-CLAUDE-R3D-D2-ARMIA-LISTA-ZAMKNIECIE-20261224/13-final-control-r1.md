# FINAL CONTROL, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224
GOAL: Klik w mapę okna 3D zamyka listę armii otwartą w oknie main dokładnie wtedy, gdy zamyka ją klik mapy w web; samo odświeżenie stanu jej nie zamyka.

ZMIANY/COMMIT: oceniony stan f8020368b0ff2a336f6a17a41e96763aa8910590. Merge-base z bazą = 7cd5238bc6a0df00549abf496a59e2eb5ea4210f. 12 plików, wszystkie w allowliście; `gra/`, `frontend-v2/src/ui/` i `.github/` bez zmian. FC nie zmieniał kodu i nie commitował.

## Zarzuty

Brak zarzutów, więc brak orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela gestów | `tabela-lista.md` przeczytana: są wszystkie gesty z dispatchu, z drogą P (pointerdown) lub M (mouseup) i wynikiem. Odwołania web sprawdzone przez `git show 07d2fbd72:gra/src/main.ts` (7208, 32353, 32365, 32373, 32391, 32439, 32447, 32478, 32622) oraz w `armyListHud.ts` i `hudPanelDismiss.ts`: zgodne | spełnione |
| 2. Port zamyka tam, gdzie web, i tylko tam | Test Rust `every_press_on_the_map_tells_main_to_close_its_lists` (23 przypadki `map-press.json`, w tym odmowa silnika, animacja, pierwsze miasto, przeciąganie, prawy i środkowy przycisk) oraz test frontu 16 na tym samym fixture: zielone | spełnione |
| 3. Inne panele z `dismissMapOverlayModes` | `grep` montażu w `main.ts` i `controller/`: z tej grupy są tylko lista armii i okno „miasto czy jednostka”; reszta w tabeli jako BRAK ŹRÓDŁA. Treść funkcji web (7154-7168) zgodna z tabelą | spełnione |
| 4. `state-changed` nie zamyka; jedno odświeżenie; sygnał nie czyta silnika | `node --test src/main.mapState.test.mjs`: 21 pass, 0 fail (z testami D2-30). Sam `press` daje zero wywołań, `state` dokładnie jeden zestaw odczytów. Rust: `press` wysłany przy zablokowanym silniku | spełnione |
| 5. Spóźniony sygnał i stara sesja | Testy frontu 18, 19 i 20 zielone; kolejność opisana w tabeli. Usunięcie ochrony, nasłuchu `blur`, `dismissed` albo sprawdzenia generacji czerwieni po jednym właściwym teście | spełnione |
| 6. Okno wyboru i bitwa | Fixture: „the map under the choice” → `press`, `close`; „a battle over the map” → brak zdarzeń. Testy D2-43 i D2-46 zielone w pełnym przebiegu. Usunięcie warunku `covered` czerwieni test | spełnione |
| 7a. Testy od `WindowInput` do prawdziwego `main.ts` | Wspólny fixture. Mutacje FC: brak wysłania w `runtime.rs` → 2 testy Rust czerwone; brak `listenMapPress` w `main.ts` → 5 testów frontu czerwonych | spełnione |
| 7b. Chromium na `armyListHud.ts` z pinu | `PW_DIR=/opt/node-tools node …/pomiar-chromium.mjs`: 9 z 9 OK, Chromium 159.0.8154.112, kod 0 | spełnione |
| 7c. Bramki | Zielone, szczegóły w TESTY | spełnione |

Nie da się zmierzyć: faktyczne `blur` i `hasFocus` między dwoma natywnymi oknami Tauri. Powód: zakaz uruchamiania aplikacji (NIE_ZMIERZONO). W testach fokus jest symulowany.

TESTY (świeży worktree na ocenianym SHA):
- `cargo test --features gpu3d --lib`: 204 passed, 0 failed, 4 ignored
- `cargo clippy --all-targets -- -D warnings` z cechą gpu3d i bez niej: kod 0
- `cargo fmt --check`: kod 0
- `node --test` na pełnej liście: 522 testy, 521 pass, 0 fail, 1 skipped
- `npx tsc --noEmit`, `npm run check`: kod 0
- `git diff --check`: czysto

Mutacje: 7 z 7 wykrytych (5 we froncie, 2 w Rust).

Próbne scalenie (`git merge-tree`):
- `claude-wip/d2-wyciek-resize`: bez konfliktu
- `claude-wip/d2-bitwa-f`: jeden konflikt treści w `runtime.rs`, na początku `World::click`

## Uwagi (bez poprawki przed integracją)

1. Konflikt z D2-8: przy scalaniu zachować blok `let MapMouse::Release(click) = mouse else { … };`, a po nim `if self.cancel_city_pick() {` z D2-8. Pominięcie bloku wyłączy tę poprawkę; testy `map_click` to wykryją.
2. Ochrona przed spóźnionym sygnałem opiera się na fokusie. Jeśli gracz kliknie medalion i opuści okno main, zanim dojdzie sygnał sprzed kliku, lista się zamknie. Wymaga to dwóch zmian fokusu w czasie jednego opóźnienia pętli, więc skutek jest znikomy.
3. Przy pierwszym natywnym uruchomieniu sprawdzić ręcznie, czy klik mapy zamyka listę, bo zależy to od zdarzeń fokusu systemu okien.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push gałęzi -fc i integracja orkiestratora, po D2-46
DEPLOY/PUSH: NIE WYKONANO
