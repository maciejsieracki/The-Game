# 19 EVALUATOR r3 — R-CLAUDE-D1-RENDER3-SCOPE-20261231

STATUS: FAIL
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D1-RENDER3-SCOPE-20261231
GOAL: Strażnik verify-repin-render3-scope jest zielony, a nadal wykrywa to, co ma wykrywać.
ZMIANY/COMMIT: Oceniany commit 0bf9eb9f4be778ee0a63fa0baf4c3e5c1b239b59 (claude-wip/d1-render3-scope), przodek 7f959572482de45b21bd26afde699165172c962f, baza c519f10448675be0ef6efc1eb8738c4c7de50f7f jest przodkiem HEAD. Zakres względem bazy: 12 plików, wszystkie na allowliście: src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs, src-tauri/frontend-v2/tools/repin-render3-scope.json, dyspozycje/autobot/runs/R-CLAUDE-D1-RENDER3-SCOPE-20261231/ (00-18). Brak zmian w rust-port/, gra/, .github/, WERSJE.md. Nie poprawiano kodu, nie commitowano.
TESTY:
- Świeży worktree na 0bf9eb9f4b (usunięty po pomiarze). `git status` czysty.
- K2 `node tools/verify-repin-render3-scope.mjs` (z src-tauri/frontend-v2): `verify-repin-render3-scope: OK (9 plików webu, 3 kotwic Rust)`, rc=0.
- K3 `--self-test` (z src-tauri/frontend-v2): `self-test: 24/24 zabitych, negatywy 7/7`, rc=0.
- K3 negatyw na plikach (nie tylko w pamięci): dopisanie `pub fn eval_probe() { let _ = unit_batches_lod(&u, 1.0); }` do rust-port/renderer/src/core/merge_decor.rs → `FAIL C3: L3 ODLOZONA, ale rust-port/renderer/src/core/merge_decor.rs wywołuje "unit_batches_lod(" poza definicją`, rc=1. Plik przywrócony, drzewo czyste.
- Sonda A (bypass, patrz ustalenie 1): plik produkcyjny rust-port/renderer/src/tests/probe.rs z `crate::gpu::part_lod::unit_batches_lod(&u, 1.0)` → `OK`, rc=0. Plik usunięty.
- Sonda B (bypass, patrz ustalenie 2): rust-port/renderer/src/gpu/alias_probe.rs z `let f = crate::gpu::part_lod::unit_batches_lod; let _ = f(&u, 1.0);` → `OK`, rc=0. Plik usunięty.
- Wywołania w kodzie (grep): produkcyjnych wywołań small_part_cutoff/unit_batches_lod/city_batches_lod nie ma; są tylko w rust-port/renderer/tests/gpu_web_compare.rs:5095-5099, :5192-5196, :5556-5563 i rust-port/renderer/tests/label_zoom_web.rs:645 (kod testowy, poprawnie pomijany). Status L3 ODLOZONA zgodny z kodem.
- Kryterium 1 (plik:linia, strażnik czy komentarze): strona to strażnik. Komentarze `//` w part_lod.rs:1,8,25,31 i token_signs.rs:174 są pomijane przez `codeOnly` (src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs:40-46, dodane w d371e518a2 „strażnik L3 liczy wzorce tylko w kodzie”). Wada strażnika była ślepota na realne nazwy portu (absentPatterns nie obejmują small_part_cutoff/unit_batches_lod/city_batches_lod); naprawiona kontrolą podpięcia `wiringCalls`/`wiringDirs` (repin-render3-scope.json, pole L3; mjs:127-140). Wpływ na kryterium 1: spełnione.
- Kryterium 4: brak zmiany kodu Rust w 0bf9eb9 względem bazy; cargo fmt/clippy nie dotyczą.
- Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, git show gra/src/main.ts): `unitRenderer.applySmallPartLod` :44291, `cityRenderer.applySmallPartLod` :44294 — zgodne z manifestem i raportem operatora.
- Nie uruchamiano: frontend-v2-szybkie i newgame-rust-path (wymagają npm ci; zmiana dotyczy tools/*.mjs). Cargo nie uruchamiano (brak zmian w Rust).
- Sprzątanie: worktree eval usunięty (`git worktree remove --force`, `prune`), pliki tymczasowe w scratchpadzie usunięte; CARGO_TARGET_DIR nie był używany.

BLOKADY: brak blokad środowiskowych. Dwa bypassy strażnika (ustalenia 1 i 2) są wadami kodu w zakresie tematu.

RUNDY: 3/10
NASTĘPNY KROK: Operator r4 (ten sam ID) usuwa wyjątek nazwowy dla kodu testowego w katalogach produkcyjnych (ustalenie 1) i zamyka obejście aliasem (ustalenie 2); self-test zamienia negatyw „tests/ w src” na mutację FAIL; następnie Evaluator r4 i Final Control r4.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. [important] Wyjątek kodu testowego po nazwie jest za szeroki i przepuszcza produkcyjne wywołanie portu.
   - Plik:linia: src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs:59-61 (`isTestPath`: `/(^|\/)tests\.rs$|_tests?\.rs$/` oraz `/(^|\/)tests\//`), użycie w pętli wiringDirs ok. :127-137; negatyw self-testu do zmiany ok. :212-214 (`'port call only under a tests/ directory in src (test code)'`).
   - Scenariusz: plik produkcyjny rust-port/renderer/src/tests/probe.rs (lub src-tauri/src/scene/tests.rs, albo src/foo_tests.rs) zawiera `crate::gpu::part_lod::unit_batches_lod(&u, 1.0)`. Strażnik zwraca `OK`, rc=0 (sonda A zmierzona). Wywołanie produkcyjne przechodzi, czyli ten sam błąd, który FC r2 zarzucił, wraca przez inną furtkę.
   - Oczekiwana poprawka: wyjątek testowy tylko dla kodu testowego crate'ów poza src, czyli ścieżki `^rust-port/renderer/tests/` i `^src-tauri/tests/` (lub w ogóle brak wyjątku, bo wiringDirs to src i tam testy są inline). Usunąć dopasowania `tests.rs`, `*_tests.rs`, `*_test.rs` i `(^|\/)tests\/` z kontroli wiringu dla src. Jeśli inline `#[cfg(test)]` ma być wyjątkiem, wymaga to jawnej reguły, nie nazwy pliku. W self-teście zamienić negatyw `port call only under a tests/ directory in src` i pozostałe negatywy nazwowe (`tests.rs`, `*_tests.rs` w src) na mutacje oczekujące FAIL, a negatyw wywołania w rust-port/renderer/tests/ zostawić jako zielony.
   - Ponieważ ta reguła została dodana w 0bf9eb9 (nie w bazie), wada jest w zakresie tego commita: defenseNeeded=true.

2. [important] Obejście przez alias: wywołanie portu przez wskaźnik funkcji lub alias nie jest wykrywane.
   - Plik:linia: src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs:52-54 (`callRe`: wymaga `name(` bezpośrednio), :127-137 (pętla wiringu).
   - Scenariusz: rust-port/renderer/src/gpu/alias_probe.rs z `let f = crate::gpu::part_lod::unit_batches_lod; let _ = f(&u, 1.0);` → `OK`, rc=0 (sonda B zmierzona). Podobnie `use crate::gpu::part_lod::unit_batches_lod as ulod; ulod(...)`.
   - Oczekiwana poprawka: poza wywołaniem `name(` liczyć też każde inne wystąpienie identyfikatora `name` w kodzie produkcyjnym (poza `fn name(` i poza kodem testowym z ustalenia 1), albo co najmniej flagować `use ... name` i `name` bez `(` w wiringDirs. Dodać mutację self-testu dla aliasu (oczekiwany FAIL). Uwaga: to ograniczenie istnieje także przed tym commitem w sensie, że kontrola wiringu jest nowa; jeśli Operator uzna, że pełne wykrycie aliasów wykracza poza ten temat, musi to zapisać jako jawne ograniczenie w komentarzu strażnika (mjs:21-23) i w raporcie, a nie jako „wykrywa wszystkie podpięcia”.
   - Ocena: PLAUSIBLE co do realności w tym repo (dziś brak aliasów), ale kontrola deklaruje wykrywanie podpięcia, więc dokumentacja lub kod muszą to odzwierciedlać.

3. [nit] Komunikat w self-teście i komentarz nagłówka mówią „tests/ directory in src (test code)” jako poprawne zachowanie. Po poprawce ustalenia 1 zaktualizować opis, żeby nie utrwalał obejścia.

4. [nit, bez wpływu na werdykt] Polskie znaki w literałach komunikatów mjs (np. „podpięta”, „zamkniętej”, „PRZEŻYŁ”) są ponad regułą KOD-EN, która dotyczy komentarzy i nazw testów. Zostawić, jak zdecydował FC r2.

## Ocena kryteriów końca (dispatch)

| Kryterium | Pomiar | Wynik |
|---|---|---|
| 1. Raport z dowodem plik:linia: strażnik czy komentarze, poprawiona właściwa strona | Strona: strażnik (codeOnly mjs:40-46, d371e518a2; kontrola podpięcia mjs:127-140). Raport operatora r3 podaje to słowami, plik:linia tylko częściowo. | Spełnione co do strony; raport r3 wymaga uzupełnienia o plik:linia dla codeOnly |
| 2. `node tools/verify-repin-render3-scope.mjs` rc=0 | OK, rc=0 | Spełnione |
| 3. Kontrola nieosłabiona, negatyw czerwony i pokazany | Negatyw plikowy rc=1 (pokazany). Self-test 24/24, 7/7. Ale dwa obejścia rc=0 (sonda A, B) | Niespełnione (ustalenia 1 i 2) |
| 4. Brak zmiany kodu w rendererze; fmt/clippy zielone | Brak zmian Rust | Spełnione |

## Zarzuty do Operatora r4 (wymagane)
1. Zawęzić wyjątek testowy (ustalenie 1) i zamienić negatywy nazwowe na mutacje FAIL w self-teście.
2. Zamknąć obejście aliasem albo jawnie udokumentować ograniczenie (ustalenie 2), z mutacją self-testu.
3. Dopisać do raportu operatora plik:linia dla rozstrzygnięcia „strażnik vs komentarze”.
4. Po poprawce: ponownie zmierzyć rc dla `verify` (rc=0), `--self-test` (wszystkie mutacje czerwone), negatyw plikowy (rc=1), sondy A i B (rc=1).
