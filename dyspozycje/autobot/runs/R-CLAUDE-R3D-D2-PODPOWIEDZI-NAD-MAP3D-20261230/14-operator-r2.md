STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70), runda 2/10, rola: Operator
GOAL: po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## ZMIANY/COMMIT

Gałąź `claude-wip/d2-podpowiedzi`, początek rundy `585f79329b`. Raporty są osobnym commitem nad poniższymi.

- `90485118ac`: scalenie `origin/rust-port-wip/civ3-claude-20261220`, pobranego na starcie rundy (`aa0c21526c`, nowszy niż `7fe290dc01` z Final Control).
- `51c593cea3`: poprawka napisów pauzy i jej test.

Zarzuty Final Control:

1. Zrobione. Jedyny konflikt to `battlePanels/page.ts`, rozwiązany z zachowaniem obu stron: importy i pola `Panels` z obu; w `report()` `panels.push(minimap.element, ...layer.shown())` przy `known.tempo`, potem `panels.push(...hint.shown())`; w `draw()` `hint.translate()`, `hint.update(..)`, potem `minimap.reset(); layer.reset();`; oba montowania.
2. Zrobione w `src-tauri/src/gpu3d/mod.rs`, test `a_message_and_the_panels_reach_the_window_over_the_map`: dopisane `turn`, `labels`, `camera`, `card`, `cursor` (w commicie scalenia, żeby się kompilował). Błędu E0063 nie odtwarzałem przed poprawką, to pomiar Final Control.
3. Zrobione. `battleLayer.ts`, `reset()` ukrywa `pauseHud` i `pauseBadge`. Nowy przypadek w `page.hint.test.mjs`: `a battle in pause ends without a state, then a message: only the message is seen` (przed komunikatem oba napisy są widoczne, po nim widać tylko komunikat, po jego czasie nic).

Zakres tematu względem scalonego wip (`git diff aa0c21526c HEAD`): 25 plików przed dołożeniem raportów, wszystkie w allowliście. Zachowanie z rundy 1 bez zmian.

## TESTY (Rust 1.100.1, na `51c593cea3`)

Czerwienienie zarzutu 3 (poprawka cofnięta przez kopię pliku, potem przywrócona):

| Stan `battleLayer.ts` | `node --test src/battlePanels/*.test.mjs` |
|---|---|
| bez poprawki | 34 pass, 2 fail: nowy przypadek (widoczne `\|\| PAUZA (P)` i `\|\| PAUZA`) oraz następny test w pliku, bo przerwany przypadek zostawia niewykonany timer |
| z poprawką | 36 pass, 0 fail |

- `cargo test --locked --features gpu3d --lib`: 406 passed, 0 failed, 13 ignored (runda 1: 392/0/11, przyrost pochodzi głównie ze scalonego wip).
- `tools/gpu3d-filtr.mjs --baza aa0c21526c` (cały zestaw, `REQUIRE_GPU=1`, szeregowo): ZIELONA, 406 testów.
- `cargo clippy --locked --all-targets -- -D warnings` z cechą `gpu3d` i bez: kod 0. `cargo fmt --check`: kod 0.
- `git diff --check aa0c21526c..HEAD`: kod 0.
- frontend-v2: `typecheck`, `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0. `node --test` z jawną listą 90 plików: 871 testów, 865 pass, 0 fail, 6 skip (w tym `testdata-gen.test.mjs`).
- `rust-port/i18n`, `cargo test --locked --all-targets`: 6 passed.
- `node tools/bramki-przed-push.mjs` (baza domyślna, wip `aa0c21526c`): kod 0, szybkie bramki zielone. Długich to narzędzie nie uruchamia; `gpu3d-lokalnie`, testy node, clippy i testy i18n wykonane osobno (wyżej). `bridge-contract-cjs` NIE URUCHOMIONO (temat nie zmienia `lib.rs`); robi CI.
- `check-new-code-en.mjs`: `--base 84bef022…` i `--base aa0c21526c`: 0 trafień, kod 0 (po 10 ostrzeżeń nieblokujących).

## Uwagi i ograniczenia

1. W trakcie rundy wip przesunął się na `ba3deb8f51`. Nowe commity to same wpisy rejestrów i zadań (brak zmian w `src-tauri`, `locales`, `rust-port`, `tools`, `.github`); `git merge-tree` z nim: czyste. Nie scalałem drugi raz.
2. Drogę z gry do zarzutu 3 (pauza, wczytanie innej gry, odrzucony klik) znam z czytania kodu; test odtwarza na stronie ciąg stanów, który ta droga wysyła.
3. Natywne okno, Windows, brak fokusu i przepuszczanie myszy: NIE_ZMIERZONO. Zrzuty z rundy 1 nie były powtarzane (`mapHint.ts` bez zmian).
4. `13-final-control-r1.md` leżał w worktree niezatwierdzony; dołączam go bez zmian do commita z tym raportem.

BLOKADY: brak.
RUNDY: 2/10.
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO.
