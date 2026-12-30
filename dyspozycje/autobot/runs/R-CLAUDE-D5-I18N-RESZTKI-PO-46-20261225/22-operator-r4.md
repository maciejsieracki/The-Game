# 22-operator-r4 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: FAIL w ocenie Evaluatora r4 (23-evaluator-r4.md). Korekta wykonana przez Obronę r4, patrz 24-obrona-r4.md (ta sama runda 4, to samo ID).
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę.
ZMIANY/COMMIT: commit tej rundy: patrz 24-obrona-r4.md (commit Obrony r4 na gałęzi claude-wip/d5-resztki-46). Baza wip: e5fad4d3f (dopisek działu 2026-12-30). Allowlista: rozszerzona przez dział o src-tauri/frontend-v2/src/ui/entityCards/technologyAdapter.ts (dopisek 2026-12-30, pkt 1); pozostałe pliki spoza allowlisty nie są zmieniane. Zmienione pliki tej rundy (stan po korekcie Obrony r4):
- locales/en/ui-panels2.ftl: tdne-epoka „Era” → „Era:”
- locales/en/ui-cards2.ftl: bar-epoka „Era” → „Era:” (korekta Obrony r4, zarzut 1); iar-epoka, war-epoka „Era” → „Era:”; tar-epoka = „Era” (etykieta komórki siatki, bez zmiany); nowy klucz tar-epoka-podtytul = „Era:” (podpis technologii)
- locales/en/ui-city.ftl: k04b-stock-epoka „Era” → „Era:”
- locales/en/ui-city2.ftl: k05b-karty-epoka „Era” → „Era:” (korekta Obrony r4, zarzut 2)
- locales/pl/ui-cards2.ftl: nowy klucz tar-epoka-podtytul = „Epoka” (tar-epoka = „Epoka”, bez zmiany wyglądu)
- src-tauri/frontend-v2/src/ui/entityCards/technologyAdapter.ts:369: podpis używa tar-epoka-podtytul (plik na allowlist po rozszerzeniu działu)
- src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:477: enExpect „Era Bronze” → „Era: Bronze” (oczekiwanie zmienione przez R4)
- src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs: sekcja R4 przepisana (korekta Obrony r4, zarzut 5)
- src-tauri/frontend-v2/tools/i18n-web-divergence.json: reason wpisu hex-liczba (odnośnik, nit 3)
Brak zmian w gra/ i WERSJE.md. Nie wykonano push, merge ani PR.

RUNDY: 4/5 (po tej rundzie zużyte 4 z 5)

## 1. Ustalenie 1 (ważne, R4): nazwa epoki w EN

Przed zmianą składane teksty dawały „Era Bronze” / „Era Stone” (bez dwukropka). Po zmianie (pomiar przez createI18n + localeSources, lang=en/pl):

Pełna lista miejsc, w których kod dokleja nazwę epoki po etykiecie (stan po korekcie Obrony r4, zmierzone grepem `tx|t|i18nT('…epoka…')} ${` w src/ui):

| Miejsce w kodzie | Klucz | PRZED (EN) | PO (EN) | PL (bez zmiany) |
|---|---|---|---|---|
| techDiscoveryNotice.ts:378, :551, :897 | tdne-epoka | Era Bronze / Era Stone | Era: Bronze / Era: Stone | Epoka Brąz / Epoka Kamienia |
| techTreeView.ts:615 | ttvw-epoka (siatka drzewka) | Era: Bronze | Era: Bronze (bez zmiany; T1 w teście) | Epoka Brązu |
| entityCards/technologyAdapter.ts:369 (podpis) | tar-epoka-podtytul | Era Bronze | Era: Bronze | Epoka Brąz |
| entityCards/technologyAdapter.ts:347 (etykieta komórki) | tar-epoka | Era | Era (bez zmiany) | Epoka |
| entityCards/improvementAdapter.ts:251 | iar-epoka | Era Bronze | Era: Bronze | Epoka Brąz |
| entityCards/wonderAdapter.ts:137 | war-epoka | Era Bronze | Era: Bronze | Epoka Brąz |
| entityCards/buildingAdapter.ts:336 | bar-epoka + epochLabelNum | Era Bronze | Era: Bronze (fallback buildingAdapter.ts:91: „Era: 4”) | Epoka Brąz |
| cityPanel/k04b-stock.ts:97 | k04b-stock-epoka | Era Bronze | Era: Bronze | Epoka Brąz |
| cityPanel/k05b-karty.ts:176 | k05b-karty-epoka + .toLowerCase() | Era bronze | Era: bronze (DOM); na ekranie ERA: BRONZE (k02-styles.ts:801 text-transform:uppercase) | Epoka brąz |

