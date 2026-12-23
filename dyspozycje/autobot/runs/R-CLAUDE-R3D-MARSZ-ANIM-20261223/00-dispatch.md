# R-CLAUDE-R3D-MARSZ-ANIM-20261223 — dispatch (runda 1)

DOMAIN: GAME (3D okno map3d) · MODEL: OPUS low wszystkie etapy · BAZA: tip rust-port-wip/civ3-claude-20261220 (5f44dc5ba)

## GOAL
Ruchy jednostek wykonywane poza bezpośrednim MoveUnit gracza (marsze/kontynuacja ścieżek w AdvanceTurn, ruchy AI widoczne dla gracza) animują się w oknie map3d tak samo jak w webie — o ile web je animuje. Najpierw ustal w webie (pin 07d2fbd72, gra/src/main.ts: startAnimatedMove ~:31542/:32111, obsługa końca tury ~:43618-43666), które ruchy końca tury web animuje, a które przeskakuje. Implementuj dokładnie to; czego web nie animuje — zostaje bez animacji (udokumentuj w raporcie).

Kontekst: temat RUCH-SCIEZKA (merge 5f44dc5ba) dał PlayerMoveRecord{seq,unit_id,from,path} tylko dla MoveUnit; FC wskazało, że marsze z AdvanceTurn przeskakują.

## Kryteria końca
1. Raport z dowodem z webu (plik:linia) — co web animuje po końcu tury.
2. Odpowiednie ruchy z AdvanceTurn dostarczają ścieżki do okna (bez zmiany JSON mostu, jeśli to możliwe; rekordów nie zapisywać w sejwie).
3. Test sesji: marsz kontynuowany w AdvanceTurn → animacja przez pełną ścieżkę (t0, t_mid, koniec) albo, jeśli web nie animuje, test że żeton stoi na celu bez animacji.
4. Bramki: rust-port/engine `cargo test --lib`, `--test bridge_contract`, `--test p4_1h_move_q6`; src-tauri `cargo test --features gpu3d --lib` (bez filtra); fmt, `git diff --check`; clippy (znany incompatible_msrv bridge.rs:34 dopuszczalny).

## Allowlista
rust-port/engine/src/**, rust-port/engine/tests/**, src-tauri/src/gpu3d/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-MARSZ-ANIM-20261223/**

## Zakazy
Bez gra/, bez push/merge/deploy, bez uruchamiania aplikacji natywnej. CARGO_TARGET_DIR w worktree, usunąć po bramkach.
