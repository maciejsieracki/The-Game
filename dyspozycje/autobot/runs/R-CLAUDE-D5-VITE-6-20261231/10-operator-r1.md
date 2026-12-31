# 10-operator-r1 — R-CLAUDE-D5-VITE-6-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-VITE-6-20261231
GOAL: D5-133/139 (wariant A): src-tauri/frontend-v2 na vite 6.4.6 + esbuild 0.25.12; gra/ bez zmian; build.target jawnie zachowany.
ZMIANY/COMMIT: allowlista = src-tauri/frontend-v2/package.json, src-tauri/frontend-v2/package-lock.json (+ katalog runu). vite.config.ts NIEZMIENIONY: build.target był już jawnie `es2020` przed zmianą, więc efektywny target pozostaje identyczny. Commit: SHA podany w polu report/summary wyniku operatora (commit na claude-wip/d5-vite6).

## Zmiany
- devDependencies: `vite` 5.4.21 → 6.4.6; `esbuild` 0.21.5 → 0.25.12 (pin dokładny, `npm install --save-dev --save-exact`). vite 6.4.6 wymaga `esbuild ^0.25.0`, więc npm deduplikuje do 0.25.12 (`npm ls`: `vite@6.4.6 → esbuild@0.25.12 deduped`).
- package-lock.json: lockfileVersion 3 bez zmiany; diff 249+/132- (wpisy vite/esbuild i ich zależności).
- Nie dotknięto gra/, vite.config.ts, kodu źródłowego ani WERSJE.md.

## K1 — pakiety i audyt
- Przed: `npm audit` = 3 zgłoszenia: vite CRITICAL (<=6.4.5, direct), esbuild MODERATE (<=0.24.2, direct), parse5 HIGH (7.0.0–8.1.0, transitive, nie direct).
- Po: `npm audit` = 1 zgłoszenie: parse5 HIGH (transitive, nie vite/esbuild). Zgłoszeń vite/esbuild brak. K1 spełnione.
- parse5 pozostaje poza zakresem tego tematu (osobny D5-134a PARSE5-ENTITIES-MAJOR, dev-only).

## K2 — build.target i webview
- vite.config.ts:14 — `target: 'es2020'` (jawnie, bez zmian, przed i po).
- Przed/po build (vite build do katalogu poza repo, katalog scratchpad): 59 plików w obu wariantach; ta sama lista plików, ten sam zestaw styli CSS i obrazów (identyczne bajty), `index.html` różni się tylko nazwą chunku wejściowego (hash).
- Różnice JS: zmieniają się hashe nazw chunków (oczekiwane) oraz helper preload vite 6 (`Promise.allSettled` zastąpiony lokalną implementacją `Promise.all` z mapowaniem status/value) — nie jest to nowa składnia ponad es2020.
- Skan składni ES2021+ (`??=`, `||=`, `&&=`, `static {`, `#x in`, separatory `1_000`) w wyjściu po zmianie: 0 trafień (tak samo jak przed). Liczba `?.` 556 przed i po. Minimum webview nie rośnie.
- CSS: pliki CSS bajt-identyczne przed/po (cssTarget bez zmian).

## K3 — bramki (exit codes)
| bramka | przed | po |
|---|---|---|
| typecheck (`tsc --noEmit`) | 0 | 0 |
| check (wszystkie skrypty weryfikacyjne) | 0 | 0 |
| test:i18n | 0 | 0 |
| node --test (94 pliki *.test.*) | 0 (910 testów, 904 pass, 0 fail) | 0 (910 testów, 904 pass, 0 fail) |
| harness:i18n | 0 | 0 |
| harness:newgame | 0 | 0 |
| vite build poza repo (outDir w scratchpad) | 0 | 0 |

Czasy vite build (real / user CPU, 3 próby, na 4 rdzeniach z innymi tematami):
- przed: 2.995/3.863, 2.845/3.661, 2.780/3.766 s
- po: 2.519/3.202, 3.151/3.263, 3.025/3.258 s
Brak istotnej regresji; czas CPU nieco niższy po zmianie (szum zrównoważony przez równoległe tematy).

## Procedura i izolacja
- Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-vite6 (gałąź claude-wip/d5-vite6). `npm ci` w src-tauri/frontend-v2 tego worktree (node_modules ignorowany przez git).
- Cargo nie był uruchamiany w tym temacie: brak CARGO_TARGET_DIR do usunięcia (sprawdzone: brak katalogu `.target`).
- Katalogi wyjściowe build w scratchpad usunięte po pomiarach.
- `git diff --check`: czysto. `git status`: tylko package.json i package-lock.json (oraz raport tego runu).

## BLOKADY
- Brak blokad dla zakresu K1–K3.
- Notka: parse5 HIGH w `npm audit` pozostaje (transitive, poza allowlistą tego tematu).

## DECISION_REQUIRED
Brak.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator R-CLAUDE-D5-VITE-6-20261231 (runda 1) — weryfikacja K1–K3 na commicie w claude-wip/d5-vite6.
DEPLOY/PUSH: NIE WYKONANO
