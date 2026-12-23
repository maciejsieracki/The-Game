# 24 — Operator r4 (poprawka zarzutu 13, VIS-1)

STATUS: PASS-WITH-NOTES (etap Operatora: poprawka wykonana; ocenę wydaje Evaluator i Final Control)
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
GOAL: usunąć błędny zakres doc w odwołaniu do definicji `currentVisible()` (zarzut 13) w `13-plan-zbiorczy.md`; bez zmian kodu.
Guard: HEAD worktree `12f3d4dd`, `git status --short` przed zmianą pusty (OK).

ZMIANY/COMMIT (allowlista: katalog runu):
- `13-plan-zbiorczy.md:112` (VIS-1): `(doc od :12995)` → `(doc od :12987)`. Sprawdzone: web `gra/src/main.ts:12987` to początek bloku `/**`, `:13006` to `*/`, `:13007` to `function currentVisible()`. Linia 12995 leży wewnątrz komentarza.
- `13-plan-zbiorczy.md:153` (lista web, zarzuty 12–14): ten sam błąd `main.ts:…,12995,…` → `12987`. Poza dosłownym punktem 13, ale ta sama wada w tym samym pliku; zmiana jednowyrazowa, łatwa do cofnięcia, jeśli orkiestrator chce trzymać się wyłącznie punktu 13.
- `24-operator-r4.md` (ten raport, nowy).
- Commit na `claude-wip/d6-stan-rozgrywka`, bez push.

TESTY:
- Odczyt web (`git show 07d2fbd72:gra/src/main.ts`): `:12968` `ownPlayerVisibleHexes`, `:12985` jego `}`, `:12987-13006` doc, `:13007` `currentVisible`, `:13008-13011` unia sojuszy, `:13039` `return new Set`, `:13040` `}`, `:13059` `currentVisibleForOwner`, `:13475` `refreshFog`, `:13478-13479` wywołania, `:22528-22529` `updateDiplomaticDiscovery`. Zgodne z plikami.
- Odczyt Rust (`5aa0efdb9`, `state.rs`): `:1353`, `:1378`, `:1384`, `:1391`, `:1441`, `:1451`; `overlays.rs:27`; `brake_inputs.rs:173`. Zgodne z plikami.
- `grep -n "12995"` w `13-plan-zbiorczy.md`: 0 trafień po poprawce.
- `git diff --check`: rc=0.
- Cargo: NIE_ZMIERZONO (temat tylko do odczytu, zgodnie z dispatchem).

BLOKADY: brak blokad tej poprawki.
Zauważone, nie zmieniane (poza zakresem „dokładnie te punkty”): zakres definicji `currentVisible()` w VIS-1 i w linii 153 podaje `13007-13039`, a funkcja kończy się `}` w `:13040` (`:13039` to `return new Set<string>();`). Kandydat na drobną korektę w kolejnej rundzie, jeśli Final Control to zaliczy.
DEC-10 (zakres ECHO G3) nadal czeka na właściciela, bez zmian.

RUNDY: 4/5 (Operator r4). Ostatni werdykt: FAIL (ocena rundy 3, zarzut 13).
NASTĘPNY KROK: Evaluator (ten sam ID) sprawdza `13-plan-zbiorczy.md:112`; Final Control wydaje werdykt dla punktów 1–10 i sprawdza co najmniej 15 odwołań plik:linia po obu stronach.
DEPLOY/PUSH: NIE WYKONANO
MODEL: claude-haiku-5-5 (effort: high)
