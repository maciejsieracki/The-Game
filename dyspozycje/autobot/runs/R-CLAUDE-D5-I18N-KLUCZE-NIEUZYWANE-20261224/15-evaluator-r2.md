> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224
GOAL: Ocena rundy 2 narzędzia raportu kluczy locales/ bez użycia (dispatch U1–U7, reguła przeciw samooszukiwaniu) na commicie 187a73700b74806b40dfa8718982c13a0ebfc325. Ocena w świeżym worktree (detached, pełny checkout), bez poprawiania kodu i bez commitów.

ZMIANY/COMMIT:
- Oceniany commit: 187a73700b74806b40dfa8718982c13a0ebfc325 (gałąź claude-wip/d5-klucze-nieuzywane). Baza d86cc2de092a1414e03ceed181b736e68ca9fa9f. Worktree oceny usunięty po ocenie.
- Diff względem bazy: 12 plików, +1544 / −3:
  - src-tauri/frontend-v2/tools/i18n-unused-keys.mjs (nowy, 284 linie)
  - src-tauri/frontend-v2/tools/i18n-unused-keys.test.mjs (nowy, 148 linii)
  - src-tauri/frontend-v2/tools/i18n-keys.mjs (dwa `export` przy staticText i translatorNames, komentarz; zachowanie bez zmian)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224/: 00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, gates-obrona-r1.txt, keys.tsv, prefixes.tsv, sample-u4.tsv, summary.txt, unexplained-calls.tsv
- Allowlista: ZGODNA. Brak zmian w locales/, src/, gra/, gra-robocza/, Rust, workflow, package.json. git diff --check czysty.

TESTY (wykonane w świeżym worktree, npm ci w src-tauri/frontend-v2):
- node --test tools/i18n-unused-keys.test.mjs tools/i18n-overlay.test.mjs tools/i18n-visible-text.test.mjs tools/i18n-parity.test.mjs: 35/35 pass (nowy test 11/11).
- npm run test:i18n: 7/7 pass.
- npm run typecheck: exit 0.
- npm run check: exit 0.
- git diff --check d86cc2de0 187a73700: exit 0.
- node tools/i18n/check-new-code-en.mjs --base d86cc2de0 --head 187a73700 --mode error: 0 trafień, 436 dodanych linii, exit 0. Bez --base kod 2 (wymóg narzędzia).
- node tools/i18n-unused-keys.mjs --out <dir>: exit 0, 8,5 s. Wyniki odtworzone: pl+en 5059; a=4649, b=0, c=406, d=3 (turn-counter, units-count, menu-quit), e=1 (ttvw-zelazo); prefiksy 216; wywołania bez wyjaśnionego prefiksu 150; pliki >2 MB poza skanem nazw 140 (pełny checkout).
- Kontrola klasy a: 25 losowych kluczy (seed 7) — każdy występuje w plikach front poza testami.
- Kontrola klasy e: git grep -F ttvw-zelazo poza locales/ i dyspozycje/ — 0 trafień.
- Kontrola klas d: menu-quit, turn-counter, units-count — trafienia tylko w testach; brak literału „Wyjdź" w produkcyjnym kodzie.
- Kontrola klasy b=0: brak literału klucza z common.ftl/menu.ftl w produkcyjnym Rust.
- data.ftl istnieje tylko w en — udokumentowane w i18n-parity.test.mjs:28 i i18n.test.mjs:25; nie jest defektem. 361 kluczy klasy c z prefiksów data-* uzasadnione (dataText.ts:26-34, engineTextKeys.ts, newGameFlow.ts:738-739).

