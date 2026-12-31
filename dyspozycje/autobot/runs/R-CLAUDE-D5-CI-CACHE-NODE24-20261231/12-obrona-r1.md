STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-NODE24-20261231
GOAL: Żadne uses: w .github/workflows nie działa na Node 20, i pilnuje tego test.
ZMIANY/COMMIT: Baza obrony 8a3cfde3a2806314391586cb9f88f5fc6c22a0fd (claude-wip/d5-cache-node24, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cache-node24). Zmiana w tej rundzie (allowlista, tylko 1 plik kodu + raport):
  - tools/workflows-node24.test.mjs:48 — NOWY test strukturalny "every map entry cites the action.yml of its own tag": dla każdego wpisu ACTION_RUNTIMES źródło (source) kończy się na /<akcja>/<tag>/action.yml, czyli wskazuje ten sam action i tag co klucz.
  - tools/workflows-node24.test.mjs:57 — stary test "every listed entry runs on a non-forbidden runtime except the recorded Node 20 ones" PRZEMIANOWANY na "map snapshot: ... (a regression guard, not an independent proof of runtimes)"; asercja bez zmian (oczekiwany zestaw node20 = cache@v4, upload-artifact@v4).
  - dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-NODE24-20261231/12-obrona-r1.md (raport).
  SHA końcowego commita: pole `commit` wyniku StructuredOutput (raport nie może zawierać własnego SHA).
  Nie zmieniono: .github/workflows/*, tools/workflows-node24.mjs, gra/, 11-evaluator-r1.md (plik Evaluatora, nieśledzony, nie dodawany do commita).

ODPOWIEDZI NA ZARZUTY EVALUATORA (11-evaluator-r1.md, sekcja FINDINGS):
1. ODRZUCAM — zarzut nie wskazuje wady do naprawy. Evaluator w tej samej sekcji pisze: „brak wad wymagających poprawki w zakresie tematu”; w nagłówku TESTY nie ma żadnego FAIL. Dowód wejściowy: 11-evaluator-r1.md, linia „FINDINGS (brak wad wymagających poprawki; ...)”. Zmian pod ten punkt nie wprowadzono.
2. PRZYJMUJĘ — zarzut trafny: test o nazwie „every listed entry runs on a non-forbidden runtime...” sprawdzał tylko zawartość mapy. Naprawa:
   - przemianowano test na „map snapshot ... (a regression guard, not an independent proof of runtimes)” — tools/workflows-node24.test.mjs:57;
   - dodano test strukturalny sprawdzający, że źródło każdego wpisu wskazuje action.yml tej samej akcji i tagu (tools/workflows-node24.test.mjs:48);
   - komentarz w teście wprost mówi, że runs.using nie jest ponownie pobierany i że poprawność wpisów opiera się na ręcznej weryfikacji z raw.githubusercontent.com (2026-12-31).
   Dowód: `node --test tools/workflows-node24.test.mjs` → `# pass 9`, `# fail 0` (przed zmianą 8/8). Ręczna kontrola w tej rundzie: wszystkie 8 wpisów ACTION_RUNTIMES ma źródło zgodne z kluczem (OK dla actions/cache@v4/v5, checkout@v5, setup-node@v5, upload-artifact@v4/v6, dtolnay/rust-toolchain@1.88.0/1.100.1).
3. PRZYJMUJĘ (nota, bez zmiany kodu) — wymagania runnera i zmiany łamiące zweryfikowano niezależnie w tej rundzie, czytając README z web (curl https://raw.githubusercontent.com/..., 2026-12-31):
   - actions/cache v5 README: linia 21 „runs on the Node.js 24 runtime and requires a minimum Actions Runner version of `2.327.1`”; linia 44 „Requires a minimum Actions Runner version of `2.327.1`”; linia 36 (sekcja o nowym serwisie cache) wymaga runnera ≥ 2.231.0 — 2.327.1 jest wyższe, więc obowiązuje wyższe.
   - actions/upload-artifact v6 README: linia 45 „now runs on Node.js 24 (`runs.using: node24`) and requires a minimum Actions Runner version of 2.327.1”; linia 71 „On self hosted runners, additional firewall rules may be required”.
   - Spis runnerów w repo: wszystkie `runs-on:` to `ubuntu-latest` lub `windows-latest` (hostowane); grep `self-hosted` w .github/workflows nie zwraca trafień. Wymóg 2.327.1 jest więc spełniony przez hostowane runnery, a reguła firewall dla self-hosted nie dotyczy tego repo.
   - Lista zmian łamiących cache v5 w README nie wymienia zmian nazw inputów; nazwy inputów v4 i v5/v6 są identyczne (potwierdzone przez Evaluatora).
   - Nota dla Final Control (nie wada): upload-artifact README linia 54 mówi, że v4+ nie jest obsługiwane na GitHub Enterprise Server. Repo działa na github.com (dispatch nie wskazuje GHES); jeśli projekt kiedykolwiek miał działać na GHES, podbicie do v6 wymagałoby osobnej decyzji. Do DECYZJI CZŁOWIEKA tylko w tym wariancie; obecnie nie blokuje.
   - Realny przebieg na GitHub Actions nadal poza tematem (brak push).

TESTY (po zmianie, w worktree):
  - `node --test tools/workflows-node24.test.mjs` → pass 9, fail 0.
  - `node tools/workflows-node24.mjs` → `OK: 73 uses: reference(s) in 13 workflow file(s), no forbidden runtime`.
  - `actionlint .github/workflows/*.yml` → exit 0.
  - `git diff --check` → exit 0.
  - KOD-EN: grep na polskie znaki w tools/workflows-node24.test.mjs → brak trafień (nowy komentarz po angielsku).
  - Cargo/npm: nie użyte (INFRA, brak zmian w Rust/frontend); katalog CARGO_TARGET_DIR nie powstał.

BLOKADY: brak twardych. Notatki: nota 3 (GHES), realny CI poza tematem.
RUNDY: 1/10 (ostatni werdykt Evaluatora: PASS-WITH-NOTES; decyzja wymagana: brak)
NASTĘPNY KROK: Evaluator R2 na nowym commicie (weryfikacja nowego testu strukturalnego i przemianowania), potem Final Control; integracja orkiestratora poza zakresem Obrony.
DEPLOY/PUSH: NIE WYKONANO
