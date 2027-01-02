# 12-obrona-r1 — R-CLAUDE-D5-CLEAN-BINARIES-BRAMKA-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CLEAN-BINARIES-BRAMKA-20270101
GOAL: Poz. 245: tools/clean-test-binaries.test.sh poza lokalną bramką tools-testy-wszystkie. Dodać go do bramki (i do CI, jeśli tam go brak) albo zapisać powód, dla którego ma zostać poza.
ZMIANY/COMMIT: 71e4df2d6f (tools/bramki-przed-push.map.json, 1 linia: spacja po dwukropku w kluczu `"tylkoCI"`). Commit obejmuje tylko ten plik. Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-clbn, gałąź claude-wip/d5-clbn. Brak pushu, merge, PR; gra/ nietknięte; plik 11-evaluator-r1.md pozostaje nieśledzony (nie dodawany).

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — identyfikator oceniany został źle podany. `git cat-file -t d0ac0939f4e0f2a7b6b1c5e7b0c1c0b8ad3d3a8f` zwraca `could not get object info`. Prawidłowy tip: `git rev-parse claude-wip/d5-clbn` = `d0ac0939f414704064babe3e771f1dbda9d9c805` (worktree `d0ac0939f4 [claude-wip/d5-clbn]`). Korekta zapisana w tym raporcie i w ewidencji (COMMIT poniżej); plik `00-dispatch.md` w gałęzi nie jest przepisywany, bo jest zapisem historycznym commita `edf5f38804`. Baza `d39dbc684a` istnieje i jest poprawna.

2. ODRZUCAM (brak zmiany kodu) — wniosek z kodu jest trafny, a dowód empiryczny jest teraz dostępny, bo agent działa jako root (`id -u` = 0):
   - `tools/clean-test-binaries.test.sh:566-570`: `echo "== wynik: $PASS ok, $FAIL FAIL, $SKIP SKIP"` oraz `[ "$FAIL" -eq 0 ]`. Exit zależy tylko od FAIL, nie od SKIP.
   - `.github/workflows/tools-testy.yml:170-181` (krok "Test clean-test-binaries.sh (as root; a SKIP fails the step)"): czerwień przy SKIP realizuje dopiero krok CI przez `grep -q '^  SKIP' "$log"` i `exit 1`. To jest właśnie powód, dla którego mapa opisuje rozbieżność jako `tylkoCI`.
   - Wynik jako root (ta sesja): `bash tools/clean-test-binaries.test.sh` → `== wynik: 85 ok, 0 FAIL, 0 SKIP`, exit 0, czas real 14,8 s, user 8,6 s, sys 2,7 s. Testy root wykonują się, gdy skrypt działa jako root.
   - Lokalna bramka `clean-test-binaries-testy` (`bramki-przed-push.map.json:88-93`) uruchamia skrypt jako bieżący użytkownik; przy użytkowniku nieuprzywilejowanym testy root dają SKIP i exit 0. Zgodnie z mapą i `tools/README.md:26` jest to opisane jako część `tylkoCI`. Nie próbowałem ponownie testować jako `nobody` (katalog `/tmp/claude-0` ma uprawnienia root), więc ten wariant pozostaje wnioskiem z kodu, nie pomiarem.
   - Poprawka niewymagana.

3. PRZYJMUJĘ — `tools/bramki-przed-push.map.json:902` miał `"tylkoCI":"Liczniki…`. Zmieniono na `"tylkoCI": "Liczniki…` (commit 71e4df2d6f). Dowód: `node -e 'JSON.parse(...)'` → `json ok`; `git diff --check` czysty; `git show --stat 71e4df2d6f` → 1 plik, 1 wstawienie, 1 usunięcie; `node --test tools/bramki-przed-push.test.mjs` → `# pass 89, # fail 0`.

4. ODRZUCAM — `tylkoCI` w komunikacie commita `21f28ca734` jest nazwą klucza mapy, a nie literówką. Dowód: `tools/bramki-przed-push.map.json:902` (klucz `"tylkoCI"`), `tools/bramki-przed-push.mjs:275-277` (`entry.tylkoCI`), `tools/bramki-przed-push.test.mjs:436`, `tools/README.md:26` (tekst „`tylkoCI`”). Komunikat zgadza się z identyfikatorem w kodzie. Nie przepisywano historii commita `21f28ca734`; zmiana wymagałaby rebase'u bez potrzeby.

## Bramki po zmianach (worktree, HEAD = 71e4df2d6f)

- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: `# tests 955, # pass 955, # fail 0, # skipped 0, # todo 0`, exit 0.
- `bash tools/clean-test-binaries.test.sh` (jako root): `85 ok, 0 FAIL, 0 SKIP`, exit 0.
- `git diff --check`: czysty.
- Bramka języka `node tools/i18n/check-new-code-en.mjs --base d39dbc684a --head HEAD`: `0 hit(s); 0 warning(s); own commits 4`, exit 0.
- Gra: nie uruchamiano `npm run build`/`dev`; cargo nie był potrzebny (zmiana tylko w JSON); brak katalogu `.target` do usunięcia.

## Blokady i granice

- BLOKADY: brak.
- Nie pushowano, nie merge'owano, nie tworzono PR, nie zmieniano gra/, nie uruchamiano natywnej aplikacji Tauri.
- Worktree tematu nie usunięto.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator weryfikuje odpowiedzi 1-4 i commit 71e4df2d6f; przy PASS Final Control.
DEPLOY/PUSH: NIE WYKONANO
