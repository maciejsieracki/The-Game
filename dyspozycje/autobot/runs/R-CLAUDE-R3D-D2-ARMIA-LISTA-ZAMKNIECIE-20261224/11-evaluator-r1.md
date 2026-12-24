STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224 (D2-47)
GOAL: Klik w mapę okna 3D zamyka listę armii otwartą w oknie `main` dokładnie wtedy, gdy zamyka ją klik mapy w web; samo odświeżenie stanu jej nie zamyka.

## ZMIANY/COMMIT

Oceniany commit: `f8020368b0ff2a336f6a17a41e96763aa8910590`. Evaluator nie zmieniał kodu. Pomiary w osobnym, świeżym worktree, usuniętym po ocenie.

Zakres względem bazy `7cd5238bc6`: 12 plików, wszystkie z allowlisty. `runtime.rs`: tylko import i `World::click`. `frontend-v2/src/ui/**`, `gra/`, `battle.rs`, `camera.rs`, `lib.rs`, `mod.rs` bez zmian.

## KRYTERIA

1. PRAWDA. `tabela-lista.md` obejmuje wszystkie gesty z dispatchu. W pinie sprawdziłem `hudPanelDismiss.ts`, `show()` listy armii oraz początek `mouseup` i oba wywołania `dismissMapOverlayModes` w `main.ts` (32391, 32478): zgodne z tabelą. Listę zamyka `pointerdown` na `document` w fazie przechwytywania, bez sprawdzania przycisku.
2. PRAWDA. 23 gesty z `map-press.json` przechodzą po stronie Rust (prawdziwe wejście okna i silnik) i po stronie frontu (prawdziwy `main.ts` i DOM). Obejmują gesty bez zmiany stanu silnika.
3. PRAWDA. Lista miast, dyplomacja i pozostałe panele tej drogi nie są zamontowane w `main`; tabela oznacza je jako BRAK ŹRÓDŁA.
4. PRAWDA. Testy D2-30 zielone. `map-press` niczego nie czyta z silnika; klik zmieniający stan daje jedno odświeżenie.
5. PRAWDA w testach jsdom. Spóźniony sygnał nie zamyka nowszej listy, sygnał innej sesji jest pomijany. Założenie o fokusie natywnym: uwaga 1.
6. PRAWDA. Testy D2-43 i D2-46 zielone. Bitwa nad mapą nie daje sygnału. Wczesny powrót z `map_input` po nacisku niczego nie pomija: wcześniej nacisk też nie miał tam dalszego działania.
7. PRAWDA. Test ma dwie połowy (Rust i front) spięte wspólnym fixture, tak jak wymaga dispatch. Mutacje czerwone, Chromium powtórzony.

## TESTY (własne pomiary)

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 204 zielone, 0 czerwonych, 4 pominięte |
| `cargo clippy --all-targets -D warnings`, z `gpu3d` i bez | kod 0 i 0 |
| `cargo fmt --check` | kod 0 |
| `node --test` (wszystkie pliki `src`, `tools`) | 521 zielonych, 0 czerwonych, 1 pominięty |
| `npx tsc --noEmit` | kod 0 |
| `npm run check` | niezgodnych 0, bez_wpisu 0 (kodu wyjścia nie zapisałem) |
| `git diff --check` | czysto |
| `pomiar-chromium.mjs`, Chromium 159 | 9 z 9 gestów zgodnych |

Liczby zgodne z raportem Operatora. Stanu PRZED nie mierzyłem.

| Mutacja | Czerwone testy |
|---|---|
| Rust: `on_input` nie zwraca `Press` | 2 |
| `main.ts` bez `listenMapPress` | 5 |
| bez warunku fokusu | 1 |
| bez odwołania listy w trakcie odczytu | 1 |
| bez nasłuchu `blur` | 1 |
| bez sprawdzenia sesji | 1 |

Próbne scalenia: `claude-wip/d2-wyciek-resize` (d8df14c3e5) bez konfliktu; `claude-wip/d2-bitwa-f` (3836255b9f) jeden konflikt w `runtime.rs`, w `World::click`, jak podał Operator. Scalonego kodu nie kompilowałem.

## UWAGI (bez potrzeby Obrony)

1. NIE_ZMIERZONO natywnie, czy nacisk każdym przyciskiem w oknie 3D odbiera fokus oknu `main` przed nadejściem `map-press`. Jeśli nie, `cameraFocusPanels.ts` (`mapPressed`) pominie sygnał i lista zostanie otwarta. Dispatch zabrania uruchamiania aplikacji, więc to pozycja do próby natywnej: lewy, prawy i środkowy przycisk przy otwartej liście.
2. Wąski przypadek opisany przez Operatora: spóźniony sygnał zamknie nowszą listę, jeśli gracz po jej otwarciu przejdzie do innego okna. Wymaga długiej klatki okna 3D.
3. Integracja z D2-8: w konflikcie zostawić oba fragmenty, najpierw obsługę nacisku, potem anulowanie wyboru; po scaleniu powtórzyć bramki.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
