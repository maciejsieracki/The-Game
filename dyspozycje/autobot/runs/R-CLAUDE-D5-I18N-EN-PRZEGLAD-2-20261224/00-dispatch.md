# 00-dispatch — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-en-przeglad-2, gałąź claude-wip/d5-en-przeglad-2

## WYZWALACZ
Rejestr D5 poz. 46. Teksty EN dodane masowo w poz. 12 (I18N-TEKSTY-UI-B) i po niej nie były czytane pod kątem sensu; poz. 13 sprawdziła tylko klucze i zmienne. Znane przykłady: „+N handel” (edpl-handel-handel) i „1 budynki” (empireDetailPanel.ts, edpl-budynki), na stałe polski aria-label mapy (src/rendering/visibleMapSvg.ts). BAZA = gałąź poz. 26 (te same pliki); integracja po 62 i 26.

## NAJPIERW
Podziel locales/en na pliki i przeczytaj każdą parę PL–EN (cała lista, nie próbka). Najpierw teksty osiągalne z main.ts, potem reszta. Prowadź tsv: klucz, PL, EN, ocena (dobrze / błąd sensu / urwane zdanie / zły termin / sztywne, ale poprawne), propozycja. Zbuduj słowniczek terminów gry (Praca, Porządek, Skarbiec, Zamożność, Relacja, cud, tura, heks, mur, oblężenie, szturm…): jedna angielska nazwa na pojęcie, wybrana według częstszego użycia i sensu.

## GOAL
Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.

## KRYTERIA KOŃCA (binarne)
- P1: tsv ma wiersz dla każdego klucza locales/pl i locales/en/data.ftl; liczby na plik i ocenę w raporcie.
- P2: poprawione błędy sensu, urwane zdania i złe terminy. Tekstów „sztywnych, ale poprawnych” nie przepisuj (wypisz do 30 najgorszych). Sens w razie wątpliwości z weba (pin 07d2fbd72) i kodu, który wyświetla tekst.
- P3: przykłady z wyzwalacza naprawione: odmiana po liczbie w PL i EN istniejącym mechanizmem, aria-label mapy przez t().
- P4: zmienne, znaczniki i liczba form bez zmian (testy parytetu); PL zmienia się tylko dla przykładów z P3 i jest zgodne z webem albo opisane.
- P5: słowniczek w raporcie (do ok. 40 pojęć): PL, wybrany EN, odrzucone warianty z liczbą zmian.
- P6: strażnik pisowni z poz. 26 i pozostałe testy i18n zielone; oczekiwane teksty EN w testach i harnessach zaktualizowane.
- P7: przebieg CI po pushu przez dział; agenci wpisują NIE WYKONANO; to nie jest powód DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
„Przejrzano” znaczy wiersz w tsv z oceną. Ewaluator losuje 100 kluczy ocenionych jako „dobrze” i czyta je sam; więcej niż 5 przeoczonych błędów sensu = FAIL.

## ALLOWLISTA
locales/en/**, locales/pl/** (tylko P3), src-tauri/frontend-v2/src/ui/empireDetailPanel.ts i src/rendering/visibleMapSvg.ts (tylko P3) oraz ich wywołania, testy, harnessy i manifesty z oczekiwanymi tekstami (z uzasadnieniem w manifeście), raporty i tsv w runs/<ID>/. Bez zmian w Rust, workflow i gra/.

## BRAMKI
We frontend-v2 (npm ci dozwolone): typecheck, typecheck:harness, check, test:i18n, harness:i18n, harness:i18n:mutate, harness:newgame, node --test wszystkich *.test.mjs, repin ui2c/3b/3c/3d (web: git archive 9b019a7d8 gra/src gra/data poza repo); cargo +1.100.1 test --locked w rust-port/i18n; git diff --check; tools/i18n/check-new-code-en.mjs --mode error --base <BAZA>. Zmienne Chromium: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright. Kod i komentarze po angielsku. Trailery z argumentów Workflow. Raporty jako .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU PO FINAL CONTROL R5 (2026-12-25)
Siedem tekstów EN poprawionych przez dział poza oceną FC, po sprawdzeniu miejsc użycia:
- tdne-awans-do-epoki, tdne-kamien-milowy-awans-do, shhd-awans-do-epoki, shhd-technologie-epoki: kod dokleja nazwę epoki (techDiscoveryNotice.ts:535, :554; scienceHubHud.ts:364, :371), więc „Advance to the next era” dawało „Advance to the next era Bronze”. Teraz „Advance to era: Bronze”.
- dae-na-stole-przyjmij-w: „PN” to tu punkty wymiany w dyplomacji (web 07d2fbd72, gra/src/game/diplomacy-acceptance-points.ts:3-4), nie punkty nauki.
- smpl-milicja-przy-szturmie, bpan-breach-hint: „during storm” i „A storm through” czyta się jak burza; użyty czasownik.
Bez zmian w PL i w kodzie.
