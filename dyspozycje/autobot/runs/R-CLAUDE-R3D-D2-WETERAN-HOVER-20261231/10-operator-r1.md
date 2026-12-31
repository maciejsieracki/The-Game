STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231 (D2-71)
GOAL: Najazd na gwiazdki weterana w oknie map3d pokazuje tę samą podpowiedź co web, dla własnych i obcych jednostek.
ZMIANY/COMMIT: brak zmian w kodzie. Worktree /tmp/claude-0/s/463370339795/scratchpad/d2-71 (gałąź claude-wip/d2-weteran) czyste, HEAD 78867a30e4 (dispatch). Zapisany tylko ten raport.
TESTY: NIE URUCHOMIONO. Pomiar PRZED wykonany czytaniem kodu (git show / git grep na pinie 07d2fbd72 oraz w worktree). Brak kompilacji i brak bramek cargo/tsc/node --test: zmian nie było, więc nie było czego bramkować.

## Pomiar PRZED (tabela elementów)

Web (pin 07d2fbd72) to źródło prawdy. Port (worktree, baza 95b4b156a6) z ustaleń:

| # | Element | Web plik:linia | Port (worktree) | Status |
|---|---------|----------------|-----------------|--------|
| 1 | Obsługa mousemove: pick gwiazdki, tylko gdy isWorldMapUnitMode() && !isPreBattleOpen(), w przeciwnym razie ukryj | gra/src/main.ts:32242-32258 | brak wpięcia w gpu3d (src-tauri/src/gpu3d/map_click.rs, plate_pick.rs obsługują tylko plakietki miast) | BRAK |
| 2 | Pick gwiazdki: raycast po widocznych rootach tokenów, pierwsze trafienie z veteranBadgeHit daje unitId (przodek z unitId) | gra/src/render/units.ts:5952-5980 | brak. renderer/src/map_units/mod.rs:621 pick_models bierze mesh modelu tokena; flaga veteran_badge_hit (renderer/src/units/overlay/mod.rs:298, veteran_badges.rs:147,157) NIE trafia do węzłów modelu tokena | BRAK |
| 3 | Dane gwiazdek w oknie | renderer ramka: liczba gwiazdek jako veteranStars | jest: renderer/src/map_units/token.rs:126 (veteran_stars: u8), wypełniane w map_units/mod.rs:383-392; w gpu3d nie ma słowa "veteran" (grep pusty) | CZĘŚCIOWO (dane są, konsumpcji brak) |
| 4 | Tekst podpowiedzi: veteranStarsTooltipText(u) | gra/src/game/veteran.ts (funkcja veteranStarsTooltipText, ~linie 189-205; "Doświadczenie bojowe: " + etykieta poziomu + % premii) | w gpu3d brak tekstu. Engine ma veteranStarsTooltip tylko w DTO karty jednostki (src-tauri/frontend-v2/src/viewmodel/types.ts:1310); renderer/engine poza allowlistą | BRAK (w zakresie allowlisty) |
| 5 | Dymek DOM przy kursorze: tekst, display block/none, przesunięcie +14px, styl | gra/src/main.ts:2140-2163 (veteranBadgeTip, show/hide) | brak. Istnieje tylko battlePanels/mapHint.ts (komunikaty kliknięć, nie śledzą kursora, bez stanu hover) | BRAK |
| 6 | Ukrycie przy mouseleave | gra/src/main.ts:32345 | brak | BRAK |
| 7 | Pozostałe warunki: wroga jednostka we mgle nie zdradza się, jeśli web jej nie pokazuje | dispatch, kryterium 2 | nie zweryfikowano w porcie (brak implementacji) | NIE_ZMIERZONO |

Zachowanie okna natywnego i Windows: NIE_ZMIERZONO (zgodnie z regułą przeciw samooszukiwaniu).

## Dlaczego BLOCK (powód techniczny i zakresowy, nie decyzja właściciela)

1. Pick gwiazdek nie istnieje w porcie. Flaga veteran_badge_hit żyje w drzewie overlay (renderer), a model tokena w pick_models nie ma userData. Jedyna widoczna ścieżka to batche znaków z etykietą `stars:<unit id>/<node>` (renderer/src/gpu/token_signs.rs:48,162, funkcja unit_sign_batches) — w świecie, ale tylko jako batche do GPU, nie jako obiekty do pick. Wymagana jest decyzja implementacyjna: pick po batchach `stars:` (zakładając, że positions są w świecie) albo odtworzenie geometrii z build_veteran_badge + macierzy tokena. Obie opcje wymagają weryfikacji w kodzie renderera, którego nie ma w allowliście (rust-port/renderer/** poza src-tauri/src/gpu3d/**); tylko wywołania publiczne są dostępne z gpu3d.
2. Tekst podpowiedzi wymaga ustalenia, czy wins == stars (veteranStarCount / veteranLevel / veteranBonusFracForWins w gra/src/game/veteran.ts). Dla obcych jednostek liczba wygranych nie jest w ramce gpu3d (w ramce jest tylko veteran_stars). Bez tego tekst byłby zgadywany, a web nie zgaduje.
3. Dymek jako pływająca warstwa wymaga nowego stanu Overlay (src-tauri/src/gpu3d/hint.rs / panel_window.rs) i nowego komponentu w battlePanels (dziś mapHint.ts tylko ukrywa się po czasie). To poza zakresem jednej rundy z testami okna.
4. Teksty PL/EN: nowe klucze w locales/*.ftl oraz harness i18n (npm run harness:i18n, mutate) to dodatkowe bramki.

Nie zmieniano gra/, rust-port/ ani allowlisty. Nie uruchamiano natywnej aplikacji ani bramek cargo, co zgodne z zakazami w dispatchu.

## Proponowany plan na następną rundę (runda 2/10, ten sam ID)

- A. gpu3d: funkcja pick gwiazdek (np. veteran_pick.rs) po batchach unit_sign_batches z etykietą STARS_LABEL, zwracająca unitId z etykiety; test jednostkowy bez adaptera GPU (test_gpu::no_adapter, jeśli jest w bazie).
- B. Potwierdzić wins vs stars w gra/src/game/veteran.ts i zapisać tabelę tekstów plik:linia w tabela.md.
- C. Stan Overlay: pole hover_veteran {x, y, text} w hint.rs/panel_window.rs; mousemove w gpu3d wywołuje pick i aktualizuje stan; mouseleave czyści.
- D. battlePanels: dymek z display/left/top jak main.ts:2158-2163; testy node --test z jawną listą plików.
- E. Bramki: cargo test --features gpu3d --lib, clippy z cechą i bez, cargo fmt --check, git diff --check, npm run typecheck/test, harness:i18n, i18n kod-EN (node tools/i18n/check-new-code-en.mjs), node tools/bramki-przed-push.mjs. Cargo tylko pod flock i timeout -k 10 900, RUSTUP_TOOLCHAIN=1.100.1, CARGO_TARGET_DIR jak w dispatchu; .target usunąć po bramce.

## Uwagi procesowe
- Kontekst tej rundy wyczerpał się na pomiarze i decyzji o zakresie; implementacja nie została rozpoczęta, żeby nie wypuścić częściowego kodu bez zielonych bramek.
- Atlassian i pozostałe serwery MCP niepotrzebne w tym temacie.

RUNDY: 1/10 (ostatni werdykt: BLOCK, brak zmian)
NASTĘPNY KROK: runda 2/10 tego samego ID wg planu A-E, po wcześniejszym sprawdzeniu wins vs stars w gra/src/game/veteran.ts.
DEPLOY/PUSH: NIE WYKONANO