Decyzja dla etykiety komórki: tar-epoka jest też etykietą wiersza siatki (technologyAdapter.ts:347). Sąsiednie etykiety tej siatki nie mają dwukropka (tar-koszt-nauki = „Science cost”, tar-poziom = „Level”), więc klucz zostaje „Era”. Podpis ma osobny klucz tar-epoka-podtytul = „Era:” (dopisek działu 2026-12-30, pkt 1).

Decyzja dla k05b-karty.ts:176: `.toLowerCase()` zostaje (dopisek działu 2026-12-30, pkt 2; web: gra/src/ui/cityPanel.ts:7305 przy pinie 07d2fbd72, :7201 przy pinie 9b019a7d8). Klucz EN to „Era:”.

Forma samodzielna: „X Age” (ttvw-braz = „Bronze Age”, spr-epoka-br-x0105-zu, ng-epoch-braz). Krótka forma „Bronze” (tdne-braz, EPOCH_LABEL w techDiscoveryNotice.ts:102) występuje wyłącznie po etykiecie („Era:”, „Advance to era:”, „Milestone — advance to era:”), więc nie jest formą samodzielną i zostaje.

## 2. Testy R5 (mutacje, przywrócone)

Wyniki mutacji po korekcie Obrony r4 (każda na kopii pliku, przywrócona): bar-epoka = „Era” → 2 testy czerwone; k05b-karty-epoka = „Era” → 3 czerwone; tar-epoka-podtytul z powrotem na tar-epoka w technologyAdapter.ts:369 → 3 czerwone; tdne-epoka = „Era” → 2 czerwone. Po przywróceniu: 24/24 zielone. Pełny opis w 24-obrona-r4.md.

## 3. Pozostałe ustalenia z FC r3

- Ustalenie 2 (nit, KOD-EN „jednostk”): NIE ZMIENIONE. Ostrzeżenia dotyczą identyfikatorów istniejących kluczy t() (k05b-jednostki.ts:130, :131, :134: k05b-jednostki-ruch-mapa, -ruch-bitwa, -widok-pola) oraz nazwy istniejącego pliku k05b-jednostki.ts w teście (i18n-resztki-46.test.mjs:59, :60). Zmiana wymagałaby zmiany nazw kluczy i pliku, czyli poza zakresem GOAL. Nie blokuje: KOD-EN EXIT 0, 0 trafień, 5 ostrzeżeń (bez zmiany liczby).
- Ustalenie 3 (nit, dokumentacja): ZROBIONE. Reason wpisu hex-liczba w tools/i18n-web-divergence.json cytował gra/src/battle/manualBattle.ts. Sprawdzone na pinie 9b019a7d8: ten plik nie zawiera tekstu „N hex” (tylko geometrię heksów), więc odnośnik zastąpiony: gra/src/ui/cityPanel.ts:8049-8053 (`${n} hex`) i gra/src/ui/empireDetailPanel.ts:4208 (`+${c.borderRadius} hex`).
- Ustalenie 4 (poza zakresem GOAL): NIE ZMIENIONE, do osobnego tematu: entityCards/unitAdapter.ts:186, :187, :197, :199; unitInfoCard.ts:299; empireDetailPanel.ts:4235 (`N hex` bez odmiany).

## 4. Residuum znalezione przy sprawdzaniu R4 (poza listą, NIE zmieniane)

