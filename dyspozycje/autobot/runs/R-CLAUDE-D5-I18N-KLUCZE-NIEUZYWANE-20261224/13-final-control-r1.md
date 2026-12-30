# 13-final-control-r1 — R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224
GOAL: krótkie narzędzie podaje wiarygodną listę kluczy locales/ bez użycia, z podziałem na pewne i niepewne; niczego nie usuwa.
ZMIANY/COMMIT: 35788571a9e2aad75ea42fdc3dcdb346ba426c41 (gałąź claude-wip/d5-klucze-nieuzywane), baza d86cc2de092a1414e03ceed181b736e68ca9fa9f. Diff bazy: 11 plików, wszystkie w allowlist: tools/i18n-unused-keys.mjs (nowy, 284 linie), tools/i18n-unused-keys.test.mjs (nowy, 148 linii), tools/i18n-keys.mjs (2 x export + komentarz, bez zmiany zachowania), 8 plików w runs/. Poza allowlistą: brak (pusty diff dla gra/, gra-robocza/, locales/, src/, rust-port/, src-tauri/src, tools/ (mapa bramek), .github/).
TESTY: patrz sekcja 2 (K1) i sekcja 2b (bramki). Wszystkie bramki zielone; jedyna uwaga to komenda check-new-code-en bez --base (kod 2), wynik z --base zielony.
BLOKADY: brak blokad technicznych. Ustalenia do naprawy w rundzie 2 (sekcja 5) oraz dwie decyzje człowieka (U1, próbka U4 przy e=1).
RUNDY: 1/5
NASTĘPNY KROK: Operator r2 (ten sam ID, ta sama gałąź): dopisać 12-obrona-r1.md (albo jawnie odnotować brak), wyjaśnić brak 11 w commicie, poprawić błędne sprostowanie o plikach gra-robocza, podać bramkę check-new-code-en z --base, opisać brak kategorii paneli w U6. Równolegle decyzja człowieka: U1 (walker prefiksów) i sposób spełnienia próbki U4. Dopiero potem Final Control r2 i integracja.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zakres i metoda

- Świeży worktree na 35788571a (pełny checkout, nie sparse): /tmp/claude-0/s/978716030049/scratchpad/fc-UCZE-NIEUZYWANE-20261224-r1, usunięty na końcu.
- npm ci w src-tauri/frontend-v2 (53 pakiety). Cargo nie uruchamiano: w dispatchu nie ma bramki cargo, a w diffie nie ma zmian w Rust.
- Narzędzie uruchomione ponownie w worktree (`node tools/i18n-unused-keys.mjs --out <dir>`, kod wyjścia 0, stderr pusty). Pliki keys.tsv, prefixes.tsv i unexplained-calls.tsv z commita są bajt w bajt równe wynikowi ponownego przebiegu (cmp).
- Katalogu raportów nie czytałem zgodnie z zakresem zadania. Treści 10-operator-r1.md, summary.txt, sample-u4.tsv i gates-obrona-r1.txt oceniam tylko przez obecność w commicie (git ls-tree). Tezy zarzutów o ich treści (np. 54/38/27/21/6/4 kategorii wywołań, 30/30 linii kodu) nie są zweryfikowane przez Final Control.
- W 00-dispatch.md (40 linii w commicie) nie ma dopisków rund. Kryteria końca wzięte z U1–U7, reguły przeciw samooszukiwaniu, allowlisty, bramek i kontraktu raportów.

