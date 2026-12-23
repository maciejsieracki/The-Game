# 11-evaluator-r1 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223
GOAL: Dowiedzione i pilnowane testem, że en i pl mają zgodne klucze, zmienne, selektory i atrybuty, a jakość szkicu EN jest opisana listą konkretnych miejsc do decyzji właściciela.
ZMIANY/COMMIT: Oceniany commit 54e9b994b4c913f8f93ee86b43fc64a9c291d9c9 (baza fc5c5e753, jeden commit 54e9b994b na 99b5cdc28 dispatch). Diff względem bazy: 8 plików, +774/-7. Wszystko w allowliście lub w runs/: `src-tauri/frontend-v2/tools/i18n-parity.test.mjs` (nowy, 322 linie), `src-tauri/frontend-v2/tools/i18n-parity.exceptions.json` (nowy, 1 wpis), `locales/en/ui-diplomacy.ftl` (2 linie), `locales/en/ui-panels2.ftl` (5 linii), artefakty runs/ (00-dispatch, 10-operator-r1, k5-podejrzane-en.txt, k7-proba-100.tsv). Brak zmian w `gra/`, `.github/`, `locales/pl`, `package*.json`. `git diff --check` czysto. Zakres = allowlista. Nie commitowałem, nie pushowałem.

TESTY (mierzone w świeżym worktree na 54e9b994b, npm ci w src-tauri/frontend-v2):
- `node --test tools/i18n-parity.test.mjs`: 8/8 pass, exit 0. Diagnostyka: 4971 wywołań z literalnym kluczem, 19 niesprawdzonych (dynamiczne), zgodne z raportem operatora.
- Pełna komenda K6 `node --test $(find src tools -name '*.test.mjs')`: 226/226 pass, exit 0.
- `npm run test:i18n`: 7/7 pass, exit 0.
- `npm run harness:i18n`: WYNIK: PASS, exit 0 (wall 2003 ms, CPU 1896 ms).
- `npm run check`: exit 0.
- `cargo test` w `rust-port/i18n` (CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramce): 6 passed, exit 0.
- Liczby kluczy niezależnie: en 4707 (22 pliki), pl 4603 (21 plików), tylko en 104, wszystkie w en/data.ftl. Zgodne z raportem.
- K5 (lista): identicalToPl 61 zgadza się z niezależnym przeliczeniem (4 pozostałe wpisy o identycznej pierwszej linii to selektory wielowierszowe, nie różnica). Liczby Labour/Labor (case-insensitive: 120/18) i Defence/Defense (17/15) są zbliżone do raportu; drobna rozbieżność w Labour (113 vs 120) nie wpływa na wnioski.
- K7 (próba): plik ma 100 wierszy danych, klucze unikalne, wszystkie istnieją w en i pl, teksty PL/EN zgadzają się bajt w bajt z locales (100/100). Przeczytałem wszystkie 100 werdyktów: nie widzę błędu sensu, który operator przeoczył. Ziarno 20261223 podane, ale nie opisano kolejności kluczy ani algorytmu losowania, więc próby nie da się odtworzyć z samego pliku.
- Mutacje (6 w testach): każda czerwieni test z właściwym komunikatem. Analiza AST @fluent/bundle 0.19: func.args i narg obsługiwane poprawnie, term args z zmiennymi są składniowo niedozwolone, więc gałąź term w varsOf jest martwa, ale poprawna.

BLOKADY: brak blokad bramek. Ustalenie nr 1 jest wadą kryterium K2 w teście; wymaga poprawki operatora przed werdyktem PASS.

FINDINGS (ranking od najważniejszego):

