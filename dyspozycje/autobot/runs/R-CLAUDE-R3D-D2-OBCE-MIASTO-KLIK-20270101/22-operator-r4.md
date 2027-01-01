STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101 (pozycja D2-72)
GOAL: Naprawić ustalenia 1-3 Final Control rundy 3 (tabela.md wiersz 6 i akapit „Zgodne”; ID tematu w komentarzach) bez zmiany kodu zachowania; ustalenie 4 (wip civ3) odnotować jako krok przed integracją.

ZMIANY/COMMIT: commit 4c1eff8517 w gałęzi claude-wip/d2-obce-miasto (worktree /tmp/claude-0/s/463370339795/scratchpad/d2-72). Allowlista: tylko cztery pliki, dodane konkretnymi ścieżkami (bez git add -A):
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-OBCE-MIASTO-KLIK-20270101/tabela.md (ustalenia 1 i 2)
- src-tauri/frontend-v2/src/controller/foreignCityPick.ts:3 (ustalenie 3: ID zastąpione numerem D2-72)
- src-tauri/frontend-v2/src/main.mapState.test.mjs:703 (ustalenie 3)
- src-tauri/src/gpu3d/foreign_city_pick.rs:2 (ustalenie 3)
Zmiany tylko w komentarzach i w tabeli; brak zmian w kodzie wykonawczym, testach ani w gra/. Nie zmieniono 19-21 (pliki nieśledzone z rund 3, zostają jak były).

Ustalenia Final Control rundy 3:
1. ZROBIONE. tabela.md wiersz 6 (Port PO) przepisany na rzeczywisty łańcuch z plik:linia: main.ts:535 (showHex) -> main.ts:783 (`showForeignCityHex = (hex) => hexSlot?.pick(hex)`) -> controller/hexInfoSlot.ts:78-81 (`pick`: `selection.select(hex)` z controller/hexSelection.ts:62, potem `showAt` z hexInfoSlot.ts:43). Usunięto `hexOutline.select`, `pickHex` i tezę „ten sam kod co klik w heks”. Klik w heks idzie przez `pickAt` (hexInfoSlot.ts:48-51), który wywołuje `onPicked` (main.ts:776, cel zakładania). Zaznaczono, że Informacja nie wywołuje `onPicked`, więc nie ustawia celu zakładania.
2. ZROBIONE. Akapit „Zgodne” zmieniony: wiersz miasta (`hex-city`) pojawia się tylko pod warunkiem, że miasto jest w klatce mapy (`frame.cities`, ui/hexInfoPanel.ts:146-152); zapisano wprost, że ten warunek nie jest potwierdzony testem, bo test nie sprawdza wiersza miasta.
3. ZROBIONE. ID `R-CLAUDE-R3D-D2-FOREIGN-CITY-CLICK-20270101` zastąpiono w trzech miejscach numerem `D2-72` (foreignCityPick.ts:3, main.mapState.test.mjs:703, foreign_city_pick.rs:2). Sprawdzenie: `grep FOREIGN-CITY-CLICK` w tych plikach → 0 trafień.
4. NIE WYKONANO w tej rundzie (informacja, nie blokuje). Scalenie z wip civ3 (ee23989aed) wymaga osobnej rundy scalającej przed integracją; w tej rundzie nie scalano, bo poprawka dotyczy tylko dokumentacji i komentarzy. Odległości nie liczono ponownie.

TESTY:
- `git diff --check` przed commitem: czysto (rc=0).
- `node tools/i18n/check-new-code-en.mjs --base 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b --head HEAD`: „new-code-en: 0 hit(s); 0 warning(s)”, rc=0 (po commicie, na HEAD 4c1eff8517).
- `node --check src-tauri/frontend-v2/src/main.mapState.test.mjs`: składnia OK.
- `node --test src/main.mapState.test.mjs` w src-tauri/frontend-v2: tests 25, pass 24, fail 0, skipped 1 (skip nie jest w zakresie tej zmiany; nie badano go), rc=0.
- `git diff --stat 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b -- gra`: brak zmian w gra/.
- Cargo NIE uruchamiano: zmiana w pliku Rust dotyczy wyłącznie komentarza `//!`, więc kompilacja nie jest zagrożona; nie tworzono katalogu .target, a ten przebieg nie wymagał blokady cargo.lock ani limitu czasu cargo.
- Pełnych bramek tematu (cargo test, clippy, fmt, tsc, npm run check, harnessy i18n, tools/bramki-przed-push.mjs) NIE powtarzano w tej rundzie: poprawka nie zmienia zachowania. Bramki z rundy 3 są sprzed tego commita; Final Control musi ocenić, czy wymagają ponownego przebiegu.

BLOKADY:
- Brak blokad technicznych tej rundy.
- Ustalenie 4: scalenie z wip civ3 (ee23989aed) jest wymagane przed integracją (nie w tej rundzie).
- Natywne okno Tauri i Windows: NIE_ZMIERZONO (bez zmian).
- Przycisk Dyplomacja: BRAK, numer D6-98 (bez zmian).

RUNDY: 4/10 (ID bez zmian, gałąź claude-wip/d2-obce-miasto). Ostatni werdykt: Final Control rundy 3 (21-final-control-r3.md). Decyzja właściciela nie jest wymagana.

NASTĘPNY KROK: Evaluator (runda 4) i Final Control na commicie 4c1eff8517; przed integracją osobna runda scalająca wip civ3 (ee23989aed).

DEPLOY/PUSH: NIE WYKONANO
