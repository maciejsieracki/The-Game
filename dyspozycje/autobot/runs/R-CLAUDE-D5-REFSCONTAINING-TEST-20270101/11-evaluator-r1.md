# 11-evaluator-r1: R-CLAUDE-D5-REFSCONTAINING-TEST-20270101

STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REFSCONTAINING-TEST-20270101
GOAL: Poz. 239: test regresyjny dla funkcji refsContaining w strażniku języka (uwaga Final Control poz. 227).
ZMIANY/COMMIT: oceniany commit 52f326a1067c05d316c7a74ab32731a1fe879a1f (gałąź claude-wip/d5-rfct, baza 1e1ab75e1e). Diff względem bazy: 3 pliki, +59/-1. Wszystkie w allowliście:
  - tools/i18n/check-new-code-en.test.mjs (+31): nowy test `refsContaining: branch, remote-tracking ref and tag holding a commit are listed; ...` oraz import refsContaining.
  - tools/i18n/check-new-code-en.mjs (1 linia, 643): `function refsContaining` -> `export function refsContaining`. Bez zmiany zachowania.
  - dyspozycje/autobot/runs/R-CLAUDE-D5-REFSCONTAINING-TEST-20270101/00-dispatch.md (+27): katalog runu.
  git diff --check względem bazy: czysty (rc 0). gra/ nietknięte.

KRYTERIA:
- K1: test tworzy tymczasowe repo (makeRepo, mkdtemp w tmpdir) z commitem na rust-port-wip/claude-r, refs/remotes/origin/claude-r i tagiem remote-tag wskazującymi ten commit oraz commitem osiągalnym tylko z detached HEAD. Sprawdza: dla commitu na gałęzi, remote i tagu wynik to dokładnie trzy refy; zawężenie do refs/remotes/origin/* i refs/tags/* daje po jednym refie; commit bez refa daje pusty zbiór. Sprzątanie: rmSync w finally oraz asercja existsSync = false; dodatkowo hook after() w pliku usuwa wszystkie tempDirs (sprawdzone w git show 52f326a:tools/i18n/check-new-code-en.test.mjs, linie 45-54). K1 spełnione.
- K2: mutacje na kopii pliku, każda przywrócona cp i potwierdzona cmp (czysta kopia tools/i18n/check-new-code-en.mjs z commita):
  - M1 (tylko pierwszy wzorzec, tools/i18n/check-new-code-en.mjs:645 `patterns.slice(0,1)`): test 'refsContaining: branch...' not ok (pass 1, fail 1 w filtrze refsContaining).
  - M2 (`--contains` -> `--no-contains` w for-each-ref, linia 649): not ok 126-128 w pełnym biegu; w filtrze refsContaining fail 2 z 2.
  - M3 (`if (ref && false)` w refsContaining, linia 654): test 'refsContaining: branch...' not ok (pass 1, fail 1 w filtrze).
  K2 spełnione: co najmniej jedna mutacja czerwieni test (tu trzy).
  Uwaga procesowa: moja pierwsza próba M1 trafiła w listCandidateRefs (linia 623) zamiast refsContaining; wynik był zielony, co nie jest wadą testu, tylko błędem mutacji. Powtórzono na właściwej linii (645) i wynik jest jak wyżej. Wszystkie mutacje cofnięte; stan pliku po każdej zweryfikowany cmp.
- K3:
  - tools/i18n/check-new-code-en.test.mjs: 137/137 pass, 0 fail (przed zmianą 136/136).
  - Wszystkie testy tools: 28 plików (find tools -name '*.test.mjs' = 28; wszystkie w tools/ lub tools/i18n/), `node --test` razem: tests 956, pass 956, fail 0, skipped 0, cancelled 0.
  - Bramka CI, która uruchamia ten test: .github/workflows/code-language.yml, krok `new-code-en-self-test` (`node --test tools/i18n/check-new-code-en.test.mjs`, linia 47). Również wpis w tools/bramki-przed-push.map.json (linia 52). Pozostałe pliki tools/*.test.mjs: .github/workflows/tools-testy.yml (wzorzec tools/**/*.test.mjs).
  - Bramka języka: `node tools/i18n/check-new-code-en.mjs --mode error --base 1e1ab75e1e` -> `new-code-en: 0 hit(s); 0 warning(s); 32 in-scope added line(s) in 2 file(s) checked; own commits 2`, rc 0.
  K3 spełnione.

TESTY:
- Świeży worktree (git worktree add --detach, SHA 52f326a1067c05d316c7a74ab32731a1fe879a1f), node v22.24.0. Cargo i npm nie były potrzebne (zmiana wyłącznie w mjs); nic do usuwania w CARGO_TARGET_DIR.
- Pełny bieg tools (przed mutacjami): real 1m37s, user 1m06s, sys 25s; tests 956, pass 956, fail 0.
- Worktree ewaluatora usunięty (git worktree remove --force, prune); pliki pomocnicze w scratchpadzie usunięte.
- Zgodność z raportem Operatora (10-operator-r1.md): wyniki testów, liczby (137/137, 28 plików, gate 0 trafień), mutacje (czerwone) i wskazanie bramki CI zgadzają się z moimi pomiarami. Operator opisał mutacje inaczej niż ja (np. usunięcie `--contains` zamiast `--no-contains`, zwracanie pustego Set zamiast `ref && false`); każda z jego trzech mutacji też była czerwona, więc to nie zmienia wniosku.

USTALENIA: brak wad w zakresie tematu.
Uwagi bez wpływu na werdykt (poza zakresem, do decyzji FC):
- Komentarz nad refsContaining (tools/i18n/check-new-code-en.mjs, linie 639-642) mówi o "glob patterns"; nie wspomina, że `*` nie przechodzi przez `/` (jak w for-each-ref). Test ma już komentarz o tym, więc to tylko kosmetyka.

BLOKADY: brak.

RUNDY: 1/10 (bez FAIL, bez rerunu).

NASTĘPNY KROK: Final Control na gałęzi claude-wip/d5-rfct, commit 52f326a1067c05d316c7a74ab32731a1fe879a1f.

DEPLOY/PUSH: NIE WYKONANO
