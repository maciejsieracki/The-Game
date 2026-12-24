# 22-operator-r4 — R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223
GOAL: po zmianie języka każdy widoczny w aplikacji widok pokazuje teksty w nowym języku bez utraty stanu; lista wyjątków zawiera tylko widoki niemontowane w aplikacji (wariant B: kreator w klasie R, bez repinu).
BAZA: 0d97c4cab956ef5f3ce135aa9d20f5f1c80f1d9c (gałąź claude-wip/d5-odswiezanie, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odswiezanie)
RUNDA: 4/5 (Operator)

## Ustalenia Final Control (runda 3) i stan po naprawie

1. Trailery commitów (DO DECYZJI ORKIESTRATORA) — NIE ROZSTRZYGNIĘTE, Operator nie przepisuje historii.
   Stan faktyczny (`git log -1 --format=%B`):
   - `4fa96357b`, `2aa7b7ea0`, `0222a4928`, `2ba8c0597`, `cc90be210`: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` + `Claude-Session:`.
   - `0d97c4cab`, `c3f0f7dff`: `Co-Authored-By: Claude <noreply@anthropic.com>` + `Claude-Session:`.
   Kolejność: `0d97c4cab` ma rodzica `cc90be210`, a ten `2ba8c0597`, więc dopisek D4 powstał po commitach z nazwą modelu.
   Wariant (a) (przepisanie trailerów `2ba8c0597`, `cc90be210`, `0d97c4cab`, `c3f0f7dff`) wymaga decyzji orkiestratora. Wariant (b) (wyjątek potwierdzony przez orkiestratora) — integracja po tym werdykcie.
   Rozbieżność w samym dispatchu: „trailer wyłącznie `Co-Authored-By: Claude …`” kontra wymóg linii `Claude-Session:` w tym samym dispatchu. Obie linie są w commitach tej rundy. Rozstrzygnięcie po stronie orkiestratora.
   Dodatkowo: system-reminder o atrybucji sesji prosi o linię `Co-Authored-By: Claude Haiku 5.5`, a dispatch oraz D4 wymagają linii bez nazwy modelu. Dla commitu tej rundy zastosowano dispatch (projektowa reguła procesu, D4); konflikt do potwierdzenia przez orkiestratora.

2. Test zaznaczenia armii (K3) — NAPRAWIONE w c3f0f7d, zweryfikowane.
   - `src-tauri/frontend-v2/src/viewRefresh.fixture.mjs:50–51`: `selectedUnitId: 11` z komentarzem.
   - `src-tauri/frontend-v2/src/main.viewRefresh.test.mjs:105`: test „K3: the selected army row keeps its highlight and its badge is re-read after a switch”.

3. K8 (CI na gałęzi) — NIE WYKONANO (push przez dział po akceptacji; poza zakresem Operatora, nie jest powodem DECISION_REQUIRED).

4. Uzasadnienie K3 dla kreatora — NAPRAWIONE w c3f0f7d, zweryfikowane.
   - `src-tauri/frontend-v2/src/main.viewRefresh.test.mjs:28–33`: komentarz nad testem „the start screen is inert…” (klasa R, wariant B, brak zmiany języka przy otwartym kreatorze; jsdom nie egzekwuje `inert`).

5. Plik:linia w powodach klasy R (new-game-flow) — NAPRAWIONE w c3f0f7d, zweryfikowane.
   - `src-tauri/frontend-v2/src/main.ts:491`: `flow = await import('./ui/newGameFlow')`.
   - `src-tauri/frontend-v2/src/ui/newGameFlow.ts:2716`: `export function showNewGameFlow`.
   - `grep -c` w `tools/dom-harness/i18n-panels.exceptions.json`: 8 trafień dla każdej ze ścieżek (8 wpisów klasy R).

6. Ograniczenie sceny army-list-autoexplore — NAPRAWIONE w c3f0f7d (opis w komentarzu sceny, bez zmiany logiki).
   - `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:391–395`: „OGRANICZENIE SCENY”.

## Zmiany w tej rundzie

- Brak zmian w kodzie i w testach. Zarzuty 2, 4, 5 były już usunięte w c3f0f7d i nie wymagają dalszych poprawek kodu (zgodnie z ustaleniem FC).
- Nie przepisywano historii, nie zmieniano trailerów istniejących commitów (decyzja orkiestratora, pkt 1).
- Nieśledzony plik `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223/19-evaluator-r3.md` nie należy do tego commitu i nie został dodany.
- Jedynym commitem tej rundy jest dodanie tego raportu: `22-operator-r4.md` (`git add` konkretnego pliku, bez `git add -A`). SHA podany w meldunku do orkiestratora.

## TESTY (aktualne drzewo, przed commitem raportu; Cargo nie dotyczy, brak zmian w Rust, `.target` nie powstał)

Wszystkie kroki z `.github/workflows/frontend-v2.yml` w kolejności i bramki z dispatchu:

| Bramka | Wynik |
|---|---|
| `npm run check` | EXIT 0 (verify-pin-copies, verify-repin-ui3-copies niezgodnych 0; verify-repin-r4-exclusions niezgodnych 0; verify-port-completeness bez_wpisu=0) |
| `npm run harness:i18n` | EXIT 0, WYNIK PASS; wyjątki użyte 79 (stale 79, untranslated 0); wiring 8/8; detektor PL niewykryte=83 (jak w bazie); wall 2398 ms, CPU 2975 ms |
| `npm run typecheck:harness` | EXIT 0 |
| `npm run typecheck` | EXIT 0 |
| `node --test` (48 plików `*.test.mjs`, `find src tools`) | tests 402, pass 402, fail 0, cancelled 0, skipped 0; wall 52 s |
| `npm run harness:i18n:mutate` | EXIT 0; 27 z 27 mutacji CZERWONE (oczekiwane), w tym M21, M22, M26, M27 |
| `npm run harness:mapa-duza` (Chromium, PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright) | EXIT 0; clickMismatches 0; outsideEvents 0; consoleErrors 0; rc 0 |
| `npm run harness:newgame` (Chromium) | EXIT 0; oczekiwane 127; known_bug 6 (stała linia bazowa, nie z tego tematu); nieoczekiwane 0; nieaktualne 0 |
| `git diff --check` (0d97c4cab..c3f0f7dff) | EXIT 0 |

Uwaga: pierwszy uruchomiony `harness:newgame` wypisuje `KNOWN_BUG_Q27` jako LOG w konsoli — to oczekiwana linia bazowa (known_bug 6), nie nowa rozbieżność.

## BLOKADY

- Zarzut 1 (trailery) — do decyzji orkiestratora przed integracją (wariant a lub b, patrz pkt 1 wyżej). Operator nie rozstrzyga sam.
- K8 (CI na gałęzi) — po pushu przez dział.

Brak blokad technicznych. Wszystkie bramki zielone.

## RUNDY

4/5. Po tej rundzie zostaje 1 runda. Werdykt operatora: naprawa zarzutów 2, 4, 5 potwierdzona w drzewie i bramkach; zarzut 1 czeka na decyzję orkiestratora.

## NASTĘPNY KROK

1. Orkiestrator: rozstrzygnąć zarzut 1 (wariant a — przepisanie trailerów nieopublikowanych commitów r3 `2ba8c0597`, `cc90be210`, `0d97c4cab`, `c3f0f7dff` na samą linię `Co-Authored-By: Claude <noreply@anthropic.com>` oraz rozstrzygnięcie linii `Claude-Session:`; wariant b — potwierdzenie wyjątku).
2. Po decyzji: Final Control ponownie mierzy trailery wszystkich commitów tematu (gdy wariant a) i potwierdza bramki na tym samym ID.
3. Integracja przez orkiestratora po werdykcie FC; K8 i push wykonuje dział po akceptacji.

DEPLOY/PUSH: NIE WYKONANO
