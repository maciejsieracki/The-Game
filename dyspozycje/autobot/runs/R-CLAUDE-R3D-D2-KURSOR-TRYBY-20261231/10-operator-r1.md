STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231 (dział D2 OKNO, pozycja D2-11)
GOAL: W każdym istniejącym w porcie trybie okno map3d pokazuje ten sam kursor co web.

ZMIANY/COMMIT: Brak zmian w kodzie. Dodany wyłącznie raport i tabela w `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/`: `tabela.md` (kryterium 1) i `10-operator-r1.md`. Allowlista: `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/**`. Commit: w worktree tematu, gałąź claude-wip/d2-kursor, zatwierdzony po `git add` konkretnych plików. SHA: podane w polu `commit` odpowiedzi.

POMIAR PRZED / PO (web pin 07d2fbd72, tylko git show / git grep):
- Web: jedyny setter kursora płótna mapy to `applyMapCanvasCursor` (gra/src/main.ts:14733-14734). Tryby: domyślny i budowa (`default`, main.ts:32276-32344), miecz / domek / spinacz / ruch (`gra/src/ui/mapUnitCursor.ts:7-116`, wywoływany z main.ts:32320).
- Port przed = po: jedyny kursor okna map3d to `default` z CSS (`src-tauri/frontend-v2/public/map3d/index.html:10`). Brak `set_cursor` / `CursorIcon` w `src-tauri`. `mapUnitCursor.ts` jest skopiowany 1:1 w `frontend-v2/src/ui`, ale nie wpięty (PORTING-QUEUE.md:95, wymaga `HexContextDto.cursorAction`).
- Wynik: domyślny kursor i kursor budowy są zgodne z web (ZROBIONE). Miecz, domek, spinacz i ruch są BRAK W PORCIE.

TESTY: Nie uruchamiano bramek cargo, clippy, fmt, tsc, node --test ani bramek przed push. Powód: zmian w kodzie nie ma, więc nie ma czego bramkować. `git diff --check` dla dodanych plików: do wykonania przed commitem (patrz sekcja poniżej). Kryterium 2 (test czerwieniejący po cofnięciu) nie dotyczy: nie ma trybu do przetestowania poza domyślnym, który już działa. Nie dodano testu strażnika na `body { cursor: default }`, bo to nie zmienia wyniku i nie jest wdrożeniem.

KRYTERIA KOŃCA:
1. tabela.md: ZROBIONE (domyślny, budowa), BRAK W PORCIE (miecz, domek, spinacz, ruch), POZA ZAKRESEM (kursory bitwy polowej, battle/battleScene.ts:696-709). Spełnione.
2. Test przez prawdziwą pętlę okna / input.js: NIE SPEŁNIONE. Brak trybu do przetestowania.
3. Istniejące testy nie usunięte ani nie osłabione: spełnione (nic nie zmieniono). Bramki zielone: NIE SPRAWDZANO (brak zmian kodu).
4. Wdrożenie: NIE SPEŁNIONE i nie da się spełnić bez naruszenia dispatchu. Jedyne brakujące tryby to BRAK W PORCIE, a dispatch każe ich nie budować.

BLOKADY: Konflikt między kryterium 4 („wynikiem rundy jest wdrożenie”) a regułą „BRAK W PORCIE, nie buduj ich”. Powyższe to DECISION_REQUIRED zgodnie z zasadą stałej dyspozycji (web nie rozstrzyga o wdrożeniu brakujących trybów; decyzja o zakresie należy do właściciela).

Pytania do właściciela (DO DECYZJI CZŁOWIEKA):
(a) Zamknąć D2-11 jako „tryby istniejące w porcie są zgodne z web, brak zmian”, z pominięciem kryterium 4?
(b) Przenieść miecz / domek / spinacz / ruch do osobnej pozycji po wprowadzeniu `HexContextDto.cursorAction` (PORTING-QUEUE.md:95). Zakres wejścia do miasta / atak wroga / klik na obcą jednostkę wymaga osobnego ustalenia, bo tryby te są w porcie BRAK W PORCIE (nie zweryfikowano, które pozycje ZADANIA-DZIALOW je obejmują).
(c) Kursory bitwy polowej (battle/battleScene.ts:696-709, :11551-11574): czy mają być w tym temacie, czy w osobnym? Poza zakresem tego dispatchu (ścieżka battle/, nie main/render/input).

RUNDY: 1/10. Zużyte rundy: 1. Ostatni werdykt: brak (pierwsza runda). Decyzja wymagana: patrz pytania (a)-(c).

NASTĘPNY KROK: Decyzja właściciela (a), (b) lub (c). Po decyzji (a): zamknięcie tematu bez kodu. Po decyzji (b): osobny temat dla trybów BRAK W PORCIE. Operator, Evaluator i Final Control nie zmieniają zakresu bez decyzji.

DEPLOY/PUSH: NIE WYKONANO
