STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231 (D2-71)
GOAL: Najazd na gwiazdki weterana w oknie map3d pokazuje tę samą podpowiedź co web, dla własnych i obcych jednostek.
ZMIANY/COMMIT: 36bab0ede2 (kod, tabela.md) i następny commit z tym raportem, gałąź claude-wip/d2-weteran. Worktree nie usunięty.
- src-tauri/src/gpu3d/runtime.rs: `World::hover_veteran` w `map_input` (MouseMove, CursorLeft). Brak podpowiedzi pod bitwą, wyborem "miasto czy jednostka" i panelem miasta. Zdarzenie idzie tylko, gdy treść lub pozycja się zmienia. Testy pętli okna.
- src-tauri/src/gpu3d/hint.rs: `VeteranTip` (klucz poziomu, procent z `VETERAN_BONUS_FRAC` silnika, kursor) i warstwa `veteranTip` w `Overlay`; bitwa ją zdejmuje.
- src-tauri/src/gpu3d/state_event.rs, mod.rs: `MainEvent::VeteranTip` trafia do okna nad mapą, nie do `main`.
- src-tauri/frontend-v2/src/battlePanels/veteranTip.ts (nowy), page.ts, page.veteran.test.mjs (nowy): wygląd i położenie jak `main.ts:2141-2163` (z-index 325, max-width 280 px, +14/+14 px, `textContent`, bez myszy).
- locales/pl i en/ui-cards2.ftl: NAPRAWIONY błąd z rundy 5. W pl klucze były wpisane dwa razy, pierwsza kopia uszkodzona ("{ $pct } 0o ataku", ucięty koniec). `harness:i18n` tego nie wykrył. Usunięto też nieużywany klucz `veteran-level-rekrut` (Rekrut nie ma gwiazdek, web daje pusty tekst, `veteran.ts:195`).
- tabela.md (kryterium 1).

Web rozstrzyga całość (pin 07d2fbd72): kiedy `main.ts:32242-32260`, mouseleave `:32345`, wybór gwiazdek `units.ts:5952-5980`, tekst `veteran.ts:189-205`, wygląd `main.ts:2141-2163`. Web liczy poziom z `battlesSurvived`; port liczy go z liczby gwiazdek (`min(3, wins)`), co daje te same wartości, więc ramka bez zmian wystarcza także dla obcych.

TESTY (wszystkie po zmianach; Rust 1.100.1):
- `cargo test --features gpu3d --lib`: 490 passed, 0 failed, 14 ignored (po rundzie 4: 485 passed).
- `cargo clippy --all-targets -- -D warnings`, z cechą gpu3d i bez: kod 0. `cargo fmt --check`: kod 0.
- Nowe testy pętli okna (`runtime.rs`, prawdziwy `map_input` przez `WindowInput::MouseMove` / `CursorLeft`, wynik przez `send_to_main`; fixtura: zapis gry z wpisanym `battlesSurvived`):
  - `cursor_on_veteran_stars_shows_and_hides_the_tooltip`: własna (3 gwiazdki) i widoczna obca (2), pozycja w CSS px, brak powtórki w tym samym punkcie, zejście z gwiazdek, wyjście z okna.
  - `hidden_cut_and_covered_stars_give_no_tooltip`: obca we mgle (przemiatanie kursorem nic nie daje), wybór "miasto czy jednostka", gwiazdki odcięte przez LOD.
- Cofnięcie wpięcia w `map_input` (kopia pliku, potem przywrócona): test `cursor_on_veteran_stars_…` czerwony ("tooltip").
- Testy stanu i trasy: dwa w `hint.rs`, jeden w `mod.rs`.
- frontend-v2: `node --test` wszystkich `*.test.mjs` z src i tools: 1057 pass, 0 fail, 7 skipped; `tsc`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0. `page.veteran.test.mjs` porównuje tekst i atrybut style z funkcjami wyciętymi z pinu.
- `check-new-code-en --base 95b4b156… --head 36bab0ede2`: 0 trafień, kod 0.
- `git diff --check 6c416c64a0 HEAD` (względem scalonego wip): kod 0.
- `node tools/bramki-przed-push.mjs --base 95b4b156…`: kod 1 (CZERWONA). Jedyna czerwona: `git-diff-check`, białe znaki w `runs/R-CLAUDE-D5-HARNESS-K08C-MUTANTY-20261231/12-obrona-r1.md` (cudzy plik scalony z wip; dopisek rundy 5: nie reagować). `actionlint`: NIE SPRAWDZONO (brak narzędzia). Długie bramki (`--pelne`) nie uruchamiane; zielone m.in. `bridge-contract-engine`, `frontend-v2-testy-node`, `testdata-gen-testy`.

Próbne scalenia (`git merge-tree`): tip `origin/rust-port-wip/civ3-claude-20261220` (75919bf0a0) i `claude-wip/d2-mgla` bez konfliktów. `claude-wip/d2-obce-miasto` i `claude-wip/d2-marsz-r2`: konflikty w `gpu3d/runtime.rs` i `gpu3d/state_event.rs`; integracja rozstrzyga je przy scalaniu.

BLOKADY: brak.
Uwagi dla Evaluatora:
- NIE_ZMIERZONO: natywne okno, Windows, X11 z i bez kompozytora, prawdziwy webview (położenie dymka nad mapą, czas tworzenia okna nakładki przy pierwszym najechaniu).
- Dymek korzysta z okna paneli nad mapą, więc na Waylandzie go nie będzie (to samo ograniczenie co komunikaty D2-70, `panel_window.rs`).
- Dymek nie odświeża się bez ruchu myszy (jak w webie, który reaguje na mousemove i mouseleave).
RUNDY: 6/10
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
