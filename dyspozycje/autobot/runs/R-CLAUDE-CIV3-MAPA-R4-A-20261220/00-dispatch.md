# Dispatch — R-CLAUDE-CIV3-MAPA-R4-A-20261220 (część A z 2) · runda 1/5

Decyzja właściciela (formularz 2026-12-20): następny tor = mapa R4 w CIV3.
Modele: Operator = SONNET (frontend-v2/rendering, nie `rust-port/renderer`), Obrona = SONNET, Evaluator = SONNET, FC = SONNET.

BAZA: `rust-port/parity-v2` = 381c79674 (= rust-port-wip/civ3-claude-20261220 w chwili zapisu; po próbie natywnej 2 PASS).

## Rozpoznanie orkiestratora (tylko odczyt, 2026-12-20)
- `CIV4/r4/civ4-p7.4-R4.patch` na 49078c976 → tree a1535d80 (= MANIFEST); `CIV3/mapa/visible-map-on-R4.patch` na a1535d80 → tree a0e8c1bf (= MANIFEST). Paczki z `handoff/tauri-claude-2026-12-20` (f31449911), rozpakowane w `/tmp/claude-0/s/652261097068/handoff-recv/x/`.
- R4 (a1535d80) względem kandydata CIV3 078e6c5f różni się WYŁĄCZNIE: `src-tauri/tauri.conf.json` (`frontendDist: "frontend"` → `"frontend-v2/dist"`), `src-tauri/Cargo.lock` (+322) oraz podbiciem `ab_glyph` 0.2.32→0.2.33 (`rust-port/renderer/Cargo.toml` + locki client/renderer). Kod identyczny → R4 NIE jest nakładany (zakaz nakładania wariantów; nasza linia ma już ten kod + własne wyrównanie locka po FC).
- Decyzja techniczna orkiestratora: NIE przenosimy podbicia `ab_glyph` (komentarz w renderer/Cargo.toml: złote hashe RGBA w tests/text_*.rs zależą od tej wersji; nasza linia buduje się na 0.2.32 bez zmian renderera). PRZENOSIMY `frontendDist` (bez tego natywny build ładuje stary `frontend/`; dotąd obchodzone `TAURI_CONFIG`).
- `visible-map-on-R4.patch` nakłada się na 381c79674 przez `git apply -3` czysto: main.ts (+35/−2), nowe `src/rendering/visibleMap.ts` (116), `src/rendering/visibleMap.test.mjs` (44).

GOAL: po „Nowa gra” w natywnym Tauri mapa z `render_session` (tej samej sessionGeneration) jest widoczna jako mapa (nie tylko tabela DTO), bez naruszenia kryterium 1× CreateSession.

Zakres Operatora:
1. `git apply -3` patcha mapy na 381c79674 (bez ręcznych zmian w patchu przy nakładaniu); następnie przegląd kodu patcha: zgodność z typami po CIV1-B (tsc = 0 musi zostać), brak innerHTML z danymi Rust (zasada z CIV1-A/B), poprawne użycie sessionGeneration (mapa tylko dla bieżącej generacji).
2. `src-tauri/tauri.conf.json`: `frontendDist` = `frontend-v2/dist`; sprawdź `beforeBuildCommand`/`devUrl` i dokumentację w repo, czy nic innego nie zakłada `frontend/`.
3. Poprawki wynikające z p.1 tylko w allowliście.
ALLOWLISTA: `src-tauri/frontend-v2/src/main.ts`, `src-tauri/frontend-v2/src/rendering/visibleMap.ts`, `src-tauri/frontend-v2/src/rendering/visibleMap.test.mjs`, `src-tauri/tauri.conf.json`, `src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs`. Zakaz: `gra/`, `rust-port/**`, `src-tauri/src/**`, Cargo.*, manifesty pinu.
Kryteria końca: tsc 0; testy node (controller/*.test.mjs, main.session-render.test.mjs, rendering/visibleMap.test.mjs) zielone; `npx vite build` rc=0; `cargo build --locked` w src-tauri BEZ `TAURI_CONFIG` rc=0 (dowód, że frontendDist działa); `npm run check` bez nowych niezgodności (baza: tylko repin-ui3 niezgodnych=2); weryfikacja w Chromium (Vite, podstawione DTO mapy 8×5 z `dyspozycje/autobot/runs/R-CLAUDE-CIV3-NOWA-GRA-20261220/attempt2-po-civ1/ipc.json` — odpowiedź render_session) że mapa się rysuje: zrzut + JSON z liczbą narysowanych kafli = 40.
Commit w worktree (autor Claude <noreply@anthropic.com>, ostatnia linia tylko `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`). Bez push/merge/PR, bez natywnego Tauri, bez `git add -A`.
Część B (po integracji A): natywna próba „Nowa gra” z widoczną mapą — wymaga osobnej zgody właściciela.
Raporty: 10-operator.md, 20-evaluator.md, (30-obrona.md), 40-final-control.md.

## Integracja orkiestratora — 2026-12-20
57d5c1227 (patch handoff bez zmian) + 4b94464c6 (Operator) → Evaluator PASS-WITH-NOTES → FC PASS-WITH-NOTES. Merge --no-ff do rust-port-wip/civ3-claude-20261220. parity-v2 NIE zmieniane (czeka na część B: natywna próba z mapą, zgoda właściciela).
Otwarte: brak `beforeBuildCommand` (frontend-v2/dist w .gitignore → przed cargo build trzeba `npx vite build`); brak testu jednostkowego rysowania SVG w main.ts; duże mapy niesprawdzone; ab_glyph 0.2.33 z R4 świadomie nieprzeniesione.
