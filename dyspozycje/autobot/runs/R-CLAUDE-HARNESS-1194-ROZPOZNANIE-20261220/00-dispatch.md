# Dispatch — R-CLAUDE-HARNESS-1194-ROZPOZNANIE-20261220 (rozpoznanie, jednoczęściowe) · runda 1/5
Źródło: kolejka Q10. Modele: Operator/Obrona/Evaluator/FC = SONNET.
BAZA: rust-port-wip/civ3-claude-20261220 = <SHA tego commitu dispatchu>.
GOAL: ustalić, skąd bierze się stała liczba 1194 różnic zgłaszana przez `npm run harness:newgame` w `src-tauri/frontend-v2` (porównanie z webem, pin 07d2fbd72) i sklasyfikować je: (a) prawdziwe braki portu (do tematów implementacyjnych), (b) oczekiwane różnice (np. placeholder mapy 8×5 zamiast generatora — MAPGEN-A w toku, jednostki/AI — SESJA-AI), (c) szum/artefakt harnessu (kolejność, znaczniki czasu, losowość), (d) inne. Podać liczby na kategorię z metodą liczenia i przykładami (plik/linia lub klucz różnicy).
Zakres: tylko odczyt kodu i uruchomienie harnessu (wynik do scratchpada runDir). Bez zmian w kodzie. Wynik: `dyspozycje/autobot/runs/R-CLAUDE-HARNESS-1194-ROZPOZNANIE-20261220/10-rozpoznanie.md` z tabelą kategorii i propozycją tematów A/B (z modelem SONNET/OPUS wg CLAUDE.md) oraz ewentualną propozycją, czy harness powinien mieć bazę oczekiwanych różnic.
ALLOWLISTA: wyłącznie ten plik raportu. Zakaz: gra/, kod.
Kryteria końca: liczby sumują się do zmierzonej łącznej liczby różnic (podaj ją; jeśli ≠ 1194 — napisz ile i dlaczego); `git diff --check`.
Commit w worktree (autor Claude <noreply@anthropic.com>, ostatnia linia tylko `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`). Bez push/merge/PR.
