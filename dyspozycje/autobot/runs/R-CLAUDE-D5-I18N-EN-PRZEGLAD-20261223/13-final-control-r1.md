# 13-final-control-r1 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223
GOAL: Jest dowiedzione i pilnowane testem, że en i pl mają zgodne klucze, zmienne, selektory i atrybuty, a jakość szkicu EN jest opisana listą konkretnych miejsc do decyzji właściciela.
ZMIANY/COMMIT: FC nie zmienił kodu i nie commitował. Zbadany stan: 06e306d55ebd4394e62485c271d2beabe9cbffdc (gałąź claude-wip/d5-i18n-en-przeglad; merge-base z bazą fc5c5e753 = baza). Zakres 9 plików, zgodny z allowlistą: runs/ tematu (5 plików: 00-dispatch, 10-operator-r1, 12-obrona-r1, k5-podejrzane-en.txt, k7-proba-100.tsv), locales/en/ui-diplomacy.ftl, locales/en/ui-panels2.ftl, src-tauri/frontend-v2/tools/i18n-parity.test.mjs, src-tauri/frontend-v2/tools/i18n-parity.exceptions.json. Brak zmian w gra/, .github/, locales/pl/.
TESTY: patrz tabela K1–K8 i bramki poniżej.
BLOKADY: brak blokad technicznych. Pozycje DO DECYZJI CZŁOWIEKA (sekcja niżej) zostają otwarte; K2 dla pl jest literalnie NIESPEŁNIONE i nie zostanie domknięte bez decyzji właściciela.
RUNDY: 1/5
NASTĘPNY KROK: pauza na decyzję właściciela w trzech pozycjach DO DECYZJI CZŁOWIEKA (pl fpl-*, wpięcie w CI, cudzysłów « w EN). Po decyzji integracja przez orkiestratora. Wykonanie tych zmian nie należy do tego tematu.
DEPLOY/PUSH: NIE WYKONANO

Metoda: świeży worktree FC na 06e306d55 (usunięty na końcu), npm ci w src-tauri/frontend-v2 tego worktree, cargo z prywatnym CARGO_TARGET_DIR (usunięty). Katalogu raportów runs/ nie czytałem (poza zapisem tego pliku). k5 i k7 zweryfikowałem pomiarem niezależnym; plik k7 czytałem tylko w nagłówku i porównałem kolejność z odtworzonym algorytmem.

## Orzeczenie per zarzut

1. NAPRAW. Zarzut potwierdzony w stanie przed poprawką. Test w tools/i18n-parity.test.mjs:168-180 wymaga kategorii CLDR dla selektorów liczbowych, a wyjątki są w i18n-parity.exceptions.json. Odpowiedź jest prawdziwa:
   - Negatywna kontrola checkParity(LOCALES, {}) zgłasza 7 naruszeń: en fpl-units, fpl-cities, fpl-queues (brak one); pl units-count (brak many); pl fpl-units, fpl-cities, fpl-queues (selektor [1]…[4] *[other] bez kategorii).
   - Potwierdzenie treściowe (Fluent, pl, fpl-units): n=22 → „22 jednostek”, n=23 → „23 jednostek”, n=25 → „25 jednostek”. Intl.PluralRules('pl').select(22) = few.
   - Treść pl pozostaje do decyzji właściciela (K8). Test już ją ujawnia.

2. DO DECYZJI CZŁOWIEKA (częściowo NAPRAW). Potwierdzone:
   - bmhd-zaloz-pierwsze-miasto-wybierz (ui-panels2.ftl:19) — « → “ naprawione w tym temacie (NAPRAW, cytat w obrębie klucza).
   - sld-overwrite-1 (ui-panels.ftl:115) i bmhd-technologia (ui-panels2.ftl:55) nadal mają «. grep -nF '«' locales/en → dokładnie te 2 linie. W fc5c5e753 było 3.
   - Zamykające » są w kodzie: src-tauri/frontend-v2/src/ui/saveLoadDialog.ts:330 (`${existing.label}»?`) i src-tauri/frontend-v2/src/ui/buildModeHud.ts:710 (`+ '»'`). Zamiana samego otwarcia dałaby niesparowany cudzysłów. Zmiana wymaga src/ poza allowlistą.

