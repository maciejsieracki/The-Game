STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-PL-20261223
GOAL: Teksty fpl-units, fpl-cities i fpl-queues mają poprawną polską odmianę dla każdej liczby, a pozostałe błędy odmiany są policzone i opisane.
ZMIANY/COMMIT: Final Control nie zmienia kodu ani gałęzi. Badany stan: d8eefca0c36cf350b05fbe32d99696a296c98efa (gałąź claude-wip/d5-odmiana-pl), merge-base z bazą 1d80974c8 = baza. Zakres względem bazy (9 plików): locales/pl/ui-values.ftl; src-tauri/frontend-v2/src/ui/formatPlOdmiana.test.mjs (nowy); src-tauri/frontend-v2/src/ui/i18nValues.test.mjs (komentarz K4 + test); src-tauri/frontend-v2/tools/i18n-parity.exceptions.json (3 usunięte wpisy pl:fpl-*); dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-PL-20261223/ (00, 10, 12, 14, 16). Poza allowlistą: brak. formatPlI18n.ts jest identyczny z bazą (blob bafab447 = git rev-parse 1d80974c8:...; git diff pusty). Brak zmian w gra/, Rust, Cargo, WERSJE.md. Worktree FC (d8eefca0c) usunięty po pomiarach; mutacja wykonana w nim i cofnięta.

DISPATCH: w 00-dispatch.md (45 linii, RUNDA 1/5) nie ma dopisków rund z dodatkowymi kryteriami; kryteria końca to K1–K6 z dispatchu.

ZARZUTY (rozstrzygnięcie):
1. NAPRAW (już wykonane w d8eefca0c). Zmiana komentarza w formatPlI18n.ts jest cofnięta do stanu bazy; plik nie jest w diffie względem 1d80974c8. Uzasadnienie: count() przyjmuje n: number, shown: String(n), więc allowlista (tylko gdy $n nie jest liczbą) nie dopuszcza zmiany. Residuum (DO DECYZJI CZŁOWIEKA, poza allowlistą): komentarz formatPlI18n.ts:2 „PL output equals formatPl” jest po K1 nieprawdziwy. Web src-tauri/frontend-v2/src/ui/formatPl.ts:3 (= pin gra/src/ui/formatPl.ts) daje „22 jednostek”, port „22 jednostki”. Poprawka wymaga zgody właściciela na zmianę komentarza poza allowlistą.
2. NAPRAW (lista K5 uzupełniona). Wszystkie pięć kluczy z zarzutu są w tabelach: ui-city.ftl:100 (poz. 49), ui-city3.ftl:508 (poz. 50), ui-city2.ftl:254 (poz. 51), ui-hud.ftl:61 (poz. 52), ui-hud.ftl:68 (poz. 53); tekst linii potwierdzony. Dopisano też edpl-prog-i-t-kultury ui-empire.ftl:534 (poz. 54) i edpl-pracy-tax-podatku ui-empire.ftl:95 (poz. 55); „Podatku” w ui-empire.ftl:98 i :102 dopisano do poz. 47 i 48. Kompletność zmierzona niezależnie (patrz tabela K5): każda linia locales/pl z placeholderem przed słowem jest albo w tabeli A/B, albo w klasie wykluczeń (skróty niezmienne, przyimki i spójniki, pkt/Sz/PW/PN, „tury(n)” wybierane w src, etykiety danych, ikony, probe). Nie znaleziono liczebnika ani rzeczownika liczonego poza listą.

TABELA KRYTERIÓW KOŃCA (K1–K6), pomiar na d8eefca0c:
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
| K1a: trzy klucze pl z kategoriami one/few/many/other | rg -n '\[one\]|\[few\]|\[many\]|\*\[other\]' locales/pl/ui-values.ftl → linie 13–16, 19–22, 25–28; kategorie zgodne z CLDR pl | spełnione |
| K1b: wyniki dla liczb z punktu 2 i zakres 0…1000 | node --test src/ui/formatPlOdmiana.test.mjs → tests 6, pass 6, fail 0. Test K1 sprawdza 0,1,2,4,5,11,12,14,21,22,25,101,102,112,122 przez formatJednostkiCount z formatPlI18n.ts; test K1/K2 sprawdza wszystkie całkowite 0…1000 dla units, cities, queues; oracle CLDR zgodny z Intl.PluralRules('pl') dla 0…1000 | spełnione |
| K1c: test czerwony przy mutacji (wymóg REGUŁY PRZECIW SAMOOSZUKIWANIU) | FC w swoim worktree zmienił formę [few] w ui-values.ftl:14 na „jednostek” (many). Wynik: 4 z 6 testów NOT OK, komunikat „formatJednostkiCount wrong for n=2, 3, 4, 22, 23, 24, 32, 33, 34, 42, 43, 44”. Cofnięcie (git checkout): 6/6 pass | spełnione |
| K1d: wartości ułamkowe i ujemne „jeśli mogą wystąpić” | Nie testowano (zgodnie z raportem Operatora). Odczytane wywołania: armyStackHud.ts:284 (st.unitCount), armyListHud.ts:193, 242 (a.unitCount), armyMergePanel.ts:296, 300 (below), cityUnitPick.ts:179 (stackCount), cityListHud.ts:255–256 (cities.length, activeQueues). Nie znaleziono źródła ułamkowego. Całkowitości nie gwarantuje typ TS (number), więc to ocena, nie pomiar | spełnione warunkowo (nota, nie blokuje) |
| K2: bajtowa zgodność z bazą poza listą różnic | test „K2: against the base…” (formatPlOdmiana.test.mjs): zbiór zmienionych liczb 0…1000 = zbiór liczb dotąd błędnych, liczność 267 dla każdego z pięciu etykiet (EXPECTED_CHANGED = 267 = całkowite z kategorią few i n > 4). Pass | spełnione |
| K3: wpisy pl:fpl-* usunięte; en bez zmian; parity zielona | git diff 1d80974c8 HEAD -- tools/i18n-parity.exceptions.json → usunięte 3 linie pl:fpl-units/cities/queues:numeric; en:fpl-* nietknięte. node --test obejmuje tools/i18n-parity.test.mjs: 289/289 pass | spełnione |
| K4: świadome odstępstwa od weba jawnie, z powodem i datą, tylko fpl | src-tauri/frontend-v2/src/ui/i18nValues.test.mjs:26–31 (decyzja właściciela 2026-12-23, rejestr D5 poz. 25; deviatesFromWeb tylko dla few i n > 4). harness:i18n → WYNIK: PASS, RC 0. harness:newgame → RC 0, oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0 | spełnione |
| K5: inne błędy odmiany policzone i opisane; >15 → lista; locales bez zmian poza fpl-* | git diff --stat 1d80974c8 HEAD -- locales/ → tylko ui-values.ftl. Lista 55 kandydatów (tabela A 43, tabela B 12) w 14-operator-r2.md. Kontrola kompletności: rg -n -P '\{ ?\$\w+ ?\} +\p{L}' locales/pl/ → 217 linii, 237 wystąpień; 15 linii to selektory fpl-* i probe; reszta: każda linia w tabeli albo w klasie wykluczeń (patrz zarzut 2). Wieloliniowe wartości i placeholder bez spacji przed słowem: 0 | spełnione (lista; liczby metody w raporcie do poprawy, patrz uwagi) |
| K6: CI na gałęzi | Wymaga pusha przez dział; poza zakresem FC | NIE DA SIĘ ZMIERZYĆ w tej sesji (NIE WYKONANO) |

