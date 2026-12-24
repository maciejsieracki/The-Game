> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# FINAL CONTROL R5: R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: lint wykrywa polskie znaki w nowo dodanych liniach kodu, działa w CI w trybie warn i nie blokuje istniejącego kodu.
ZMIANY/COMMIT: brak zmian przez FC, brak commitów. Oceniany stan: d54251a04aa97d68a3619212dc2a7c3b838751bd (gałąź claude-wip/d5-kod-en-regula). Diff od bazy 2257fd2940f50cf5e435200d6b585de2d02ab6ac (merge-base z origin/rust-port-wip/civ3-claude-20261220, tip ee57d680c): tools/i18n/check-new-code-en.mjs (A), tools/i18n/check-new-code-en.test.mjs (A), .github/workflows/code-language.yml (A), katalog runs/ tematu. Zakres = allowlista. gra/ bez zmian.
TESTY: node --test tools/i18n/check-new-code-en.test.mjs: 48/48 pass. actionlint .github/workflows/code-language.yml: rc 0. git diff --check 2257fd29..HEAD: rc 0. Mutacje testu (M1-M6, każda cofnięta przez kopię, cmp OK): M1 wyłączenie move-skip -> fail 2; M2 wyłączenie noty ahead -> fail 1; M3 tryb error zawsze exit 0 -> fail 1; M4 brak błędu dla zerowej bazy bez fallbacku -> fail 1; M5 wyłączenie wykluczenia web: -> fail 2; M6 połknięcie braku merge-base -> fail 1. Brak cargo i npm (nie dotyczy). Nie uruchamiano natywnej aplikacji.
BLOKADY: brak technicznych. Niemierzalne przeze mnie: opis kandydatów K8 z liczbami (w katalogu raportów, którego nie czytałem) oraz populacja "1522 commity" z zarzutu 1 (nie odtworzona z b8c8bdfc7: osiągalnych 321, bez merge 256, zakres 51/94 w zależności od wariantu).
RUNDY: 5/5. Werdykt FAIL w rundzie limitu. Według dispatchu dalsza runda oznacza LIMIT-5-EXCEEDED, więc decyzja należy do właściciela.
NASTĘPNY KROK: poprawka tekstu raportu K8 (sekcja 3, bez zmian kodu), potem ponowna ocena FC. Kod i K1-K8 już spełnione; ustalenia 2 i 3 jako notatki do kolejnej rewizji lub zadania następczego.
DEPLOY/PUSH: NIE WYKONANO

## 1. Tabela kryteriów końca (K1-K8 z dispatchu i dopisków rund), pomiar na d54251a04

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 skrypt node bez zależności, porównuje base-HEAD, plik:linia i fragment, nazwy EN | `grep -n "^import" tools/i18n/check-new-code-en.mjs`: tylko node:child_process, node:path, node:url. `node tools/i18n/check-new-code-en.mjs --base 53c4893ec^ --head 53c4893ec`: `rust-port/client/tests/bunt_oblezenie_silnik.rs:233: code-or-literal: ...`, rc 0 | spełnione |
| K2 zakres (rust-port, src-tauri, tools, .github; *.rs/ts/tsx/mjs/js/sh/yml) i wyłączenia jawne w jednym miejscu z powodem | EXCLUSIONS, linie 62-95, każdy wpis z reason; SCOPE_DIRS/EXTENSIONS, linie 56-57; testy "exclusion ..." w pakiecie 48/48. Uwaga: wyłączenie pinned/ dopisane ponad listę K2 (rozsądne, nie blokuje) | spełnione |
| K3 tryby warn (exit 0, ::warning) i error (exit 1); zła baza lub brak obiektu = czytelny błąd, kod != 0, nigdy cichy sukces | warn: rc 0 z adnotacją ::warning. error (53c4893ec --mode error): rc 1. base=deadbeef...: rc 2, "is not a commit in this clone". base zerowy bez fallbacku: rc 2. base ahead of head: rc 0 z notą "is ahead of head". Nowe: commit f31449911 (diff >512 MiB) daje rc 1 z surowym RangeError (ustalenie 2) | spełnione z zastrzeżeniem (ustalenie 2) |
| K4 płytki klon, nowa gałąź, merge, zmiana nazwy i linie tylko przeniesione: zdefiniowane i przetestowane | testy 253-469 w pakiecie 48/48 (zero-base, base ahead, rename bez zmiany, move, merge PR/push/default, shallow, disjoint). Rename zweryfikowany numstatem 04e786472: 135 (-M) vs 381 (bez -M) | spełnione |
| K5 test node --test w mkdtemp; trafienie, każde wyłączenie, oba tryby, przypadki K4; >=3 mutacje czerwienią test | 48/48 pass; 6 mutacji M1-M6 czerwieni test (tabela w TESTY) | spełnione |
| K6 workflow push+pull_request, tryb warn, contents: read, własna grupa concurrency, limit 5 min, uruchamia test K5; istniejące workflow bez zmian; actionlint bez błędów | actionlint rc 0; diff name-status: tylko .github/workflows/code-language.yml (A) w .github; concurrency i timeout-minutes: 5 w pliku. Ryzyko: fetch-depth 0 przy 5 min (ustalenie 3, niezmierzone na runnerze) | spełnione z zastrzeżeniem (ustalenie 3) |
| K7 pomiar na historii: trafienia ostatnich 20 commitów wip zmieniających kod, 5 przykładów, odsetek FP z próby 20 | origin/rust-port-wip/civ3-claude-20261220 (ee57d680c), 20 najnowszych commitów non-merge dotykających rust-port/src-tauri/tools/.github z plikiem w zakresie: 89 trafień. Przykłady: bunt_oblezenie_silnik.rs:233 (literał "Włócznik"), cargo-locked-check.mjs:42 (komentarz), .github/workflows/cargo-locked.yml:4 (komentarz), main.cameraFocus.test.mjs:240 (literał "Zapisz grę"), gpu_web_compare.rs:379 (komentarz "Brąz"). Przegląd pierwszych 20 trafień po fragmentach: 0 oczywistych FP, 3 graniczne (literały testowe z polską nazwą jednostki) | spełnione (FP oceniony po fragmentach) |
| K8 tryb error i słownik polskich rdzeni NIE wdrożone; kandydaci opisani z liczbami z K7 | domyślny tryb warn (parseArgs; workflow --mode warn); brak słownika (grep "słown|dictionary" bez trafień). Opis kandydatów w raporcie: niemierzalny przeze mnie | wdrożenie: spełnione; opis: niemierzalne |
| Bramki: test K5, actionlint, git diff --check, zakres = allowlista | patrz TESTY i ZMIANY | spełnione |

