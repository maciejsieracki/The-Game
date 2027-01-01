# 10-operator-r1: R-CLAUDE-D5-REFSCONTAINING-TEST-20270101

STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REFSCONTAINING-TEST-20270101
GOAL: Poz. 239: test regresyjny dla funkcji refsContaining w strażniku języka (uwaga Final Control poz. 227).
ZMIANY/COMMIT: commit 52f326a106 na gałęzi claude-wip/d5-rfct (baza 1e1ab75e1e, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-rfct).
  Allowlista zachowana: tools/i18n/check-new-code-en.test.mjs (+31 linii, nowy test), tools/i18n/check-new-code-en.mjs (1 linia: `function refsContaining` -> `export function refsContaining`, bez zmiany zachowania), katalog runu. Commit dodany konkretnymi plikami (bez git add -A). gra/ nietknięte.
  Commit: `Test regresyjny refsContaining (poz. 239)`, trailery Co-Authored-By: Claude i Claude-Session.
  Raport (ten plik) zapisany w katalogu runu; nie jest częścią commita 52f326a106.

KRYTERIA:
- K1: test `refsContaining: branch, remote-tracking ref and tag holding a commit are listed; an unreferenced commit gives none; the temporary repository is removed` buduje tymczasowe repo (makeRepo, katalog w tmpdir), tworzy: commit na gałęzi rust-port-wip/claude-r, ref refs/remotes/origin/claude-r i tag remote-tag wskazujące ten commit, oraz commit osiągalny tylko z detached HEAD (bez żadnego refa). Sprawdza: wynik dla commitu na gałęzi, remote i tagu = dokładnie trzy refy; zawężenie do refs/remotes/origin/* i refs/tags/* daje po jednym refie; commit bez refa daje pusty zbiór. Na końcu usuwa katalog rmSync i asercją potwierdza existsSync = false. Katalogi tymczasowe sprzątane także przez hook after() z makeRepo.
- K2: mutacje (plik kopiowany i przywracany cp, nie git checkout; po każdej przywrócono i cmp potwierdził identyczność z oryginałem):
  - M1 usunięcie `'--contains', sha` z for-each-ref: test czerwony (pass 0, fail 2).
  - M2 refsContaining zwraca zawsze pusty Set: test czerwony (fail 1 z 2 w filtrze refsContaining).
  - M3 tylko pierwszy wzorzec (patterns.slice(0, 1)): test czerwony (fail 1).
  - Po przywróceniu: pass 2, fail 0 w filtrze refsContaining.
- K3:
  - Pełny plik tools/i18n/check-new-code-en.test.mjs: tests 137, pass 137, fail 0 (przed zmianą 136/136).
  - Wszystkie tools/*.test.mjs (27) i tools/i18n/*.test.mjs (1), 28 plików: każdy exit 0, 0 fail. Suma pass: 955 przed, 956 po (+1 nowy test).
  - Bramka CI, która uruchamia ten test: .github/workflows/code-language.yml, krok `new-code-en-self-test` (`node --test tools/i18n/check-new-code-en.test.mjs`). Pozostałe testy tools: workflow tools-testy.yml.
  - git diff --check: czysty (przed commitem).
  - Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 1e1ab75e1e --mode error` -> `new-code-en: 0 hit(s); 0 warning(s); 32 in-scope added line(s) in 2 file(s) checked; own commits 2`, exit 0.

TESTY:
- Pomiar PRZED (wszystkie 28 plików tools, sekwencyjnie): real 2m41s, user 58,2s, sys 20,9s. Wynik: 28/28 exit 0; check-new-code-en.test.mjs 136/136 pass.
- Pomiar PO (te same 28 plików, po zmianie): real 2m57s, user 1m04s, sys 25,5s. Wynik: 28/28 exit 0; 0 fail we wszystkich plikach; check-new-code-en.test.mjs 137/137.
- Czasy zmierzone przy równoległym obciążeniu 4 rdzeni (inne tematy), więc różnica +16 s real jest w granicach szumu; nowy test trwa ok. 0,1 s (duration_ms 93-165 ms w filtrze).
- Cargo: nie uruchamiano (zmiana wyłącznie w JS/mjs). Zmienna CARGO_TARGET_DIR nie została użyta, nic do usunięcia.
- npm ci w src-tauri/frontend-v2: nie wykonano, bo zmiana nie dotyczy frontendu.
- Natywna aplikacja Tauri: nie uruchamiana (zgodnie z dispatchem).

USTALENIE DO ZAPAMIĘTANIA (nie blokuje):
- `git for-each-ref` dopasowuje wzorce z `*` bez przekraczania `/` (tak jak fnmatch z WM_PATHNAME). `refs/heads/*` NIE łapie `refs/heads/rust-port-wip/claude-r`. Pierwsza wersja testu miała ten błąd w wzorcach (test czerwony na poprawnym kodzie); poprawiono wzorce w teście na `refs/heads/rust-port-wip/*`, `refs/remotes/origin/*`, `refs/tags/*`. Kod funkcji nie był zmieniony.
- Komentarz nad refsContaining mówi o "glob patterns"; warto doprecyzować, że `*` nie przechodzi przez `/`. Nie zmieniano (poza allowlistą).
- W scratchpadzie (współdzielonym) leży cudzy plik post-test.log z niezwiązanym tematem; ma jeden fail (`fixtures` / browser pin). Nie jest wynikiem tego runu i nie wlicza się do sumy; moje logi to post-<nazwa-pliku>.test.mjs.log.

BLOKADY: brak.

RUNDY: 1/10 (bez FAIL, bez rerunu).

NASTĘPNY KROK: Evaluator na gałęzi claude-wip/d5-rfct, commit 52f326a106 (bramki: testy tools 28/28, check-new-code-en 137/137, bramka języka 0 trafień, diff --check czysty, 3 mutacje czerwone).

DEPLOY/PUSH: NIE WYKONANO
