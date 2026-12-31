# 11-evaluator-r1 — R-CLAUDE-D5-CI-PERSIST-CREDENTIALS-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PERSIST-CREDENTIALS-20261231
GOAL: Każdy checkout, po którym żaden krok nie potrzebuje tokenu gita, ma `persist-credentials: false`, i test tego pilnuje.
ZMIANY/COMMIT: ocenia commit d9f5d9ac43359cda8a2ff7d52b439ade757f0c73 (gałąź claude-wip/d5-persist, baza be6aa18bd4c5315cdd44a3784865ebd0b5cef4fe). Diff zgodny z allowlistą: `.github/workflows/` (10 plików), `tools/ci-persist-credentials.mjs` (nowy), `tools/ci-persist-credentials.test.mjs` (nowy), katalog runu (`00-dispatch.md`). Brak zmian w `gra/`. Ten raport nie jest commitowany.
TESTY:
- K1 (spis checkoutów i kroków sieciowych): 29 checkoutów we wszystkich workflowach. Każdy ma `persist-credentials: false`, poza czterema jobami z listy wyjątków: `frontend-v2#frontend-v2`, `rust-engine#linux`, `rust-engine#windows`, `rust-renderer#web-compare`. Ich kroki `web-pins.sh fetch` wykonują `git fetch --depth=1 origin <sha>` (zweryfikowane w `.github/scripts/web-pins.sh:51`). Przeszukanie `tools/` i `.github/scripts/` pod kątem fetch/pull/push/clone/ls-remote/submodule nie znalazło innych wywołań sieciowych git. Jedyne pozostałe wzmianki to komunikaty podpowiedzi albo testy na lokalnych `file://`.
- K2: exceptiony mają powody w `TOKEN_EXCEPTIONS`. Checkouty w `actionlint.yml` i `tools-testy.yml` mają już ustawienie. Zmiany dodają je do pozostałych jobów.
- K3 (mutacje, niezależnie od testów w pliku): usunięcie `persist-credentials: false` z `tools-testy.yml` daje `1 violation(s)`, rc=1. Test `node --test tools/ci-persist-credentials.test.mjs`: 9/9 pass.
- K4: `actionlint .github/workflows/*.yml` (v1.7.12) rc=0. `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 724 tests, 724 pass, 0 fail, 0 skipped, 0 todo. `node tools/ci-persist-credentials.mjs`: 0 violations, rc=0. `node tools/i18n/check-new-code-en.mjs --base be6aa18...`: 0 hit(s), mode=error, rc=0. `git diff --check be6aa18... d9f5d9ac...`: czysto.
- Worktree tymczasowy usunięty. Nie uruchamiałem natywnej aplikacji Tauri. Nie używałem `npm`/`cargo`, bo testy nie wymagały node_modules ani Cargo.
BLOKADY: brak. Pełne potwierdzenie działania fetchy w CI bez tokenu nie jest możliwe lokalnie. Zgodnie z regułą przeciw samooszukiwaniu, wskazuję: exceptiony zachowują token w jobach `frontend-v2`, `rust-engine` (linux, windows) i `rust-renderer` (web-compare), a tam git fetch działa z tokenem. Potwierdzenie w CI po wypchnięciu przez dział.
RUNDY: 1/10
NASTĘPNY KROK: Operator może rozważyć nota poniżej (opcjonalnie). Bez poprawek blokujących wracamy do Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia nie blokujące (notatki)

1. `tools/ci-persist-credentials.mjs`, linia z `NETWORK_GIT` (regex `\bgit\s+(?:-C\s+\S+\s+)?(?:fetch|ls-remote|pull|push|clone)\b`). Regex nie łapie `git -c <opcja> fetch` ani `git submodule update`/`git remote update`/`git lfs pull`. Potwierdzone mutacjami w worktree (usunięte po teście): `run: git -c protocol.version=2 fetch origin main` daje rc=0, a `git submodule update --init` daje rc=0. Obecny kod repo nie zawiera takich wywołań (grep potwierdza), więc nie zmienia wyniku bieżącego. Opcjonalna poprawka: rozszerzyć regex o `(?:-c\s+\S+\s+)*` i dodać `submodule|remote\s+update|lfs\s+pull`, z mutacją w teście.
2. Granularność guardu: job-level. Jeśli job z exceptionem dostanie krok sieciowy, token zostaje dla wszystkich jego checkoutów. Zgodne z opisem w komentarzu nagłówkowym, więc nie jest wadą.

## Podsumowanie dla orkiestratora

Commit d9f5d9ac spełnia GOAL, K1–K4 i allowlistę. Testy lokalne są zielone, mutacja K3 działa. Zostaje wyłącznie opisana w notatce 1 luka detekcji dla przyszłych wywołań git (nie dotyczy obecnego stanu repo).
