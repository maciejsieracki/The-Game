# Dispatch — R-CLAUDE-CIV4-P513-ROZPOZNANIE-20261220 · rozpoznanie TYLKO DO ODCZYTU (jednoczęściowe)
Kontekst: handoff `handoff/tauri-claude-2026-12-20` (f31449911), paczka CIV4, rozpakowana w `/tmp/claude-0/s/652261097068/handoff-recv/x/CIV4/` (MANIFEST.txt, HANDOFF-CIV4.md). Prompt przejęcia: wariant CIV4 P5.13 = c8fd76cf → a19e3e4 → a740f393; nie nakładać wariantów; nie odtwarzać brakujących plików z pamięci. c8fd76cf7 („W9 A: włącz kwalifikację machin w pustym oblężeniu…”) jest przodkiem parity-v2 c1038bf29.
Model: SONNET (jeden agent; rozpoznanie bez zmian w repo).
GOAL: rozstrzygnąć, czym jest P5.13, czy jest już w parity-v2 (w całości/części/inaczej), i co trzeba zrobić, żeby go zintegrować na c1038bf29 — z dowodami, bez zmian w repo.
Zakres:
1. SHA-256 obu patchy p513 = MANIFEST. W izolowanym worktree `--detach` na c8fd76cf: `git apply --check` + apply 01 → tree be150b56… (MANIFEST), 02 → tree a9edab31… (MANIFEST; porównaj prefiksy). Czy commity a19e3e4/a740f393 istnieją na zdalnym (`git fetch origin <sha>` / `git cat-file`)?
2. Co zmieniają (pliki, cel, testy) — przeczytaj HANDOFF-CIV4.md i diffy; czy dotyczą Rust (`rust-port/**`, Sonnet) czy renderera (`rust-port/renderer`, Opus).
3. Relacja do parity-v2 c1038bf29: `git log c8fd76cf..c1038bf29 -- <pliki z patchy>`; czy zmiany są już obecne (np. `git apply --reverse --check` na c1038bf29, porównanie hunków); czy patche nakładają się na c1038bf29 (`git apply --check`, `-3`).
4. Odpowiednik w webie (pin 07d2fbd72, `git show`/`git grep`, tylko odczyt), jeśli dotyczy gameplay.
5. Rekomendacja: (a) już zintegrowane — nic do zrobienia, (b) nałożyć na c1038bf29 jako temat implementacyjny A/B (z proponowaną allowlistą i bramkami cargo), (c) konflikt wymagający decyzji.
Zakaz: commitów, push, zmian w `gra/`, ręcznego rozwiązywania konfliktów. Worktree usuń na końcu.
Raport: `10-rozpoznanie.md` (kontrakt raportu CLAUDE.md, DOMAIN: GAME, RUNDY 1/5).
