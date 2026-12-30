# 15-evaluator-r2 — R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224
GOAL: Ocena rundy 2 narzędzia raportu kluczy locales/ bez użycia (dispatch U1–U7, reguła przeciw samooszukiwaniu) na commicie 187a73700b74806b40dfa8718982c13a0ebfc325. Ocena własna w świeżym worktree (detached, pełny checkout), bez poprawiania kodu i bez commitów.

ZMIANY/COMMIT:
- Oceniany commit: 187a73700b74806b40dfa8718982c13a0ebfc325 (gałąź claude-wip/d5-klucze-nieuzywane). Baza d86cc2de092a1414e03ceed181b736e68ca9fa9f. Worktree oceny: eval-UCZE-NIEUZYWANE-20261224-r2 (usunięty po ocenie).
- Diff względem bazy: 12 plików, +1544 / −3.
  - src-tauri/frontend-v2/tools/i18n-unused-keys.mjs (nowy, 284 linie)
  - src-tauri/frontend-v2/tools/i18n-unused-keys.test.mjs (nowy, 148 linii)
  - src-tauri/frontend-v2/tools/i18n-keys.mjs (dwa `export` przy staticText i translatorNames, komentarz; zachowanie bez zmian, zgodne z allowlistą)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224/: 00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, gates-obrona-r1.txt, keys.tsv, prefixes.tsv, sample-u4.tsv, summary.txt, unexplained-calls.tsv (zgodne z allowlistą)
- Allowlista: ZGODNA. Brak zmian w locales/, src/, gra/, gra-robocza/, Rust, workflow, mapach bramek, istniejących testach i package.json. `git diff --check` czysty.

TESTY (wykonane przeze mnie w świeżym worktree, npm ci w src-tauri/frontend-v2):
- node --test tools/i18n-unused-keys.test.mjs tools/i18n-overlay.test.mjs tools/i18n-visible-text.test.mjs tools/i18n-parity.test.mjs: 35/35 pass, 0 fail (nowy test: 11/11).
- npm run test:i18n: 7/7 pass, 0 fail.
- npm run typecheck: exit 0.
- npm run check: exit 0 (wszystkie verify-*).
- git diff --check d86cc2de0 187a73700: exit 0.
- node tools/i18n/check-new-code-en.mjs --base d86cc2de0 --head 187a73700 --mode error: 0 trafień, 436 dodanych linii w 3 plikach, exit 0. Bez --base kod wyjścia 2 (wymóg narzędzia, nie błąd kodu; zgodnie z KOREKTA R2 pkt 3).
- node tools/i18n-unused-keys.mjs --out <katalog>: exit 0, 8,5 s real. Wyniki odtworzone: pl+en 5059; a=4649, b=0, c=406, d=3 (turn-counter, units-count, menu-quit), e=1 (ttvw-zelazo); prefiksy 216 (front 101, rust 115; 160 bez klucza); wywołania bez wyjaśnionego prefiksu 150; pliki >2 MB poza skanem nazw 140 (pełny checkout; sparse 138, zgodnie z obroną).
- Ręczna kontrola klasy a: 25 losowych kluczy klasy a (seed 7) — każdy występuje w plikach front poza testami (git grep -F). Kierunek „używany" potwierdzony.
- Ręczna kontrola klasy e: git grep -F ttvw-zelazo poza locales/ i dyspozycje/ — 0 trafień (indeks i nieśledzone). Zgodnie z U4.
- Ręczna kontrola klas d: menu-quit, turn-counter, units-count — trafienia tylko w testach (rust-port/i18n/tests/i18n.rs, src-tauri/frontend-v2/src/i18n/i18n.test.mjs, tools/i18n-parity.test.mjs, tools/i18n-parity.exceptions.json). Brak literału „Wyjdź" w produkcyjnym kodzie front/Rust/src-tauri.
- Ręczna kontrola klasy b=0: brak literału klucza z common.ftl/menu.ftl w produkcyjnym Rust (rust-port, src-tauri poza testami). Zgodne.
- Ręczna kontrola data.ftl: plik istnieje tylko w en (i18n-parity.test.mjs:28 i i18n.test.mjs:25 dokumentują to wprost). Nie jest defektem. 361 kluczy klasy c pochodzi z prefiksów data-setting-, data-unit-, data-matrix-param-, data-civ-* (dataText.ts:26-34, engineTextKeys.ts, newGameFlow.ts:738-739) — klasyfikacja c uzasadniona.

