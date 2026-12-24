> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
ZMIANY/COMMIT: Brak zmian przez Final Control; nic nie commitowano. Stan zweryfikowany: 684e46eee02f9f871f61f5af1bb42a6e7d4078a9 (claude-wip/d5-kod-en-regula), baza 2257fd2940f50cf5e435200d6b585de2d02ab6ac. Zmiany względem bazy, 6 plików, wszystkie w allowliście: tools/i18n/check-new-code-en.mjs (+403), tools/i18n/check-new-code-en.test.mjs (+433), .github/workflows/code-language.yml (+57), runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/{00-dispatch,10-operator-r1,12-obrona-r1}.md. gra/: 0 zmian. `git diff --check`: czysto. Worktree FC usunięty.
TESTY: `node --test tools/i18n/check-new-code-en.test.mjs`: 37 pass, 0 fail. Mutacje (kopia pliku, przywrócono bajt w bajt): M1 bez obcinania TAB → 2 fail; M2 kotwica zawsze base → 1 fail; M3 wyłączone wyjątki ścieżek → 9 fail; M4 wyłączone web: → 2 fail. `actionlint` 1.7.12: code-language.yml exit 0, wszystkie workflow exit 0. Po przebiegu testów 0 katalogów new-code-en-* w /tmp. Scenariusz push na main (patrz ustalenie 1) odtworzony w scratch repo.
BLOKADY: (1) Przebieg na GitHub Actions nie wykonany (poza zakresem, agenci nie uruchamiają CI). (2) K7 niespełnione jako sformułowane: dane niewystarczające (13 trafień w całej historii). (3) Liczby korekty zarzutu 7 nieodtworzone bez podanej definicji. (4) Plik raportu nie zapisany (reguła subagenta).
RUNDY: 1/5; werdykt rundy: FAIL.
NASTĘPNY KROK: Operator, runda 2, ten sam ID: naprawić ustalenia 1 i 2; potem Evaluator i Final Control r2.
DEPLOY/PUSH: NIE WYKONANO