WERYFIKACJA KRYTERIÓW:
- U1 (~150 linii z testem, bez własnego parsera): NIE SPEŁNIONE. 284 + 148 = 432 linie; własny walker frontPrefixes (i18n-unused-keys.mjs:71-101), gitGrep (:215), zapis TSV (:253-282). Obrona trafnie stwierdza, że i18n-keys.mjs nie zbiera nazw kluczy; zarzutem są rozmiar i nowy parser prefiksów.
- U2 (klasy a–e, c z prefiksem i plikiem, b przez Rust): SPEŁNIONE.
- U3 (lista prefiksów ok. 15; w razie więcej — klasa niepewne i opis): SPEŁNIONE przez klauzulę awaryjną (216 prefiksów, c opisana jako niepewna). Uzasadnienie obrony „limit nie ma zastosowania" jest błędne (finding 4).
- U4 (30 kluczy klasy e): NIE DA SIĘ literalnie (klasa e = 1 klucz). Pełna klasa e sprawdzona; kierunek klasy a potwierdzony. Nie traktuję jako defektu.
- U5 (raport, kod 0, testy na małych danych): SPEŁNIONE.
- U6 (raport z podziałem: panele niepodłączone zostają, teksty osierocone do usunięcia): NIE SPEŁNIONE (finding 2–3).
- U7: zgodnie; nic nie pushowano.

BLOKADY: brak technicznych. Obrona r2 nie wykonała zaleconej kategorii paneli i błędnie stwierdziła, że w tym przebiegu nie ma kluczy paneli w d/e: ttvw-zelazo należy do techTreeView.ts, który nie jest importowany przez żaden moduł. Brak 11-evaluator-r1.md w gałęzi (ślad procesu, nie defekt kodu).

FINDINGS (plik:linia, poprawka):
1. [U1, ważne] src-tauri/frontend-v2/tools/i18n-unused-keys.mjs:1-284 i i18n-unused-keys.test.mjs:1-148: 432 linie zamiast ~150 z testem; własny walker prefiksów (:71-101). Poprawka: przenieść walker do tools/i18n-keys.mjs jako eksport i uciąć narzędzie do ~150 linii, albo zgłosić zmianę U1 jako DECISION_REQUIRED do właściciela.
2. [U6, ważne] keys.tsv ttvw-zelazo (locales/pl/ui-cards.ftl:115) i 12-obrona-r1.md KOREKTA R2 pkt 4: techTreeView.ts (59 użyć ttvw-*) nie jest importowany (tylko komentarze, re-eksport w ui/portLevel2.ts:21; portLevel2.ts bez importera, a jego nagłówek 4-7 twierdzi import z main.ts, którego nie ma). ttvw-zelazo należy do niepodłączonego panelu i wg U6 zostaje. Poprawka: sprawdzenie osiągalności z src/main.ts i kategoria „panel niepodłączony (zostaje)" w proposal() i podsumowaniu; poprawić zdanie w raporcie.
3. [U6, zależne od 2] i18n-unused-keys.mjs:201-209 proposal(): brak kategorii panelu. Poprawka jak w 2; rozszerzyć test „proposal text follows the class" o przypadek panelu niepodłączonego.
4. [nit, U3] 12-obrona-r1.md odpowiedź 3: uzasadnienie „limit ok. 15 nie ma zastosowania" błędne; podstawa to klauzula awaryjna U3. 160 z 216 prefiksów bez pokrycia (prefixes.tsv, keys_with_prefix = 0). Poprawka: poprawić zdanie; oznaczyć lub pominąć prefiksy bez pokrycia.
5. [nit, latentne] i18n-unused-keys.mjs:84-96 (frontPrefixes, add()): szablon/konkatenacja z głową-zmienną pomijana po cichu (unknown tylko dla origin 'translator'); nagłówek (:18-19) obiecuje listowanie. Przeszukanie src/ nie wykazało przypadków. Poprawka: rejestrować nieużywalne głowy w unexplained-calls.tsv.

ZAKRES DIFFU: zgodny z allowlistą. Zmiana w i18n-keys.mjs to dwa export i komentarz, bez zmiany zachowania.

NASTĘPNY KROK: Obrona r2 (ten sam ID, ta sama gałąź) — poprawić findingi 1–3 (4–5 jako nity); wynik na nowym commicie wraca do Evaluatora r3. Decyzja właściciela wymagana tylko przy odstępstwie od U1.

RUNDY: 2/5 (ocena r2; wynik FAIL).

DEPLOY/PUSH: NIE WYKONANO