## 2. K1 — tabela kryteriów (pomiar na 35788571a)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| U1: narzędzie korzysta z istniejącego zbierania kluczy (i18n-keys.mjs), bez nowego parsera; rząd 150 linii z testem | `wc -l` tools/i18n-unused-keys.mjs 284 + tools/i18n-unused-keys.test.mjs 148 = 432 linii. Import z i18n-keys.mjs: linia 31, tylko staticText i translatorNames. Nowy walker frontPrefixes (linie 72-102) nie istnieje w i18n-keys.mjs. | NIESPEŁNIONE w części "bez nowego parsera" i "rząd 150" (patrz zarzut 1) |
| U2: klasy a-e; (b) Rust; (c) prefiks i plik | node tools/i18n-unused-keys.mjs: a=4649 b=0 c=406 d=3 e=1 (suma 5059 = klucze pl+en). prefixes.tsv ma kolumny prefix, where (plik:linia), origin. | SPEŁNIONE |
| U3: klasa c ze źródeł, nie z ręcznej listy; ręczna lista do ok. 15 wpisów | Brak ręcznie wpisanych kluczy lub prefiksów w narzędziu (frontPrefixes, rustPrefixes wyprowadzają z AST i z format!). prefixes.tsv: 216 wpisów, z czego 160 bez klucza. Limit 15 dotyczy listy ręcznej, której tu nie ma. | SPEŁNIONE (z interpretacją limitu, patrz zarzut 3) |
| U4a: dla klas e pełna nazwa poza locales/ i dyspozycje/ daje zero trafień | e=1, klucz ttvw-zelazo. `git grep -nF ttvw-zelazo -- . ':!locales' ':!dyspozycje'` na indeksie: brak trafień (exit 1). `grep -rF` po dysku bez .git, node_modules, locales, dyspozycje: brak trafień. | SPEŁNIONE (1/1) |
| U4b: próbka 30 kluczy klasy e sprawdzona ręcznie z podaniem pochodzenia | Literalnie niemierzalne: klasa e ma 1 klucz. Patrz sekcja 3. | NIEMIERZALNE (sekcja 3) |
| U5: nie blokuje CI, kod wyjścia 0; test na małych danych (nieużywany wykryty, dynamiczny nie jest pewny) | Kod wyjścia 0, stderr 0 linii. `node --test tools/i18n-unused-keys.test.mjs`: 11/11 pass. Brak odwołania do narzędzia w .github/ (git grep). Testy nazwane: "classes: used, dynamic, test-only, unused" i pozostałe. | SPEŁNIONE |
| U6a: liczby na klasę i na plik .ftl | stdout narzędzia: podział klas, podsumowanie class d substring = 0, class e value-in-front = 1, 24 pliki .ftl z liczbami a-e. summary.txt istnieje w commicie; jego treści nie oceniano (ograniczenie zakresu). | SPEŁNIONE na poziomie danych; zapis w summary.txt tylko stwierdzony obecnością |
| U6b: pełna lista klasy (e) i (d) w tsv w runs/<ID>/ | keys.tsv w commicie == wynik ponownego przebiegu (cmp). Zawiera wszystkie wiersze c, d, e (bez a, b): e=1, d=3, c=406. | SPEŁNIONE |
| U6c: propozycja z podziałem: panele niepodłączone (zostają) vs teksty osierocone (osobny temat) | proposal() (tools/i18n-unused-keys.mjs:201-209) rozróżnia: d/test "keep until checked", d/substring i d/other "check by hand", e "orphan: candidate for removal in a separate topic", e/value-in-front "check by hand". Nie ma kategorii "panel niepodłączony". Wg reguły samooszukiwania takie panele są w klasie a (używane), więc zostają, ale podział nie jest wyprowadzany ani opisany. | CZĘŚCIOWO (brak kategorii paneli, patrz ustalenie 4) |
| U7: przebieg CI po pushu przez dział | Brak pushu, poza zakresem agenta. | NIEMIERZALNE (sekcja 3) |
| Reguła przeciw samooszukiwaniu: klasa e dopiero po grepie | analyze(), tools/i18n-unused-keys.mjs:186-195: każdy kandydat e przechodzi gitGrep (linie 215-227, indeks + nieignorowane untracked, bez limitu rozmiaru); trafienie przenosi do d/substring. Wynik: d/substring = 0. | SPEŁNIONE |
| Allowlista | git diff --stat d86cc2de HEAD: 11 plików, wszystkie w allowlist. Pusty diff dla: tools (mapa bramek), .github, src-tauri/frontend-v2/src, locales, gra, gra-robocza, rust-port, src-tauri/src. | SPEŁNIONE |
| Raporty w runs/<ID>/: 10, 11, 12, 13 .md | W commicie: 10-operator-r1.md (tak), 12-obrona-r1.md (NIE; jest gates-obrona-r1.txt, który nie zastępuje raportu), 11-evaluator-r1.md (NIE w commicie; plik o tej nazwie jest w katalogu głównego repo, poza commitem). 13 pisze ten raport. | NIESPEŁNIONE (ustalenie 1) |
| Nie zmieniać gra/ ani zależnych artefaktów | Pusty diff dla gra/ i gra-robocza/ względem bazy. | SPEŁNIONE |
| Kod i komentarze po angielsku | check-new-code-en --mode error --base d86cc2de: 0 trafień, 436 dodanych linii w 3 plikach. | SPEŁNIONE |
| Cargo (dispatch, sekcja ogólna) | Nie ma bramki cargo w dispatchu; brak zmian w Rust; nie uruchomiono, nie utworzono CARGO_TARGET_DIR. | N/D |
| Granice: bez pushu, merge, PR, deployu | Nic z tego nie wykonano w tej rundzie. | SPEŁNIONE |

## 2b. Bramki (dispatch, sekcja BRAMKI), na 35788571a