## 1. Kryteria końca (K1-K8 i bramki dispatchu), pomiar na 684e46e

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 skrypt node bez zależności, diff base-HEAD, plik:linia i fragment, nazwy EN | `node tools/i18n/check-new-code-en.mjs --base 2257fd2 --head 684e46e --repo <wt>` → `0 hit(s); 893 in-scope added line(s) in 3 file(s)`, exit 0. Importy tylko node:child_process, node:path, node:url. Format `::warning file=,line=` sprawdzony na 13 trafieniach historii. Brak polskich znaków w 3 nowych plikach (skan node). | spełnione |
| K2 zakres i wyłączenia w jednym miejscu z powodem | outOfScopeReason: gra/x.ts, dyspozycje/, docs/ → excluded: outside-port-scope; locales → excluded: locales; fixtures/vectors → excluded: fixtures-and-vectors; pin-* → excluded: pinned-web-copies; tools/x.json → extension. EXCLUSIONS: 4 wpisy ścieżek, 1 wpis linii (web:), allowMarker wymagający powodu. | spełnione (uwaga: ustalenie 3) |
| K3 warn domyślnie (0), error (1), zła baza → czytelny błąd, kod ≠ 0 | Domyślny mode warn (parseArgs). `--mode error` na zakresie: exit 0 (0 trafień); test trafienia w error: exit 1 (testy 105-119). `--base deadbeefdeadbeef` → exit 2, "is not a commit in this clone". Zero-base bez fallbacku → exit 2. | spełnione |
| K4 płytki klon, nowa gałąź, merge, rename, linie przeniesione: zachowanie zdefiniowane i przetestowane | Testy K4 zielone (37/37). Wariant push na gałąź domyślną z merge w zakresie i bezpośrednim commitem z polską linią: z --default-branch 0 trafień, bez flagi 1 trafienie (tools/a.mjs:2). Ten wariant nie jest przetestowany. | niespełnione dla tego wariantu (ustalenie 1) |
| K5 test node --test, mkdtemp, trafienie, każde wyłączenie, oba tryby, przypadki K4, ≥3 mutacje | `node --test` → 37 pass, 0 fail. Mutacje M1-M4 czerwienią testy (1-9 fail). Wyłączenia ścieżek i web: (#, --, /*) pokryte; docs/ i vectors/ pokryte. Sprzątanie tempDir: 0 pozostałości. | spełnione |
| K6 workflow: push i pull_request, warn, contents: read, własna concurrency, limit 5 min, uruchamia test; istniejące workflow bez zmian; actionlint bez błędów | Inspekcja pliku; `actionlint` (1.7.12) exit 0. `git diff --stat 2257fd2 684e46e -- .github`: tylko nowy plik. | spełnione. Nie mierzone: przebieg na GitHub |
| K7 wynik lintu dla ostatnich 20 commitów wip zmieniających kod: trafienia, 5 przykładów, odsetek fałszywych alarmów z próby 20 trafień | Każdy commit bez merge vs pierwszy rodzic (lint --json): 260 bez merge (255 z rodzicem, 5 root). Commity z in-scope liniami: 44; z dowolnym plikiem o rozszerzeniu skryptu: 51. Trafienia w całej historii: 13 (85128744: 3; c9e8d9484: 10). Okno 20 (ad8ba58ce..06f0badc9): 3 trafienia, 5 467 linii in-scope. Ręczny przegląd wszystkich 13 trafień: 8 fałszywych alarmów wg celu, 5 zgodnych z regułą (ustalenie 3). | niespełnione jako sformułowane: próba 20 trafień nie istnieje (13 w historii), okno ma 3 trafienia, nie 5 przykładów |
| K8 tryb error i słownik rdzeni: decyzja, nie wdrażać; opisać kandydatów z liczbami | Tryb warn w workflow i domyślnie. `grep -i 'slownik\|dictionary\|rdzen\|stem' tools/i18n` → 0. Brak listy rdzeni. | spełnione jako niewdrożenie; liczby słownika: DO DECYZJI CZŁOWIEKA |
| Bramki dispatchu: git diff --check, zakres = allowlista, brak zmian gra/ | `git diff --check 2257fd2 684e46e` exit 0; 6 plików w allowliście; `git diff --name-only` z gra/ → 0. | spełnione |
| Reguła przeciw samooszukiwaniu | 13 trafień > 0; ręczny przegląd obu commitów z trafieniami (85128744, c9e8d9484); wyłączeń nie rozszerzono. | spełnione |

Kryteriów nie dało się zmierzyć: przebieg workflow na GitHub (poza zakresem).

## 2. Orzeczenia per zarzut

1. NAPRAW (zakres zarzutu). --default-branch, test PR przemianowany, test push z bazą = pre-merge tip, mutacja M2 → 1 fail: zweryfikowane. Poprawka wprowadza nowy przypadek brzegowy (ustalenie 1), więc potrzebna kolejna runda.
2. NAPRAW. Linia 139 `line.slice(4).replace(/\t$/, '')`; M1 → 2 fail; testy 413-433 zielone.
3. NAPRAW. outOfScopeReason sprawdza wyjątki przed SCOPE_DIRS (linie 100-104); PATH_EXCLUSIONS z asercją dokładnego powodu (144-171).
4. NAPRAW. Dodano docs/guide/a.mjs (test 147), tools/i18n/vectors/v.mjs (151), web: z #, -- i /* (191-202, webSkipped = 3).
5. NAPRAW. tempDir + after(rmSync recursive) (37-49); po przebiegu 0 pozostałości.
6. NAPRAW (komentarz). Komentarz workflow (38-47) zgodny z zachowaniem: warn nie czerwieni joba, błąd git (exit 2) czerwieni. Test 338-350. Uwaga operacyjna: ustalenie 5.
7. NAPRAW. Korekta liczb nieodtworzona (ustalenie 2). K7 trzeba zapisać jako niespełnione.
8. DO DECYZJI CZŁOWIEKA. Zgodnie z odpowiedzią: brak słownika w kodzie, tryb warn. Liczby z K7 pokazują 8/13 fałszywych alarmów wg celu (ustalenie 3).

## 3. Ustalenia

1. [important] tools/i18n/check-new-code-en.mjs:220-236 (blok `let anchor`, merge-base). Push na gałąź domyślną z merge w zakresie: kotwica = origin/main = HEAD, merge-base(HEAD, HEAD) = HEAD, diff pusty. Bezpośrednie commity na main w tym pushu nie są sprawdzane. Repro w scratch repo: main z commitem root; feature z czystym commitem; na main commit z "Obługa gracza" w tools/a.mjs; merge feature do main. `--base <root> --default-branch main` → 0 trafień, exit 0. Bez flagi → 1 trafienie (tools/a.mjs:2). Poprawka: gdy merge-base(anchor, head) == head, użyć baseSha jako kotwicy. Dodać test: push na main z bezpośrednim commitem z polską linią + merge w zakresie, z --default-branch → trafienie. Poprawić komentarz nagłówka (linie 24-30). Wpływ: tryb warn; ścieżka PR jest objęta osobnym runem, ryzyko dotyczy bezpośrednich pushów na gałąź domyślną.

2. [important] Raport operatora, sekcja K7 i zarzut 7. Nie czytałem katalogu raportów; oceniam zarzut i odpowiedź.
   (a) K7 niespełnione jako sformułowane: próba 20 trafień nie istnieje (13 w historii). Okno 20 ostatnich commitów zmieniających kod (ad8ba58ce..06f0badc9) ma 3 trafienia, nie 5 przykładów.
   (b) Liczby korekty nieodtworzone. Zgadza się: 260 commitów bez merge, 5 root. Nie odtworzono: commitów zmieniających kod z rodzicem 44 (zakres lintu) lub 51 (dowolne rozszerzenie skryptu), nie 47; linii in-scope w zakresie 14 993 (lint) lub 15 422 (numstat), nie 14 226; okno 20: 5 467 (lint) lub 5 597 (numstat), nie 4 415; c9e8d9484 to 44. commit zmieniający kod i 255. bez merge, nie 49.
   Poprawka: podać dokładne polecenie i definicję (zakres, rozszerzenia, root), przeliczyć, opisać K7 jako niespełnione z powodem, dodać ręczny przegląd wszystkich 13 trafień (plik:linia, klasa). Skrypty pomiaru: /tmp/claude-0/s/978716030049/scratchpad/fc5k7/measure.mjs i variants.mjs.

3. [decyzja, bez wymogu rundy] 8 z 13 trafień to celowe polskie literały w src-tauri/frontend-v2/src/ui/i18nValues.test.mjs (linie 67, 69, 161, 205, 211, 221, 231, 232; strona PL testu tłumaczeń). Wyjątki K2 obejmują tylko fixtures/vectors, więc ta klasa nie jest wyłączona. Pozostałe 5 zgodnych z regułą: src-tauri/frontend-v2/src/ui/cityPanel/k05b-jednostki.ts:127 i src-tauri/frontend-v2/src/ui/entityCards/unitAdapter.ts:196 (klucz "Bonus szarży"); src-tauri/frontend-v2/src/main.mapView.test.mjs:173-175 (polskie etykiety przycisków). Właściciel decyduje: wyjątek ścieżkowy dla testów i18n, i18n-allow z powodem, czy akceptacja szumu. Próba 13 jest mała.

4. [uwaga, bez działania] tools/i18n/check-new-code-en.mjs:139 (parseUnifiedDiff). Ścieżki cytowane przez git (znaki ", \ i sterujące) nadal są po cichu pomijane w outOfScopeReason. W śledzonych plikach katalogów zakresu nie ma spacji, cudzysłowów ani backslashy (git ls-files: 0). Ryzyko szczątkowe.

5. [uwaga operacyjna] .github/workflows/code-language.yml:43-47. Force-push z nieosiągalnym before: job czerwony (exit 2), zgodnie z K3 i komentarzem. Czy check jest wymagany, decyduje właściciel. Nie uruchomiono na GitHub.

## 4. Pliki

Raport .md nie został zapisany (reguła subagenta: nie zapisuję plików raportu). Ścieżka docelowa z dispatchu: /tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-regula/dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/13-final-control-r1.md. Worktree FC (/tmp/claude-0/s/978716030049/scratchpad/fc-5-KOD-EN-REGULA-20261223-r1) usunięty. Skrypty pomiaru zostały w /tmp/claude-0/s/978716030049/scratchpad/fc5k7/.