3. DO DECYZJI CZŁOWIEKA. Fakt potwierdzony: .github/workflows/frontend-v2.yml:56-57 uruchamia `npm run test:i18n`, który w src-tauri/frontend-v2/package.json:9 to `node src/i18n/i18n.test.mjs`. Lista node --test w liniach 60-69 nie zawiera tools/i18n-parity.test.mjs. Skutek: regresja parytetu nie blokuje CI. Wpięcie wymaga zmiany .github/, a ta jest poza allowlistą. Nic nie zmieniono.

4. NAPRAW. Nagłówek k7-proba-100.tsv (linia 3) opisuje algorytm. Odtworzenie niezależne: populacja en∩pl bez data.ftl = 4603; domyślne sortowanie JS; mulberry32(20261223); tasowanie Fisher-Yates od końca; pierwsze 100. Kolejność i zbiór są zgodne z plikiem 100/100.

## Tabela kryteriów końca (K1–K8, pomiar na 06e306d55)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 parytet kluczy, atrybutów, wartości pl/en | checkParity() z wyjątkami: 0 naruszeń. Liczby: en 4707, pl 4603, wspólne 4603, tylko en 104 (wszystkie w data.ftl, poza data.ftl 0), tylko pl 0 | spełnione (wyjątek data.ftl) |
| K2 zmienne w każdym komunikacie i wariancie, kategorie selektorów | Zmienne całych komunikatów i wariantów: 0 naruszeń. checkParity() bez wyjątków: 7 naruszeń (lista w zarzucie 1). | NIESPEŁNIONE literalnie w 7 selektorach. 3 pl fpl-* są treściowo błędne (22 → „jednostek”), decyzja właściciela. pl units-count (*other = many dla liczb całkowitych) i en fpl-* ([1] = one dla liczb całkowitych) są zgodne w treści, ale nie literalnie. Wyjątki jawne. |
| K3 zgodność t('klucz', {…}) z kodem | checkCode(): 4971 literalnych wywołań sprawdzonych, 0 naruszeń. 19 niesprawdzonych (klucz dynamiczny), wypisane przez test | spełnione |
| K4 składnia, Junk, duplikaty | Parser: 0 Junk, 0 błędów składni, 0 zdublowanych kluczy. FluentBundle.addResource: 0 błędów (en i pl) | spełnione |
| K5 podejrzane EN | Pomiar niezależny skryptem (nie czytałem listy z runs/): wartość identyczna z PL, z literami: 61 (skróty, nazwy, wyrazy wspólne; przejrzane, wyjątek to „Polski” w language-name-pl, endonim). Polskie znaki: 0. „ (dolny): 0. « »: 2 (zarzut 2). Polskie wyrazy z listy: 0. Puste wartości: 0. Rozjazd HTML: 0. Rozjazd emoji: 0. Rozjazd końcowej interpunkcji: 31 (głównie skróty, kosmetyka). Proste cudzysłowy "…" w wartościach: 12 linii (styl). | spełnione jako pomiar. Kandydaty do decyzji: « (2), „Polski”, skróty PN i PW zostają po polsku, Labor/Labour (sekcja uwag), proste cudzysłowy. |
| K6 test node --test, co najmniej 4 mutacje | node --test $(find src tools -name '*.test.mjs'): 227/227 pass, exit 0. tools/i18n-parity.test.mjs: 9/9 pass, w tym 7 mutacji (K1 usunięty klucz, K2 zmienna w wariancie, K2 brak [few], K2 selektor liczbowy bez wyjątku, K4 Junk, K4 duplikat, K2+K3 zmieniona zmienna) | spełnione |
| K7 próba 100 komunikatów (ziarno) | Populacja 4603, odtworzona niezależnie; kolejność i zbiór 100/100 zgodne z plikiem (zarzut 4). Przegląd FC 100 par PL/EN: 0 błędów sensu; 1 luźny idiom (wiersz 33, „im dalej w las”); wiersz 29 ma „Labor”, wiersze 38, 71, 78 mają „Labour” (niespójność terminu); wiersz 70 ma proste cudzysłowy | spełnione jako próba odtwarzalna. Uwaga terminologiczna do listy kandydatów. |
| K8 zmiany w locales/en tylko techniczne; pl bez zmian | git diff fc5c5e753 HEAD -- locales/: 8 zmienionych linii w en (ui-diplomacy.ftl 2, ui-panels2.ftl 6). Wszystkie to zamiana glifu cudzysłowu („ → “, « → “). Jedna linia (bmhd-indywidualne-to-nie-jest) traci ukośnik `\"`. Brak zmian kluczy, zmiennych i znaczenia. locales/pl: 0 zmian | spełnione. Zmiany typograficzne przyjmuję jako techniczne (granica K8). |

