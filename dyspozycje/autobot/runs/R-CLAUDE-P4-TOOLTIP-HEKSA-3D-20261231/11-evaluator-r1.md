# Evaluator, runda 1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231
GOAL: informacje o heksie na mapie 3D jak w webie (pin `07d2fbd72`): treść, otwieranie, chowanie, mgła wojny, teksty PL i EN przez Fluent.

Oceniany commit: `f47a384fc15d2790d5bb9cea1491365c7250ad2b`, baza `a1175ba4c`. Mierzone we własnym świeżym worktree (po pomiarach usunięty).

## Ocena

Bramki są zielone. Otwieranie (dwuklik, bez opóźnienia), dane panelu i mgła wojny zgadzają się z webem. Nie przechodzi „chowanie” (brakuje części dróg zamknięcia z weba) i teksty EN.

Potwierdzone u źródła: web nie ma dymku po najechaniu. Panel otwiera `dblclick` (`gra/src/main.ts:32721-32732`). Operator słusznie poszedł za webem, a nie za opisem w dispatchu.

Zakres diffu (19 plików) mieści się w allowliście. `Cargo.toml` nietknięty, `gra/` nietknięte, `git diff --check` czysty. `bridge.rs` (2 metody odczytu) i `bridge_contract.rs` (lista komend) wychodzą poza „tylko DTO kafla”, ale są konieczne i opisane przez Operatora.

## Ustalenia

1. **Lista armii nie zamyka panelu heksu, a panel ją zasłania.**
   - `src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts:397-420` (`toggleArmyList`) i `main.ts:325`, `:339`: `hexContext.close()` wołają tylko listy dyplomacji i miast.
   - Dok panelu ma `z-index:316` (`hexContext.ts`), lista boczna `311` (`ui/sideListHud.css.ts:32-33`), ta sama lewa krawędź.
   - Web: `closeAllMapToolbarModes` → `hideHexContextPanel` (`main.ts:8486-8502`, przycisk armii `onOpenArmy`).
   - Scenariusz: dwuklik na heks, potem medalion armii. Karta zostaje na wierzchu listy.
   - Komentarz w `main.ts` („A side list and the hex panel are never up together”) i tabela w raporcie Operatora są przez to nieprawdziwe.
   - Poprawka: zamykać panel przy otwarciu listy armii i dodać test.
2. **Brakuje pozostałych dróg zamknięcia z weba.**
   - Wybór jednostki: web `selectPlayerUnit` ustawia `hexDetailHex = null` (`main.ts:7250`). W porcie nie zamyka karty wybór z listy armii, przejście do następnej armii, `showNewUnit` po końcu tury ani `marchFinished` (`cameraFocusPanels.ts`).
   - Przycisk granic na minimapie (`cameraFocusPanels.ts:529`, `onToggleTerritory`): web `toggleTerritoryBorderOnMap` woła `hideHexContextPanel` (`main.ts:15621`).
   - Poprawka: jeden callback zamknięcia z `createCameraFocusPanels` dla punktów 1 i 2, z testami.
3. **Po przełączeniu na widok 2D karta zostaje.**
   - Zdarzenie `hide` wysyła tylko okno `map3d`. `main.ts` (`reloadMapView`, przełącznik widoku) nie woła `hexContext.close()`.
   - W 2D nie zamknie jej ani lewy klik, ani prawy przycisk.
   - Poprawka: `close()`, gdy widok przestaje być `3d`, z testem.
4. **EN: część tekstów karty zostaje po polsku.** Kryterium „Teksty przez Fluent (PL z weba, EN)” niespełnione.
   - Zmierzone testem roboczym na prawdziwym builderze po `setLanguage('en')`: `Ruda miedzi`, `Cyna — ukryte (widoczne od epoki Brąz)`, `Trzoda (krowa/świnia)`, `Owce`, `Las (drewno)`, także po „unlock.”.
   - `Owce` i `Lama` mają już klucze `tile-improvement-owce` i `tile-improvement-lama`. Można je dopisać w `ui/hexContextText.ts:14-32` w obrębie allowlisty.
   - Reszta wymaga kluczy w `locales/{pl,en}/*.ftl`. Allowlista wymienia `rust-port/i18n/**`, gdzie nie ma plików `.ftl`. Wygląda to na błąd dispatchu: orkiestrator powinien dopisać `locales/**`.
5. **Widoczność karty między oknami: nieopisana w raporcie, do rozstrzygnięcia przez orkiestratora.**
   - Karta powstaje w `main`, a dwuklik dzieje się w osobnym oknie `map3d` (oba 1280x800, `map3d` z fokusem).
   - `raise(main)` (`gpu3d/mod.rs:563-583`) działa dla wyboru miasto/jednostka, ataku, panelu miasta i końca oblężenia. Dla panelu heksu nie działa.
   - Jeżeli okna się pokrywają, dwuklik nie daje widocznego skutku. Natywnie: NIE_ZMIERZONO.
   - Nie traktuję tego jako samodzielnej wady: minimapa, toolbar i listy też są w `main`, a podniesienie `main` zasłoniłoby mapę.
   - Minimum: dopisać to ograniczenie do raportu. Wariant wierny webowi (karta nad mapą, jak okno `battle-panels` w `panel_window.rs`) to osobna decyzja techniczna.

## TESTY (własne)

| Bramka | Wynik |
|---|---|
| frontend-v2 `node --test` (wszystkie `*.test.mjs`) | 896: 890 pass, 0 fail, 6 skip |
| `typecheck`, `typecheck:harness`, `npm run check`, `harness:i18n` | wszystkie kod 0 |
| `node --test tools/*.test.mjs` | 593/593 |
| `check-new-code-en.mjs --mode error --base a1175ba4c` | 0 trafień, 2 ostrzeżenia |
| `cargo fmt --check` (engine, src-tauri) | OK |
| src-tauri `cargo test --features gpu3d --no-fail-fast` | 404 pass, 0 fail, 14 ignored |
| src-tauri `clippy --features gpu3d --all-targets -D warnings` | kod 0 |
| engine `clippy --all-targets -D warnings` | kod 0 |
| engine `cargo test --no-fail-fast` | 5992 pass, 0 fail, 8 ignored (z doctestami) |

- Testy silnika uruchomione z `opt-level=1` (asercje debug włączone). To to samo odstępstwo co u Operatora.
- 404 wobec 403 w raporcie Operatora: jego pełny bieg był przed ostatnim commitem z testem.
- Nie uruchamiałem: `harness:i18n:mutate`, `harness:newgame-rust-path`, `harness:mapa-duza`, clippy bez `gpu3d`.
- Natywna aplikacja i prawdziwe Windows/GPU: NIE_ZMIERZONO.

ZMIANY/COMMIT: brak zmian w kodzie i commitów; tylko ten raport.
BLOKADY: brak (punkt 4 wymaga rozszerzenia allowlisty o `locales/**`).
RUNDY: 1/10.
NASTĘPNY KROK: Obrona (punkty 1-4; punkt 5 do orkiestratora), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO.
