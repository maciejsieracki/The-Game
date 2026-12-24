# 23 — Evaluator, runda 4/5 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu (dispatch 00, K1–K8).
ZMIANY/COMMIT: ocena 8dac591e794eafbec500eb3fc56c9099f8a05671 (gałąź claude-wip/d5-kod-en-regula), baza 2257fd2940f50cf5e435200d6b585de2d02ab6ac. Diff względem bazy: 17 plików, 2 097 linii dodanych, 0 usuniętych, 0 poza allowlistą (tools/i18n/**: 2 pliki; .github/workflows/code-language.yml: 1 plik; katalog runs/ tematu: 14 plików). gra/: 0 zmian. `git diff --check` bazy..HEAD: OK. Zmiana tej rundy względem af1bd4fb1: wyłącznie tekst `reason` w tools/i18n/check-new-code-en.mjs:72 (oraz raport 22). Nie poprawiano kodu, nie commitowano. Worktree oceny (8dac591e7, świeży) usunięty po ocenie.
TESTY: patrz tabela niżej; wszystkie pomiary wykonane przeze mnie w świeżym worktree albo na wskazanych tipach.
BLOKADY: brak blokad technicznych. Decyzje właściciela (nie są wadami oceny): pozycja 5 z FC R3 (zakres `*_vectors/`), zarzut 5 z R3 (literały testów z polskim tekstem), K8 (wdrożenie słownika, zestaw rdzeni, tryb error).
RUNDY: 4/5
NASTĘPNY KROK: obrona R4 — poprawki ustaleń 1–4 poniżej (wyłącznie dokumentacja i dowody w runs/, bez zmian kodu); potem Evaluator/Final Control zgodnie z obiegiem.
DEPLOY/PUSH: NIE WYKONANO

## Kryteria końca (K1–K8) — pomiar Evaluatora

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 skrypt node bez zależności, base..head, plik:linia i fragment, nazwy po angielsku | `import` w check-new-code-en.mjs: wyłącznie node:child_process, node:path, node:url. Wyjście `::warning`/`::error` z plik:linia, fragmentem i komunikatem po angielsku. Argumenty --base/--head oraz LANG_LINT_BASE/HEAD. | spełnione |
| K2 zakres i wyłączenia w jednym miejscu z powodem | SCOPE_DIRS (rust-port/, src-tauri/, tools/, .github/), SCOPE_EXTENSIONS (.rs .ts .tsx .mjs .js .sh .yml), EXCLUSIONS.paths/lines/allowMarker z polem reason. Dane (.json) wyłączone przez listę rozszerzeń. Zakres wyłączeń zgodny z K2 (patrz ustalenie 4 i pozycja decyzji 5). | spełnione |
| K3 tryby warn (kod 0) i error (kod 1); zła baza → kod ≠ 0 | Świeży worktree, self-lint diffu tematu `--base 2257fd29 --mode error`: 0 trafień, 1 093 linie w 3 plikach, rc 0. `--base deadbeef…` → rc 2 („not a commit in this clone”). `--base 0000…` bez fallbacku → rc 2. `--mode loud` → rc 2. | spełnione |
| K4 płytki klon, nowa gałąź, merge, rename, linie przeniesione | `node --test`: 47 pass, 0 fail (sprawdzone w worktree 8dac591e7). Testy K4 pokrywają: zero base z/bez fallbacku, rename bez zmian i ze zmianą, przeniesienie między plikami, linia z wykluczonego pliku nie jest przeniesieniem, merge PR/push/default-branch, płytki klon (brak bazy, rozłączona historia). Starego skryptu z 1394aa6be nie naprawiano — patrz ustalenie 1 (poprawny opis dowodu). | spełnione |
| K5 test node --test w mkdtemp; trafienie, każde wyłączenie, oba tryby, K4; ≥3 mutacje czerwienią test | Mutacje własne na kopii skryptu, przywracane z kopii (nie git checkout): M1 zawężony wzorzec fixtures-and-vectors → 4 czerwone; M2 tryb error zawsze exit 0 → 1 czerwony; M3 brak unquoteGitPath → 2 czerwone; M4 i18n-allow bez powodu przyjęty → 1 czerwony; M5 brak sprawdzenia zero-base/fallback → 1 czerwony; M6 wyłączone wykrywanie przeniesień → 2 czerwone; M7 wyłączone wyjątki web: → 2 czerwone. Po przywróceniu `diff` z kopią: identyczne. | spełnione (7 mutacji) |
| K6 .github/workflows/code-language.yml: push + pull_request, warn, contents: read, własna concurrency, limit 5 min, uruchamia test K5; istniejących workflow nie zmieniać; actionlint bez błędów | `actionlint` 1.7.12: code-language.yml rc 0, wszystkie .github/workflows/*.yml rc 0. Plik: on push+pull_request z paths; `permissions: contents: read`; concurrency: PR grupowany po ref z cancel, push po run_id bez anulowania; `timeout-minutes: 5`; krok `node --test`; `--mode warn`, `--fallback-base`, `--default-branch`. Diff .github względem bazy: wyłącznie nowy plik. | spełnione |
| K7 pomiar lintu na 20 ostatnich kod-commitach wip; liczba trafień; 5 przykładów; odsetek FA po przeglądzie próby 20 | Tip a9dc88746 (wskazany przez FC): okno 20 commitów, 159 trafień, 7 commitów, 3 907 linii w zakresie — odtworzone (FC podawał 166; nie odtworzono). Okno a9dc88746 i be1bb4e2b: wiersze trafień (sha, plik, linia) identyczne (159 = 159, 7 commitów). Przegląd próby 20 (pozycje floor((k+0.5)·159/20), k7-okno20-proba.mjs) wykonany przeze mnie: 19 P, 1 D (unit_era_variant.rs:193, nazwa „Żelazo” w komentarzu cytującym web bez znacznika web:), 0 F → FA 0 % (5 % wliczając D). Zgodne z raportem 22. Pięć przykładów: patrz raport obrony R3 (20-obrona-r3.md, nie weryfikowano osobno). Dla innych tipów: patrz ustalenie 3. | spełnione dla tipu a9dc88746 (= be1bb4e2b); patrz ustalenia 2–3 |
| K8 włączenie error i słownik: opisać jako kandydatów z liczbami z K7, NIE wdrażać | Brak słownika i trybu error w tools/i18n/ i w workflow (skrypt bez słownika, workflow `--mode warn`). Opis kandydatów w 18-operator-r3.md (sekcja K8) i w 22-operator-r4.md. Liczby z pełnej historii pina nie są odtwarzalne w tym środowisku — patrz ustalenia 1 i 4. | nie wdrożono (spełnione); opis — ustalenia 1 i 4 |

## Bramki

| Bramka | Pomiar | Wynik |
|---|---|---|
| Test K5 | `node --test tools/i18n/check-new-code-en.test.mjs`: 47 pass, 0 fail | spełnione |
| actionlint | 1.7.12, code-language.yml i wszystkie workflow: rc 0 | spełnione |
| git diff --check | bazy..8dac591e7: rc 0 | spełnione |
| Zakres = allowlista | 17 plików: 2 w tools/i18n/, 1 workflow, 14 w runs/ tematu; poza allowlistą: 0 | spełnione |
| Polskie znaki w nowych plikach kodu | skan węzłem: check-new-code-en.mjs, check-new-code-en.test.mjs, code-language.yml — 0 trafień | spełnione |
| Odtworzenie starego skryptu (ustalenie 2 FC R3) | `git show 1394aa6be:tools/i18n/check-new-code-en.mjs` obok aktualnego testu: `SyntaxError … does not provide an export named 'unquoteGitPath'`, `not ok 1 - check-new-code-en.test.mjs`, pass 0, fail 1 — zgodnie z raportem 22 | spełnione |
| gra/ nietknięte | 0 zmian w diffie | spełnione |
| Cargo, npm | nie dotyczy (allowlista bez kodu Rust/TS); nie uruchamiano natywnej aplikacji | nie dotyczy |
| Brak push/merge/PR/deploy | nie wykonywano | spełnione |

## Ustalenia

1. 22-operator-r4.md, sekcja „BLOKADY” (punkt „Próba 20 dla K8”) oraz 18-operator-r3.md:48 — sprzeczność. Raport 18 twierdzi: „Próba 20 (ponownie wylosowana po poprawce)”, 420 wierszy sklasyfikowano od nowa, bo N zmieniło się po poprawce. Raport 22 twierdzi: próba „nie była w tej rundzie ponownie losowana”, a pozycje zależą od liczby trafień sprzed poprawki. Oba zdania nie mogą być prawdziwe. Ponadto k8-proba20.mjs czyta scan-hits.jsonl spoza repo i nie ma parametru N, więc nie da się z repo ustalić, którego N użyto. Oczekiwana poprawka: ustalić faktyczne N (liczba trafień użyta do losowania), skorygować błędne zdanie w 18 albo 22, dopisać do runs/ albo do opisu wejście próby (lub jego odtworzenie), i wprost zapisać, czy tabela P/F per rdzeń (np. regul 16/20, modul 7/20) jest po poprawce. To jest podstawa decyzji o słowniku K8.

2. 22-operator-r4.md, sekcja „K7”, punkt 4 (zdanie „Zestawu commitów a9dc88746 z tym oknem nie porównywano”). Porównanie wykonano w tej ocenie: okna a9dc88746 i be1bb4e2b mają te same 20 commitów i identyczne 159 wierszy trafień (sha, plik, linia), 7 commitów z trafieniem, 3 907 linii w zakresie. Oczekiwana poprawka: zastąpić zdanie tym porównaniem (lista 159 wierszy lub skrót z sumą kontrolną), wskazać, że przegląd próby 20 dotyczy okna a9dc88746, i usunąć sformułowanie, że przegląd nie dotyczy tego tipu. Wynik K7 nie zmienia się.

3. 22-operator-r4.md, sekcja „K7”, tip 4a0c6d4dc (114 trafień, 8 commitów) oraz aktualny tip zdalny e2e8b0fe (136 trafień, 9 commitów, 3 212 linii; zmierzony przeze mnie, raport go nie wymienia). Raport 22 pisze, że FA dla 4a0c6d4dc jest „nieznany”. Ewaluator przejrzał próbę 20 z okna 4a0c6d4dc (k7-okno20-proba.mjs, wynik w scratchpadzie: eval4-proba-4a0c.jsonl): 20 z 20 pozycji to polski tekst w komentarzu albo literale (m.in. .github/workflows/actionlint.yml:4, src-tauri/frontend-v2/tools/i18n-parity.test.mjs:145), FA 0 %. Oczekiwana poprawka: dopisać ten przegląd do 22 albo jednoznacznie oznaczyć 114 jako niezrecenzowane; dopisać pomiar dla e2e8b0fe albo zaznaczyć, że tip przesunął się po pomiarze. Nie zmienia to werdyktu K7, bo kryterium jest spełnione dla tipu a9dc88746.

4. 22-operator-r4.md, sekcja „K8”, punkt 3 (liczby 23 440 / 23 354 / 23 436 / 23 350, 730 linii, 1 522 commity). Liczb nie da się odtworzyć z zasobów w repo ani w tym środowisku: skrypt wymaga pełnohistorycznego klonu „k7-full” (nieobecny w scratchpadzie); lokalny klon /home/user/The-Game jest płytki (pin b8c8bdfc7 ma tam 256 commitów nie-merge, zgodnie z raportem), a wejścia scan-hits.jsonl i k7-r3-rows.jsonl leżą poza repo. K8 wymaga opisu kandydatów „z liczbami z K7”; liczby pełnej historii są innym pomiarem, więc powinny być opisane jako takie. Oczekiwana poprawka: w 22 wprost napisać, że te liczby nie są odtwarzalne w środowisku oceny; podać polecenie i wymagany klon (np. git fetch --unshallow dla pina) albo oprzeć kandydatów na liczbach z K7 (odtwarzalnych); nie przedstawiać 23 436 / 23 350 jako zweryfikowanych.

## Pozycje do decyzji właściciela (nie są wadami tej oceny)

- Pozycja 5 z FC R3 (`*_vectors/`): wzorzec `(^|\/)[\w-]*(fixtures|vectors)\/` wyłącza też generatory i helpery .ts/.rs w tych katalogach (86 linii z polskim tekstem w 20 plikach na pinie). W repo wszystkie dopasowane pliki w zakresie leżą w katalogach testowych (tests/fixtures, *_vectors); decyzja, czy kod pomocniczy ma być w zakresie, należy do właściciela.
- Zarzut 5 z R3 (literały testów z polskim tekstem, klucze danych zgodne z webem) — decyzja właściciela.
- K8: wdrożenie słownika, zestaw rdzeni (regul, modul wymagają wyjątków), tryb error — decyzja właściciela; w tej rundzie nic nie wdrożono.
- Tip wip przesuwa się w trakcie tematu (FETCH_HEAD w chwili oceny: e2e8b0fe). Liczby K7 dotyczą konkretnych tipów i tak powinny być podawane.

## Notatki

- Wynik FC R3 dla a9dc88746 (166 trafień) nie został odtworzony w tej ocenie (159). Źródła różnicy nie ustalono; raport 22 już to zaznacza. Nie blokuje.
- Trailer commita (Co-Authored-By: Claude Haiku 5.5, Claude-Session) różni się od dispatchu; zgodnie z wytycznymi sesji. Nie jest wadą tematu.
- Pliki pomocnicze oceny w scratchpadzie: eval4-proba-a9dc.jsonl, eval4-proba-4a0c.jsonl, eval4-w-a9dc88746.jsonl, eval4-w-be1bb4e2b.jsonl (w katalogu /tmp/claude-0/s/978716030049/scratchpad/), eval4-oldscript/ usunięty.
