# 16-obrona-r2 — R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224
GOAL: krótkie narzędzie podaje wiarygodną listę kluczy locales/ bez użycia, z podziałem na pewne i niepewne; niczego nie usuwa. Runda 2 Obrony: odpowiedź na zarzuty 1-5 Evaluatora r1 i ich naprawa.

ZMIANY/COMMIT:
- Commit: eab336d155a1e53dbdc817e76008029bd0fafe96 (gałąź lokalna claude-wip/d5-klucze-nieuzywane, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-klucze-nieuzywane). Poprzedni commit tematu: 187a73700. Baza: d86cc2de. Niewypchnięty.
- Pliki w commicie (allowlista, add konkretnych plików): src-tauri/frontend-v2/tools/i18n-unused-keys.mjs (284 → 361 linii), src-tauri/frontend-v2/tools/i18n-unused-keys.test.mjs (148 → 185 linii), runs/.../12-obrona-r1.md (dwa zdania, korekty R3), runs/.../keys.tsv (jeden wiersz: ttvw-zelazo), runs/.../unexplained-calls.tsv (kolumna origin), runs/.../summary.txt.
- Nie zmieniano: locales/, src/, gra/, gra-robocza/, tools/i18n-keys.mjs, workflow, Rust, istniejące testy.
- Ten raport (16-obrona-r2.md) leży w worktree bez commitu, jak 14-operator-r2.md w r2 Operatora, żeby SHA kodu był stabilny.
- Nie commitowano 14-operator-r2.md (cudzy raport Operatora, untracked). Zawiera starą wersję zdania „nie wyłoniono kluczy d/e należących do paneli”; wymaga poprawy przez Operatora albo orkiestratora.

WYNIK NARZĘDZIA (realny przebieg, 8 s, exit 0; summary.txt):
- klucze pl + en: 5059; klasa a 4649, b 0, c 406, d 3, e 1 (bez zmian względem r1).
- klasa d lub e, panel niepodłączony (zostaje): 1 (ttvw-zelazo, klasa e).
- pliki front osiągalne z src-tauri/frontend-v2/src/main.ts: 224 z 293.
- prefiksy: 216 (front 101, rust 115); bez klucza 160; z kluczem 56.
- wywołania tłumacza bez wyjaśnionego prefiksu: 150; szablony i konkatenacje z tekstem w stylu klucza bez czytelnej głowy: 10.

ODPOWIEDZI NA ZARZUTY EVALUATORA r1:

1. DO DECYZJI CZŁOWIEKA — rozmiar narzędzia wobec U1.
Stan: i18n-unused-keys.mjs 361 linii, test 185 linii, razem 546 (w r1: 284 + 148 = 432). Kryterium U1: „rząd 150 linii z testem”. Obrona nie ucięła narzędzia do 150, bo U2-U6 wymagają klas a-e z prefiksami, osiągalności z main.ts (pkt 2), pliku TSV, bramki U4 i testów; tych elementów nie da się zmieścić w ok. 150 liniach bez utraty zakresu. Przeniesienie walkera prefiksów do tools/i18n-keys.mjs wymagałoby zmiany tego pliku ponad „eksport funkcji bez zmiany zachowania” z allowlisty, więc Operator nie może tego rozstrzygnąć sam. Wzrost o 114 linii wynika z zarzutów 2 i 5 tej rundy; nie jest ukrytym dryfem.
Pytanie do właściciela: (a) zaakceptować narzędzie 361 + 185 linii; (b) dopuścić przeniesienie zbierania prefiksów i osiągalności do tools/i18n-keys.mjs (rozszerzenie allowlisty); (c) obciąć zakres. Obrona nie rekomenduje (c), bo zakres U2-U6 jest wymagany.

