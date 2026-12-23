# 10-operator-r1 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223
GOAL: Dowiedzione i pilnowane testem, że en i pl mają zgodne klucze, zmienne, selektory i atrybuty, a jakość szkicu EN jest opisana listą konkretnych miejsc do decyzji właściciela.
ZMIANY/COMMIT:
- nowy `src-tauri/frontend-v2/tools/i18n-parity.test.mjs`: K1–K4 na realnych locales (`checkParity`), K3 na `src/` (`checkCode`, AST `ts`), 6 mutacji w kopii locales i 1 mutacja K3 na fixturze.
- nowy `src-tauri/frontend-v2/tools/i18n-parity.exceptions.json`: 1 wyjątek, `pl:units-count:many`, z uzasadnieniem. Wyjątek sam się pilnuje (nieaktualny wpis = czerwony test).
- `locales/en/ui-diplomacy.ftl` (K8): 3 × „ → “ (dtbt-tryb-co-ture, dabe-exchange-tooltip ×2).
- `locales/en/ui-panels2.ftl` (K8): 5 × „ → “ (bmhd-indywidualne-to-nie-jest, dnml-zamknij-to-okno-i, dnml-umowa-wymiany-pw-zamknij, dnml-dar-pw-otwiera-sie, shhd-klik-odblokowanej-technologii); w bmhd-indywidualne-to-nie-jest także `Individual\"` → `Individual”` (ukośnik był widoczny w tekście).
- artefakty w `runs/`: `k5-podejrzane-en.txt`, `k7-proba-100.tsv`, ten raport.
- `locales/pl`: bez zmian. `gra/`, `.github/`, `package.json`, `package-lock.json`: bez zmian.
- Commit: jeden na gałęzi `claude-wip/d5-i18n-en-przeglad` (pełny SHA w polu `commit`). Bez push, bez merge, bez PR.
TESTY:
PRZED (pomiar skryptem na stanie dispatchu, przed jakąkolwiek zmianą):
- Klucze: en 4707 (22 pliki), pl 4603 (21 plików). Tylko en: 104, wszystkie w `en/data.ftl`. Tylko pl: 0. Zgodne z dispatchem.
- Junk 0, błędy składni 0, zdublowane klucze między plikami 0.
- Atrybuty: 0 niezgodności. Zmienne w komunikatach: 0 niezgodności.
- Selektory: 4 w en, 4 w pl. Pl `units-count` ma kategorie one|few|other (brak many). Pl `fpl-units/-cities/-queues` mają dokładne liczby [1][2][3][4] *[other].
- K3 (pierwszy przebieg testu, przed K8): 4971 literalnych wywołań t/tx/i18nT sprawdzonych, 0 naruszeń, 19 kluczy dynamicznych niesprawdzonych.
- K5 (przed K8): identicalToPl 61; diakrytyki PL w EN 0; puste wartości 0; znaczniki HTML 0 różnic; emoji 0 różnic; interpunkcja 32 (styl); polskie cudzysłowy „ 8 wystąpień w 7 liniach 2 plików; odwrotny ukośnik przed cudzysłowem 1.

PO (wszystkie bramki na drzewie po zmianach):
- `node --test tools/i18n-parity.test.mjs`: 8/8 pass, 2.3 s wall.
- K6 (`node --test $(find src tools -name '*.test.mjs')`): 226/226 pass, exit 0. Przebiegi: 11.8 s wall / 19.3 s user oraz 24.2 s wall / 20.6 s user. Różnica to obciążenie innymi tematami na 4 rdzeniach.
- `npm run test:i18n`: 7/7 pass, exit 0, 0.35 s wall / 0.36 s user.
- `npm run check`: exit 0, 20.6 s wall / 15.0 s user.
- `npm run harness:i18n`: PASS, 2.3 s wall / 1.9 s user (wewnętrzny budżet: wall 1642 ms, CPU 1551 ms). Klucze: en=4707 pl=4603, tylko en 104.
- `cargo test` w `rust-port/i18n` (locales zmienione): 6 passed, exit 0, 6.4 s wall / 6.2 s user. `CARGO_TARGET_DIR` w worktree usunięty po bramce.
- `git diff --check`: czysto.
- Nie uruchamiano natywnej aplikacji Tauri. `npm ci` w worktree wykonany (node_modules git-ignored).

Mutacje K6 (kopia locales w katalogu tymczasowym; każda czerwieni test):
- M1 usunięty klucz `turn-counter` z en → K1 „tylko w pl”.
- M2 zmienna `{ $count }` usunięta z wariantu [one] `units-count` (en) → K2 wariant [one] ma inne zmienne.
- M3 usunięta kategoria [few] z pl `units-count` → K2 brak kategorii [few].
- M4 wpis `bad-key = { $x` dopisany do pl → K4 błąd składni.
- M5 `turn-counter` zdublowany w `en/menu.ftl` → K4 zdublowany klucz.
- M6 `$turn` → `$tur` w en + fixture `t('turn-counter', { turn: 1 })` → K2 zmienne i K3 „brak zmiennej $tur”.

