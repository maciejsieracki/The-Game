# 10-operator-r1 — R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224
GOAL: narzędzie podające wiarygodną listę kluczy bez użycia w locales/, z podziałem na pewne i niepewne; niczego nie usuwa.

ZMIANY/COMMIT:
- Commit: 0461901a2676e4fd532f54ae795f7a8496b99c06 (gałąź claude-wip/d5-klucze-nieuzywane, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-klucze-nieuzywane, baza d86cc2de092a1414e03ceed181b736e68ca9fa9f). Commit poprawiony (amend) po nieudanej bramce angielskiego kodu; nie wypchnięty.
- Allowlista:
  - src-tauri/frontend-v2/tools/i18n-unused-keys.mjs (nowy, 234 linie): narzędzie, klasy a–e, prefiksy dynamiczne, raport TSV, kod wyjścia 0.
  - src-tauri/frontend-v2/tools/i18n-unused-keys.test.mjs (nowy, 76 linii, 6 testów).
  - src-tauri/frontend-v2/tools/i18n-keys.mjs: jedna zmiana, `translatorNames` wyeksportowana; zachowanie bez zmian.
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224/keys.tsv (klasy c, d, e; 410 wierszy), prefixes.tsv (215 prefiksów), unexplained-calls.tsv (150 wywołań tłumacza bez wyjaśnionego prefiksu).
- Nie zmieniano: locales/, src/, gra/, workflow, mapy bramek, istniejących testów, Rust. Brak git add -A.
- Ten raport był untracked do commita 35788571a; od tamtego commita jest w repo (korekta R2).
- Worktree tematu zachowany. node_modules w src-tauri/frontend-v2 (npm ci, 53 pakiety; katalog gitignorowany).

TESTY:
- Przed zmianami: `npm run test:i18n` 7/7, real 0,69 s, user 0,48 s. Klucze: pl 4697 identyfikatorów, en 5059 (en/data.ftl dodaje 362 klucze, które test parity pomija).
- Po zmianach:
  - `node --test` (nowy test, i18n-overlay, i18n-visible-text, i18n-parity): 30/30 ok, real 4,9 s, user 8,5 s.
  - Nowy test: 6/6 ok.
  - `npm run test:i18n`: 7/7, real 0,60 s, user 0,48 s.
  - `npm run typecheck`: exit 0.
  - `npm run check`: exit 0.
  - `git diff --check d86cc2de0 HEAD`: exit 0.
  - `node tools/i18n/check-new-code-en.mjs --base d86cc2de0 --head HEAD --mode error`: 0 trafień, 311 dodanych linii w 3 plikach, exit 0. Pierwsza próba dała 8 trafień (polskie literały w kodzie); naprawiono etykiety na angielskie i nazwy plików, commit poprawiony.
  - Uruchomienie narzędzia: real 10,3 s, user 10,0 s (wcześniejsze przebiegi 7,9–16,6 s; inne tematy działały równolegle na 4 rdzeniach).
- Cargo: nie uruchamiano (brak zmian w Rust); katalog CARGO_TARGET_DIR nie powstał.

WYNIKI (5059 kluczy pl+en):
- a = 4649 (wprost w produkcyjnym kodzie front)
- b = 0 (żaden klucz nie występuje wprost w produkcyjnym Rust)
- c = 406 (niepewne, prefiks dynamiczny): 361 z data.ftl (prefiksy data-setting-, data-matrix-param-, data-unit-, data-civ-*, data-menu-*, data-power-label-), 45 z common.ftl (tile-improvement, tile-resource, tile-yield, stock-resource, ...)
- d = 3 (tylko testy/harnessy): turn-counter (common.ftl:2), units-count (common.ftl:3), menu-quit (menu.ftl:4)
- e = 1 (bez użycia): ttvw-zelazo (locales/pl/ui-cards.ftl:115, en:115)

Rozkład wg plików .ftl (a/c/d/e, tylko niezerowe):
- battle-end a=27; common a=22 c=45 d=2 e=0; data a=1 c=361; menu a=2 d=1; ui-cards a=167 e=1; pozostałe pliki tylko a.

PODZIAŁ PROPOZYCJI (U6):
- Zostają (d, testy): turn-counter, units-count, menu-quit. Używane tylko przez testy parity i testy Rust i18n.
- Osierocone (e, do usunięcia w osobnym temacie): ttvw-zelazo. Pochodzenie: git blame, commit 5e0845a87 (R-CLAUDE-I18N-TEKSTY-UI-B-20261222 r2), linia dodana w tym commicie. Kod używa ttvw-zelaza (src-tauri/frontend-v2/src/ui/techTreeView.ts:615), który też istnieje w locales (ui-cards.ftl:132). ttvw-zelazo nie ma trafienia nigdzie poza locales/ i dyspozycje/, również jako podciąg.
- Panele niepodłączone: w tym przebiegu nie wyłoniono kluczy d/e należących do paneli. Klucze paneli mają trafienia produkcyjne i są klasy a, zgodnie z regułą przeciw samooszukiwaniu.