| bramka | wynik |
|---|---|
| node --test tools/i18n-unused-keys.test.mjs | 11/11 pass |
| node --test tools/i18n-overlay.test.mjs (importer i18n-keys.mjs) razem z powyższym | 21/21 pass (suma) |
| npm run test:i18n | 7/7 pass, kod 0 |
| npm run typecheck | kod 0 |
| npm run check | kod 0 (wszystkie verify-* zakończone bez niezgodności) |
| git diff --check d86cc2de HEAD | kod 0, brak wyjścia |
| node tools/i18n/check-new-code-en.mjs --mode error (bez --base) | kod 2: "--base is required (or LANG_LINT_BASE)" |
| node tools/i18n/check-new-code-en.mjs --mode error --base d86cc2de092a1414e03ceed181b736e68ca9fa9f | kod 0, 0 trafień, 436 dodanych linii, 3 pliki |

## 3. Kryteria niemierzalne (osobno, z powodem)

- U4b, próbka 30 kluczy klasy e: klasa e ma 1 klucz (ttvw-zelazo), więc próbki 30 nie da się wylosować. Pełna klasa e sprawdzona (1/1, patrz U4a). Próbka 30 kluczy klasy a (kierunek przeciwny) nie była weryfikowana przez Final Control; pliku sample-u4.tsv nie czytano.
- U7: przebieg CI po pushu. Nie wykonywano pushu, a CI uruchamia dział. Według dispatchu to nie jest powód DECISION_REQUIRED.
- Treść 10-operator-r1.md i summary.txt: nie oceniano (zakres katalogu raportów). Stwierdzono tylko obecność.

## 4. Orzeczenia per zarzut

1. DO DECYZJI CZŁOWIEKA. Część "duplikacja keyUse/valueUse/keyUses": odrzucona zgodnie z odpowiedzią. i18n-keys.mjs:97 (keyUse) i :102 (valueUse) zwracają powód użycia tekstu tłumacza, a keyUses (:152) raportuje linie tłumaczonych tekstów, nie nazwy kluczy. Nie ma funkcji zwracającej użyte nazwy kluczy. Część "przepięcie na istniejące zbieranie": częściowo przyjęta. staticText i translatorNames są importowane z i18n-keys.mjs (tools/i18n-unused-keys.mjs:31, staticHead :66). Pozostaje nowy walker frontPrefixes (:72-102). Razem 432 linii zamiast rzędu 150 z U1. To odstępstwo od U1 i wymaga decyzji człowieka (zaakceptować albo przenieść zbieranie prefiksów do i18n-keys.mjs).

2. NAPRAW (zrobione w commicie). Pliki >2 MB nie są name-scanned, ale klasa e idzie przez gitGrep bez limitu (tools/i18n-unused-keys.mjs:186-195, :215-227). Testy "class e: a file over the name-scan limit..." i "a tracked file that a sparse checkout leaves out..." przechodzą. Żaden plik front ani rust powyżej 2 MB nie istnieje (sprawdzone: największy .rs ma 545 KB), więc pominięcie nie zmienia prefiksów. Sprostowanie w odpowiedzi jest BŁĘDNE: gra-robocza/Gra-ROBOCZA.html (69 881 460 B) jest w indeksie HEAD, obok gra-robocza/Gra-ROBOCZA-POLE-BITWY.html (57 298 763 B). Liczba plików >2 MB to 140 w pełnym checkout (138 w sparse worktree autora). To nie zmienia wyników klas, bo gitGrep czyta indeks. Sprostowanie trzeba poprawić (ustalenie 2).

3. NAPRAW (artefakty) / ODDAL (prefiks) / DO DECYZJI CZŁOWIEKA (próbka). Obecne w commicie: 10-operator-r1.md, summary.txt, gates-obrona-r1.txt, sample-u4.tsv, unexplained-calls.tsv, keys.tsv, prefixes.tsv. Brak: 12-obrona-r1.md; 11-evaluator-r1.md nie jest w commicie (ustalenie 1). Zarzut "prefixes.tsv podaje tylko origin" jest nieprawdziwy: prefixes.tsv ma kolumnę keys_with_prefix (160 z 216 bez klucza). Liczby 4649/0/406/3/1, 216 prefiksów i 150 wywołań bez wyjaśnienia zgadzają się z ponownym przebiegiem. Limit 15 z U3 dotyczy listy ręcznej i tu go nie ma. Interpretacja "próbki 30" przy e=1 jest w sekcji 3.

