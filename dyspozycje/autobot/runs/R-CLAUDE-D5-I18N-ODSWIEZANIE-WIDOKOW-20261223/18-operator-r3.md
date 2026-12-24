# 18-operator-r3 — R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223
GOAL: po zmianie języka każdy widoczny w aplikacji widok pokazuje teksty w nowym języku bez utraty stanu; lista wyjątków zawiera tylko widoki niemontowane w aplikacji (wariant B). Runda 3: usunąć z gałęzi zakres poza allowlistą (ustalenie FC r2 pkt 1) i nie zmieniać commitów historycznych bez decyzji (pkt 4). Pkt 2 i 3 nie są w zakresie Operatora.

## ZMIANY/COMMIT

- `2ba8c0597` — „D5 odswiezanie r3: usunięcie runnera Chromium spoza allowlisty, aktualizacja powodów wyjątków”:
  - usunięte z gałęzi `src-tauri/frontend-v2/tools/dom-harness/run-i18n-wizard.mjs` i `src-tauri/frontend-v2/tools/dom-harness/i18n-wizard-entry.ts` (poza dosłowną allowlistą; nie są w `package.json` ani w `.github/workflows/frontend-v2.yml`); pliki pozostają w historii commita `0222a4928`;
  - `src-tauri/frontend-v2/tools/dom-harness/i18n-panels.exceptions.json`: 8 powodów wpisów klasy R (new-game-flow) — odwołanie „Chromium: run-i18n-wizard.mjs” zastąpione wskazaniem na historię commita `0222a4928`; reszta treści powodu bez zmian;
  - `src-tauri/frontend-v2/src/main.viewRefresh.test.mjs`: komentarz przy fokusie (wskazuje ten sam ślad w historii); zachowanie testu bez zmian.