BRAMKI (świeży npm ci w worktree FC, d8eefca0c):
- typecheck (tsc --noEmit): RC 0.
- check (self-test, check-no-logic-imports, verify-pin-copies, verify-repin-ui2/ui3/r4): RC 0, niezgodnych=0.
- test:i18n: RC 0, pass 7, fail 0.
- harness:i18n: WYNIK: PASS, RC 0.
- harness:newgame: RC 0 (wynik jak w K4).
- node --test wszystkich 39 plików *.test.mjs w src i tools: tests 289, pass 289, fail 0.
- git diff --check 1d80974c8 HEAD: OK.
- cargo: nie dotyczy (brak zmian w Rust i Cargo w zakresie).
Uwaga procesowa: pierwsza próba bramek w katalogu wspólnym nie przeszła (brak /usr/bin/time); bramki powtórzono w izolowanym logu, wyniki powyżej z powtórki.

DO DECYZJI CZŁOWIEKA (nie blokują integracji dwóch pozostałych punktów; nie są błędami tej rundy):
a) formatPlI18n.ts:2 — komentarz „PL output equals formatPl” jest nieprawdziwy po K1. Zmiana komentarza wymaga zgody na poszerzenie allowlisty albo akceptacji stanu.
b) Pozycje językowe 2–4 (rozstrzygnięcie właściciela tekstów): poz. 49 i 50 („obywatela/t” dziś, dla 2–4), poz. 52 („obywateli”), poz. 53 („wiernych”): ten sam rzeczownik i kategoria liczby dają w dwóch miejscach różne oczekiwania (49 zaakceptowane przez zarzut, 52 uznane za błędne); oraz poz. 4, 7, 16, 20–21, 33, 37, 48.
c) Poz. 54 — czy jednostką są „punkty kultury” (wtedy „pkt” niezmienne) czy „kultura”.
d) Poz. 13 (dddy-lacznie-turns-przez-turns2, ui-panels2.ftl:192) — Operator nazywa znak „¤” prawdopodobną literówką. Sprawdzone: ¤ (U+00A4) występuje w tym samym pliku jako znak waluty w kluczach dnml-* (ui-panels2.ftl:149–180), więc to raczej symbol waluty do podstawienia. Hipoteza literówki jest nieuzasadniona; właściciel tekstów powinien potwierdzić, co ¤ zastępuje.
e) Zmiany src/ dla wszystkich 55 kluczy (wywołania String(...) lub napis-literał) — osobna pozycja z własnym dispatchem, poza zakresem tej rundy.

UWAGI (nie blokują, bez rundy):
- Liczby metody w 14-operator-r2.md („227 trafień”, „15 selektorów”, „212 przejrzanych”) nie odtwarzają się: ten sam grep daje 217 linii / 237 wystąpień, po odjęciu 15 linii selektorów zostaje 202 linie. Kompletność wynika z kontroli linia po linii, nie z tych liczb; liczby poprawić przy następnym dotknięciu raportu.
- Kontrola liczebna: w 6 odczytanych wywołaniach nie ma wartości ułamkowych; shown: String(n) dałoby kropkę (1.5), co raport słusznie oznacza jako poza zakresem.
- Raport Operatora ma w pierwszej części „ustalenie 2/3” z decyzją NAPRAW dla formatPlI18n.ts; aneks obrony r2 tę decyzję koryguje (cofnięcie). Wynik końcowy: stan zgodny z aneksem.

BLOKADY: brak blokad FC. K6 nie da się zmierzyć w tej sesji (CI po pushu przez dział).
RUNDY: 2/5 (Final Control, runda 2). Limit nie przekroczony.
NASTĘPNY KROK: orkiestrator przekazuje właścicielowi pozycje DO DECYZJI (a–d) i decyduje o pozycji e (src/). Bez poprawek kodu w tej rundzie. Integracja i READY_FOR_DEPLOY poza FC.
DEPLOY/PUSH: NIE WYKONANO
