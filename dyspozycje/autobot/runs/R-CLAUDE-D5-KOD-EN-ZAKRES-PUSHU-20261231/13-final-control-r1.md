# 13-final-control-r1 — R-CLAUDE-D5-KOD-EN-ZAKRES-PUSHU-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-ZAKRES-PUSHU-20261231
GOAL: Bramka języka KOD-EN (code-language.yml) na pushu wip ma liczyć linie wniesione scaleniem z rust-port-wip/claude-* (nieliczone na pushu), bez przywracania CI na claude-*.
STAN BADANY: 1182607709 (tip claude-wip/d5-kenz), 11826077092385405aab2e45a0c6c70fecf2d260; baza 3c146c6902 (merge-base potwierdzony: 3c146c69022869a4cb18a5f97e50f1c4a8791f3b).
ZMIANY/COMMIT: Final Control nic nie zmienia. Zakres zmian względem bazy (allowlista: tools/**, .github/workflows/code-language.yml, katalog runu): 5 plików, 226+/5-. Wszystkie w allowlist: `.github/workflows/code-language.yml` (+4), `tools/i18n/check-new-code-en.mjs` (+68/-5), `tools/i18n/check-new-code-en.test.mjs` (+79), `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-ZAKRES-PUSHU-20261231/00-dispatch.md` i `10-operator-r1.md`. Zmian w `gra/`: 0 (`git diff --name-only 3c146c6902...HEAD | grep ^gra/` = 0 linii). `git diff --check` czysty.

## Zarzuty

1. code-language.yml:59-61 (komentarz o "were linted there" / "not counted") — ODDAL? Nie. Werdykt: **NAPRAW (już wykonane w 1182607709)**. Stan na tipie: komentarz w linii 59-63 zawiera dopisek „Exception: the rust-port-wip/claude-* branches (--unlinted-ref below) run no CI on push, so lines that a merge brought in from them were never linted. Those lines are counted on this push…” oraz `--unlinted-ref 'refs/remotes/origin/rust-port-wip/claude-*'` w linii 91. Zarzut opisuje stan sprzed tego commita. Zachowanie bez zmian względem komentarza: wyjątek jest bezpośrednio pod ogólnym zdaniem i je kwalifikuje. Dalsze zmiany nie są potrzebne.

Odpowiedzi na zarzuty: brak (zgodnie z dispatchem każdy zarzut liczy się jak PRZYJMUJĘ; tu rozstrzygnięty przez weryfikację).

## K1 — tabela pomiarów

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: przed zmianą pokazać na prawdziwym przypadku, czy linia z polską literą wniesiona scaleniem przechodzi (luka) | Test `D5-194 unlinted merge: a Polish comment from a claude branch merged into wip is a hit when the unlinted ref is given` (check-new-code-en.test.mjs): bez `--unlinted-ref` exit 0 (luka udokumentowana), z flagą exit 1 i trafienie `tools/c.mjs`. Uruchomienie: `node --test tools/i18n/check-new-code-en.test.mjs` → 126/126 pass. | spełnione |
| K1: zachowanie bez flagi bez zmian | Test „withoutFlag” w tym samym teście (exit 0) + reszta 126 testów pliku zielona; `node tools/i18n/check-new-code-en.mjs ... --push` bez `--unlinted-ref` na realnym zakresie → 0 hitów. | spełnione |
| K2: test z tymczasowym repo — scalenie gałęzi z nową polską linią czerwieni push na wip | Test D5-194 #1 (repo tymczasowe, `mergeFromClaude`, merge `rust-port-wip/claude-y` do `rust-port-wip/civ3-x`) → exit 1, hit `tools/c.mjs`. | spełnione |
| K2: bezpośredni commit czerwieni push | Nie ma osobnego testu D5-194 dla bezpośredniego commitu. Bezpośredni commit jest własnym commitem ścieżki pierwszego rodzica (`ownCommits`), a pre-istniejące testy pliku (część z 126 zielonych) pokrywają tę ścieżkę. Nieprzetestowane wprost w tym temacie. | spełnione częściowo (patrz Uwagi) |
| K2: linie przeniesione z bazy nie są liczone | Test D5-194 #2 („a line already on the base … not counted again”): exit 0, `ownCommits 1`. Test D5-194 #3 (commit już na kandydacie civ3-*): exit 0, `ownCommits 0`. | spełnione |
| K3: ręczny workflow_dispatch nie daje fałszywej zieleni | Test D5-194 #4 („manual run on an unlinted branch (zero base)”): baza = root, exit 1, hit `tools/c.mjs`, a kandydat trzymający head nie staje się bazą. | spełnione |
| K3: actionlint | `actionlint .github/workflows/code-language.yml` → rc 0, bez komunikatów. | spełnione |
| K3: tools/**/*.test.mjs zielone | `find tools -name '*.test.mjs' | xargs node --test` → 906 tests, 906 pass, 0 fail (31 plików). | spełnione |
| K3: bramka na ostatnim prawdziwym zakresie pushu wip | `git fetch origin rust-port-wip/civ3-claude-20261220` → origin/…civ3-claude-20261220 = 78b444342d (poprzedni tip 57f90fa57b). `node tools/i18n/check-new-code-en.mjs --mode error --base 57f90fa57b --head 78b444342d --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --unlinted-ref 'refs/remotes/origin/rust-port-wip/claude-*' --push --repo .` → „new-code-en: 0 hit(s); … own commits 1”, exit 0. Wariant bez flagi: 0 hitów, exit 0. | spełnione |
| Kryteria z dispatchu: allowlista, brak zmian w gra/, brak push/merge/PR | `git diff --name-only 3c146c6902...HEAD` tylko w allowlist; `grep ^gra/` = 0; Final Control nie pushował ani nie mergował. | spełnione |
| Kryteria z dispatchu: cargo bez śladów | Cargo nie był uruchamiany; katalog `wt-kenz/.target` nieobecny. | spełnione |

Kryteria niezmierzalne: brak. Nie uruchamiano natywnej aplikacji Tauri (zgodnie z dispatchem).

## Uwagi (bez wymogu poprawki przed integracją)

- Pomiar „bramka na realnym zakresie” zwraca 0 hitów i 1 własny commit w zakresie 57f90fa57b..78b444342d. Nie jest to dowód, że flaga jest aktywna w CI — zachowanie wyjątku potwierdzają testy z tymczasowym repo, nie realny push.
- CI: flaga działa tylko, jeśli checkout pobiera refy `refs/remotes/origin/rust-port-wip/claude-*`. Workflow ma `fetch-depth: 0` (linia 44), co w praktyce pobiera wszystkie gałęzie; nie sprawdzałem tego na żywo w GitHub Actions.
- Bezpośredni commit na wip nie ma osobnego testu w D5-194 (patrz K2), pokrywają go pre-istniejące testy.

## BLOKADY
Brak.

## RUNDY
1/10 — zamknięte werdyktem PASS-WITH-NOTES.

## NASTĘPNY KROK
Integracja przez orkiestratora (bez push). Final Control nie integruje i nie pushuje.

## DEPLOY/PUSH: NIE WYKONANO

defenseNeeded: false

Porządki: worktree `fc-EN-ZAKRES-PUSHU-20261231-r1` usunięty (`git worktree remove --force`); worktree `wt-kenz` i jego gałąź nietknięte.