Niemierzalne osobno: (a) opis kandydatów K8 (katalog raportów nie był czytany); (b) populacja "1522 commity" z zarzutu 1 (nie odtworzona).

## 2. Zarzuty

Zarzut 1 (K8, raport 26-operator-r5.md sekcja 3): NAPRAW (wymagane).
- Część trafień: zweryfikowana. Zrzut generatora (scratchpad/k8-cmp/gen-all.jsonl, wiersze PL): 23 350 w 729 commitach. Trafienia lintu (scratchpad/k8-cmp/lint-hits.tsv): 23 348 w 728 commitach. Jedyny klucz (commit, plik) różniący się: 04e786472, rust-port/engine/tests/bridge_contract.rs, generator 2, lint 0. Linie 178 ("Epoka Brązu") i 181 ("Mały") istnieją bez zmian w starym pliku tests/bridge_contract.rs, więc nie są nowe. Przyczyna potwierdzona.
- Część linii: niepełna. 381 - 135 = 246 dla 04e786472 zgadza się z numstatem. Ale 52d419e57 (rename rust-port/engine/tests/{p6_wire_war_march.rs => p6_wire_war_march_core.rs}, 0 trafień, cztery wiersze w zrzucie generatora) ma 1153 dodanych linii bez -M i 674 z -M (lint inScopeAddedLines), różnica 479. Pełna populacja --all --no-merges -- rust-port src-tauri tools .github (1748 commitów, sprawdzona przeze mnie): różnica linii 928 403 - 927 678 = 725 = 246 + 479. Tylko te dwa commity mają różnicę liczby linii.
- Poprawka: dopisać 52d419e57 i sumę 725, albo oznaczyć liczby linii jako "nieuzgodnione z lintem", nie "zweryfikowane". Podać definicję populacji zamiast "1522 commity".

Zarzut 2 (nota base ahead of head, nit): NAPRAW (wykonano w d54251a04).
- Nota: check-new-code-en.mjs:319-326 (warunek mergeBase === headSha && anchor !== headSha). Opis zachowania: linie 24-27. Test: test.mjs:273-286 (exit 0, 0 trafień, notes[0] zawiera "is ahead of head"; base równy head bez noty). Ręczny CLI: nota i "0 hit(s); 0 in-scope added line(s)", rc 0. Rozstrzygnięcie exit 0 + nota jest zgodne z K3 (rewind push nie dodaje linii, wynik nie jest cichy). Akceptuję.

## 3. Nowe ustalenia (nie blokują, poza zarzutami)

Ustalenie 2 (nie blokuje): tools/i18n/check-new-code-en.mjs:217-230 (git()) i :477-479 (runCli rethrow). Stdout git powyżej limitu stringa V8 daje RangeError, który nie jest LintError, więc skrypt kończy się rc 1 i stack trace, a nie udokumentowanym rc 2. Odtworzone na f31449911 (15 524 pliki, 11 581 759 usuniętych linii). Poprawka: złapać RangeError w git() i zamienić na LintError albo sprawdzić rozmiar --numstat przed pełnym diffem.

Ustalenie 3 (ryzyko, nie blokuje): .github/workflows/code-language.yml:34 (timeout-minutes: 5) i :36-39 (fetch-depth: 0). Klon ma .git około 2.3 GB (pack 2.18 GiB). Pełny checkout może nie zmieścić się w 5 minutach. Nie zmierzone na runnerze. Do rozstrzygnięcia: dłuższy limit albo węższe pobieranie historii, zachowujące bazę merge-base.

## 4. Werdykt

FAIL, wąski: wada dotyczy tylko tekstu raportu K8 (fałszywa teza "zweryfikowane" dla różnicy linii). Kod, testy, workflow i zakres spełniają K1-K8 na d54251a04. Po poprawce tekstu (ustalenie 1) werdykt byłby PASS-WITH-NOTES z notami 2 i 3.

Metoda i ograniczenia: katalogu raportów nie czytałem. Odczytałem pliki danych ze scratchpad/k8-cmp (gen-all.jsonl, lint-hits.tsv) jako dowód zgodności liczb, nie jako treść raportu. Worktree FC (fc-5-KOD-EN-REGULA-20261223-r5) usunięto. Zaświadczam, że nie zmieniłem kodu w wt-kod-en-regula i niczego nie commitowałem ani nie pushowałem.