## Bramki (06e306d55)

- node --test $(find src tools -name '*.test.mjs'): 227/227 pass.
- npm run test:i18n: exit 0, 7/7.
- npm run harness:i18n: WYNIK: PASS.
- npm run check: exit 0.
- Crate rust-port/i18n, cargo test (locales zmienione): 6 passed, 0 failed, exit 0. Prywatny CARGO_TARGET_DIR usunięty.
- git diff --check fc5c5e753 HEAD: czysto.
- Zakres: 9 plików w allowliście. gra/: 0. .github/: 0. locales/pl/: 0.

## Uwagi (nie są defektami tego wytworu, nie blokują)

- Labor/Labour w EN: „Labor” 16 razy, „Labour” 84 razy (grep \b). Kandydat do decyzji terminologicznej (K8).
- Proste cudzysłowy "…" w 12 liniach EN, przy użyciu “ ” w reszcie. Styl, kandydat.
- Skróty PN i PW zostają po polsku w EN (w liście identycznych są też HP, Prod.). Kandydat do decyzji.
- language-name-pl = „Polski” to endonim. Prawdopodobnie zamierzony, do potwierdzenia.
- Wpięcie testu do CI (zarzut 3): bez niego parytet nie jest bramkowany w CI.
- Odpowiedzi w zarzucie 1 podają „inne warianty dają 2-5/100” dla algorytmu próby. Nie weryfikowałem, nie ma to wpływu na orzeczenie.

## DO DECYZJI CZŁOWIEKA

a) pl/ui-values.ftl: fpl-units, fpl-cities, fpl-queues (selektor [1]…[4] *[other], bez one/few/many). Dla 22–24, 32–34, 102–104 daje błędną formę. pl/common.ftl units-count: brak [many] (wyjątek: *other = many dla liczb całkowitych). Zmiana pl jest poza K8.
b) locales/en/ui-panels.ftl:115 (sld-overwrite-1) i locales/en/ui-panels2.ftl:55 (bmhd-technologia): « wymaga zmiany src (saveLoadDialog.ts:330, buildModeHud.ts:710) poza allowlistą.
c) .github/workflows/frontend-v2.yml: wpięcie tools/i18n-parity.test.mjs do CI, poza allowlistą.
d) Kandydaty EN: Labor/Labour, proste cudzysłowy, PN/PW, „Polski”.

## Usunięcie

Worktree FC (fc-18N-EN-PRZEGLAD-20261223-r1) usunięto po raporcie. Cargo target usunięty.

PODSUMOWANIE: wytwór spełnia to, co deklaruje. Cztery zarzuty: dwa NAPRAW (1, 4), jeden częściowo NAPRAW z pozostałą decyzją (2), jeden DO DECYZJI CZŁOWIEKA (3). Bez fałszywych tez w odpowiedziach. Nie ma zmian do wykonania przez Operatora przed integracją. K2 dla pl wymaga decyzji właściciela.
