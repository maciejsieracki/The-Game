STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70), runda 4/10, rola: Obrona
GOAL: po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## Zakres obrony

- Bronione zatwierdzenie Operatora r4: `79bd5f8418514f55e0beb6f2fbbb15e8f5dccd27` (HEAD gałęzi `claude-wip/d2-podpowiedzi-r3`, commit `r4 (operator)`).
- Hash `79bd5f84185a3a92a37d1f8e0fe30a2a1b5e86cf` z zlecenia nie istnieje w repo (`git rev-parse --verify -q` zwraca błąd). Prefiks zgadza się z HEAD.
- Worktree: `/tmp/claude-0/s/463370339795/scratchpad/d2-70`. Logi: `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230/` (`r4-npm-check.log`, `r4-i18n-mutate.log`, `r4-bramki.log`).
- Kod w tej rundzie nie został zmieniony. Obrona nie wprowadziła poprawek w `src-tauri/`, `locales/` ani `src-tauri/frontend-v2/`.

## Odpowiedzi na zarzuty Evaluatora (23-evaluator-r4.md)

1. PRZYJMUJĘ — Evaluator nie zgłosił wady w zakresie tematu (`23-evaluator-r4.md`, sekcja „Ustalenia”: „Nie znaleziono wady w zakresie tematu”). Nie ma czego naprawiać. Potwierdzenie własne: `cargo fmt --check` exit 0, `cargo test --features gpu3d --lib` 421 passed, 0 failed (raport `22-operator-r4.md`, sekcja TESTY). Dodatkowo `npm run check` exit 0 (`r4-npm-check.log`), `npm run harness:i18n:mutate` exit 0 z mutantami M22-M32 czerwonymi zgodnie z oczekiwaniem (`r4-i18n-mutate.log`).

2. PRZYJMUJĘ — fakt potwierdzony. `git rev-parse --verify -q 79bd5f84185a3a92a37d1f8e0fe30a2a1b5e86cf` nie zwraca obiektu, a `git rev-parse HEAD` daje `79bd5f8418514f55e0beb6f2fbbb15e8f5dccd27`. Błąd leży w zleceniu, nie w wytworze. Poprawki w kodzie nie wymaga. Właściwy identyfikator oceny: `79bd5f8418514f55e0beb6f2fbbb15e8f5dccd27`.

3. PRZYJMUJĘ — obie bazy sprawdzone:
   - `cff160a02de5ea6450b571f2832d9d75fceab182` jest przodkiem HEAD (`git merge-base --is-ancestor`, OK). `git diff --stat cff160a HEAD`: 33 pliki, +2628 / -64. To jest zakres rundy.
   - `84bef02256986285d7963ea759a5a1bac8b1e146` jest przodkiem HEAD (OK). `git diff --stat 84bef02 HEAD`: 694 pliki, +65917 / -1973. Zawiera scalenia wip z poprzednich tematów, więc nie nadaje się do przeglądu tej rundy.
   - Allowlista i KOD-EN sprawdzone względem obu baz przez Evaluatora (`23-evaluator-r4.md`, sekcja ZAKRES). Ja zmierzyłem zakres względem `cff160a`. Bramka `tools/bramki-przed-push.mjs --base cff160a02` (`r4-bramki.log`) zielona dla szybkich kroków.

4. DO DECYZJI CZŁOWIEKA — zarzut dotyczy wyłącznie tego, jak traktować ostrzeżenia, a nie błędu w treści.
   - Potwierdzenie faktów: `node tools/i18n/check-new-code-en.mjs --base cff160a02de5ea6450b571f2832d9d75fceab182 --head HEAD` daje `new-code-en: 0 hit(s); 10 warning(s)`, a `severity: warning` zawiera komunikat „Ostrzeżenie, nie blokuje”. Lista: `hint.rs:79, 109, 111, 306, 307, 308`, `map_click.rs:695, 2853, 2854`, `page.hint.test.mjs:30`.
   - Checker dispensuje tylko trafienia blokujące: `tools/i18n/check-new-code-en.mjs`, linie 1267-1276 (`if (verdict.severity === 'block' && kind !== 'comment' && kind !== 'test-name')`, komentarz: „A warning needs no dispensation”). Dlatego znaczniki `i18n-allow` na ostrzeżeniach nic nie zmieniają.
   - Te 10 pozycji to nazwy pól danych silnika (`texts.brak_ruchu`, `texts.obce_miasto`, `texts.brak_trasy`, identyfikator typu `RuchJednostka`) oraz literał komunikatu silnika `Zbyt blisko innego miasta` (`hint.rs:79`) i fragment pinu web (`page.hint.test.mjs:30`). Zmiana nazw wymagałaby zmiany `rust-port/engine` (poza allowlistą D2).
   - Decyzja, czy zostawić ostrzeżenia w tej rundzie, czy zlecić osobny temat na zmianę nazw w silniku, należy do orkiestratora / człowieka. Obrona nie zmienia kodu.

