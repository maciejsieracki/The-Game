# 22-operator-r4 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę.
ZMIANY/COMMIT: jeden commit na gałęzi claude-wip/d5-resztki-46 (SHA w polu commit wyniku), baza 099b82819a. Allowlista zachowana. Zmienione pliki:
- locales/en/ui-panels2.ftl: tdne-epoka „Era” → „Era:”
- locales/en/ui-cards2.ftl: iar-epoka, war-epoka „Era” → „Era:”; nowy klucz tar-epoka-podtytul = „Era:” (tar-epoka zostaje „Era”, bo to etykieta komórki siatki)
- locales/en/ui-city.ftl: k04b-stock-epoka „Era” → „Era:”
- locales/pl/ui-cards2.ftl: nowy klucz tar-epoka-podtytul = „Epoka” (PL bez zmiany wyglądu)
- src-tauri/frontend-v2/src/ui/entityCards/technologyAdapter.ts:369: podpis używa tar-epoka-podtytul
- src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:477: enExpect „Era Bronze” → „Era: Bronze” (oczekiwanie zmienione przez R4)
- src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs: 5 nowych testów R4
- src-tauri/frontend-v2/tools/i18n-web-divergence.json: reason wpisu hex-liczba (odnośnik, nit 3)
Brak zmian w gra/ i WERSJE.md. Nie wykonano push, merge ani PR.

RUNDY: 4/5 (po tej rundzie zużyte 4 z 5)

## 1. Ustalenie 1 (ważne, R4): nazwa epoki w EN

Przed zmianą składane teksty dawały „Era Bronze” / „Era Stone” (bez dwukropka). Po zmianie (pomiar przez createI18n + localeSources, lang=en/pl):

| Miejsce w kodzie | Klucz | PRZED (EN) | PO (EN) | PL (bez zmian) |
|---|---|---|---|---|
| techDiscoveryNotice.ts:378, :551, :897 | tdne-epoka | Era Bronze / Era Stone | Era: Bronze / Era: Stone | Epoka Brąz / Epoka Kamienia |
| entityCards/technologyAdapter.ts:369 (podpis) | tar-epoka-podtytul (nowy) | Era Bronze | Era: Bronze | Epoka Brąz |
| entityCards/technologyAdapter.ts:347 (etykieta komórki) | tar-epoka | Era | Era (bez zmiany) | Epoka |
| entityCards/improvementAdapter.ts:251 | iar-epoka | Era Bronze | Era: Bronze | Epoka Brąz |
| entityCards/wonderAdapter.ts:137 | war-epoka | Era Bronze | Era: Bronze | Epoka Brąz |
| cityPanel/k04b-stock.ts:97 | k04b-stock-epoka | Era Bronze | Era: Bronze | Epoka Brąz |

Decyzja dla etykiety komórki: tar-epoka jest też etykietą wiersza siatki (technologyAdapter.ts:347, renderowana jako surowy tekst bez dwukropka). Sąsiednie etykiety tej siatki nie mają dwukropka (tar-koszt-nauki = „Science cost”, tar-poziom = „Level”), więc klucz zostaje „Era”, a podpis dostał osobny klucz z dwukropkiem.

Forma samodzielna: „X Age” (ttvw-braz = „Bronze Age”, spr-epoka-br-x0105-zu, ng-epoch-braz). Krótka forma „Bronze” (tdne-braz, EPOCH_LABEL w techDiscoveryNotice.ts:102) występuje wyłącznie po etykiecie („Era:”, „Advance to era:”, „Milestone — advance to era:”), więc nie jest formą samodzielną i zostaje.

Pełna lista miejsc, w których kod dokleja nazwę epoki po etykiecie (EN wynik po zmianie: wszystkie „Era: X”): techDiscoveryNotice.ts:378, :551, :897; technologyAdapter.ts:369; improvementAdapter.ts:251; wonderAdapter.ts:137; k04b-stock.ts:97. Miejsca bez nazwy epoki (liczba, fallback) są w sekcji 4.

## 2. Testy R5 (mutacje, każda w pliku tymczasowym, przywrócone)

- M1: tdne-epoka = „Era” (powrót do starej formy) → 1 test czerwony.
- M2: iar-epoka = „Era” → 1 test czerwony.
- M3: technologyAdapter.ts:369 z powrotem na tar-epoka → 1 test czerwony.
Po przywróceniu: 23/23 zielone.

## 3. Pozostałe ustalenia z FC r3