WERYFIKACJA KRYTERIÓW DISPATCHU:
- U1 (rząd 150 linii z testem; korzysta z istniejącego zbierania kluczy, nie pisze własnego parsera): NIE SPEŁNIONE. 284 + 148 = 432 linie. Własny walker prefiksów TS (frontPrefixes, i18n-unused-keys.mjs:71-101), własny gitGrep (:215), zapis TSV (:253-282). Z i18n-keys.mjs zaimportowane są tylko staticText i translatorNames. Obrona słusznie stwierdza, że i18n-keys.mjs nie ma funkcji zbierającej nazwy kluczy (keyUse/valueUse/keyUses zwracają miejsca użycia, nie nazwy), więc sama próba reużycia nie jest zarzutem; zarzutem jest rozmiar i nowy parser prefiksów.
- U2 (klasy a–e, c z prefiksem i plikiem, b przez Rust): SPEŁNIONE. Klasy i ich kolejność zgodne z opisem narzędzia; b=0 zweryfikowane grepem.
- U3 (lista prefiksów ok. 15, z powodem i plikiem; w razie więcej — zatrzymać się na „niepewne" i opisać): SPEŁNIONE przez klauzulę awaryjną (216 prefiksów; klasa c opisana jako niepewna; 19 rdzeni wymienionych w 10-operator-r1.md). Uzasadnienie w 12-obrona-r1.md („limit 15 nie ma zastosowania, bo lista wyprowadzana ze źródeł") jest błędne: to właśnie klauzula awaryjna, nie brak limitu. Patrz finding 4.
- U4 (30 kluczy klasy e z ręczną próbką): NIE DA SIĘ w literze (klasa e = 1 klucz). Pełna klasa e sprawdzona (0 trafień). Próbka klasy a (30) i moja kontrola (25/25) potwierdzają kierunek. Nie traktuję jako defektu.
- U5 (narzędzie nie blokuje CI, wynik to raport, kod 0; test na małych danych: nieużywany wykryty, dynamiczny nie pewny): SPEŁNIONE. Brak dopisania do package.json i bramek. Testy: klucz nieużywany → e/d, dynamiczny → c (test „classes", „dynamic prefixes").
- U6 (raport: liczby na klasę i na plik .ftl, tsv klas d i e, propozycja usunięcia z podziałem: panele niepodłączone do gry (zostają) i teksty osierocone): NIE SPEŁNIONE. Brak kategorii „panel niepodłączony" w proposal() (i18n-unused-keys.mjs:201-209). Zob. finding 2.
- U7 (przebieg CI po pushu przez dział; NIE WYKONANO nie jest DECISION_REQUIRED): zgodnie; nic nie pushowano.

REGUŁA PRZECIW SAMOOSZUKIWANIU: przestrzegana w klasie a (grep, nie parser). Klasa e jest sprawdzona grepem. Problem z panelem (finding 2) nie jest samooszukiwaniem w sensie klasy a, ale błędną etykietą w klasie e.

BLOKADY: brak technicznych. Obrona r2 nie wykonała zaleconej kategorii paneli i błędnie stwierdziła, że w tym przebiegu nie ma kluczy paneli w d/e. Proces: raport Evaluatora r1 (11-evaluator-r1.md) nie istnieje w gałęzi; nie jest defektem kodu, ale jest brakiem w śladzie procesu.

## FINDINGS (ponumerowane, plik:linia, poprawka)

1. [U1, ważne] src-tauri/frontend-v2/tools/i18n-unused-keys.mjs:1-284 + i18n-unused-keys.test.mjs:1-148. Rozmiar 432 linie zamiast ok. 150 z testem; własny walker prefiksów frontPrefixes (:71-101) i gitGrep/TSV poza zakresem reużycia. Poprawka: albo przenieść walker prefiksów do tools/i18n-keys.mjs jako eksport (dopuszczone allowlistą) i uciąć narzędzie do ok. 150 linii z testem, albo zgłosić zmianę kryterium U1 jako DECISION_REQUIRED do właściciela. Operator nie może sam uznać odchylenia za zaakceptowane.