- buildModeHud.ts:557: bmhd-epoka = „era” (małymi literami, bez dwukropka) + surowa wartość w.epokaWejscia w atrybucie title. Nie sprawdzone, czy to nazwa czy identyfikator.
- sciencePicker.ts:938: spr-epoka = „ERA” + nazwa, wielkie litery w nagłówku SVG („ERA BRONZE”). Forma nagłówka, nie składanie w tekście; wyjątek w strażniku (GUARD_EXCEPTIONS).
- Liczba zamiast nazwy („Era 2” itp.), nie składa nazwy epoki: k07a-fundament.ts:254, k03-cards.ts:312, k08e-karty-a.ts:124, k05b-jednostki.ts:194/196 (kcs-epoka / k08e-karty-a-epoka / k05b-jednostki-epoka-2 + mp.epoka), oraz fallbacki liczbowe k01a-fundament.ts:726, k04b-stock.ts:94, k06b-kolejki.ts:419, buildingAdapter.ts:91.

## 5. Testy i bramki

Wyniki Operatora r4 z przed korekty (tabela „Testy i bramki” z tej rundy) są nieaktualne: zostały zastąpione pomiarami Obrony r4 zapisanymi w 24-obrona-r4.md (sekcja „Bramki”), wykonanymi na stanie po korekcie.

BLOKADY: brak nowych. Bramek tylko CI (bridge-contract-cjs, frontend-v2.yml, tauri-*, msrv) nie uruchamiano lokalnie; natywnej aplikacji Tauri nie uruchamiano.

NASTĘPNY KROK: Evaluator r5 (ten sam TEMAT, to samo ID), następnie Final Control.

DEPLOY/PUSH: NIE WYKONANO

## KOREKTA OBRONY R4 (zarzuty 1–5 Evaluatora r4, 23-evaluator-r4.md)

- Zarzut 1 PRZYJMUJĘ: bar-epoka EN = „Era:” (locales/en/ui-cards2.ftl:4), wynik „Era: Bronze” w buildingAdapter.ts:336.
- Zarzut 2 PRZYJMUJĘ w części klucza: k05b-karty-epoka EN = „Era:” (locales/en/ui-city2.ftl:91). `.toLowerCase()` w k05b-karty.ts:176 zostaje zgodnie z dopiskiem działu (pkt 2); test to opisuje (i18n-resztki-46.test.mjs, sekcja „k05b-karty”).
- Zarzut 3 PRZYJMUJĘ: poprzednia wersja tej korekty („tar-epoka-podtytul WYCOFANY”, technologyAdapter.ts przywrócony do bazy) była błędna wobec dopisku działu. Przywrócono osobny klucz tar-epoka-podtytul: EN „Era:”, PL „Epoka” (locales/en/ui-cards2.ftl:118, locales/pl/ui-cards2.ftl:118); technologyAdapter.ts:369 używa tar-epoka-podtytul; tar-epoka (:347) zostaje „Era” w EN i „Epoka” w PL. Plik technologyAdapter.ts jest na allowliście po rozszerzeniu działu.
- Zarzut 4 PRZYJMUJĘ: lista miejsc w sekcji 1 jest uzupełniona o buildingAdapter.ts:336 i k05b-karty.ts:176 (oraz techTreeView.ts:615 jako składanie z ttvw-epoka). Zdanie „Allowlista zachowana” jest fałszywe i usunięte (allowlista rozszerzona przez dział, patrz nagłówek). Zdanie „buildingAdapter.ts:336 nie składa nazwy epoki” było fałszywe; składa „Era: Bronze”.
- Zarzut 5 PRZYJMUJĘ: sekcja R4 testu przepisana: SITES obejmuje każde miejsce z listy (source pin + wynik EN i PL, z tym samym kluczem i funkcją co w kodzie); strażnik źródła wykrywa każdą kompozycję „tx(epoka-key)} ${nazwa}” w src/ui (w tym esc(), np. techTreeView.ts:615) i wymaga, by była na liście, a jej etykieta EN kończyła się dwukropkiem; dodatkowo wykrywa literalne „Era ” przed nazwą. Mutacje bar-epoka, k05b-karty-epoka, tar-epoka-podtytul, tdne-epoka czerwone (patrz sekcja 2).
