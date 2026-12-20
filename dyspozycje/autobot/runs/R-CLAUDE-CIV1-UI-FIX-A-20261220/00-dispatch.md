# Dispatch — R-CLAUDE-CIV1-UI-FIX-A-20261220 (część A z 2) · runda 1/5

Zlecenie właściciela 2026-12-20: „Najpierw naprawa CIV1” (przed integracją poprawki CIV3 do parity-v2).
Modele: Operator = SONNET (kod frontendu wokół mostu Rust, nie renderer), Obrona = SONNET (= Operator), Evaluator = SONNET, Final Control = SONNET.
Podział: A = błędy UI w `src-tauri/frontend-v2/src/ui/newGameFlow.ts` (ten dispatch). B = pozostałe 12 błędów tsc w controller/* i main.ts (osobny dispatch po integracji A).

BAZA: `rust-port-wip/civ3-claude-20261220` = 717da7fef (kandydat 078e6c5f + poprawka epochId po FC PASS-WITH-NOTES).

GOAL: kreator „Nowa gra” w ścieżce Start Rust pokazuje czytelny tekst na przyciskach i w komunikatach, a `newGameFlow.ts` nie generuje błędów tsc.

Błąd 1 — `el(tag, cls?, html?)` (newGameFlow.ts:1197) wołane z przestawionymi argumentami (tekst trafia do className, klasa do innerHTML albo brak tekstu). Miejsca znane (stan 717da7fef): 1768, 2379, 2381, 2383, 2387, 2464, 2487, 2490, 2491, 2495. Operator sam przeszukuje cały plik i każde inne wywołanie `el(` z tym wzorcem.
Błąd 2 — tsc TS2339 w newGameFlow.ts: 1702, 1730, 2001 (`disabled` na HTMLElement), 2388–2393, 2492, 2496 (`type`/`disabled` na HTMLElement). Naprawa przez właściwe typowanie (np. rzutowanie wyniku `el('button', …)` na HTMLButtonElement jak w linii 2415), bez zmiany zachowania.

ALLOWLISTA: `src-tauri/frontend-v2/src/ui/newGameFlow.ts`; ewentualnie test/harness w `src-tauri/frontend-v2/tools/dom-harness/**` (nowy przypadek dla ścieżki Rust); manifesty kopii pinu (`tools/*manifest*.json`) TYLKO jeśli `npm run check` tego wymaga — z uzasadnieniem w raporcie. Nic poza tym. Zakaz zmian w `gra/`, `rust-port/**`, `src-tauri/src/**`, Cargo.*.

Kryteria końca:
- tsc `--noEmit` w frontend-v2: 0 błędów w `src/ui/newGameFlow.ts`; łącznie ≤ 12 (z 22), żadnego nowego błędu (porównanie list).
- `npm run check`, `npm run harness:newgame` (i `:mutate`, jeśli istnieje i dotyczy) — wyniki przed i po; brak regresji.
- `npx vite build` rc=0.
- Weryfikacja w prawdziwej przeglądarce (Chromium/Playwright, Vite dev/preview, bez Tauri): ścieżka „Nowa gra” bez dostępnego IPC Rust → sekcja błędu odczytu z widocznym tekstem komunikatu i przyciskami „Ponów odczyt danych” / „Wróć” (textContent niepusty, className = klasy, nie tekst); zrzut ekranu + JSON z textContent/className. Pozostałe miejsca (1768, 2379–2387, 2464) — test DOM (jsdom/harness), który sprawdza textContent i className.
- Commit w worktree Operatora (autor Claude <noreply@anthropic.com>, wiadomość kończy się tylko linią `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`, bez nazwy modelu). Bez push/merge/PR.

ZAKAZ: natywnego uruchomienia Tauri (bez osobnej zgody właściciela), `git add -A`, zmian w WERSJE.md.
Raporty: `10-operator.md`, `20-evaluator.md`, (`30-obrona.md`), `40-final-control.md` (kontrakt z CLAUDE.md). Zapis do repo i push robi orkiestrator.

## Dopisek — Obrona (runda 1, po Evaluatorze PASS-WITH-NOTES), 2026-12-20
BAZA: lokalny commit Operatora 2283ffb63 (gałąź claude-wip/civ1-ui-fix-a, worktree op-a-wt).
Ustalenie Evaluatora 1: po naprawie `el()` dane tekstowe (`message`, `cfg.startNotice`, `cfg.startBlockedReason`, `label` w notatce niedostępnego ustawienia) trafiają do innerHTML → tekst z `<`/`&` renderuje się jako HTML.
Zadanie Obrony (SONNET = Operator): te wartości ustawiać przez `textContent` (np. `const p = el('p', cls); p.textContent = …`), literały stałe mogą zostać. Rozszerzyć `run-newgame-rust-path.mjs` o przypadek z `<b>x</b>&amp;` w komunikacie (oczekiwane: dosłowny tekst, brak elementu `b`). Kryteria i allowlista jak wyżej; nowy commit na claude-wip/civ1-ui-fix-a.

## Integracja orkiestratora — 2026-12-20
FC PASS-WITH-NOTES na cf78a3805 (Operator 2283ffb63 + Obrona cf78a3805). Merge --no-ff do rust-port-wip/civ3-claude-20261220; refs/keep NIE utworzony (push refs/keep odrzucony 403); cf78a3805 jest w historii gałęzi (merge 2725782c9^). parity-v2 bez zmian. Otwarte: dryf manifestu repin-ui3 (npm run check czerwony od bazy); dane katalogu Rust w innerHTML (summaryRows, c.name, e.name, e.flavor, setting.lbl) — do tematu B; natywny test — wymaga zgody właściciela.