2. PRZYJMUJĘ — osiągalność z src/main.ts; ttvw-zelazo należy do techTreeView.ts.
Kod: tools/i18n-unused-keys.mjs — moduleSpecifiers (import, export … from, import(); importy typów pominięte), candidatesOf, reachableFrom(ENTRY), stała ENTRY = 'src-tauri/frontend-v2/src/main.ts', blok „Unconnected panel” w analyze (po przydziale klas).
Wynik: 224 z 293 plików front osiągalne. techTreeView.ts jest NIEosiągalny. portLevel2.ts też: nie ma importera w src/ ani w index.html, a main.ts nie importuje go statycznie ani dynamicznie. Nagłówek portLevel2.ts (linie 4-7) twierdzi import z main.ts, którego nie ma; to sprostowane w tym raporcie, plik nie został zmieniony. techTreeView.ts jest wymieniony tylko w komentarzach i w re-eksporcie portLevel2.ts:21.
ttvw-zelazo: keys.tsv, wiersz ttvw-zelazo: klasa e, kinds value-in-front, proposal: „keep: unconnected panel (stays): family ttvw- is used only by files src/main.ts does not reach: src-tauri/frontend-v2/src/ui/techTreeView.ts”. Rodzina ttvw- ma 59 użyć w techTreeView.ts (grep -c = 59) i żadnego w pliku osiągalnym. Kolumna evidence w TSV pokazuje tylko trzy pierwsze pliki (k01a-fundament.ts, k05b-chipy.ts, buildingAdapter.ts); techTreeView.ts:145 jest czwartym. Właściciel panelu jest w kolumnie proposal.
Sprostowanie: 12-obrona-r1.md, korekta R2 pkt 4, zdanie „W tym przebiegu nie wyłoniono kluczy d ani e należących do paneli” było BŁĘDNE. Poprawione w korekcie R3 tego pliku (commit eab336d155).
Klasa d (3 klucze) sprawdzona: turn-counter (rodzina turn-: użycie w k05a-fundament.ts, plik osiągalny), menu-quit (rodzina menu-: użycia m.in. w gamePauseMenu.ts i k07a-fundament.ts, pliki osiągalne), units-count (rodzina units-: brak kluczy klasy a, więc brak panelu). Wszystkie trzy zostają z propozycją „keep until checked”.
Zastrzeżenie: reguła rodziny (pierwszy segment z myślnikiem) jest heurystyką nad nazwami, nie dowodem przypisania; jest opisana w nagłówku narzędzia.
Obserwacja poza zakresem tematu: mainMenu.ts nie ma żadnego importera w src/ (kandydat na niepodłączony panel). Nie rozstrzygano tego tutaj.

3. PRZYJMUJĘ — kategoria w proposal() i test.
Kod: proposal(row) najpierw zwraca „keep: unconnected panel (stays) …”, gdy row.panel jest ustawione (tylko klasy d i e). Test „proposal text follows the class …” ma przypadek panelu. Nowy test „an unconnected panel: a family used only by files src/main.ts does not reach stays” sprawdza: pn-gone → panel [PANEL]; sh-orphan (rodzina w pliku osiągalnym) → orphan, bez panelu; lz-missing (moduł przez import()) → bez panelu; ty-gone (plik tylko przez import typu) → panel; brak main.ts w źródłach → brak panelu.
Wynik: node --test tools/i18n-unused-keys.test.mjs → 13/13, exit 0.

4. PRZYJMUJĘ (nit, U3) — zdanie o limicie prefiksów poprawione.
12-obrona-r1.md, odpowiedź 3 (linia 51): poprzednie „limit ok. 15 nie ma zastosowania, bo lista wyprowadzana ze źródeł” było błędne. Podstawą jest klauzula awaryjna U3: 216 prefiksów przekracza orientacyjne ok. 15, więc klasa c (406 kluczy) zostaje „niepewne” i jest opisana, a nie rozstrzygana. Prefiksy bez pokrycia są oznaczone, nie pominięte: prefixes.tsv, kolumna keys_with_prefix = 0 dla 160 z 216 (56 ma pokrycie); summary.txt: „with no key: 160”.

