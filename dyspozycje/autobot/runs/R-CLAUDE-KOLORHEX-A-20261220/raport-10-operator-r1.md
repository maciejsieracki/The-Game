STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-KOLORHEX-A-20261220
GOAL: kolorHex z katalogu Rust walidowany (#rrggbb/#rgb) przed wejściem do style medalionu; brak wstrzyknięcia CSS.
ZMIANY/COMMIT: src-tauri/frontend-v2/src/ui/newGameFlow.ts (eksport civMedallionBorderDecl, użyty w civMedallionHtml; wcześniej escHtml(kolorHex) — escHtml nie chroni przed `red;background:url(x)`), nowy test src/ui/newGameFlow.kolorhex.test.mjs, tools/repin-ui3-manifest.json (poza allowlistą, konieczne dla `npm run check`: nowe SHA/bytes + wyjątki onlyPort; precedens ddf2f7a37). Web (07d2fbd72 newGameFlow.ts:663) wstawia kolorHex bez walidacji -> fallback = brak deklaracji. Część B (Rust): kolor_hex to String bez walidacji formatu w civilizations.rs:92 — Rust nie gwarantuje formatu, więc B ma sens.
TESTY: PRZED: tsc=0, check=0, node --test 42/42. PO: tsc=0, check=0 (niezgodnych=0), node --test 45/45 (3 nowe), git diff --check=0. Mutacja (przywrócenie fallbacku z surową wartością) -> 2 testy padają. run-newgame-rust-path.mjs wymaga --pin-dir (niedostępny) — NIE_ZMIERZONO, nowy test obok.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
