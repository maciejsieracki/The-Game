# Dispatch — R-CLAUDE-CIV2-ROZPOZNANIE-20261220 · rozpoznanie TYLKO DO ODCZYTU (jednoczęściowe)
Kontekst: paczka CIV2 z handoffu (f31449911), w `/tmp/claude-0/s/652261097068/handoff-recv/x/CIV2/` (MANIFEST.txt, HANDOFF-CIV2.md, 01-CIV2-backend-cumulative.patch, 02-civ2-session-instance.incremental.patch). Prompt przejęcia: CIV2 = najpierw backend, potem instancja sesji; BRAK patcha seed/map (1682 B, SHA 30295ab6…) — NIE odtwarzać z pamięci. Patch 02 jest identyczny z CIV1/02-civ2-session-generation.patch. Na parity-v2 (c1038bf29) jest już linia CIV3 (kandydat 078e6c5f z patchy CIV3 01–03, w tym tree fd8e8952 = wynik CIV1 03) + CIV1-A/B + mapa R4.
Model: SONNET (jeden agent; bez zmian w repo).
GOAL: rozstrzygnąć, co z CIV2 (01, 02) jest już w parity-v2, co nie, i czy brak seed/map blokuje coś realnie — z dowodami.
Zakres:
1. SHA-256 obu patchy = MANIFEST. Na 49078c976 (izolowany worktree `--detach`): apply 01, potem 02 — rc i tree (MANIFEST: BRAK potwierdzonego tree — zapisz uzyskane).
2. Porównanie z linią CIV3: czy zmiany 01/02 są zawarte w 078e6c5f / c1038bf29 (`git apply --reverse --check` na c1038bf29, porównanie hunków per plik, `git diff <tree CIV2> c1038bf29 -- <pliki>`).
3. Czego dotyczył brakujący seed/map (HANDOFF-CIV2.md, ślady w patchach/testach, rejestr na `origin/docs/tauri-autobot-register-20261212:dyspozycje/rust-port/REJESTR-RUST.md` — grep „seed”, „30295ab6”); czy obecna linia ma odpowiednik (seed mapy w CreateSession — porównaj z webem, pin 07d2fbd72, tylko odczyt).
4. Rekomendacja: (a) CIV2 w pełni zawarte — zamknąć tor, (b) brakujące elementy X do tematu implementacyjnego (allowlista, bramki), (c) blokada wymagająca dostarczenia seed/map przez GPT lub decyzji właściciela (opisz dokładnie, co zmienia).
Zakaz: commitów, push, zmian w `gra/`, odtwarzania brakującego patcha. Worktree usuń na końcu.
Raport: `10-rozpoznanie.md` (kontrakt raportu CLAUDE.md, DOMAIN: GAME, RUNDY 1/5).
