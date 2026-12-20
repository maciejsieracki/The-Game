# Dispatch — R-CLAUDE-SESJA-AI-ROZPOZNANIE-20261220 (rozpoznanie, tylko odczyt, jednoczęściowe) · runda 1/5
Źródło: task Q13 (SESJA-AI-A), luki z MAPGEN-C („pozycje AI”). Modele: SONNET.
BAZA: rust-port-wip/civ3-claude-20261220 = SHA commitu tego dispatchu.
GOAL: mapa 1:1 tego, co web (pin 07d2fbd72, `git show 07d2fbd72:gra/src/...`) robi przy starcie nowej gry z rywalami AI i miastami-państwami (liczba z ustawień `civ_types_count`/`city_states_count`, wartości domyślne — w tym czy port ma 0 zamiast 1/2 (task Q27), wybór cywilizacji, rozmieszczenie stolic przez findBestPlayerStartHex/odległości, jednostki startowe, stan dyplomacji), wobec stanu portu (`rust-port/engine/src/playable.rs` `PlayableGame::new`, `bridge.rs`, `params`, `data/ui-params.json`). Wynik: tabela web↔port (plik:linia obu stron), lista brakujących elementów i plan tematów implementacyjnych A/B z allowlistami i kryteriami końca (bez decyzji produktowych; gdzie web nie rozstrzyga — oznacz jako pytanie ABC).
ALLOWLISTA: tylko `dyspozycje/autobot/runs/R-CLAUDE-SESJA-AI-ROZPOZNANIE-20261220/10-rozpoznanie.md`. Bez cargo, bez zmian kodu.
Kryteria końca: każda teza z odwołaniem plik:linia; `git diff --check`.
Commit w worktree (autor Claude <noreply@anthropic.com>, ostatnia linia tylko `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`). Bez push/merge/PR.
