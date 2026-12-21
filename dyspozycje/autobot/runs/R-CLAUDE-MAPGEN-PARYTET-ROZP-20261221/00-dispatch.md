# 00-dispatch — R-CLAUDE-MAPGEN-PARYTET-ROZP-20261221 (rozpoznanie, tylko odczyt, jednoczęściowe)

DOMAIN: GAME · Operator/Evaluator/FC: SONNET · BAZA: rust-port-wip/civ3-claude-20261220 @ 21f0926e0

## GOAL
Rzetelny stan generatora map portu vs web (pin 07d2fbd72, gra/src/** przez git show/grep):
które funkcje web (generateMap, gen-helpers, rivers, villages, deposits, coast, findBestPlayerStartHex, topUpRiverGridCoverage itd.)
mają wierny port w rust-port/engine/src/domain/mapgen/* i map_generator.rs, które są PRZEŁĄCZONE w sesji
(playable_map_gen.rs / PlayableGame::new), a które brakują. Wynik: tabela funkcja web (plik:linie) | port (plik:linie) | przełączone w sesji T/N | testy | luka,
oraz uporządkowany plan tematów A/B do domknięcia (z zależnościami, uwzględniając istniejące zadania Q53 MAPGEN-D2, Q54 E1, Q65 M07C..M18, Q68 M08-B, Q69 M07E2 — zweryfikuj, które są już zrobione w kodzie).

## ZROBIONE (nie powtarzać)
MAPGEN-A/B/C/D1-B, M08-C, M13-B (villages.rs) — zweryfikuj tylko ich stan.

## Wynik
Raport w runDir + kopia `dyspozycje/autobot/runs/R-CLAUDE-MAPGEN-PARYTET-ROZP-20261221/ROZPOZNANIE.md`. Bez zmian kodu, bez cargo build (dozwolone grep/git show).
