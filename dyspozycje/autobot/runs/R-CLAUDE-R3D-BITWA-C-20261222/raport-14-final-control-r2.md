STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-C-20261222
GOAL: rysowanie BattleScene3 na GPU + wpięcie OpenBattleScenes w pętlę okna map3d
ZMIANY/COMMIT: 79feca632 (claude-wip/r3d-bitwa-c); merge-base: baza 201bef8b5 jest przodkiem. Diff vs baza: 7 plików +443/-15, wszystkie w allowliście (renderer/src, renderer/tests, src-tauri/src/gpu3d; surface.rs i gra/ nietknięte). Teza r2 (World::reload -> Ok(Option<błąd bitwy>), pętla loguje + last_error, set_map wykonywany) potwierdzona w diffie 89bb89099..79feca632.
TESTY (świeży worktree, prywatny target usunięty): src-tauri --features gpu3d --lib 64/0; clippy src-tauri --all-targets -D warnings (-A incompatible_msrv, istniejące poza zakresem) czysto; fmt OK. renderer --features gpu --test gpu_battle 3/0; renderer bez gpu 785/0; clippy renderer --features gpu -D warnings czysto; fmt OK; git diff --check OK. Pełny renderer --features gpu NIE_ZMIERZONO.
BLOKADY: brak. Uwagi: kamera overview zamiast BattleCamera, brak playbacku/cieni, silnik nie emituje RenderLayersDto.battle (poza allowlistą); komentarz gpu/decor.rs:32 „battle: separate topics" nieaktualny (kosmetyka).
RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