4. NAPRAW (zrobione w commicie). ttvw-zelazo jest w klasie e z kind value-in-front i propozycją "check by hand ... not a removal candidate" (keys.tsv). Dowody: `epoka: 'Żelazo'` (techTreeView.ts:145), 'Żelazo' jako etykiety EPOCH_LABEL (k01a-fundament.ts:721, buildingAdapter.ts:88), EPOCH_ORDER (techTreeView.ts:115). Nominatyw ttvw-zelazo nie jest wywoływany: techTreeView.ts:615 używa ttvw-zelaza, :157 używa ttvw-kamien, ttvw-braz, ttvw-antyk. Nie znaleziono wywołań składanych z prefiksem ttvw- (git grep ttvw-${ i ttvw- + ) ani literalu poza locales. Wniosek: klucz nie jest martwym tekstem do usunięcia; sprawa do sprawdzenia przez człowieka.

5. NAPRAW (zrobione w commicie). Tekst "panel not yet connected" został usunięty (git grep: 0 trafień w tools/i18n-unused-keys.mjs). Dla klas d używanych tylko w testach proposal() zwraca "keep until checked: used only in test or harness code, cause not assigned" (tools/i18n-unused-keys.mjs:203). Wiersz menu-quit w keys.tsv ma to zdanie. Rust test rust-port/i18n/tests/i18n.rs jest jedynym miejscem użycia.

6. ODDAL (przykład) / NAPRAW (opis granic). Nagłówek narzędzia (linie 1-24) zawiera 159 różnych słów. Przecięcie z 4697 nazwami kluczy pl wynosi 0, więc nie liczy się do klasy a. kindOf("src-tauri/frontend-v2/tools/i18n-unused-keys.mjs") zwraca test (TEST_PATH, `(^|\/)tools\/`). Opis granic (komentarze liczone konserwatywnie, klasa e = "nazwa nigdzie w repo", a nie dowód nieużycia, ostrzeżenie o wywołaniach bez prefiksu) jest w nagłówku, linie 14-21. Czy to samo jest w 10-operator-r1.md, nie oceniano.

## 5. Ustalenia do naprawy (defenseNeeded=true)

1. Brak raportów kontraktu w commicie: 12-obrona-r1.md nie istnieje (jest tylko gates-obrona-r1.txt), a 11-evaluator-r1.md jest poza commitem (plik o tej nazwie stoi w katalogu głównego repo). Poprawka: dopisać 12-obrona-r1.md (odpowiedzi 1-6 z uzasadnieniem i wynikami bramek z sekcji 2b) i wprowadzić 11-evaluator-r1.md do commita, albo jawnie zapisać w 10-operator-r1.md, dlaczego go nie ma. Commit w tej samej gałęzi, bez pushu.
2. Sprostowanie w odpowiedzi na zarzut 2 jest fałszywe. Poprawka: usunąć "w tym commicie jest gra-robocza/Gra-ROBOCZA-POLE-BITWY.html (nie Gra-ROBOCZA.html)" i napisać, że w indeksie są oba pliki (69,9 MB i 57,3 MB), a sparse worktree autora pomija oba. Liczbę plików >2 MB podać jako 140 (pełny checkout) i 138 (sparse).
3. Bramka check-new-code-en z dispatchu, bez --base, kończy się kodem 2. Poprawka: w zapisie bramek podać komendę z --base d86cc2de092a1414e03ceed181b736e68ca9fa9f (albo LANG_LINT_BASE) i wynik 0 trafień, jak w sekcji 2b.
4. U6c: brak kategorii "panele niepodłączone do gry (zostają)". Poprawka: w 10-operator-r1.md albo 12-obrona-r1.md zapisać, że takie panele są w klasie a (używane, zostają), że narzędzie nie wyodrębnia ich automatycznie, i że lista "do usunięcia" obejmuje tylko klasę e (orphan) oraz d do ręcznego sprawdzenia.
5. Nie wykonano pomiaru ręcznej próbki z U4 w literalnej formie. Poprawka: w raporcie zapisać, że próbka dotyczy pełnej klasy e (1/1) i że 30 kluczy klasy a jest kierunkiem przeciwnym.

## 6. Decyzje dla człowieka (nie blokują rundy 2, blokują integrację)

- U1: walker frontPrefixes (tools/i18n-unused-keys.mjs:72-102) jest nowym parserem. Całość to 432 linii zamiast ok. 150. Zaakceptować odstępstwo albo przenieść zbieranie prefiksów do i18n-keys.mjs.
- Klucz ttvw-zelazo: czy zaszyte etykiety epok ('Żelazo' w techTreeView.ts:145, k01a-fundament.ts:721, buildingAdapter.ts:88) mają zostać podmienione na klucz. To osobny temat, nie usuwanie.

## 7. Werdykt

PASS-WITH-NOTES, defenseNeeded=true. Narzędzie i jego test działają, wyniki są powtarzalne, bramki są zielone, zakres jest zgodny z allowlistą, a zarzuty dotyczące kodu (2, 4, 5) są już naprawione w commicie. Otwarte są rzeczy formalne (raporty 11/12, sprostowanie, komenda bramki, opis paneli) oraz jedna decyzja człowieka (U1). Nie ma podstaw do FAIL: nie stwierdzono błędu w klasyfikacji ani fałszywego wyniku narzędzia. Jedyna fałszywa teza (sprostowanie o gra-robocza) nie wpływa na wynik.

DEPLOY/PUSH: NIE WYKONANO
