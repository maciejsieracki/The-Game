# Działy AutoBot 3D (decyzja właściciela 2026-12-23: 3 sesje-działy)
Orkiestrator: sesja główna (integracja na rust-port-wip/civ3-claude-20261220, rejestry, raporty dla właściciela).
| Dział | Dziedzina plików | Gałęzie |
|---|---|---|
| D1 RENDERER | rust-port/renderer/** (bez src-tauri), tools/web_compare, testy renderera | claude-wip/d1-<temat>, wynik rust-port-wip/claude-d1-<temat>-fc |
| D2 OKNO | src-tauri/src/gpu3d/** (pętla, animacje, kamera, wejście), frontend-v2 tylko wywołania 3D | claude-wip/d2-…, …-d2-…-fc |
| D3 SILNIK-DTO | rust-port/engine/src/** (DTO/most dla 3D), src-tauri/src/render_payload.rs | claude-wip/d3-…, …-d3-…-fc |
Zasady działu: temat TYLKO z dispatchu orkiestratora (dyspozycje/autobot/runs/<ID>/00-dispatch.md na wip); pętla przez Workflow ze skryptem dyspozycje/autobot/workflow/autobot-temat-wf.js (opModel/evalModel opus, effort low); po FC: push commita FC na rust-port-wip/claude-dN-<temat>-fc, raporty 1*.md do runs/<ID>/ w tym commicie lub osobnym na tej gałęzi; NIE merge do wip, NIE PR, NIE parity-v2, NIE deploy; 1 temat naraz na dział; po temacie sprzątanie worktree/target; meldunek do orkiestratora (send_message) z SHA FC, werdyktem i jednym zdaniem.
| D4 MAPGEN | rust-port/engine/src/mapgen/** i przełączenie sesji na wierny generator (session start), testy mapgen; D3 nie dotyka mapgen | claude-wip/d4-…, …-d4-…-fc |