1. [ważne, K2] `src-tauri/frontend-v2/tools/i18n-parity.test.mjs:164-166` — test wyłącza z kontroli kategorii liczebnikowych selektory czysto liczbowe (`[1]…[4] *[other]`), bo `PLURAL_CATEGORIES.has(k)` jest fałszywe dla kluczy '1','2'. Przez to test przechodzi, mimo że `pl/ui-values.ftl:12–32` (fpl-units, fpl-cities, fpl-queues) nie ma kategorii one/few/many i daje złą formę: dla n=22 wybiera `*[other]` i wypisuje „22 jednostek” zamiast „22 jednostki” (dla 22 kategoria CLDR to few). Kryterium K2 mówi wprost, że selektory liczebnikowe mają mieć kategorie wymagane w danym języku. Raport operatora zapisuje „K2 — zmienne zgodne … Kategorie: 1 wyjątek”, czyli stwierdza spełnienie, mimo że trzy selektory tego nie spełniają. Oczekiwana poprawka (w allowliście, bez zmian pl): (a) zmienić warunek w linii 166 tak, by selektor z kluczami liczbowymi i `*[other]` też był traktowany jako liczebnikowy; (b) dla każdego z trzech selektorów dodać wpis do `i18n-parity.exceptions.json` z uzasadnieniem (klucz np. `pl:fpl-units:numeric`, wymagany mechanizm „nieaktualny wpis = czerwony test” już istnieje, więc trzeba też dopasować funkcję sprawdzającą wyjątki); (c) w raporcie K2 napisać wprost „NIE SPEŁNIONE w pl dla fpl-*, do decyzji właściciela”, a nie „zgodne”. Zmiana pl/ui-values.ftl (np. selektor one/few/many/other jak w units-count) jest decyzją właściciela (K8), więc nie wpisywać jej w tym temacie.

2. [niski, K5/K8] `locales/en/ui-panels.ftl:115` (sld-overwrite-1), `locales/en/ui-panels2.ftl:19` (bmhd-zaloz-pierwsze-miasto-wybierz: «Załóż miasto»-styl „«…»”), `locales/en/ui-panels2.ftl:55` (bmhd-technologia) — w EN zostały polskie cudzysłowy «». Operator zamienił „ na “ (K8), ale nie zamienił « », a K5 liczy tylko „ i \". W tych samych plikach EN już używa “ ” (np. ui-panels2.ftl:52, 163). Oczekiwana poprawka: albo zamienić « » na “ ” w EN (przy tekstach rozbitych na klucze sprawdzić, że para otwierająca/zamykająca jest spójna z fragmentem w sąsiednim kluczu), albo wpisać te trzy linie do sekcji K5 jako kandydaty z decyzją właściciela. Brak też wzmianki o tym w raporcie („0 PO” dotyczy tylko „).

3. [uwaga, nie defekt] Test nie jest wpięty w CI. Krok `.github/workflows/frontend-v2.yml:56-57` uruchamia `npm run test:i18n` (tylko src/i18n/i18n.test.mjs), a lista `node --test` w :59-69 nie zawiera nowego pliku. Operator to zgłosił jako kandydata, zgodnie z dispatchem (.github poza allowlistą). Zostawiam jako decyzję właściciela, nie wlicza się do ustaleń wymagających poprawki.

4. [nit, K7] `k7-proba-100.tsv:1-2` — nagłówek podaje ziarno i zbiór (4603 klucze), ale nie opisuje kolejności kluczy ani algorytmu wyboru (np. Fisher-Yates vs indeks = floor(r*n)). Do poprawki: dopisać te dwa elementy do nagłówka, żeby próba była odtwarzalna.

5. [nit, K8] Zamiana „ na “ w en to zmiana glifu, nie znaczenia. Kryterium K8 wymienia przykłady („brakująca zmienna, literówka w kluczu”), a glif nie jest na liście. Uznaję za zgodne z duchem K8 (oczywisty błąd techniczny); odnotowuję, nie wymaga poprawki.

NASTĘPNY KROK: Operator R2 (ta sama gałąź, to samo ID): usunąć wyłączenie z `i18n-parity.test.mjs:164-166` albo objąć je wyjątkami z uzasadnieniem dla trzech selektorów fpl-*, uruchomić ponownie bramki K6, test:i18n, harness:i18n, check, cargo test; poprawić sekcję K2 w raporcie na „NIE SPEŁNIONE dla fpl-* (decyzja właściciela)”; ustalenie nr 2 rozstrzygnąć (zamiana « » albo wpis K5). Następnie Evaluator R2, Final Control.
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO
