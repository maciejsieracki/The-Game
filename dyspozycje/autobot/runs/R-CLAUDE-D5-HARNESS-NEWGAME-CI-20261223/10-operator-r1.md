# 10-operator-r1 — R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223
GOAL: harness:newgame działa jako krok frontend-v2.yml, albo jest dowiedzione, dlaczego jeszcze nie może.
ZMIANY/COMMIT: allowlista = `.github/workflows/frontend-v2.yml` (+18 linii, dwa nowe kroki na końcu joba) oraz katalog runs tematu (`10-operator-r1.md`, `k2-timing-r1.tsv`). Commit: SHA w polu `commit` zwrotu (commit na gałęzi `claude-wip/d5-harness-newgame-ci`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-harness-newgame-ci`). Zmian w harnessie, `gra/` i innych plikach nie wykonano. Harness nie wymagał żadnych zmian w path-filtrach (patrz K1).

## Pomiar PRZED (1 bieg, przed zmianą workflow)
- `npm run harness:newgame` w worktree, PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright, PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers (Chromium HeadlessChrome 159).
- Wynik: `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0`, EXIT 0.
- Czas: real 64.9 s, user 21.0 s, sys 10.3 s. Obciążenie (load1) przed biegiem 2.0 (inne tematy na 4 rdzeniach).

## K1 — wymagania i checkout płytki: PASS
Wymagania harnessu (ustalone z kodu `run-newgame-current.mjs`, `run-repin-ui2f.mjs`, `build.mjs`, `chromium-path.mjs`, `mutate-repin-ui2f.mjs`):
1. Obiekt pinu weba `86d510c667268880414d693532ca012c9310589e` (domyślny `NEWGAME_PIN=86d510c66`) — `git archive <PIN> gra/src gra/data`. Nie ma go w płytkim checkoutcie.
2. Przeglądarka Chromium z `PLAYWRIGHT_BROWSERS_PATH` (krok „Instalacja Playwright” już jest przed krokiem mapy; ten sam wzorzec env co `harness:mapa-duza`).
3. `PLAYWRIGHT_DIR` (w CI: `pw-tool/node_modules/playwright`).
4. `node_modules` w `src-tauri/frontend-v2` (`npm ci`, już w jobie).
5. `locales/` w katalogu głównym repo (`src/i18n` → `../../../../locales`; `build.mjs` → `REPO_LOCALES`). Objęte path-filtrem `locales/**`.
6. Pliki `tools/dom-harness/*` i `src/**` — objęte `src-tauri/frontend-v2/**`.
Brak innych zależności zewnętrznych poza siecią do `origin` (git fetch).

Dowód na płytkim klonie (`git clone --depth=1 --branch claude-wip/d5-harness-newgame-ci`, rozmiar historii: 1 commit, `.git/shallow` obecny):
- Bez dociągnięcia pinu: harness EXIT 2 (`git archive 86d510c66` nie powiódł się — obiektu brak; cache w katalogu tymczasowym wyłączony przez osobny TMPDIR).
- `git fetch --no-tags --depth=1 origin 86d510c667268880414d693532ca012c9310589e`: EXIT 0; `gra/src/ui/newGameFlow.ts` i `gra/data/ui-params.json` obecne w pinie.
- Po dociągnięciu (czysty TMPDIR, `npm ci`): `npm run harness:newgame` EXIT 0, `oczekiwane=124 known_bug=6 nieoczekiwane=0`, JSON `--out` o tym samym sha256 co biegi worktree; real 129.4 s, user 27.8 s.

Wniosek K1: krok wymaga dociągnięcia pinu jak w `rust-engine.yml` („Fetch web pin object”). Path-filtry nie wymagają uzupełnienia: wszystkie czytane pliki (`src-tauri/frontend-v2/**`, `locales/**`) już są w filtrach; `gra/` nie jest czytane z HEAD, tylko z pinu (stała, więc zmiana `gra/` w HEAD nie zmienia wyniku).

Uwaga (NOTE, bez zmiany): pin jest zapisany w trzech miejscach — `NEWGAME_PIN` (krótki `86d510c66`) w `tools/dom-harness/run-newgame-current.mjs`, pełny SHA w `frontend-v2.yml` i komentarz w workflow. Zmiana pinu w skrypcie wymaga zmiany workflow.

## K2 — stabilność: PASS
10 kolejnych biegów `npm run harness:newgame -- --out <plik>`, sekwencyjnie (bez równoległości, żeby nie zanieczyszczać czasów), na niezmienionym harnessie.
- EXIT: 10/10 = 0.
- Każdy log: `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0`.
- JSON `--out`: sha256 identyczny w 10/10 — `2487184883d447ebb6a392ee528a92eb905bbd56417cde4528d71f9bc087ca56`.
- Wall: min 76.5 s / mediana 125.1 s / max 165.6 s. Obciążenie (load1 na starcie biegu) 4.6 → 14.9 (inne tematy na 4 rdzeniach); czas rośnie z obciążeniem.
- User CPU: min 21.2 s / mediana 25.4 s / max 26.4 s. Sys: 10.5–12.0 s.
- Szczegóły: `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223/k2-timing-r1.tsv`.

Różnica czasów wall wynika z obciążenia maszyny, nie z niestabilności wyniku (wynik i CPU są stałe).

## K3 — krok w frontend-v2.yml: WYKONANO (czas: oszacowanie, nie pomiar CI)
Dodane na końcu joba (po „Harness mapy 168x120”), żeby nie zmieniać istniejących kroków i użyć Playwright zainstalowanego wcześniej w jobie:
- `Fetch web pin object (newgame)` — `working-directory: .`, `git fetch --no-tags --depth=1 origin 86d510c6…589e` + `git cat-file -e …:gra/src/ui/newGameFlow.ts`.
- `Harness nowej gry (newgame, Chromium)` — `run: npm run harness:newgame`, env jak w kroku mapy (PLAYWRIGHT_BROWSERS_PATH, PLAYWRIGHT_DIR). Bez `continue-on-error`, bez ponawiania.
Limit joba: `timeout-minutes: 15` — bez zmiany.

Szacunek czasu joba (lokalnie, obciążenie 8–14, wall):
- npm ci (ciepły cache) 3.2 s; test:i18n 0.8 s; node --test (języki) 9.9 s; cameraFocus 2.7 s; harness:i18n 3.2 s; typecheck:harness 3.6 s; harness:i18n:mutate 27.0 s; typecheck 9.8 s; harness:mapa-duza 10.7 s → razem 70.9 s.
- harness:newgame: 162.7 s w tym biegu (76–166 s w K2; ok. 65 s przy niskim obciążeniu z pomiaru PRZED).
- Suma lokalna ≈ 234 s (≈ 3.9 min) przy obciążeniu.
- NIEZMIERZONE w tym środowisku (tylko CI): checkout, setup-node, zimny `npm ci`, `playwright install --with-deps chromium`, fetch pinu (kilka sekund). Przy typowych wartościach ≈ 2–3,5 min. Zapas do 15 min ≈ 5–6 min — zapas ≥ 5 min zakłada, że narzut CI nie przekracza ok. 6 min. Pewność tego szacunku jest ograniczona; dowodem będzie K6 po push.

## K4 — czerwień: PASS
- Uszkodzona kopia (poza repo, `$S/mut/a/b/src`, M01 `battleAlwaysManual: true→false` w `ui/newGameFlow.ts`): `npm run harness:newgame -- --src <kopia>` → EXIT 1. Wynik: `oczekiwane=124 known_bug=6 nieoczekiwane=44`. Known_bug (6) w tym samym biegu nie maskuje 44 nowych różnic.
- `npm run harness:newgame:mutate -- --from 1 --to 1` → `M01 … EXIT 1 WYKRYTA nieoczekiwane=44`; podsumowanie `zakres=1-1 mutacji=1 wykrytych=1 błędów_harnessu=0`.
- Pełny zestaw 34 mutacji nie był uruchamiany w tej rundzie (ok. 35 min); K4 wymaga jednego z dwóch dowodów, oba wykonano w zakresie wskazanym wyżej.
- Mutacje odbywały się na kopiach w katalogu tymczasowym; `git status` worktree po mutacjach czysty (przed commitem zmieniony tylko workflow).

## K5 — actionlint: PASS
- actionlint 1.7.12: `.github/workflows/frontend-v2.yml` EXIT 0; `.github/workflows/*.yml` EXIT 0.
- `git diff --check`: EXIT 0.
- Pozostałe kroki bez zmian: `git diff --stat` = 18 linii dodanych, 0 usuniętych.

## K6 — po pushu: NIE WYKONANO
Bieg `frontend-v2` zielony z nowym krokiem i czas joba wymagają push i CI — poza zakresem tej rundy (agenci nie pushują).

## Pozostałe obserwacje
- Commit: trailery. Dispatch wskazywał `Co-Authored-By: Claude <noreply@anthropic.com>`; reguła atrybucji sesji wskazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano wariant z reguły sesji (+ linia `Claude-Session`). Do decyzji FC/orkiestratora, czy dispatch ma pierwszeństwo.
- Cache harnessu `civ-newgame-pin-86d510c66` jest w `os.tmpdir()` (`/tmp`), zgodnie z kodem harnessu; K1 wykonano z osobnym TMPDIR w `scratchpad/k1-shallow`. Katalogi `scratchpad/k4-red`, `scratchpad/k1-shallow` zostają jako dowody i można je usunąć.
- Cargo nie był uruchamiany (brak `.target` w worktree); `node_modules` w `src-tauri/frontend-v2` worktree zostaje (gitignored).

## BLOKADY
Brak blokad technicznych. Otwarte: K6 (wymaga push, poza zakresem), szacunek czasu CI (K3) nie zmierzony na runnerze, rozbieżność trailera Co-Authored-By (patrz wyżej).

RUNDY: 1/5 (ostatni werdykt: brak; decyzja właściciela: nie wymagana)
NASTĘPNY KROK: Evaluator (weryfikacja K1–K5 na tym commicie), następnie Final Control; integracja i ewentualny push dopiero po osobnej autoryzacji właściciela.
DEPLOY/PUSH: NIE WYKONANO
