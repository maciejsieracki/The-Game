# EVALUATOR, runda 1: R-CLAUDE-R3D-D1-OKNO-OBLEZENIE-BUDOWA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-OBLEZENIE-BUDOWA-20261224
GOAL: Okno map3d pokazuje pulsujące znaczniki oblężenia oraz podświetlenie i duchy trybu budowy tak jak web, gdy dostanie tryb i heks pod kursorem.

Nie znalazłem wady do naprawy w zakresie tematu. Obrona nie jest potrzebna.

**Dla gracza:** po integracji widać puls oblężenia. Tryb budowy pozostaje niewidoczny, dopóki `main` (D2) nie wyśle komunikatu `buildMode`. Raport Operatora mówi to wprost.

## ZMIANY/COMMIT
Oceniony commit: `80c12ddbbc1a1fa2ed4c0343672e18fd097c1a84`, baza `356e5aeca`. Przeczytałem cały diff kodu.
- Zakres: `build_ghost.rs` (nowy), `scene.rs`, `runtime.rs`, `mod.rs` oraz `00-dispatch.md` z commita dispatchu. Wszystko na allowliście; `rust-port/**` i `gra/` bez zmian.
- `World::click`, `handle_cmd` i składanie listy partii są nietknięte. W `tick_frame` doszło jedno wywołanie (`tick_marks`).

## KRYTERIA
1. **Puls: spełnione.** Wzór zgodny z `siegeMarker.ts:232-239` (0,78 + 0,22 sin 3,2t; 0,82 + 0,18 sin 2,4t). Web podaje sekundy (`performance.now() / 1000`, `main.ts:44059`), okno też. Moja mutacja usuwająca puls czerwieni 2 testy, mutacja „klatki bez oblężenia” czerwieni 3. Dane znaczników budowane raz.
2. **Tabela: spełnione.** Porównałem z `main.ts:15817-15915`, `:16351-16396` i `:32273-32278`. Testy idą drogą okna i sprawdzają heks, krycie i barwę. Mutacja „duch miasta zawsze zielony” czerwieni test. Droga ma maskę z realnych sąsiadów.
3. **Znikanie i liczniki: spełnione, zgodnie z webem.** Potwierdziłem w pinie, że `onSelectType` nie usuwa ducha, a `mouseleave` chowa tylko chip. Przy panelu bez wyboru web nie woła `handleBuildModeHover` (`:32273`), więc stary duch też zostaje; okno robi to samo. Mutacja „warstwa kopalni co klatkę” czerwieni test.
4. **Obraz: spełnione.** Wygenerowałem 13 klatek sam; są bajtowo równe klatkom Operatora. Obejrzałem 9: warstwa kopalni na obu wzgórzach bez krążków, krążki farmy i miasta, duchy, mały i duży pierścień oblężenia. Mutacja usuwająca rysowanie czerwieni test obrazu. Bez trybu jedyne nowe wywołanie w `render` zwraca pustą listę. Porównania 22 obrazów z bazą nie powtarzałem.
5. **Opis dla D2: spełnione.** Kształt komunikatu zgodny z `FromMain`, momenty wysłania zgodne z miejscami wywołań w pinie.
6. **web_compare:** nie dotyczy, renderer bez zmian.

## UWAGI (bez naprawy w tym temacie)
- Wywołanie `pulse_plan` w `thread_main` pilnuje tylko sprawdzenie tekstu źródła. Samą funkcję testy wykonują. Bez powierzchni okna lepszego testu tu nie ma, a powód jest opisany w kodzie.
- Duch kopalni na wzgórzu i duch miasta są małe i słabo widoczne w kadrze. Model i położenie pochodzą z istniejącego kodu renderera, spoza tej zmiany.
- Przy scalaniu z D1-26 trzeba dopasować `pulse_siege_batches` i `build_mode_batches` do współdzielonych partii.

## TESTY
Własny świeży worktree, usunięty po pracy.

| Bramka | Wynik |
|---|---|
| src-tauri `test --lib`, gpu3d | 283 zielone, 0 czerwonych, 7 pominiętych |
| mutacje (5, cofnięte przez kopię) | wszystkie czerwone |
| clippy 1.100.1 `--all-targets -D warnings`, gpu3d | zielone |
| fmt --check 1.100.1 | zielone |
| cargo +1.88 check `--locked --all-targets`, gpu3d | zielone |
| rust-port/client | 293 zielone |
| git diff --check, i18n-kod-en | uruchomione, bez uwag |
| rust-port/renderer (bez cech i gpu), web_compare | NIE URUCHOMIONO: renderer bez zmian |
| bridge-contract-cjs, tauri-windows, tauri-gpu3d (CI) | NIE URUCHOMIONO |

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