5. Rozbite na trzy części:
   - Zachowanie natywne okna (click-through, fokus, z-order, Windows): ODRZUCAM jako wadę wytworu. Zlecenie wprost zakazuje uruchamiania natywnej aplikacji Tauri (`00-dispatch.md`, sekcja GRANICE i REGUŁA PRZECIW SAMOOSZUKIWANIU: „Natywne okno i Windows: NIE_ZMIERZONO”). Pozostaje NIE_ZMIERZONO w raporcie.
   - Ponowne wygenerowanie zrzutów (`zrzuty/zrzuty.mjs`): DO DECYZJI CZŁOWIEKA. Potwierdzam zarzut: skrypt ma zaszyty katalog `/tmp/claude-0/s/463370339795/scratchpad/d2-70` (`zrzuty.mjs:6`) i import Playwrighta z `/usr/lib/node_modules/x.js` (`zrzuty.mjs:11`), a ten plik nie istnieje w tym kontenerze (`ls` zwraca brak). Zrzuty i `pomiar.json` (`identicalPixels: true` w 4 przypadkach) są zapisane i oglądane przez Evaluatora. Skrypt nie jest odtwarzalny tutaj bez zmiany narzędzia (ścieżki i źródła Playwrighta), a taka zmiana wykracza poza zakres tematu. Nie naprawiałem.
   - `npm run check`, `npm run harness:i18n:mutate`, `bramki-przed-push.mjs`: PRZYJMUJĘ, zmierzone w tej rundzie (patrz TESTY). Wszystkie trzy są zielone. Pełny `bramki-przed-push` bez `--pelne` daje wynik „szybkie bramki zielone”, długie kroki NIE URUCHOMIONO (patrz BLOKADY).

## TESTY (własne pomiary Obrony, worktree `/tmp/claude-0/s/463370339795/scratchpad/d2-70`, HEAD 79bd5f8418)

- `npm run check` (w `src-tauri/frontend-v2`): exit 0. Log `r4-npm-check.log`. Kroki: check-no-logic-imports 0 trafień; verify-pin-copies niezgodnych 0; verify-repin-ui2/ui3/r4 niezgodnych 0; verify-port-completeness bez_wpisu=0.
- `npm run harness:i18n:mutate`: exit 0. Log `r4-i18n-mutate.log`. Mutanty M22, M28-M32 CZERWONE zgodnie z oczekiwaniem.
- `node tools/bramki-przed-push.mjs --base cff160a02de5ea6450b571f2832d9d75fceab182`: exit 0. Zielone: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, testdata-gen-testy. Log `r4-bramki.log`.
- `node tools/i18n/check-new-code-en.mjs --base cff160a... --head HEAD`: `0 hit(s); 10 warning(s)`, na blokujących 0.
- `git merge-base --is-ancestor` dla `cff160a` i `84bef02`: OK.
- Pozostałe wyniki (cargo fmt, cargo test --features gpu3d --lib 421 passed, clippy z cechą i bez, mutacja K1.7, node --test 36/36, testdata-gen 11/11, typecheck, harness:i18n) są z raportu Operatora r4 (`22-operator-r4.md`) i Evaluatora r4 (`23-evaluator-r4.md`). Obrona ich nie powtarzała, bo kod się nie zmienił.

## BLOKADY

- Brak blokad technicznych w zakresie tematu.
- NIE URUCHOMIONO (długie lub tylko CI, wg `r4-bramki.log`): gpu3d-lokalnie, frontend-v2-testy-node (pełna lista node --test), bridge-contract-cjs (lib.rs nie zmieniano), i18n-testy, src-tauri-clippy (zmierzony przez Operatora i Evaluatora), frontend-v2.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml. Nie jest to zielony zestaw pełny.
- NIE_ZMIERZONO: zachowanie natywne okna (zakaz zlecenia).
- Odstępstwo od dispatchu (zgłaszam, nie blokuje): dispatch wymaga trailera `Co-Authored-By: Claude <noreply@anthropic.com>`. Atrybucja systemowa tej sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyłem atrybucji systemowej, tak jak w r3 i r4.
- Decyzje dla orkiestratora / człowieka: (a) 10 ostrzeżeń KOD-EN (zob. zarzut 4); (b) odtwarzalność `zrzuty/zrzuty.mjs` (zob. zarzut 5); (c) gałąź fog udokumentowana jako nieosiągalna w r4 (`tabela-podpowiedzi.md`), decyzja FC.

## RUNDY

4/10 (limit 10 rund bez pytania, wg dispatchu). Ta runda nie zmieniła kodu.

## NASTĘPNY KROK

Final Control r4 na zakresie `cff160a02de5ea6450b571f2832d9d75fceab182..79bd5f8418514f55e0beb6f2fbbb15e8f5dccd27`, z tym raportem Obrony jako wejściem. Push, integracja i READY_FOR_DEPLOY dopiero po Final Control i osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