- Commit tego raportu: osobny commit po `2ba8c0597` (SHA końcowego commita podany w polu `commit` wyniku).
- Różnica względem bazy `31f714caa`: wszystkie pliki w allowlist (`src/main.ts`, `src/main.viewRefresh*.test.mjs`, `src/viewRefresh*.ts`, `tools/dom-harness/i18n-panels*`, `mutate-i18n-panels.mjs`, `runs/<ID>/`). Nie dotknięto: `ZADANIA-DZIALOW.md`, `package.json`, workflow CI, `gra/`, Rust, `locales/`, pinów.
- Trailery nowego commita: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` + `Claude-Session` (patrz BLOKADY pkt 4).

## TESTY

Wszystkie wyniki z bieżącego stanu gałęzi (kod identyczny z `2ba8c0597`):

- `git diff --check` (staged i unstaged): PASS.
- `npm run check`: EXIT 0. self-test 33 pozytywne / 15 negatywnych / 1 test numeru linii, błędów 0; check-no-logic-imports trafień 0; verify-pin-copies niezgodnych 0; verify-repin-ui2/ui3 niezgodnych 0; verify-repin-r4-exclusions niezgodnych 0; verify-port-completeness bez wpisu 0.
- `npm run harness:i18n`: PASS. Wpięcia main.ts 8/8 (statycznie). Wyjątki użyte 79 (stale 79, untranslated 0). Klucze en=4721, pl=4617. Brak kluczy w en 0, brak w pl 0.
- `npm run typecheck:harness`: EXIT 0.
- `npm run typecheck`: EXIT 0.
- `npm run harness:i18n:mutate`: EXIT 0. Mutacje M22–M27 wszystkie czerwone (oczekiwane): M22 (widok klasy N zamontowany), M23 (blokada nie zakładana), M24 (blokada nie zdejmowana przy anulowaniu), M25 (przywracanie przewinięcia i fokusu wyłączone), M26 (nasłuch dokładany przy każdym odświeżeniu), M27 (dodatkowe invoke).
- `node --test` wszystkich 48 plików `*.test.mjs` (wyszukanych jak w CI): tests 401, pass 401, fail 0, cancelled 0, skipped 0.
- NIE URUCHOMIONO w tej rundzie: `npm run harness:mapa-duza` i `npm run harness:newgame` (wymagają Chromium/Playwright). Te kroki nie czytają usuniętych plików; pełne bramki wykona Final Control r3, zgodnie z notatką FC.
- Cargo: nie użyto; prywatny `CARGO_TARGET_DIR` nie został utworzony, nic do usunięcia.

## BLOKADY

1. **Pkt 1 ustaleń FC r2 (zakres) — rozstrzygnięty wariantem „wyjąć z diffu”.** To wariant bezpieczny, bo nie rozszerza allowlisty bez decyzji orkiestratora. Jeśli orkiestrator wybierze drugi wariant (allowlista + npm script + krok CI), trzeba przywrócić pliki z `0222a4928` (`git checkout 0222a4928 -- <dwie ścieżki>`) i dopisać decyzję. Ten wybór jest po stronie orkiestratora.
2. **Pkt 2 (wariant B: blokada fokusu ekranu startowego przy kreatorze) — DECISION_REQUIRED, decyzja człowieka.** Brak śladu decyzji (data, właściciel) w rejestrze i dispatchu. Operator nie dopisał śladu decyzji, bo to decyzja właściciela. Kod blokady (`src/main.ts`, `src/viewRefresh.ts`) nie został zmieniony. Operator nie czytał sekcji „Ślad decyzji” w `16-obrona-r2.md` (zgodnie z ustaleniem FC).
3. **Pkt 3 (rejestr, `ZADANIA-DZIALOW.md:194`, poz. 23) — poza zakresem Operatora.** Plik nie został zmieniony. Orkiestrator wpisuje: „79 wpisów w 17 scenach = N 71 + R 8; 7 wpisów sceny M usunięte”.
4. **Pkt 4 (trailery) — konflikt do rozstrzygnięcia przez orkiestratora.** Dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`, a atrybucja systemowa sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Nowy commit `2ba8c0597` i commit raportu użyły linii Haiku, zgodnie z atrybucją systemową sesji, a nie linii z dispatchu. Trzy historyczne commity (`4fa96357b`, `2aa7b7ea0`, `0222a4928`) nie zostały przepisane, zgodnie z notatką FC. Jeśli orkiestrator wybierze linię z dispatchu, trzeba przepisać trailery w czterech commitach w osobnej decyzji.
5. **Dowód przy wariancie B po usunięciu runnera.** Twierdzenie w powodach wpisów („nakładka zasłania przełącznik myszą; klawiatura bez blokady dociera”) miało dowód tylko w `run-i18n-wizard.mjs` (Chromium). Po usunięciu z diffu jest odtwarzalne wyłącznie z historii `0222a4928`. Pozostaje to do decyzji z pkt 1 i 2.
6. **Pkt 5 (pre-existing: `flow` nie zerowane w `src/main.ts`:487–501 i w zewnętrznym catch:551–555) — nie w tej rundzie.** Propozycja osobnego tematu z FC (zerowanie `flow = null` w catch startButton i w ścieżce błędu onStart). Nie wykonano.
7. **Pkt 6 (kolumna „PL po EN” = 9 przy 8 wpisach dla new-game-flow) — nie badano.** Harness PASS; przyczyna do ustalenia przy okazji.
8. **Pkt 7 (K7) — bez zmian.** Dowodem wizualnym jest zestaw `scratchpad/fc-k7/vis` (15 PNG, stan `0222a`), nie `scratchpad/d5od/vis` (sprzed commitów r2).
9. **Pkt 8 (przebieg CI na gałęzi) — NIE WYKONANO.** Wymaga push przez dział; poza zakresem Operatora.

## RUNDY

3/5. Ostatni werdykt: ustalenia Final Control z rundy 2 (pkt 1–9). Limit nieprzekroczony.

## NASTĘPNY KROK

1. Decyzja właściciela na pkt 2 (wariant B, ślad decyzji w rejestrze albo potwierdzenie) — DECISION_REQUIRED.
2. Orkiestrator: pkt 1 (potwierdzić wariant „wyjąć z diffu” albo allowlistę + CI), pkt 3 (poz. 23 w `ZADANIA-DZIALOW.md`), pkt 4 (linia trailera).
3. Po tym Final Control r3 z pełnymi bramkami, łącznie z `harness:mapa-duza` i `harness:newgame` w Chromium.

DEPLOY/PUSH: NIE WYKONANO
