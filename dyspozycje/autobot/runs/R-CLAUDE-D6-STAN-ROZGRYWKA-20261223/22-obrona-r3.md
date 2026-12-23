# 22 — Obrona r3 (poprawki zarzutów 1–3 z oceny rundy 3)

STATUS: PASS-WITH-NOTES (etap Obrony: poprawki wykonane i sprawdzone; werdykt wydaje Evaluator i Final Control)
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
GOAL: zamknąć zarzuty 1–3 oceny rundy 3 w `13-plan-zbiorczy.md` i `10a-operator-r1.md` z dowodem plik:linia; bez zmian kodu.
Start: HEAD `9584475a`, status czysty (guard OK).

ZARZUTY:
1. (legenda „Dn”, 13 §0 wiersz 10) PRZYJMUJĘ. Stara legenda podawała cztery odwołania „D6”, a w 10b:133, 10c:111, 10c:130, 12:11 (`zakres nieznany: D6`) jest ich więcej. Legenda przepisana na regułę „gołe Dn = dział, chyba że na liście” z pełną listą odstępstw (DEC-2, DEC-7, DEC-8, DEC-1–9, DEC-10; usunięte 10a:67). Każde odstępstwo sprawdzone po pliku:linia: linia zawiera wskazane oznaczenie (np. `10c-operator-r1.md:215` „jako D2”, `12-obrona-r1.md:34` „D1–D5, D8, D9”). Gołe D3/D4/D5 z zarzutu (10b:115, :119, :122, :123, :124; 10c:177, :221, :223) wymienione jako działy. Legenda w 13 wiersz 10 odsyła też do 10b:81 (`MAPGEN-D2-A` to nazwa tematu). Wiersz 9 zmieniony na 10 w 13 i w 20-operator-r3.md:19.
2. (10a:67, B4-E) PRZYJMUJĘ. Zapis zmieniony na „widoczność gracza (VIS-1, 13 §3, bez DEC)”. Potwierdzono: 13 nie zawiera już `D7` przy VIS-1 (grep); D7 w 13 to wyłącznie DEC-7 (EKON-A).
3. (13 §3, VIS-1) PRZYJMUJĘ. Web: `git show 07d2fbd72:gra/src/main.ts` — linia 13478 to `const vis = currentVisible();`, linia 13479 to `updateDiplomaticDiscovery(vis);`, `refreshFog` zaczyna się w 13475. Zapis zmieniony na `gra/src/main.ts:13478`; `:13479` zostaje dla `updateDiplomaticDiscovery`. Przy okazji sprawdzono pozostałe odwołania tego akapitu: `:22528`, `:22529`, `main.ts:12968-12985`, `:12995`, `:13007-13039`, `:13059`, `diplomacy-layers.ts:253` (web) oraz `state.rs:1353`, `:1378`, `:1384-1391`, `:1441`, `:1451` (Rust, drzewo `5aa0efdb9`) — zgodne z plikami.

TESTY:
- `git diff --check`: rc=0.
- Zakres diffu względem bazy `5aa0efdb9`: 0 plików poza katalogiem runu (K5).
- Cargo: NIE_ZMIERZONO (temat tylko do odczytu, zgodnie z dispatchem).

ZMIANY/COMMIT: `13-plan-zbiorczy.md`, `10a-operator-r1.md`, `20-operator-r3.md`, ten raport. Kopie przed zmianą: `/tmp/claude-0/s/681008379446/scratchpad/d6-stan-bak-r3/`. Commit na `claude-wip/d6-stan-rozgrywka`, bez push.

BLOKADY: brak blokad tej poprawki. DEC-10 (zakres ECHO G3) nadal czeka na właściciela; blokuje 16a, 16b, 17a, 17b, 19g (13 §2c, §3).

RUNDY: 3/5 (Obrona r3). Ostatni werdykt: FAIL (ocena rundy 3, zarzuty 1–3).
NASTĘPNY KROK: Evaluator (ten sam ID) sprawdza legendę wiersz 10 i 10a:67; Final Control wydaje werdykt dla punktów 1–10 i sprawdza co najmniej 15 odwołań plik:linia po obu stronach.
DEPLOY/PUSH: NIE WYKONANO
MODEL: claude-haiku-5-5 (effort: high)
