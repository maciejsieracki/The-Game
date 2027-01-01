STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PPM-MAPA-20270101 (D2-13 MENU-KONTEKSTOWE, PPM na mapie swiata, okno 3D)
GOAL: Prawy klik na mapie swiata dziala w porcie jak w web, w obu oknach, ktore pokazuja mape.
ZMIANY/COMMIT: commit b006c226791b9cb7500d2a37eee69bc1e7ddb8ff (gałąź claude-wip/d2-ppm, baza d0306b2472, wczesniej 4af1022768 po zmianie tresci tabeli zamieniony przez --amend). Allowlista: src-tauri/src/gpu3d/map_click.rs (MapMouse::Dismiss, obsluga MouseRelease/ButtonUp przycisk 2, nowy test a_right_release_drops_the_selection, zmieniona asercja w a_left_release_beside_a_held_button_is_one_click), src-tauri/src/gpu3d/runtime.rs (galąz Dismiss w click() -> clear_selection), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/tabela.md. Nie zmieniono gra/, input.js (pointerup z przyciskiem 2 juz trafia do Rust), lib.rs, frontendu. Worktree d2-13 czysty, .target i symlink node_modules usuniete.
TESTY:
- PRZED (cargo test --features gpu3d --lib map_click): 41 ok, 2 FAILED (a_left_release_beside_a_held_button_is_one_click na asercji PPM, a_right_release_drops_the_selection). Log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-PPM-MAPA-20270101/przed-map-click.log
- PO (map_click): 43 ok, 0 failed. Log: .../po-map-click.log
- PO (pelny cargo test --features gpu3d --lib): 458 ok, 0 failed, 14 ignored. Log: .../po-lib.log
- cargo clippy --features gpu3d --lib -D warnings: OK; cargo clippy --no-default-features --lib -D warnings: OK (log .../clippy.log)
- cargo fmt --check: OK po poprawce formatowania (log .../fmt2.log)
- git diff --check d0306b2472: OK
- node tools/i18n/check-new-code-en.mjs --base d0306b2472 --head HEAD: 0 trafien, kod 0
- node tools/bramki-przed-push.mjs --base d0306b2472 (bez --pelne): ZIELONE git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. CZERWONE frontend-v2-testy-node: 1 z 1015 testow, "PL: header, pl-PL date and build stamp" (src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:68). Przyczyna: test oczekuje daty /\d{2}\.\d{2}\.\d{4}/, a raport wypisuje "Data: 1.01.2027" (dzien bez zera, dzisiaj 1 stycznia). Test jest zalezny od dnia miesiaca i nie dotyka kodu tej zmiany (Rust). Nie zweryfikowano tego na bazie d0306b2472 (log: .../bramki.log, .../node-tap.log).
- Nie uruchomiono (dlugie, tylko --pelne / CI): gpu3d-lokalnie, bridge-contract (lib.rs nie zmieniany), frontend-v2.yml harnessy Chromium, tauri-gpu3d.yml na lavapipe.
- Trial merge: claude-wip/d2-kursor (D2-11) z HEAD -> czysto (git merge-tree, brak konfliktow). D2-99: brak galezi lokalnej claude-wip/d2-99 w repo, nie sprawdzono.
BLOKADY:
1. Czerwona bramka frontend-v2-testy-node, niezwiazana z ta zmiana (test zalezny od dnia miesiaca). Decyzja: czy naprawic test/formatowanie daty w tym temacie (allowlista src-tauri/frontend-v2/** dopuszcza, ale to zmiana testu poza tematem) czy zrobic to osobnym tematem. Operator nie oslabia testu.
2. Okno `main` (nie 3D): nie zbadane, NIE_ZMIERZONO. Zmiana obejmuje tylko okno 3D.
3. Brak w porcie trybu budowy (exitBuildMode, gra/src/main.ts:32356) i panelu heksa (hideHexContextPanel, :13700): galezie web to BRAK (pozycja D2-9 ULEPSZENIA-BUDOWA-OKNO i brak panelu heksa), nie zaimplementowane.
4. Galerie, animacja, podsumowanie bitwy i panel miasta przy PPM: w porcie nie ma osobnej bramki w Dismiss (web: contextmenu, main.ts:32220-32224). Dismiss dziala jak Escape. NIE_ZMIERZONO w zakresie tych stanow.
5. Natywna aplikacja Tauri i Windows: NIE_ZMIERZONO (zakaz).
6. Zmiana istniejacej asercji w a_left_release_beside_a_held_button_is_one_click (PPM po przeciaganiu: zamiast "brak zdarzen" jest "odznaczono jednostke, 1 zdarzenie stanu"). Zmiana idzie w strone web (main.ts:32354-32357), ale jest to zmiana testu, ktora musi zaakceptowac Final Control.
RUNDY: 1/10 (decyzja: przy czerwonej bramce niezwiazanej z zmiana nie zwiekszam rundy; na tym samym ID czeka decyzja wlasciciela o tescie PL daty)
NASTĘPNY KROK: decyzja wlasciciela w sprawie czerwonej bramki frontend-v2-testy-node (naprawa testu daty w tym temacie lub osobny temat). Po zielonej bramce: Evaluator i Final Control na tym samym ID. Integracja i push nie wykonane.
DEPLOY/PUSH: NIE WYKONANO
