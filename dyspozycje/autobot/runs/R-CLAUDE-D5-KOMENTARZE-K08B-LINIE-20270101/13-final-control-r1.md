STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOMENTARZE-K08B-LINIE-20270101
GOAL: Poz. 230: nieaktualne numery linii pinu w komentarzach harnessu run-k08b-rail (uwaga poz. 213) i w sąsiednich harnessach K08B.
ZMIANY/COMMIT: Stan oceniany: 62cd53d678634075936d2628342a6274d3e3baa5 (gałąź claude-wip/d5-k8ln). Baza 6038e76369 jest przodkiem stanu końcowego (merge-base = baza). Zakres zmian 6038e763..HEAD: 923bc9fe68, 62cd53d678 (plus dispatch 505a85471a). Pliki: src-tauri/frontend-v2/tools/dom-harness/{k08b-subs.mjs, mutate-k08b-rail.mjs, run-k08b-rail.mjs, run-k08b-title-pin.mjs, run-k08b-title.mjs} oraz katalog runu. Wszystkie w allowliście (*k08b* w dom-harness + katalog runu). gra/: 0 linii różnicy względem bazy. Brak zmian kodu wykonawczego (diff to komentarze, opisy sprawdzeń i ciągi opisowe mutantów/sprawdzeń). Worktree FC zdjęte po pomiarach; brak commitów i pushy z FC. origin nie ma gałęzi claude-wip/d5-k8ln (nic nie wypchnięto).
TESTY:
Tabela kryteriów (K1-K3 z dispatchu, bez dopisków rund, które nie wprowadzały dodatkowych kryteriów):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 (stan): każdy plik:linia w komentarzach/opisach 5 plików zmienionych zgodny z pinem 9b019a7d8 | Ręczny przegląd wszystkich odwołań cityPanel.ts:N / pin :N (129 linii z odwołaniami) względem `git show 9b019a7d8:gra/src/ui/cityPanel.ts`. Sprawdzone m.in.: 11948-11950 railCls; 11953 for-loop; 11954-11960 wnętrze pętli; 11969 else-if iconPx; 11965-11967 gałąź vertical; 11975-11981 klik; 11132 wywołanie renderCityIconRail; 11890 definicja CITY_PANEL_ICONS_LEFT; 9594-9612 renderOwnedBuildingsBar; 9607-9611 ścieżka klik/hover; 11848-11873 bloki title; 11941-11985 renderCityIconRail; 11987-12002 withW4TabCard. Wynik: wszystkie zgodne z treścią linii (pina). | spełnione |
| K1 (lista pełna stary→poprawny, 51 poz.) | Tabela znajduje się w raporcie Obrony (12-obrona-r1.md). Zgodnie z zakazem z dispatchu katalog raportów nie był czytany, więc zawartości tabeli FC nie zweryfikowało. Stan kodu (punkt powyżej) potwierdza, że poprawne numery są na HEAD. | nieweryfikowalne przez FC (powód: zakaz odczytu katalogu raportów); patrz ustalenie 2 |
| K2: harnessy K08B i verify-k08b-copies z identycznym wynikiem przed i po | Na stanie końcowym i na bazie 6038e763 (ta sama wersja node_modules, pin `--pin-dir` z `git archive 9b019a7d8 gra/src/ui`): run-k08b-rail.mjs 87 porównań, 0 różnic (oba); run-k08b-title.mjs 34/34 (oba); run-k08b-title-pin.mjs 65/65 (oba); verify-k08b-copies.mjs OK, fails 0 (oba). Pliki wyjściowe obu przebiegów porównane: identyczne. | spełnione |
| K3a: git diff --check czysto | `git diff --check 6038e763 HEAD` — rc 0, brak wyjścia. | spełnione |
| K3b: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 6038e763 --head HEAD --mode error --repo .` — "new-code-en: 0 hit(s); 0 warning(s); 51 in-scope added line(s) in 5 file(s) checked; own commits 3" — rc 0. Uwaga: 7 linii nosi znacznik `i18n-allow` (przewidziany przez bramkę dla tekstów pinu w asercjach); patrz uwaga 3. | spełnione |
| Allowlista | `git diff --name-status 6038e763 HEAD` — wszystkie ścieżki w *k08b* w dom-harness lub w katalogu runu. | spełnione |
| GRANICE: brak zmian w gra/ | `git diff 6038e763 62cd53d6 -- gra/ | wc -l` = 0. | spełnione |
| GRANICE: brak push/merge/PR | `git ls-remote origin claude-wip/d5-k8ln` — brak wyniku; FC nie wykonał push/merge/PR. | spełnione |
| Mutacje (wskazane w zarzucie 1) | `node tools/dom-harness/mutate-k08b-rail.mjs --pin-dir <pin> --tmp-dir <istniejący>` na bazie i na 62cd53d6: "23 mutacji, 22 zabitych, 1 równoważnych, 0 nieoczekiwanych"; jedyna EQUIV: scale-const. Poprawny wynik 22/1/0 potwierdzony na obu stanach. | rzecz pomiarowa, zgodna z odpowiedzią na zarzut 1 |
| Kontrola przyczyny 23/0 | `node tools/dom-harness/run-k08b-rail.mjs --pin-dir <pin> --v2 src/ui/cityPanel/k08b-rail.ts --tmp-dir <nieistniejący>` -> rc 1, Error: ENOENT mkdtemp. mutate-k08b-rail.mjs (linia 83) liczy każdy exit 1 jako ZABITA, więc błąd harnessu daje 23 zabite i 0 równoważnych. | potwierdzone |

Zarzut 3 (dowód pinu): pin 9b019a7d8 linia 11953 = `  for (const item of items) {`, linia 11954 = `const btn = el('button', ...)`. Poprawka obecna w 62cd53d678.
Zarzut 4 (dowód pinu): pin 11948 = `const railCls = vertical`, 11950 = `: 'civ-v-icon-rail';`. Poprawka obecna w 62cd53d678.
Zarzut 1 (dowód równoważności scale-const): pin 11952 definiuje iconPx; jedyne użycie iconPx w renderCityIconRail to gałąź `else if (iconPx > 0)` w linii 11969. Gałąź `else if (vertical)` (11965) wykonuje się przed nią, a dla `!vertical` iconPx = 0, więc scalePx nie wpływa na wynik. Równoważność potwierdzona.

BLOKADY: brak po stronie kodu. Ustalenia dotyczą pakietu raportu (niescommitowanego w wt-k8ln), nie stanu HEAD.

RUNDY: 1/10

NASTĘPNY KROK: Obrona poprawia pakiet raportu (ustalenia 1-2), bez zmian kodu; potem integracja przez orkiestratora po Final Control. Ustalenie 3 to uwaga, nie blokada.

DEPLOY/PUSH: NIE WYKONANO

ORZECZENIA PER ZARZUT:
1. NAPRAW. Zarzut trafny i zweryfikowany (22 zabite, 1 równoważna, 0 nieoczekiwanych na obu stanach; przyczyna 23/0 to błędny --tmp-dir). Wymagana korekta liczb w każdym miejscu raportu Operatora, w którym figuruje "23 zabite, 0 równoważnych".
2. NAPRAW. Poprawka kodu (odwołania plik:linia) na HEAD jest zweryfikowana. Pełna tabela 51 pozycji musi znaleźć się w raporcie Obrony; FC jej nie zweryfikowało (zakaz odczytu katalogu raportów).
3. NAPRAW (naprawione w 62cd53d678, zweryfikowane): run-k08b-rail.mjs:178 wskazuje 11953.
4. NAPRAW (naprawione w 62cd53d678, zweryfikowane): run-k08b-rail.mjs:176 wskazuje 11948-11950.

ODNOTOWANIA (nie blokują integracji):
- Nota 1 (narzędzie, poza K1-K3, już zgłoszona przez Obronę): mutate-k08b-rail.mjs traktuje każdy exit 1 harnessu jako zabicie, także błąd uruchomienia (ENOENT mkdtemp). Stan pre-existing, nie zmieniany w tym temacie.
- Nota 2: część komentarzy w zmienionych liniach pozostaje po polsku tylko w warstwie tekstów pinu (cytaty UI w asercjach); objęte znacznikiem i18n-allow zgodnie z mechanizmem bramki.
- Nota 3: siedem linii ze znacznikiem `i18n-allow` (footer.btn, footer.hint, footer.label, chrome.hint, owned.cfg-undef.label, owned.chev, owned.left.text) - przewidziany mechanizm bramki (gate: "allowed 7"), z powodem w treści znacznika.

ZAKRES OCENY: zmierzono stan 62cd53d678; zarzuty i odpowiedzi oceniono tylko na podstawie repo i wytworu. Katalog raportów nie był czytany.
