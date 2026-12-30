STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-T1
GOAL: `gra/tools/memory-unit-static-merge-test.cjs` przechodzi 9/9 na scalonym drzewie G1–G3, a S1 nadal czerwienieje, gdy scalanie siatek jest wyłączone.
ZMIANY/COMMIT: `gra/tools/memory-unit-static-merge-test.cjs` (tylko asercja S1 i komentarz nagłówkowy o S1). Allowlista zachowana: brak zmian w `gra/src`, modelach ani pozostałych asercjach. Commit: patrz pole `commit` w StructuredOutput (gałąź claude-wip/braz-T1, worktree /tmp/claude-0/s/652261097068/gk-int).

## Zmiana
- Asercja S1: `B.meshes < 0.4 * A.meshes` → `B.meshes <= S1_MAIN_B_MESHES` (`S1_MAIN_B_MESHES = 2729`, poziom main @ db89b3fef, ten sam scenariusz 170 żetonów), analogicznie do S2.
- Komentarz nagłówkowy (linia 10–11): opis S1 z datą decyzji właściciela 2026-12-30 i numerem dispatchu.
- Zakres: `git diff --stat`: 1 plik, 6 insercji, 2 usunięcia.

## Pomiar PRZED (stan dispatchu, asercja 40%)
- Bazowy przebieg przed zmianą asercji nie był osobno zapisany; decyzja właściciela opiera się na pomiarze A=7839 / B=2729 na main. Pomiar na scalonym drzewie G1–G3 przed edycją: nie wykonywany osobno (NIE_ZMIERZONO jako osobny przebieg przed edycją).

## Pomiar PO (scalone drzewo G1–G3 + nowa asercja)
- `cd gra && node tools/memory-unit-static-merge-test.cjs` → **9 pass, 0 fail**, WYNIK exit 0.
- S1: OK, A=6211, B=2501, limit 2729 (perTokenA 36.5, perTokenB 14.7).
- S2: OK, draw calls A=7146, B=3436, limit 4248.
- S3: OK (idle 5 px, march 0, attack 0; limit 120).
- S4: OK (picking A==B, trafienia 170/170).
- S3b: OK (zbliżenie: idle 0, march 0, attack 0, dim 0).
- S5: OK (przyciemnienie, ten sam uuid, meshe po zdjęciu = baza B 2501, undim vs baza 0 px).
- S6: OK (LOD: schowane części B == A dla każdego oddalenia, LOD A vs B 4 px, picking == bez LOD).
- S7: OK (przebudowa i usunięcie, pule puste).
- S8: OK (brak błędów strony).
- Czas run A/B: 18052 / 21571 ms.

## Mutacja (S1 musi czerwienieć przy wyłączonym scalaniu)
- Próba 1: ustawienie `UnitRenderer.staticMerge = false` w `gra/src/render/units.ts:5767`. NIE zadziałała: test sam ustawia `UnitRenderer.staticMerge = merge` (linia 56), więc wynik bez zmian (S1 OK, B=2501). Odrzucona, nie jest dowodem.
- Próba 2: wyłączenie `wantMerge` (units.ts:6120) i `if (merge) mergeUnitStaticParts` (units.ts:6937). NIE zadziałała: `_mergeDeferredToken` (units.ts:6180 → 6955) scala niezależnie od flagi; B nadal 2501. Odrzucona.
- Próba 3 (właściwa): dodatkowo `_mergeDeferredToken` zwraca od razu (`if (true) return;`). Wynik: **S1 FAIL** (`A=6211, B=6211, limit 2729`); S2 FAIL (B draw calls 7146 > 4248); S5 FAIL; 6 pass, 3 fail. Mutacja dowodzi, że asercja S1 wykrywa wyłączenie scalania.
- Po mutacji: `git checkout -- gra/src/render/units.ts`. `git status` pokazuje wyłącznie `gra/tools/memory-unit-static-merge-test.cjs`.

## Typecheck i higiena
- `cd gra && npx tsc --noEmit` → exit 0 (log: /tmp/claude-0/s/652261097068/scratchpad/tsc-braz-t1.log).
- `git diff --check` → czysto.
- Nie uruchomiono `npm run build`/`dev`. Nie uruchomiono natywnej aplikacji Tauri. Brak `npm ci` (node_modules w gra/ już były obecne w worktree).
- Cargo nie był używany (temat bez Rust); katalog `.target` nie został utworzony.

## Uwagi
- Operator w tej sesji działa na modelu Haiku 5.5 (dane środowiska), a dispatch przewiduje Sonnet. Trailer Co-Authored-By w commicie został przepisany dosłownie z dispatchu (Sonnet 5.6); właściciel powinien to znać przy przeglądzie autorstwa.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (SONNET) na commicie z tej rundy; potem Final Control. Integracja i push wyłącznie przez orkiestratora po READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
