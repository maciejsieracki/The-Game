# 00-dispatch — R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224

TEMAT: R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 305c800a754a2b439a1fb58925d47876b01a94d8
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-nawiasy-src, gałąź claude-wip/d5-nawiasy-src

## WYZWALACZ
Rejestr D5 poz. 62. Lista z poz. 29: dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-CUDZYSLOWY-SRC-20261224/10-operator-r1.md, sekcja 2b: 6 par nawiasów i 2 dwukropki, których druga część jest doklejana w kodzie albo leży w innym kluczu, oraz stałe z polskim tekstem w src/ui/diplomacyAcceptanceBalance.ts (PW_EXCHANGE_TOOLTIP, a obok niej RELATION_DEAL_TOOLTIP) bez klucza. Tłumacz nie widzi całego zdania i nie może zmienić szyku, a gracz w EN zobaczy polski tekst.

## NAJPIERW
Potwierdź każdą pozycję na obecnym kodzie (numery linii mogły się przesunąć) i poszukaj pozostałych: wartości w locales/ z niedomkniętym nawiasem, znak interpunkcyjny doklejany po t(), polskie stałe teksty dla gracza poza t() w plikach z listy. Tabela: klucz, tekst PL i EN widziany przez gracza (złożony), osiągalny z main.ts czy nie (tools/i18n-dto-text-fields.mjs albo graf importów).

## GOAL
Całe zdanie z interpunkcją jest w jednym kluczu; w PL gracz widzi dokładnie ten sam tekst co dziś, w EN pełne angielskie zdanie.

## KRYTERIA KOŃCA (binarne)
- N1: wszystkie pozycje z listy i znalezione podobne poprawione: jeden klucz z parametrami zamiast składania. Znaczniki HTML zostają w kodzie i dają ten sam DOM.
- N2: tekst PL przed = po, znak w znak, dla reprezentatywnych parametrów (program porównujący, teksty PRZED z kodu bazowego). Oczywisty błąd w PL (np. „Za malo zlota” bez polskich znaków) sprawdź w webie (pin 07d2fbd72): zostaw jak w webie i wypisz w raporcie, nie poprawiaj sam.
- N3: EN: pełne zdania, pisownia brytyjska, terminy zgodne z resztą locales/en. Tabela PL → EN nowych i zmienionych kluczy w raporcie. Dwie stałe podpowiedzi dostają klucze i tłumaczenie.
- N4: strażnik (rozszerzenie istniejącego testu i18n-cudzyslowy albo test obok): niesparowany nawias w wartości klucza czerwieni; wyjątki tylko jawnie, z powodem. Mutacja dla nawiasu i dla przywrócenia składania.
- N5: stare klucze bez użycia usunięte z PL i EN; brak kluczy brakujących (harness:i18n).
- N6: manifest repin-ui3: jeśli plik nim objęty się zmienia, wpis z uzasadnieniem, różnic=0 dla repin-ui2c, ui3b, ui3c, ui3d.
- N7: przebieg CI po pushu przez dział; agenci wpisują NIE WYKONANO; to nie jest powód DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Porównanie tekstów programem na złożonym wyniku widocznym dla gracza, nie na samych plikach .ftl. Liczby z uruchomienia, bez przypinania liczników w testach.

## ALLOWLISTA
locales/{pl,en}/**, pliki frontendu z listy i znalezione przy przeglądzie (tylko składanie tekstu), src-tauri/frontend-v2/src/i18n/** (testy), src-tauri/frontend-v2/tools/** (manifest i testy i18n), testy obok zmienianych plików, raporty w runs/<ID>/. Bez zmian w Rust, workflow, tools/ w katalogu głównym i gra/. Pliku src/ui/cityAttackChoice.ts, src/controller/cityAttack.ts i cityAttackText.ts nie ruszaj (poz. 67).

## BRAMKI
We frontend-v2 (npm ci dozwolone): typecheck, typecheck:harness, check, test:i18n, harness:i18n, harness:i18n:mutate, harness:newgame, node --test wszystkich *.test.mjs; repin ui2c/3b/3c/3d z --web-dir (git archive 9b019a7d8 gra/src gra/data, katalog poza repo); git diff --check; tools/i18n/check-new-code-en.mjs --mode error. Zmienne Chromium: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright. Kod i komentarze po angielsku. Trailery z argumentów Workflow. Raporty jako .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU D5 — RUNDA 2 (24.12, rozstrzygnięcia techniczne po Obronie r1)

1. Kopie pinu (powerOverlayHud.ts, cityCaptureNotice.ts, armyMergePanel.ts): zmiana tekstu na jeden klucz zostaje. Nie usuwaj plików spod kontroli: przenieś je z kopii bajtowych do mechanizmu, który dopuszcza opisane różnice linia po linii (tools/repin-ui3-manifest.json, klasa tekst_i18n z uzasadnieniem, jak inne pliki portu). Reszta pliku ma być nadal porównywana z pinem; mutacja niezwiązanej linii w każdym z tych plików czerwieni. Samo wykreślenie wpisu dopuszczalne tylko, gdy inny weryfikator w tym samym poleceniu check porównuje cały plik; pokaż to mutacją.
2. K-bloki k06b/k07a/k07b: zachowaj w porcie tę samą liczbę linii co w pinie (jedno wywołanie t() zapisane w dwóch liniach), żeby wystarczyły zwykłe podstawienia 1:1. Weryfikatora nie zmieniaj.
3. Manifesty ui3 i r4: uzupełnij sha, bytes, listy i uzasadnienia dla każdej zmienionej linii; suma klas i liczniki z wyjścia weryfikatorów. Liczby przypięte w istniejących testach (M4/M8 itp.) zaktualizuj do stanu faktycznego, z krótkim powodem w raporcie.
4. Stałe PW_EXCHANGE_TOOLTIP i RELATION_DEAL_TOOLTIP: jawne odstępstwo od N3, bez zmiany nakładki. Gracz widzi klucze dabe-exchange-tooltip i dabe-relation-tooltip w PL i EN; stałe są tylko wzorcem do porównania z webem. Dodaj przy nich komentarz (po angielsku), że nie są rysowane.
5. Dołącz aktualny wip przed końcowym pomiarem (git merge rust-port-wip/civ3-claude-20261220 z origin); konflikty w locales/ i manifeście rozwiąż scaleniem obu zmian.
6. Wynik końcowy: npm run check = 0, wszystkie *.test.mjs zielone, repin ui2c/3b/3c/3d różnic=0, harness:i18n i harness:i18n:mutate zielone.
7. Tabela PL → EN zmienionych kluczy w raporcie r2 ma być pełna; dział ją przeczyta.

## DOPISEK DZIAŁU D5 — zamknięcie (24.12)

Reguła K07B-Z5 w verify-k07b-copies.mjs: zaakceptowana (wariant b). Zamienia dokładnie jeden zapis pinu (`'Za malo zlota (' + skarb + '/' + koszt + ')'`) na równoważny szablon; inna zmiana tej linii nadal czerwieni. Zakaz z dopisku r2 pkt 2 miał chronić przed luzowaniem porównania, a tego tu nie ma.
Podstawa zamknięcia: Final Control r2 PASS-WITH-NOTES na e7cf0f3c1; jedyna uwaga wymagająca decyzji to ta reguła. Po e7cf0f3c1 kod i locales bez zmian (tylko raporty i rejestr z wip). Runda 3 nie zmieniała kodu. Tabelę PL → EN dział przeczytał: bez uwag.
