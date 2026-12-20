# Dispatch — R-CLAUDE-CIV1-UI-FIX-B-20261220 (część B z 2) · runda 1/5

Zlecenie właściciela 2026-12-20: „Najpierw naprawa CIV1”. Część A zintegrowana (merge 2725782c9).
Modele: Operator = SONNET, Obrona = SONNET, Evaluator = SONNET, Final Control = SONNET (frontend/kontrakt mostu, nie renderer).

BAZA: `rust-port-wip/civ3-claude-20261220` w chwili zapisu tego dispatchu (commit zawierający ten plik).

GOAL: `npx tsc --noEmit -p .` w `src-tauri/frontend-v2` = 0 błędów, bez osłabiania testów typów i bez zmiany kontraktu względem Rust; dane katalogu Rust w ścieżce Start Rust kreatora nie trafiają do innerHTML.

Zakres 1 — 11 błędów tsc (stan bazy):
- `controller/bridgeTypes.typetest.ts:555, 567` (TS2344) — po dodaniu `sessionGeneration?: number` do `EngineBridgeResponse` (bridgeTypes.ts:233) testy kontraktu nie zostały zaktualizowane. Źródło prawdy: Rust `rust-port/engine/src/bridge.rs` (BridgeResponse) i `rust-port/engine/tests/bridge_contract.rs`. Zaktualizuj oczekiwany typ w teście tak, by odpowiadał faktycznemu kontraktowi Rust (opcjonalność pola jak w serde Rust). NIE zamieniaj asercji Equal na słabsze.
- `controller/newGameCatalog.ts:384` (TS2352) — rzutowanie `Record<string, unknown> | undefined` na `CivMatrixProfileDto`; zastąp walidacją/zawężeniem albo jawnym, uzasadnionym rzutowaniem przez guard — bez zmiany zachowania.
- `controller/newGameQueries.ts:99, 103, 135` (TS2322) — sygnatury metod dostawcy niezgodne z interfejsem (`civTypesMenuForMapLabel(mapLabel, epochId, roster)`, `worldGenerationPresetFromLabels` zwraca inny typ). Dopasuj do interfejsu z ui/newGameFlow.ts; sprawdź, czy brak `roster` zmienia semantykę (porównaj z odpowiednikiem w webie: pin `07d2fbd72`, `git show 07d2fbd72:gra/src/...` — tylko odczyt) i opisz.
- `controller/sessionEvents.ts:167` (TS2345) — `unknown` → `string`; zawężenie typu bez zmiany logiki.
- `main.ts:38` (4× TS7006) — parametry JSDoc w pliku .ts: dodaj typy TS (RenderSessionSnapshot itd.).
Zakres 2 — innerHTML z danymi katalogu Rust (uwaga FC tematu A): `newGameFlow.ts` ok. 2376 (`startPreview.summaryRows`), 1461 (`c.name`), 1664 (`e.name`, `e.flavor`), 1693, 1720 (`setting.lbl`) i każde podobne miejsce w ścieżce Start Rust → textContent/escapowanie. Zachowaj wygląd (struktura DOM i klasy bez zmian). Jeśli to samo miejsce służy też ścieżce MOCK/pinu, nie psuj `harness:newgame` (liczba różnic nie może wzrosnąć).

ALLOWLISTA: `src-tauri/frontend-v2/src/controller/{bridgeTypes.typetest.ts,newGameCatalog.ts,newGameQueries.ts,sessionEvents.ts}`, `src-tauri/frontend-v2/src/main.ts`, `src-tauri/frontend-v2/src/ui/newGameFlow.ts`, testy `src-tauri/frontend-v2/src/**/*.test.mjs` i `tools/dom-harness/run-newgame-rust-path.mjs`. `bridgeTypes.ts` TYLKO jeśli porównanie z Rust wykaże, że typ TS jest błędny (z dowodem w raporcie). Zakaz: `gra/`, `rust-port/**`, `src-tauri/src/**`, Cargo.*, manifesty pinu.

Kryteria końca:
- tsc 0 błędów (lista przed/po).
- Istniejące testy node w controller (`node --test` / pliki `*.test.mjs`, jak uruchamiane w repo) zielone przed i po albo bez regresji; `run-newgame-rust-path.mjs` zielony + nowy przypadek: nazwa cywilizacji / wiersz podsumowania z `<b>x</b>` renderowany dosłownie.
- `npm run check` bez nowych niezgodności (baza: tylko repin-ui3 niezgodnych=2); `harness:newgame` bez wzrostu różnic (baza 1194/1194); `npx vite build` rc=0.
- `cargo build --locked` w src-tauri NIE jest wymagany (brak zmian Rust), chyba że zmienisz coś poza frontendem (zakaz).
- Commit w worktree Operatora (autor Claude <noreply@anthropic.com>, ostatnia linia tylko `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`, bez nazwy modelu). Bez push/merge/PR. Zakaz natywnego Tauri, `git add -A`.
Raporty: 10-operator.md, 20-evaluator.md, (30-obrona.md), 40-final-control.md.

## Integracja orkiestratora — 2026-12-20
Operator 016604d49 → Evaluator PASS-WITH-NOTES → FC PASS-WITH-NOTES (bez rundy Obrony). Merge --no-ff do rust-port-wip/civ3-claude-20261220. parity-v2 bez zmian.
Otwarte (osobne tematy): brak pola `newGameCatalog` w typach TS BridgeResponse (Rust bridge.rs ok. 685); `civMatrixProfile` przez `as unknown as` bez walidacji runtime; dryf manifestu repin-ui3 (`npm run check` czerwony od bazy); harness:newgame 1194/1194 różnic od bazy; natywny test po CIV1 — wymaga zgody właściciela.