5. PRZYJMUJĘ (latentne) — nieużywalne głowy szablonów i konkatenacji.
Kod: frontPrefixes, add(n, head, origin, whole): szablon (lub konkatenacja, która jest tym samym origin template) z nieużywalną głową i tekstem pasującym do KEY_SHAPE = /\u0001-[a-z]/ (zmienna, po której stoi „-litera”) trafia do unknown z origin = 'template'. Nagłówek unexplained-calls.tsv: where, origin, code.
Test „a template or concatenation with a key-shaped text after a variable head is listed as unexplained”: `${p}-ui-x` oraz q + '-ui-y' dają dwa wpisy origin template; `<b>${v}</b>` i `${a}${b}` nie są listowane.
Realny przebieg: 10 wierszy origin = template (buildModeHud.ts:357 ×2, :361 ×2, :391, :395, :398; diplomacyTradeBasket.ts:1703; empireDetailPanel.ts:934, :935). Większość to fragmenty HTML i jest szumem przeglądowym; żaden nie został uznany za klucz. Podsumowanie rozdziela liczby: translator 150, template 10.

BRAMKI (worktree; kod po commicie eab336d155, pomiary po zmianach kodu):
- node --test tools/i18n-unused-keys.test.mjs tools/i18n-overlay.test.mjs tools/i18n-visible-text.test.mjs tools/i18n-parity.test.mjs (z src-tauri/frontend-v2): 37/37 ok, exit 0.
- npm run test:i18n: 7/7, exit 0.
- npm run typecheck: exit 0.
- npm run check: exit 0 (19 s).
- node tools/i18n-unused-keys.mjs --out <runs>: exit 0 (8 s); wynik w summary.txt.
- node tools/i18n/check-new-code-en.mjs --base d86cc2de092a1414e03ceed181b736e68ca9fa9f --head HEAD --mode error (z korzenia repo): 0 trafień, 550 dodanych linii w 3 plikach, exit 0. Bez --base: exit 2 (wymóg narzędzia, znany z r2 Operatora).
- git diff --check d86cc2de..HEAD: exit 0; git diff --check 187a737..HEAD: exit 0.
- Cargo: nie uruchamiano (brak zmian w Rust); brak katalogu .target do usunięcia.

BLOKADY:
- Brak blokad technicznych.
- DO DECYZJI CZŁOWIEKA (blokuje integrację, nie rundę): pkt 1 (U1, rozmiar 546 linii).
- Nadal otwarte z r1, nieobjęte zarzutami tej rundy: U4 — próbka 30 w klasie e jest niemożliwa (klasa e ma 1 klucz); r1 podała próbkę klasy a (kierunek przeciwny). Właściciel decyduje, czy to spełnia U4. Osobny temat: zaszyte etykiety „Żelazo” (techTreeView.ts:145, k01a-fundament.ts:721, buildingAdapter.ts:88).
- Atrybucja commita: użyto atrybucji z kontekstu sesji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>), a nie linii z dispatchu (Claude <noreply@anthropic.com>), tak jak w r2 Operatora. Linia z dispatchu pochodzi z treści skryptu. Claude-Session jak w dispatchu. Zmiana wymaga tylko zmiany wiadomości commita.

RUNDY: 2/5 (Obrona r2). Zarzuty Evaluatora r1: 5 pozycji, wszystkie z odpowiedzią.

NASTĘPNY KROK: Evaluator r2 i Final Control r2 na commicie eab336d155 (worktree wt-klucze-nieuzywane). Przed integracją: decyzja właściciela w pkt 1 (U1). Integracja wyłącznie orkiestratora.

DEPLOY/PUSH: NIE WYKONANO. Brak push, PR, merge, zmian w gra/ i gra-robocza/, uruchomień CI.
