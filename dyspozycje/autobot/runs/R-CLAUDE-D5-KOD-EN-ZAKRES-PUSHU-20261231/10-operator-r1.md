# 10-operator-r1 — R-CLAUDE-D5-KOD-EN-ZAKRES-PUSHU-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-ZAKRES-PUSHU-20261231
GOAL: Bramka języka (KOD-EN, code-language.yml) na pushu wip ma sprawdzać cały zakres before..after, także linie wniesione scaleniem z rust-port-wip/claude-* (te gałęzie nie uruchamiają już CI na pushu). Bez przywracania CI na claude-*.
ZMIANY/COMMIT: allowlista: tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, .github/workflows/code-language.yml, katalog runu. Commit w worktree claude-wip/d5-kenz (gałąź lokalna, bez push; SHA w polu commit odpowiedzi). Bez push, bez PR, bez gra/, bez Cargo (brak zmian Rust, nie uruchamiano natywnej aplikacji Tauri).

## K1 — pomiar PRZED (luka)

Odtworzenie na prawdziwym repo tymczasowym (ścieżka: scratchpad/kenz-exp, usunięte po pomiarze): wip `civ3-x` scalił `claude-y`, w którym `rust-port/c.rs` ma linię `// zażółć gęślą`. Skrypt PRZED zmianą (CI-shape: `--push --base <poprzedni tip> --base-candidate refs/remotes/origin/rust-port-wip/civ3-* --fallback-base origin/main`):

- `exit=0`, 0 trafień, `own commits 0`, `merges not linted 1`. Linia z polską literą przechodzi.
- Przyczyna (tools/i18n/check-new-code-en.mjs, lintOneRange → ownCommits): blame przypisuje linię do commitu `claude-y` spoza `--first-parent` head, więc commit nie jest „own”. Gałąź claude-* nie jest kandydatem (`--base-candidate` obejmuje tylko civ3-*), więc nic jej nie wyłącza z liczenia. Luka jest realna.

Bezpośredni commit z polską linią na wip: `exit=1` PRZED i PO (bez zmiany zachowania).

## Zmiana

1. Nowa opcja `--unlinted-ref <wzorzec>` (powtarzalna, jak `--base-candidate`). Commit osiągalny z tipu takiej gałęzi, a nie z bazy, kandydatów ani fallbacku, liczy się jako own, nawet poza pierwszym rodzicem head. Funkcja `unlintedOwnCommits` robi jeden `rev-list` po wszystkich tipach (557 gałęzi claude-* w tym klonie; pierwsza wersja z pętlą po tipach kosztowała ~20 s CPU, po zmianie ~1,3 s CPU).
2. Workflow: `--unlinted-ref 'refs/remotes/origin/rust-port-wip/claude-*'` (dla push i pull_request).
3. Ręczny run na gałęzi claude-* (baza zerowa): gdy head leży w tipie gałęzi unlinted, kandydaci wip nie są bazą ani wykluczeniem. Bez tego uruchomienie na claude-y dawało fałszywą zieleń (`exit=0`, bo commit był już na wip). Zmiana działa tylko przy zerowej bazie i tylko gdy head jest w unlinted.
4. Bez opcji zachowanie jest identyczne jak przed zmianą (lokalna bramka bramki-przed-push nie przekazuje opcji, więc bez zmian).

## K2 — testy

- tools/i18n/check-new-code-en.test.mjs: PRZED 122/122 zielone; PO 126/126 zielone. Nowe testy D5-194:
  - scalenie claude-y z polską linią: z opcją exit 1 (trafienie tools/c.mjs), bez opcji exit 0 (udokumentowana luka);
  - linia już na bazie (wcześniejsze scalenie) nie liczy się ponownie, ownCommits 1, exit 0;
  - commit z gałęzi civ3-other (kandydat) scalony do wip nie liczy się, opcja nie poszerza zakresu, exit 0;
  - ręczny run zerowa baza na tipie claude-y: baza = fallback, trafienie tools/c.mjs, exit 1.
- Bezpośredni commit z polską linią na wip: exit 1 (w repo tymczasowym, po zmianie).
- Scenariusz z scalaniem po zmianie: exit 1, trafienie rust-port/c.rs:1 (wynik `zażółć` w komentarzu).

## K3 — ostatni prawdziwy zakres pushu wip

- Ostatni push wip z uruchomieniem code-language: head 72eb26c7e8 (run 53073416878, conclusion success, 2027-01-01 02:05:39Z). Jego pierwszy rodzic d8d0575807 (fast-forward), więc zakres = d8d05758074a..72eb26c7e819 (7 commitów, w zakresie tylko ZADANIA-DZIALOW.md, 0 linii w zakresie KOD-EN).
- Wynik PRZED: 0 trafień, 0 linii w zakresie. Wynik PO (z opcją): 0 trafień, 0 linii w zakresie. Czas: PRZED 0,09 s; PO 2,2 s real / 1,3 s user.
- Dodatkowo: scalenie `claude-d6-marsz-heks-fc` (d8d0575807, zakres c14ef5f924..d8d0575807): PRZED 0 trafień, PO 0 trafień. Zmiana nie zmienia wyniku na realnej historii, którą dało się zmierzyć.
- Uwaga: przy tłumaczeniu „ostatni push” przyjęto pierwszego rodzica jako poprzedni tip. Publiczny API GitHub nie zwraca event.before, więc dokładnego `before` nie potwierdzono.
- Ręczny workflow_dispatch: nie przesuwa się na zieloną, bo bez uruchamiania CI na pushu wszystkie linie claude-* są liczone; bramka nie nadaje zielonego wyniku bez sprawdzenia.

## Sprawdzenia
- node --test tools/i18n/check-new-code-en.test.mjs: 126/126.
- node --test tools/bramki-przed-push.test.mjs: 73/73.
- actionlint .github/workflows/code-language.yml: OK.
- git diff --check: OK.
- Cargo/npm: nie uruchamiano (brak zmian w Rust i frontendzie). Nie tworzono CARGO_TARGET_DIR.

BLOKADY: brak. Uwaga: gałąź claude-* nadal nie ma CI na pushu (zgodnie z celem; nie przywracano).
RUNDY: 1/10
NASTĘPNY KROK: Evaluator i Final Control zweryfikują diff i testy; osobna autoryzacja na push/integrację po READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
