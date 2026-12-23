# 21 — Final Control, runda 3/5 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu (dispatch 00, K1–K8).
ZMIANY/COMMIT: ocena stanu af1bd4fb1526fe823537a7aa639540ff8b2ee121 (gałąź claude-wip/d5-kod-en-regula), merge-base z bazą 2257fd2940f50cf5e435200d6b585de2d02ab6ac = baza. Zakres diff: 16 plików, 0 poza allowlistą (tools/i18n/**, .github/workflows/code-language.yml, runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/). gra/: 0 zmian. Nie poprawiano kodu, nie commitowano.
TESTY: patrz tabela K1–K8 i bramki poniżej.
BLOKADY: brak blokad technicznych. Pozycje niezmierzone opisano osobno (sekcja „Niezmierzone”).
RUNDY: 3/5. Odpowiedzi obrony: 1 PRZYJMUJĘ, 2 PRZYJMUJĘ, 3 PRZYJMUJĘ, 4 PRZYJMUJĘ.
NASTĘPNY KROK: runda obrony 4 (poprawki z sekcji „Ustalenia”, pozycje 1–4); potem Evaluator i Final Control zgodnie z obiegiem; decyzja człowieka w sprawie pozycji 5.
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1–K8, dispatch 00)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 skrypt node bez zależności, porównuje base/head, plik:linia i fragment, nazwy po angielsku | `grep '^import'` tools/i18n/check-new-code-en.mjs: tylko node:child_process, node:path, node:url. Argumenty --base/--head (lub LANG_LINT_BASE/HEAD). Wyjście `::warning`/`::error` z plik:linia i fragmentem; komunikaty po angielsku. | spełnione |
| K2 zakres i wyłączenia w jednym miejscu z powodem | SCOPE_DIRS = rust-port/, src-tauri/, tools/, .github/; SCOPE_EXTENSIONS = .rs .ts .tsx .mjs .js .sh .yml; EXCLUSIONS (paths/lines/allowMarker) z polem reason; test „exclusion table” zielony. Wzorzec fixtures-and-vectors: patrz ustalenie 1. | spełnione (z ustaleniem 1) |
| K3 tryby warn (kod 0, ::warning) i error (kod 1); zła baza → kod ≠ 0 | `--mode warn` na trafieniach: exit 0, `::warning`. `--mode error` na trafieniach: exit 1 (test „hit: error mode”). Złe bazy: `--base deadbeef…`, `--base nosuchrev`, `--head nosuchhead`, `--base 0000…` bez fallbacku → exit 2 z czytelnym komunikatem. | spełnione |
| K4 płytki klon, nowa gałąź, merge, rename, linie przeniesione | `node --test tools/i18n/check-new-code-en.test.mjs`: 47 pass, 0 fail. Testy K4 (zero base z/bez fallbacku, rename bez zmian i ze zmianą, przeniesienie między plikami, linia z wykluczonego pliku nie jest przeniesieniem, merge PR/push/default-branch, płytki klon, rozłączona historia) zielone. | spełnione |
| K5 test node --test w mkdtemp; trafienie, każde wyłączenie, oba tryby, przypadki K4; ≥3 mutacje czerwienią test | `node --test` 47/47. Fixture'y w mkdtemp (makeRepo/tempDir). Mutacje w kopiach poza repo: (m1) wyłączenie wzorca fixtures-and-vectors → 5 czerwonych; (m2) brak unquoteGitPath → 1 czerwony (not ok 20); (m3) tryb error zawsze exit 0 → 1 czerwony; (m4) i18n-allow bez powodu przyjęty → 1 czerwony. | spełnione (4 mutacje) |
| K6 .github/workflows/code-language.yml: push + pull_request, warn, contents: read, własna concurrency, limit 5 min, test K5; istniejących workflow nie zmieniać; actionlint bez błędów | `actionlint .github/workflows/code-language.yml` (1.7.12): exit 0. Plik zawiera on push+pull_request, `permissions: contents: read`, concurrency z osobną grupą, `timeout-minutes: 5`, krok `node --test`, `--mode warn`. `git diff 2257fd2..HEAD -- .github`: tylko nowy plik. | spełnione |
| K7 pomiar: liczba trafień dla ostatnich 20 commitów wip zmieniających kod; 5 przykładów; odsetek FA po przeglądzie próby 20 | Okno = 20 ostatnich non-merge commitów dotykających zakresu, każdy linted vs pierwszy rodzic. (a) tip be1bb4e2b i e6bc726a2: 20 commitów, **159 trafień**, 7 commitów z trafieniem (odtworzone wartości obrony). (b) aktualny tip a9dc88746: 20 commitów, **166 trafień**, 7 commitów z trafieniem. Przegląd systematycznej próby 20 z 159 trafień (indeksy floor((k+0.5)·159/20) na be1bb4e2b), ręcznie: **19 P, 1 D, 0 F → FA 0 %** (5 % wliczając D). 5 przykładów: (1) src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:122 (1ca4e65c0) literał `'panel ogólny'`; (2) src-tauri/frontend-v2/tools/dom-harness/i18n-panels.mjs:331 (3d8e7cf01) literał w template; (3) src-tauri/src/render_payload_fog_tests.rs:20 (cb809e899) komentarz `"Łatwy"`; (4) src-tauri/frontend-v2/tools/dom-harness/i18n-panels-catalog.ts:7 (3d8e7cf01) komentarz; (5) rust-port/renderer/tests/unit_era_variant.rs:193 (05f679414) — przypadek D (nazwy epok z weba, bez znacznika `web:`). | spełnione (tip do podania, ustalenie 4) |
| K8 włączenie error i słownik rdzeni: opisać jako kandydatów z liczbami z K7, NIE wdrażać | (a) NIE wdrożono: brak słownika w tools/i18n i .github (grep: 0 trafień); tryb domyślny warn; workflow `--mode warn`. (b) opis kandydatów w raporcie operatora — NIE ZMIERZONO (katalog raportów poza zakresem czytania tej oceny, patrz „Niezmierzone”). | (a) spełnione; (b) niezmierzone |

## Bramki i granice

| Bramka | Pomiar | Wynik |
|---|---|---|
| Test K5 | `node --test tools/i18n/check-new-code-en.test.mjs`: 47 pass / 0 fail | spełnione |
| actionlint | exit 0 | spełnione |
| git diff --check | `git diff --check 2257fd2..HEAD`: exit 0 | spełnione |
| Zakres = allowlista | 16 plików, poza allowlistą: 0 | spełnione |
| Samo-lint diffu tematu | `check-new-code-en.mjs --base 2257fd2… --head HEAD --mode error`: 0 trafień, 1093 linii w 3 plikach, exit 0 | spełnione |
| gra/ nietknięte | 0 zmian w diffie | spełnione |
| Cargo, npm | nie dotyczy (allowlista bez kodu Rust/TS) | nie dotyczy |
| Brak push/merge/PR/deploy | nie wykonywano; nie uruchamiano natywnej aplikacji Tauri | spełnione |

## Ocena zarzutów

1. NAPRAW (wzorzec i testy) — potwierdzone. Stary wzorzec `vectors/` nie wyłączał `*_vectors/`. Nowy wzorzec `/(^|\/)[\w-]*(fixtures|vectors)\//` daje na pinie b8c8bdfc7 i na tipie różnicę dokładnie 86 linii z polskimi znakami w 20 plikach, wszystkie w katalogach `*_vectors/` (przeliczone na poziomie drzewa). Dodane wpisy PATH_EXCLUSIONS są zielone. Uwaga: uzasadnienie wyjątku („recorded fixtures and test vectors are data, not code”) jest nieprawdziwe dla tych 86 linii, patrz ustalenie 1 i pozycja 5 (decyzja człowieka).
2. NAPRAW — kod potwierdzony. unquoteGitPath obsługuje \", \\, \t, ósemkowe \303\263 i przypadek end-to-end (tools/a"b.mjs, tools/back\slash.mjs, tools/tab<TAB>x.mjs: scannedFiles 3, hits 3, exit 0). Mutacja usuwająca unquoteGitPath czerwieni test 20. Teza obrony o wyniku starego skryptu jest błędna w szczegółach, patrz ustalenie 2.
3. NAPRAW (zaakceptowana, treść poprawki niezweryfikowana) — zarzut dotyczy etykiety w raporcie operatora, a katalog raportów jest poza zakresem czytania tej oceny. Obrona deklaruje poprawkę w 18-operator-r3.md. Do sprawdzenia przy integracji, patrz „Niezmierzone”.
4. NAPRAW — potwierdzone. Okno 20 na be1bb4e2b i e6bc726a2 odtworzone (159/7), przegląd próby 20 zgodny z obroną (19 P, 1 D, 0 F). Brak przeglądu tip powodował brak FA dla bieżącego tipu; teraz przegląd wykonano niezależnie (próba na be1bb4e2b). Uwaga: tip trzeba podać w raporcie, patrz ustalenie 4.

## Ustalenia (do naprawy w rundzie obrony 4)

1. tools/i18n/check-new-code-en.mjs:72 (wpis `fixtures-and-vectors`, reason). Uzasadnienie „recorded fixtures and test vectors are data, not code” jest nieprawdziwe. Wyłączone 86 linii siedzi w 20 plikach kodu: 37 linii w generatorach `gen*.mjs` (np. rust-port/engine/tests/p4_1c_fog_vectors/gen.mjs), 46 w helperach .ts (rust-port/engine/tests/p6_repin_unit_replace_vectors/ur-plan-shim.ts: 18; p6_repin_ai_zakup_vectors/ai-purchase-web.ts: 14; p6_repin_unit_replace_vectors/ai-purchase-web.ts: 14) i 3 w helperach .rs (common.rs w p6_7b, p6_m10, p6_m12). Oczekiwana poprawka: przeformułować reason tak, by nie twierdził, że to dane, np. „test vector and fixture directories, including their helper and generator scripts, excluded per K2”. Wzorzec bez zmian. Test „exclusion table” nadal zielony.
2. Odpowiedź na zarzut 2: teza „stary skrypt na nowych testach → not ok 13 i not ok 14 / not ok 20” jest błędna w szczegółach. Stary skrypt (1394aa6be, = HEAD przed R3) nie eksportuje unquoteGitPath, więc cały plik testowy nie ładuje się: „not ok 1 - check-new-code-en.test.mjs”, pass 0, fail 1. Poprawić opis dowodu. Wniosek „stary skrypt czerwieni testy” pozostaje prawdziwy.
3. Odpowiedź na zarzut 1: bezwzględne liczby 23 440 / 23 354 / 730 commitów nie są odtwarzalne z definicją pomiaru, której mogłem użyć. Przeliczone: (a) per-commit po 321 commitach pina (lintRange vs pierwszy rodzic): 187 trafień dla starego i nowego skryptu; (b) root → pin: 107 trafień dla obu; (c) drzewo pina, pliki w zakresie: 19 916 linii PL (stary zakres) i 19 830 (nowy), różnica 86. Różnica 86 jest potwierdzona. Obrona powinna podać polecenie, którym uzyskano 23 440 / 23 354 / 730, albo je usunąć z raportu. Pomiar per-commit po wszystkich refach nie zakończył się w czasie tej oceny i został przerwany.
4. Odpowiedź na zarzut 4 / K7: wyniki 159 / 7 dotyczą tipów be1bb4e2b i e6bc726a2. Aktualny tip wip (a9dc88746) daje 166 trafień i 7 commitów z trafieniem. Raport K7 musi podać tip, dla którego podano liczby. Przegląd próby na aktualnym tipie nie był wymagany, ale wynik próby (zob. K7) nie zmienia oceny FA.

## Pozycja do decyzji człowieka

5. DO DECYZJI CZŁOWIEKA: czy kod pomocniczy i generatory w katalogach `*_vectors/` mają pozostać wyłączone. K2 wprost wymienia „wektory i fixtures”, więc obecny wzorzec jest zgodny z dispatchem. Jeśli właściciel chce, by kod (nie dane) był w zakresie, trzeba zawęzić wzorzec do plików danych. To zmiana zakresu, nie poprawka wady. Do rozstrzygnięcia przed przełączeniem trybu error (K8).

## Niezmierzone (osobno, z powodem)

- K8(b): opis kandydatów słownika z liczbami z K7 jest w raporcie operatora 18-operator-r3.md. Katalog raportów jest poza zakresem czytania tej oceny (polecenie zadania), więc nie zmierzono.
- Zarzut 3: treść poprawki etykiety w 18-operator-r3.md — jak wyżej.
- Dopiski rund do dispatchu: w tej ocenie użyto kryteriów K1–K8, bramek, allowlisty, granic i reguły przeciw samooszukiwaniu z 00-dispatch.md (git show z claude-wip/d5-kod-en-regula). Dopisków rund nie czytano (katalog raportów poza zakresem). Jeśli zawierają dodatkowe kryteria, nie zostały sprawdzone.

## Werdykt

PASS-WITH-NOTES. Kod i testy spełniają K1–K6 i K7 (pomiar odtworzony, FA 0 % na próbie 20). K8 w części wdrożeniowej spełnione. Ustalenia 1–4 wymagają poprawek opisu i uzasadnienia w rundzie obrony 4 (defenseNeeded). Pozycja 5 wymaga decyzji właściciela i nie blokuje obrony.

Ścieżki: worktree FC (usunięty po ocenie): /tmp/claude-0/s/978716030049/scratchpad/fc-5-KOD-EN-REGULA-20261223-r3. Mutanty i skrypty pomocnicze: /tmp/claude-0/s/978716030049/scratchpad/fc-mut1 … fc-mut4, fc-k7.mjs, fc-tree.mjs.
