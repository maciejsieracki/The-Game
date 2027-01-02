STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-TMPDIR-20270101
GOAL: Poz. 238: testy tools nie zostawiają w TMPDIR katalogów rust-testy-po-lint-* ani fixtures-repro-ref-cache (i node-compile-cache); po przebiegu prywatny TMPDIR jest pusty.
ZMIANY/COMMIT: b26f333c8a6aecceeecd6dbbb168cfb3811eb9f7 (baza d39dbc684a), dwa pliki z allowlisty tools/**: tools/rust-testy-po-lint.test.mjs, tools/fixtures-generatory.test.mjs. Katalog runu: 10-operator-r1.md (commit w gałęzi claude-wip/d5-tmpd). Nic poza tools/** i katalogiem runu; gra/ nietknięte; fixtures-repro.mjs nietknięte (unika kolizji z rust-port-wip/claude-d5-fcfx-fc).
TESTY:
- K1 PRZED (prywatny TMPDIR pusty, wszystkie tools/*.test.mjs i tools/i18n/*.test.mjs, 28 plików): wszystkie pliki zielone (suma 955 testów, 0 fail). Pozostałości w TMPDIR:
  1. rust-testy-po-lint-<losowe> oraz rust-testy-po-lint-none-<losowe>: tools/rust-testy-po-lint.test.mjs:305 i :320 (mkdtempSync, katalogi nigdy nie usuwane).
  2. fixtures-repro-ref-cache (z node_modules three/esbuild): tools/fixtures-generatory.test.mjs:226 (cacheDir = REF_CACHE_DEFAULT, domyślnie tmpdir()/fixtures-repro-ref-cache, zdefiniowane w tools/fixtures-generatory.mjs:46); nigdy nie usuwane.
  3. node-compile-cache: tworzony przez procesy node potomne checkCiGenerators (tools/fixtures-generatory.mjs:338, execFileP(process.execPath, ...)) bez jawnego NODE_COMPILE_CACHE; bisekcja po nazwach testów wskazała 6 testów pliku fixtures-generatory.test.mjs, które uruchamiają generatory CI.
- Poprawka: (a) rust-testy-po-lint.test.mjs: oba katalogi tymczasowe w try/finally, rmSync po asercjach (rmSync dodany do importu). (b) fixtures-generatory.test.mjs: test "mutation: one byte..." używa cacheDir w katalogu własnego withCopy (join(base,'ref-cache')) zamiast REF_CACHE_DEFAULT; import REF_CACHE_DEFAULT usunięty (nieużywany); na starcie pliku mkdtemp w tmpdir na NODE_COMPILE_CACHE, usuwany przez after() z node:test.
- K2 PO (ten sam prywatny TMPDIR, cały zestaw 28 plików): pusty TMPDIR (brak pozostałości, także przy przejściu). Wynik: wszystkie pliki zielone, 955 testów (jak przed), 0 fail.
- K3: asercje nieosłabione (zmieniono tylko miejsce katalogów, nie warunki); liczba testów bez zmian (955 = 955); git diff --check d39dbc684a HEAD: czysty; bramka języka node tools/i18n/check-new-code-en.mjs --base d39dbc684a: 0 trafień, 28 dodanych linii w 2 plikach, exit 0.
- Merge z rust-port-wip/claude-d5-fcfx-fc: git merge-tree --write-tree HEAD origin/rust-port-wip/claude-d5-fcfx-fc, exit 0, bez konfliktu (fcfx zmienia fixtures-generatory.mjs, fixtures-repro.mjs i fixtures-repro.test.mjs, nie dotyka obu zmienionych plików testowych).
- Czas (pomiar w tych samych warunkach, prywatny TMPDIR świeży dla każdego pomiaru, inne tematy działają równolegle; wall / user / sys):
  fixtures-generatory.test.mjs PRZED 39.1 s / 20.5 s / 7.4 s; PO 38.1 s / 20.2 s / 7.8 s.
  rust-testy-po-lint.test.mjs PRZED 0.13 s / 0.13 s / 0.04 s; PO 0.14 s / 0.13 s / 0.04 s.
  Cały zestaw PO: wall 176.4 s, user 64.9 s, sys 25.0 s (pomiaru całego zestawu PRZED nie wykonano). Cache referencji jest budowany od zera w obu wariantach, więc czasy są porównywalne.
- Cargo: nieużywany (zmiany tylko w JS); CARGO_TARGET_DIR w worktree nie powstał, nic do usunięcia. npm ci nie był potrzebny.
BLOKADY: brak. Poza zakresem (nie ruszano): ścieżki w tools/fixtures-repro.mjs, tools/fixtures-generatory.mjs (domyślny REF_CACHE_DEFAULT w kodu produkcyjnego pozostaje; działa poprawnie, tylko testy go już nie używają).
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (weryfikacja K1-K3 i diffu b26f333c8a) -> Final Control -> integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