- Ustalenie 2 (nit, KOD-EN „jednostk”): NIE ZMIENIONE. Ostrzeżenia dotyczą identyfikatorów istniejących kluczy t() (k05b-jednostki.ts:130, :131, :134: k05b-jednostki-ruch-mapa, -ruch-bitwa, -widok-pola) oraz nazwy istniejącego pliku k05b-jednostki.ts w teście (i18n-resztki-46.test.mjs:59, :60). Zmiana wymagałaby zmiany nazw kluczy i pliku, czyli poza zakresem GOAL. Nie blokuje: KOD-EN EXIT 0, 0 trafień, 5 ostrzeżeń (bez zmiany liczby).
- Ustalenie 3 (nit, dokumentacja): ZROBIONE. Reason wpisu hex-liczba w tools/i18n-web-divergence.json cytował gra/src/battle/manualBattle.ts. Sprawdzone na pinie 9b019a7d8: ten plik nie zawiera tekstu „N hex” (tylko geometrię heksów), więc odnośnik zastąpiony: gra/src/ui/cityPanel.ts:8049-8053 (`${n} hex`) i gra/src/ui/empireDetailPanel.ts:4208 (`+${c.borderRadius} hex`).
- Ustalenie 4 (poza zakresem GOAL): NIE ZMIENIONE, do osobnego tematu: entityCards/unitAdapter.ts:186, :187, :197, :199; unitInfoCard.ts:299; empireDetailPanel.ts:4235 (`N hex` bez odmiany).

## 4. Residuum znalezione przy sprawdzaniu R4 (poza listą, NIE zmieniane, do decyzji FC)

- buildModeHud.ts:557: bmhd-epoka = „era” (małymi literami, bez dwukropka) + surowa wartość w.epokaWejscia w atrybucie title. Nie sprawdzone, czy to nazwa czy identyfikator.
- sciencePicker.ts:938: spr-epoka = „ERA” + nazwa, wielkie litery w nagłówku SVG („ERA BRONZE”). Forma nagłówka, nie składanie w tekście.
- Liczba zamiast nazwy („Era 2” itp.), nie składa nazwy epoki: buildingAdapter.ts:336 (bar-epoka + epochLabelNum), k05b-karty.ts:176, k07a-fundament.ts:254, k03-cards.ts:312 i k08e-karty-a.ts:124 (kcs-epoka / k08e-karty-a-epoka + mp.epoka).

## 5. Testy i bramki (pomiar na commicie tej rundy)

- node --test tools/dom-harness/i18n-resztki-46.test.mjs: 23/23 pass (było 18/18; +5 testów R4).
- Wszystkie *.test.mjs z src/ i tools/ (82 pliki, bez check-frontend-ci-paths): tests 778, pass 777, skipped 1, fail 0 (FC r3: 773; +5 nowych testów).
- npm run typecheck: EXIT 0.
- npm run check: EXIT 0 (verify-port-completeness: src=295 bez_wpisu=0; verify-repin-r4-exclusions: plików=33 niezgodnych=0).
- npm run test:i18n: EXIT 0.
- npm run harness:i18n: EXIT 0, WYNIK: PASS.
- harness:repin-ui3b (web = git archive 9b019a7d8 gra/src gra/data): EXIT 0. BAZA-ODSTEPSTW zaobserwowano=39 dopasowano=39 nieoczekiwanych=0 nieaktualnych=0; końcowe różnic=0, asercje pokrycia 55/55, błędów strony=0. Uwaga: wiersz rodzaju „ng” w logu pokazuje surowy licznik różnic=30 (rozjazdy przełączników K4 „Włączona”, bez związku z kluczami epok); końcowy wynik zielony, jak w FC r3. Nie analizowałem tego rodzaju głębiej, bo zmiana nie dotyka tych kluczy.
- harness:repin-ui2c: różnic=0. harness:repin-ui3c: różnic=0. harness:repin-ui3d: różnic=0.
- cargo test --locked --all-targets (rust-port/i18n, prywatny CARGO_TARGET_DIR w worktree): EXIT 0, 6 passed. Katalog target usunięty po bramce.
- tools/i18n/check-new-code-en.mjs --mode error --base 099b82819a: EXIT 0, 0 trafień, 5 ostrzeżeń (ustalenie 2).
- git diff --check: EXIT 0.

BLOKADY: brak. Bramek tylko CI (bridge-contract-cjs, frontend-v2.yml, tauri-*, msrv) nie uruchamiałem lokalnie; natywnej aplikacji Tauri nie uruchamiałem.

NASTĘPNY KROK: Evaluator r4 (ten sam TEMAT, to samo ID), następnie Final Control r4. Do decyzji FC: czy residuum z sekcji 4 wymaga osobnego tematu.

DEPLOY/PUSH: NIE WYKONANO