WERYFIKACJA KLASY a (kierunek przeciwny, czy „używany" jest prawdziwy):
- Wylosowano 30 kluczy klasy a. Dla każdego pierwsze trafienie jest w kodzie: t()/tx()/i18nT() albo literał tabeli (np. bend-title w siegeEnd.ts:98, sld-load w saveLoadDialog.ts:585, ng-unsupported-epoch-war w newGameFlow.ts:1855). 30/30 z ograniczeniem granic słowa.

ODCHYLENIA OD DISPATCHU (wyjaśnione):
1. U1 (rząd 150 linii z testem): narzędzie 234 linie + test 76 linii = 310. Przekroczenie celowe: AST dla prefiksów, numery linii z plików .ftl, trzy pliki TSV. Nie cięto logiki.
2. U3 (krótka lista prefiksów, ok. 15): automatycznie wyprowadzono 215 prefiksów (front: 68 szablonów, 3 z tłumacza, 29 z argumentów helperów; Rust: 115 z format!). Realnie budujące klucze są 19 rdzeni: data-setting-, data-matrix-param-, data-unit-, data-civ-unit-, data-civ-style-, data-civ-religion-, data-civ-name-, data-matrix-reason-, data-menu-desc-, data-matrix-status-, data-power-label-, data-menu-stage-, tile-improvement, tile-resource, tile-resource-, tile-yield-, tile-yield-part-, stock-resource-, language-name-. Ponad ok. 15, więc klasa c zostaje „niepewne" i jest opisana. Nie zawężano ręcznie.
3. U4 (próbka 30 kluczy klasy e): klasy e jest tylko 1 klucz, więc próbki 30 nie da się wykonać. Zamiast tego sprawdzono 30 kluczy klasy a (wyżej) i przeszukano repozytorium podciągiem (test grep z dispatchu) dla ttvw-zelazo: zero trafień poza locales/ i dyspozycje/.
4. U2 (b): w rust-port/i18n embedowane są tylko common.ftl i menu.ftl. Żaden klucz nie występuje wprost w produkcyjnym Rust, co jest faktem, nie błędem skryptu.
5. U7 (przebieg CI po pushu): NIE WYKONANO. Nie pushowano, nie uruchamiano rerunów.

ZNALEZISKO W TRAKCIE PRACY (naprawione przed commitem):
- Wersja pierwsza nie uwzględniała argumentów helperów. named(t, 'tile-improvement', key) buduje 21 kluczy tile-improvement-*, które wyglądały na osierocone. Dodano regułę: literał argumentu wywołania z niestałym argumentem jest rdzeniem klucza tylko wtedy, gdy kończy się na myślniku jakiegoś istniejącego klucza. Dzięki temu tile-improvement trafia do klasy c, a nie e.

LIMITY NARZĘDZIA (dla Evaluatora):
- 150 wywołań tłumacza ma zmienną jako klucz, której prefiks nie wyjaśnia (np. t(HANDEL_ZAMOZNOSC_LABEL), t(eraName), daninaLabelGenitive(...)). Lista: unexplained-calls.tsv. Klucz budowany wyłącznie z danych (bez literału w produkcji i bez prefiksu) zostałby sklasyfikowany jako e. Przed jakimkolwiek usunięciem trzeba ręcznie przejrzeć te 150 miejsc.
- Trafienie w komentarzu liczy się jako użycie (konserwatywnie).
- Klasa e wymaga zerowych trafień podciągu w całym repozytorium poza locales/ i dyspozycje/ (U4). To jedyny sposób, w jaki klucz trafia do e.

BLOKADY: brak blokad technicznych. Brak DECISION_REQUIRED: web nie był potrzebny do rozstrzygnięcia; zakres wynikał z dispatchu.

RUNDY: 1/5. Wynik PASS-WITH-NOTES; kolejna bramka wymagana.

NASTĘPNY KROK: Evaluator (11-evaluator-r1.md) na commicie 0461901a2676e4fd532f54ae795f7a8496b99c06 w worktree wt-klucze-nieuzywane; potem Obrona i Final Control. Integracja wyłącznie orkiestratora po Final Control.

DEPLOY/PUSH: NIE WYKONANO.

## KOREKTA R2 (Operator, runda 2)

- 11-evaluator-r1.md: dla tego tematu nie istnieje (ani w worktree, ani w indeksie, ani w historii; pliki o tej nazwie są tylko w runs innych tematów). Operator nie pisze raportu Evaluatora, więc brak jest jawny i nie jest uzupełniany. Szczegóły: 12-obrona-r1.md, KOREKTA R2, punkt 1.
- Panele niepodłączone do gry (dispatch U6, „zostają”): ich klucze są klasy a. Narzędzie nie wyodrębnia ich w proposal(). Do usunięcia: klasa e (1 klucz, ttvw-zelazo). Do ręcznego sprawdzenia: klasa d (3 klucze). Szczegóły: 12-obrona-r1.md, punkt 4.
- Bramka check-new-code-en wymaga --base; bez niego kod wyjścia to 2. Poprawna komenda i wynik: gates-obrona-r1.txt, sekcja KOREKTA R2.