Kryteria:
- K1 — zgodne. Jedyny wyjątek to data.ftl (104 klucze tylko w en, wszystkie w `en/data.ftl`).
- K2 — zmienne zgodne (0 niezgodności), każdy wariant używa tych samych zmiennych co wariant domyślny. Kategorie: 1 wyjątek (pl:units-count:many, patrz niżej). Uwaga: `pl/ui-values.ftl:12–32` (fpl-units, fpl-cities, fpl-queues) to selektory dokładnych liczb, nie kategorii CLDR; 22, 23, 24, 32–34 itd. dostają formę dopełniacza („22 jednostek”, poprawnie „22 jednostki”). To defekt pl, a pl jest bajt w bajt tekstem weba (K8), więc to decyzja właściciela.
- K3 — 4971 literalnych wywołań, 0 naruszeń (klucze istnieją w pl i en, zmienne zgodne w obu językach). 19 niesprawdzonych to klucze dynamiczne (main.ts:170, main.ts:367, i18n/index.ts:21, controller/localizedError.ts:23, ui/formatPlI18n.ts:7, ui/hexInfoPanel.ts:115,123, ui/hexTileYieldSection.ts:39,78,84,119, ui/i18nValues.ts:44, ui/languageSwitch.ts:47, ui/newGameFlow.ts:710,715,1443,1690,1817,2585). Lista jest w diagnostyce testu.
- K4 — 0 Junk, 0 błędów składni, 0 duplikatów. Sprawdzone dwukrotnie: własnym parserem (każdy wpis osobno) i `FluentBundle.addResource`. Powód: `FluentResource` 0.19 cicho pomija zepsute wiadomości.
- K5 — lista w `k5-podejrzane-en.txt` (z plikiem, kluczem, kategorią). PO: diakrytyki 0, puste 0, znaczniki 0, emoji 0, cudzysłów „ 0 (8 → 0, poprawione), ukośnik 0 (1 → 0, poprawione). Słowniczek 124 form polskich wyrazów: 2 trafienia, oba fałszywe (`praca` w identyfikatorze P-PRACA-… w tekście bmhd-*). Przegląd 61 identycznych wartości: zaakceptowane jako angielskie słowa lub skróty, z 2 kandydatami (poniżej).
- K6 — 8 testów w pliku, 6 mutacji, pełna komenda zielona (226/226). UWAGA: test NIE jest wpięty w CI. `.github/workflows/frontend-v2.yml` uruchamia jawną listę plików, a nowy plik na niej nie stoi (patrz kandydaci).
- K7 — próba 100 kluczy, ziarno 20261223 (mulberry32), losowanie z 4603 kluczy wspólnych en/pl (bez data.ftl). Wynik: 0 błędów sensu; 92 OK; 6 OK z uwagą pisowni/stylu; 1 luźne oddanie idiomu; 1 wątpliwy termin. Szczegóły w `k7-proba-100.tsv`.
- K8 — 7 linii zmienionych w 2 plikach, wyłącznie glif (cudzysłów) i jeden ukośnik. Żadnej zmiany znaczenia, terminów ani pl.
BLOKADY: brak blokad bramek. Otwarte decyzje właściciela wypisane niżej (nie blokują tego etapu, nie zmieniano ich).
RUNDY: 1/5
KANDYDACI DLA WŁAŚCICIELA (nie zmieniano):
1. pl `fpl-units/-cities/-queues` (pl/ui-values.ftl:12–32): reguła liczebnikowa nie CLDR; defekt dla 22–24, 32–34 itd. Propozycja: selektor one/few/many/other jak w pl/common.ftl `units-count`. Wymaga zmiany pl, czyli decyzji (web bajt w bajt).
2. pl `units-count`: brak wariantu [many]. Zachowanie poprawne, bo forma *other to dopełniacz (many dla liczb całkowitych). Wyjątek w `i18n-parity.exceptions.json`. Decyzja: dopisać [many] (zmiana pl) albo zostawić wyjątek.
3. Identyfikator zgłoszenia w widocznym tekście: `bmhd-zakres-0-max-ulepszenia` i `bmhd-p-praca-ulepszenia-reczny` (en i pl) zawierają „(P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: …)”. Decyzja: usunąć z tekstu obu języków albo zostawić.
4. Pisownia UK/US niezgodna: Labour 113 vs Labor 18; Defence 17 vs Defense 15; favourable 1. Propozycja: ujednolicić do większości (UK).
5. `urcd-mln = mln` (ui-misc3.ftl:16): polski skrót miliona. Propozycja EN: „M” lub „mn”. To decyzja terminologii.
6. Skróty PN, PW, ETA bez rozwinięcia w EN (spr-pn, ttvw-pn, shhd-pn, edpl-pn-2, ttvw-kosztcelu-pn, dabe-pw, dabe-pw-rel, dddy-pw, dtbt-pw, dtbt-1-pw). Te same w PL. Decyzja, czy EN rozwinąć.
7. `k04c-porzadek-90-lad`: „Ład” → „Harmony”, a „Porządek” → „Order”. Potwierdzić, że to dwa różne pojęcia.
8. `k04c-kultura-x-rosnie-z-epoka`: idiom „im dalej w las” oddany jako „the further you go”. Sens zachowany, brzmienie luźne.
9. Styl: `ng-ai-cap` używa prostych cudzysłowów, reszta EN używa “ ”.
10. Dla porządku, nie defekt: `dtbt-limit`, `dtbt-fair-min-rel`, `dabe-fair-min` to fragmenty składane przez `tx()` w `diplomacyTradeBasket.ts`/`diplomacyAcceptanceBalance.ts`. PL ma tę samą strukturę.

Ograniczenia testu (świadomie):
- K3 nie sprawdza kluczy dynamicznych (19 miejsc) ani argumentów rozwijanych spreadem.
- Atrybuty Fluent są porównywane strukturalnie. `t()` ich nie czyta, więc zgodność znaczenia atrybutów nie jest sprawdzana.
- Test nie jest w CI (patrz K6). Dopisanie go do listy w `frontend-v2.yml` to osobna zmiana w `.github/`, poza allowlistą.

NASTĘPNY KROK: Evaluator R1 — weryfikacja K1–K8, bramek i liczb z tego raportu; Final Control po jego werdykcie.
DEPLOY/PUSH: NIE WYKONANO
