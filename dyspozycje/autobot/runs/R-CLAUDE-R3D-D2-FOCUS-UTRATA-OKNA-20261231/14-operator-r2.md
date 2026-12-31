STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231 (dział D2 OKNO, pozycja D2-15)
GOAL: Okno map3d przy minimalizacji nie rysuje klatek, przy samym braku fokusu zachowuje się jak widoczna karta web, a po powrocie nie ma skoku kamery ani animacji ponad to, co robi web. Od rundy 2 (decyzja właściciela 2026-12-31, odpowiedź A) marsz jednostki w zminimalizowanym oknie idzie dalej jak dziś; GOAL „bez skoku animacji” nie obejmuje marszu.

ZMIANY/COMMIT:
- Runda 2 zmienia tylko dokumentację: dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231/tabela.md (wiersz 6 i wnioski: marsz to świadoma różnica wobec webu, decyzja właściciela) oraz ten raport 14-operator-r2.md.
- Kod produkcyjny i testy bez zmian w tej rundzie. Commit 15b2ea9230 (runtime.rs: bramka state.drawable() w tick_camera i tick_battle; map_click.rs i battle_camera.rs: po jednym nowym teście) zweryfikowany ponownie: bez zmian kodu.
- Commit rundy 2: w worktree claude-wip/d2-utrata-okna, po `git add` konkretnych plików (zakaz git add -A). SHA: patrz pole commit w StructuredOutput.
- Nie dotknięto: gra/, scene.rs, siege_tests.rs, testdata/city-attack.json, rust-port/, .github/, src-tauri/frontend-v2, lib.rs.
- Worktree nie usunięty.

TESTY:
- Weryfikacja commita 15b2ea9230 (RUSTUP_TOOLCHAIN=1.100.1, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, cargo pod flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock i timeout -k 10 900):
  - cargo test --features gpu3d --lib minimised: 2 passed, 0 failed (a_minimised_window_does_not_play_the_battle, a_minimised_window_does_not_pan_with_a_held_key).
  - cargo test --features gpu3d --lib (pełny): 401 passed, 0 failed, 14 ignored (log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231/test-full-r2.log).
  - cargo fmt --check: EXIT 0 (pusty log fmt-r2.log).
  - git diff --check: EXIT 0.
- Bramki z rundy 1 (clippy z cechą i bez, i18n check-new-code-en, bramki-przed-push szybki zestaw) nie były powtarzane: runda 2 nie zmienia kodu Rust ani plików tekstowych poza tabela.md i raportem. Ponowna weryfikacja: NIE URUCHOMIONO (zakres dokumentacyjny).
- Test lokalny i pełny zestaw bramek CI (gpu3d-lokalnie, frontend-v2, bridge-contract, src-tauri-clippy, tauri-windows, msrv): NIE URUCHOMIONO w tej rundzie; z rundy 1 pozostają jak w 10-operator-r1.md.
- Cargo: .target usunięty po bramkach (dysk). Brak natywnego uruchomienia Tauri.

BLOKADY:
- Brak blokad. Decyzja właściciela dotycząca marszu została wpisana do tabela.md jako świadoma różnica; DECISION_REQUIRED z rundy 1 jest zamknięty.
- Okno natywne, zdarzenia systemowe, Windows: NIE_ZMIERZONO (zgodnie z regułą przeciw samooszukiwaniu). Ocena tylko przez kod i testy pętli.
- Zasłonięte okno: bitwa gra dalej (zegar), kamera stoi (shown=false); zgodne z kodem, nie mierzono natywnie.

RUNDY: 2/10 (runda 2 tego ID; ostatni werdykt rundy 1: Final Control do naprawy, punkt 1 dopisku: decyzja właściciela w sprawie marszu)

NASTĘPNY KROK: Evaluator (weryfikacja tabela.md i commita rundy 2) -> Final Control -> integracja orkiestratora. Integracja z gałęziami rust-port-wip/claude-d2-*-fc (D2-69, D2-70, D2-78, D2-81, D2-93) po stronie orkiestratora.

DEPLOY/PUSH: NIE WYKONANO
