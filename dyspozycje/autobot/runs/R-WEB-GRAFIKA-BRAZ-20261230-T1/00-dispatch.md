# R-WEB-GRAFIKA-BRAZ-20261230-T1 — próg S1 testu scalania wg poziomu main

DOMAIN: GAME
GOAL: `gra/tools/memory-unit-static-merge-test.cjs` przechodzi 9/9 na scalonym drzewie G1–G3, a S1 nadal czerwienieje, gdy scalanie siatek jest wyłączone.

## Decyzja właściciela (2026-12-30, formularz ABC, opcja „Zmień test”)
Asercja S1 (linia ok. 190) zamiast `B.meshes < 0.4 * A.meshes`: `B.meshes <= 2729` (liczba siatek w żetonach B na main @ db89b3fef, ten sam scenariusz 170 żetonów).
Zmierzone po scaleniu G1–G3: A=6211, B=2501. Na main: A=7839, B=2729.

## Zakres (allowlista)
- `gra/tools/memory-unit-static-merge-test.cjs`: tylko S1 i komentarz nagłówkowy o S1 (z datą i decyzją, jak przy S2).
- `dyspozycje/autobot/runs/R-WEB-GRAFIKA-BRAZ-20261230-T1/**`
Nic więcej: żadnych zmian w modelach, scalaniu ani pozostałych asercjach.

## Testy
1. `cd gra && npm ci && node tools/memory-unit-static-merge-test.cjs` → 9/9, liczby A/B w raporcie.
2. Mutacja: tymczasowo wyłącz scalanie (tak jak test buduje wariant A) i pokaż, że S1 czerwienieje; przywróć, `git diff` czysty poza allowlistą.
3. `npx tsc --noEmit`.
Zakaz `npm run build` i `npm run dev`. Bez pushu i deployu.