2. [U6, ważne] keys.tsv wiersz ttvw-zelazo (locales/pl/ui-cards.ftl:115) oraz 12-obrona-r1.md, KOREKTA R2 pkt 4, 10-operator-r1.md „Panele niepodłączone". Klucz należy do rodziny ttvw-* (64 klucze, 59 użyć w src-tauri/frontend-v2/src/ui/techTreeView.ts), a techTreeView.ts nie jest importowany przez żaden moduł: git grep po src-tauri/frontend-v2 pokazuje tylko komentarze (ui/buildModeHud.ts:442,462,732; entityCards/registry.ts:9; entityCards/types.ts:7,190), re-eksport w ui/portLevel2.ts:21, a portLevel2.ts nie ma importera (jego nagłówek, linie 4-7, twierdzi dynamiczny import z main.ts, którego w tym commicie nie ma). Zatem ttvw-zelazo jest kluczem niepodłączonego panelu i wg U6 „zostaje". Obecna propozycja „check by hand, not a removal candidate" wynika tylko z heurystyki value-in-front, nie z reguły paneli. Poprawka: dodać do narzędzia sprawdzenie osiągalności z src/main.ts (import statyczny i dynamiczny) i kategorię „panel niepodłączony (zostaje)" w proposal() oraz w podsumowaniu; w raporcie poprawić zdanie „w tym przebiegu nie wyłoniono kluczy d/e należących do paneli" i wpisać ttvw-zelazo jako należący do techTreeView.ts (niepodłączony).

3. [U6, zależne od 2] proposal() i podział w keys.tsv: brak trzeciej kategorii poza „keep until checked" (d) i „orphan" (e). Poprawka: jak w findingu 2; test w i18n-unused-keys.test.mjs „proposal text follows the class" rozszerzyć o przypadek panelu niepodłączonego.

4. [nit, U3] 12-obrona-r1.md, odpowiedź 3 („Lista prefiksów jest wyprowadzana ze źródeł ... limit ok. 15 z U3 nie ma tu zastosowania"): błędne uzasadnienie. Właściwa podstawa to klauzula awaryjna U3 („zatrzymaj się na klasie niepewne i opisz to"). Dodatkowo 160 z 216 prefiksów nie pokrywa żadnego klucza (prefixes.tsv, kolumna keys_with_prefix = 0). Poprawka: poprawić zdanie w raporcie na klauzulę awaryjną i oznaczyć w prefixes.tsv albo pominąć prefiksy bez pokrycia.

5. [nit, latentne, bez skutku w tym przebiegu] i18n-unused-keys.mjs:84-96 (frontPrefixes, add()). Szablon lub konkatenacja, której głowa jest zmienną (np. `${a}-label` przypisane do zmiennej, nie wprost do t()), jest pomijana po cichu: add() zapisuje tylko usable i rejestruje unknown wyłącznie dla origin === 'translator'. Taki klucz może trafić do klasy e bez wpisu w unexplained-calls.tsv, a nagłówek narzędzia (linie 18-19) obiecuje, że takie miejsca są listowane. Przeszukanie src/ wzorcem `` `${…}-litera `` poza testami nie wykazało przypadków (jedyne trafienia to tools/dom-harness/png-diff-map.mjs i komentarz w i18n-unused-keys.mjs:54). Poprawka: rejestrować też nieużywalne głowy szablonów i konkatenacji w unexplained-calls.tsv.

## ZAKRES DIFFU
Zakres zgodny z allowlistą (12 plików, zob. ZMIANY/COMMIT). Brak zmian w gra/, locales/ i src/. Zmiana w i18n-keys.mjs to dwa `export` i komentarz, bez zmiany zachowania (potwierdzone przez testy i18n-parity, i18n-overlay, i18n-visible-text).

NASTĘPNY KROK: Obrona r2 (ten sam ID, ta sama gałąź) — poprawić findingi 1–3 (i 4–5 jako nity); wynik na nowym commicie wraca do Evaluatora r3. Decyzja właściciela wymagana tylko dla odstępstwa od U1, jeśli Operator nie zmieści narzędzia w ok. 150 liniach.

RUNDY: 2/5 (ocena r2; wynik FAIL — kolejna runda po poprawkach Obrony).

DEPLOY/PUSH: NIE WYKONANO
