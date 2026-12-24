# 10-operator-r1 — R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224
GOAL: całe zdanie z interpunkcją jest w jednym kluczu; w PL gracz widzi ten sam tekst co przed zmianą; w EN pełne angielskie zdania; strażnik nawiasów czerwieni się na bazie; manifesty i ledgery zgodne (N1–N7 z 00-dispatch).
BAZA: 305c800a754a2b439a1fb58925d47876b01a94d8 (dispatch 58c7b3089 na tej bazie)
GAŁĄŹ / WORKTREE: claude-wip/d5-nawiasy-src, /tmp/claude-0/s/978716030049/scratchpad/wt-nawiasy-src (nie usuwany)
COMMIT: 12c0154e04ad4670c201d4c2989d9d676f6d9a80 (kod + locales + strażnik; wiadomość: „D5 i18n: nawiasy w locales (WIP, gate'y manifestów jeszcze czerwone)”); raport w osobnym commicie na tej samej gałęzi.

## 0. Podsumowanie dla Evaluatora

- N1 (zdania w jednym kluczu): wykonane dla wszystkich 72 kluczy PL i 72 kluczy EN z niedomkniętym nawiasem, w tym 6 par z listy 2b, 2 dwukropków z listy 2b i pozostałych kluczy znalezionych skanem. Skan po zmianie: 0 niedomkniętych nawiasów w locales/pl i locales/en.
- N2 (PL bez zmian): sprawdzone programem na 62 przypadkach (kompozycja: kod bazowy z bundlem bazowym vs kod nowy z bundlem nowym). 0 różnic. Pokrycie DOM: bramki repin-ui2c/ui3b/ui3c/ui3d (różnic=0) i harness:i18n (PASS).
- N3 (EN): pełne zdania, pisownia brytyjska, tabela PL → EN w sekcji 5. Dwie stałe podpowiedzi: klucze i tłumaczenie już istniały i są używane w UI; same stałe zostały jako literały (odstępstwo, sekcja 6, pkt 1).
- N4 (strażnik): i18n-cudzyslowy.test.mjs rozszerzony o nawiasy `( )`; 8/8 zielone; dwie mutacje na kopiach czerwienią z nazwą klucza; po przywróceniu zielono.
- N5 (klucze nieużywane): usunięto 30 kluczy (sekcja 5), jeden zmieniono nazwę (hctp-przy → hctp-yield-detail); test:i18n 7/7; harness:i18n PASS.
- N6 (manifesty): NIE ZAMKNIĘTE. Bramki repin-ui2c, ui3b, ui3c, ui3d: różnic=0 (EXIT 0). Pozostałe bramki manifestów są czerwone (sekcja 4.3): verify-pin-copies (2 pliki), verify-repin-ui2-copies (4 K-bloki), verify-repin-ui3-copies (14 pozycji), verify-repin-r4-exclusions (18 z 33 plików), 8 testów node.
- N7 (CI po pushu): NIE WYKONANO (brak pushu, zgodnie z zakazem).

Dlaczego FAIL, a nie PASS: `npm run check` kończy się kodem 1. Przyczyny są w manifestach i ledgerach (kopie bajtowe pinów, K-bloki, sha portu, wyłączenia r4), a nie w treści tekstów. Każda zmiana kompozycji tekstu w pliku objętym tymi mechanizmami wymaga wpisu w manifeście (N6), którego nie wykonano w tej rundzie. Szczegóły i plan dla Operatora r2: sekcja 7.

## 1. Pomiar PRZED (baza 305c800a7)

- Skan locales (skrypt `scan-parens.mjs`, wynik `parens-base.tsv` w scratchpadzie): 72 klucze PL i 72 klucze EN z niedomkniętym `(` lub `)` w jednym komunikacie (łącznie 144 komunikaty). Ten sam skaner po zmianie: TOTAL 0.
- Bramki na bazie (`scratchpad/nawiasy/base/summary.txt`), wszystkie EXIT 0: typecheck, typecheck:harness, check, test:i18n (7/7), harness:i18n (PASS), harness:i18n:mutate, harness:newgame, node --test (702 pass / 0 fail), repin-ui2c (różnic=0), repin-ui3b (różnic=0, PIX_różnych=9), repin-ui3c (różnic=0), repin-ui3d (różnic=0), git diff --check, check-new-code-en.
- Uwaga do dispatchu: repin-* uruchomiono z `--web-dir` = `git archive 9b019a7d8 gra/src gra/data` (pin repin-ui3 z manifestu). Sprawdzenie „web” z N2 (pin 07d2fbd72) wykonano osobno przez `git grep`.

## 2. Zmiany w kodzie i locales (N1)

### 2.1. Pozycje z listy 2b (dispatch)

| Pozycja | Plik | Wynik |
|---|---|---|
| sld-existing (nawias) | src/ui/saveLoadDialog.ts:310 | scalone: `Istniejące sejwy ({ $count }): { $names }`; wielokropek w argumencie `names` (sekcja 6, pkt 2) |
| k07b-p1-za-malo-zlota | src/ui/cityPanel/k07b-p1.ts:507 | scalone: `Za malo zlota ({ $skarb }/{ $koszt })` |
| dabe-ponizej-progu-fair-min + dabe-pw-ryzyko-odrzucenia | src/ui/diplomacyAcceptanceBalance.ts:426 | scalone: `Poniżej progu fair min ({ $fairMin } PW) — ryzyko odrzucenia`; klucz dabe-pw-ryzyko-odrzucenia usunięty |
| dpl-agresor | src/ui/diplomacyPanel.ts:234 | `Agresor ({ $n })` |
| k07a-fundament-wplyw-do-puli + ...utrzymanie... | src/ui/cityPanel/k07a-fundament.ts:455-456 | scalone: `(wpływ do puli { $wplyw } − utrzymanie ulepszeń surowcowych { $pracaUpkeep } pkt Pracy/turę)` |
| ucss-parametr + ucss-ulamek-maxhp | src/ui/unitCardStatus.ts:265 | scalone: `(parametr { $param }, ułamek maks. HP)`; `<code>` zostaje w kodzie, przekazany jako argument |
| dwukropek po tile-improvement-none-label | src/ui/hexTileYieldSection.ts:96 | klucz `Ulepszenie: { $none }` |
| dwukropek po tile-improvements-built | src/ui/hexTileYieldSection.ts:98 | klucz `Ulepszenia postawione:` |
| stałe PW_EXCHANGE_TOOLTIP, RELATION_DEAL_TOOLTIP | src/ui/diplomacyAcceptanceBalance.ts:26-36 | bez zmiany (literały PL); podpowiedzi w UI już idą przez klucze dabe-exchange-tooltip i dabe-relation-tooltip (PL i EN, teksty identyczne ze stałymi) — sekcja 6, pkt 1 |

### 2.2. Pozostałe klucze znalezione skanem (ten sam błąd)

Dla każdego: klucz(e) zmienione, kod przepisany, PL zweryfikowane (sekcja 3).

- Nawias „(N)” → parametr `{ $n }`: ahd-base (armyStackHud.ts), amg-on-tile-head i amg-arriving-head (armyMergePanel.ts), ccn-show-all-resources (cityCaptureNotice.ts), dae-decyzja-dla-calego-pakietu (diplomacyAudience.ts), pbe-zaleglych-zadan (preBattle.ts, komunikat konsoli), pbsy-sklad (postBattleSummary.ts), dpl-agresor (diplomacyPanel.ts).
- Nawias z liczbą i zamknięciem w kodzie: urc-no-gold (unitRecruitCard.ts), urp-no-money (unitReplacePicker.ts), dnml-ilosc-max (diplomacyNegotiationModal.ts; dnml-szt usunięty), pow-your-power (powerOverlayHud.ts).
- Komponenty z ucss: ucss-ubytekproc-wartosci-bojowej-be (+ ucss-mnoznik usunięty) w unitCardStatus.ts.
- Dolne podpowiedzi Handlu (diplomacyTradeBasket.ts): dtbt-dost, dtbt-1-pw, dtbt-krok, dtbt-fair-min-rel, dtbt-limit (scala dtbt-ture-juz), dtbt-obecnie (usunięto dtbt-szt, dtbt-ture-juz).
- Podpowiedzi Budowy (buildModeHud.ts): bmhd-zakres-0-max-ulepszenia (scala bmhd-niezalezny-zakres-tego-pola i bmhd-miedzy-budynki-a-pule), bmhd-p-praca-ulepszenia-reczny (scala bmhd-indywidualne-to-nie-jest).
- Panel imperium (empireDetailPanel.ts, 11 scaleń): edpl-pasek-ukonczenie-pozycji-na (+koszt-0-100), edpl-procent-dotyczy-wylacznie-pozy (+zgromadzony-na-tym-budynku), edpl-patrz-budynki (+w-rozbiciu-zrodel-nizej), edpl-prawo-udzial-prawa-w (+dom-starszyzny-dwor-zarzadcy), edpl-cywilizacja-to-zuzycie-calego (+miescie-rozbicie-per-surowiec), edpl-pelne-bez-klamrowania-do (+zapasu-przy-niedoborze-magazyn), edpl-rozbicia-powyzej-rateperturn-t (+bez-zuzycia), edpl-produkcja-wlasna-ture-teren (+dyplomatycznych-liczba-calego), edpl-koszt-celu-nieznany-dane (+niedopasowane-bank), edpl-surowce-zapotrzebowanie-surowc (+bez-klamrowania-do-zapasu, +nizej-obywatele), edpl-doliczone-addytywnie-do-podatk (+przez-korupcje-i-podzial; tip w empireDetailPanel.ts:983).
- Panele miasta: k04c-porzadek-lub-rozwijaj-administracje-lok (+palac), k08e-karty-b-lub-rozwijaj-administracje-lok (+palac), k06b-kolejki-zebrana-praca-nazwa-postep (+gdy-ten-element-ponownie; k06b-kolejki.ts), k08d-handel-odejmij-korupcje-dzis-staly (+docelowo), kcs-odejmij-korupcje-dzis-staly (+docelowo; k03-cards.ts), k08e-karty-a-regen-max-parametr-balansu (+wyzej), kcs-regen-max-parametr-balansu (+wyzej; k03-cards.ts).
- Podpowiedź hex (hexContextTooltip.ts): nawias otwierany w kodzie i zamykany w kluczu hctp-przy. Zastąpiony kluczem hctp-yield-detail `({ $icon } { $label }: { $base }{ $mods } · przy 👤)`; mods składane w pętli do `modsTxt` (sekcja 6, pkt 3).

Pliki zmienione w kodzie (src/ui): armyMergePanel, armyStackHud, buildModeHud, cityCaptureNotice, cityPanel/k03-cards, cityPanel/k04c-porzadek, cityPanel/k06b-kolejki, cityPanel/k07a-fundament, cityPanel/k07b-p1, cityPanel/k08d-handel, cityPanel/k08e-karty-a, cityPanel/k08e-karty-b, diplomacyAcceptanceBalance, diplomacyAudience, diplomacyNegotiationModal, diplomacyPanel, diplomacyTradeBasket, empireDetailPanel, hexContextTooltip, hexTileYieldSection, postBattleSummary, powerOverlayHud, preBattle, saveLoadDialog, unitCardStatus, unitRecruitCard, unitReplacePicker (28 plików). Locales: 14 plików pl + 14 en (common, ui-cards, ui-cards2, ui-city, ui-city2, ui-city3, ui-diplomacy, ui-empire, ui-hud, ui-misc3, ui-notices, ui-panels, ui-panels2, ui-panels3).

## 3. Weryfikacja PL (N2)

- Program: `scratchpad/nawiasy/verify.mjs` z modułami `specs-a.mjs` (9 kompozycji, 19 przypadków), `specs-b1.mjs` (11 kompozycji, 14 przypadków) i `specs-c.mjs` (ok. 30 kompozycji, 29 przypadków). Strona „przed”: wyrażenie z kodu bazowego, wywołania t() na bundlu z locales bazowych (git archive 305c800a7). Strona „po”: nowe wyrażenie z kodu nowego, bundle z locales nowych. Bundle jak w src/i18n/core.ts (@fluent/bundle 0.19, useIsolating: false). Wynik: 62 przypadki, 0 różnic.
- Ograniczenie: to porównanie kompozycji, nie DOM. Dla DOM: repin-ui2c/ui3b/ui3c/ui3d (różnic=0) i harness:i18n (PASS).
- Stałe tooltipów: `consts.mjs`: tekst PW_EXCHANGE_TOOLTIP i RELATION_DEAL_TOOLTIP (literały bazowe) = tekst kluczy dabe-exchange-tooltip / dabe-relation-tooltip po PL: zgodne.
- Oczywisty błąd w PL (N2): „Za malo zlota” bez polskich znaków. W webie (pin 07d2fbd72, gra/src/ui/cityPanel.ts:8996) jest identycznie: `'Za malo zlota (' + skarb + '/' + koszt + ')'`. Zostawiono jak w webie; nie poprawiano. Ta sama pozycja dotyczy też `urc-no-gold`/`urp-no-money` i `Za mało Pieniądza` (PL zapis bez zmian).

## 4. Bramki (N6, N7) — przed i po

### 4.1. Wyniki po zmianach (`scratchpad/nawiasy/after2`, uruchomione przed ostatnimi poprawkami; poprawki sprawdzone osobno)

| Bramka | Baza | Po zmianach |
|---|---|---|
| typecheck / typecheck:harness | 0 / 0 | 0 / 0 (ponownie po poprawkach: 0 / 0) |
| check | 0 | 1 (pin-copies, ui2-copies, ui3-copies, r4-exclusions; sekcja 4.3) |
| test:i18n | 0 (7/7) | 0 (7/7) |
| harness:i18n (+ mutate) | PASS / 0 | PASS / 0 |
| harness:newgame | 0 | 0 |
| node --test (wszystkie *.test.mjs) | 702 / 0 | 695 / 8 (sekcja 4.3 e) |
| repin-ui2c | 0 (różnic=0) | 0 (różnic=0) |
| repin-ui3b | 0 (różnic=0, PIX 9) | 0 (różnic=0, PIX 9) |
| repin-ui3c | 0 (różnic=0) | po poprawce tooling (sekcja 4.2): 0 (różnic=0) |
| repin-ui3d | 0 (różnic=0) | 0 (różnic=0) |
| git diff --check | 0 | 0 |
| check-new-code-en (commit vs baza) | 0 | 0 (0 trafień, po tłumaczeniu komentarzy na angielski) |

Czasy (real / user CPU, bazowe vs po): typecheck 4,9 s / 6,4 s vs 9,1 s / 9,0 s; check 14,2 s / 14,2 s vs 1,5 s / 1,3 s (check został przerwany na pierwszym błędzie); harness:i18n 2,7 s / 3,0 s vs 5,4 s / 4,0 s; repin-ui3b 2 min 33 s / 19,7 s vs 2 min 47 s / 23,2 s; repin-ui3c 44 s / 5,7 s vs 50 s / 7,3 s; repin-ui3d 1 min 18 s / 6,0 s vs 1 min 28 s / 7,5 s; node --test 3 min 51 s / 3 min 59 s vs 4 min 2 s / 4 min 43 s (inne tematy działały równolegle).

### 4.2. Zmiany poza locales i kodem (narzędzia i testy)

- `src/i18n/i18n-cudzyslowy.test.mjs` (N4): nawiasy `( )` w quoteProblem (otwarcie `(`, zamknięcie `)`, zgodność typów); dodany test „round brackets are paired inside one message”. Wynik: 8/8.
- Mutacje (N4), wykonane na kopiach plików, przywrócone z kopii: (1) `sld-existing` z niedomkniętym `(` → czerwień „"(" is never closed” w pl/ui-panels.ftl; (2) `k07b-p1-za-malo-zlota` przywrócony do składania „Za malo zlota (” → czerwień w pl/ui-city2.ftl. Po przywróceniu: 8/8.
- `tools/i18n-web-divergence.json` (K4, NUMER-ZGLOSZENIA): wpisy bmhd-zakres-0-max-ulepszenia i bmhd-p-praca-ulepszenia-reczny zaktualizowane (value = nowy tekst klucza, webValue = pełne zdanie webowe z numerem zgłoszenia); usunięte wpisy k08d-handel-docelowo-dystans-miasta-cap, kcs-docelowo-dystans-miasta-cap, ucss-ulamek-maxhp; dodane wpisy k08d-handel-odejmij-korupcje-dzis-staly, kcs-odejmij-korupcje-dzis-staly (cap→limit, handelNetto → handel netto, jak poprzednio), ucss-parametr. Liczba wpisów 150 → 150 (3 usunięte, 3 dodane).
- `tools/i18n-ticket-number.test.mjs`: test „K4 w DOM” przepisany na wartości z rejestru (wcześniej porównywał stare fragmenty).
- `tools/dom-harness/k4-dom-expand.mjs` (tooling, potrzebne do repin-ui3c): wpisy rejestru, których wartość zawiera `"`, dopasowują się także w postaci z `&quot;` (serializacja tekstu w DOM harnessu). Bez tego wpis p-praca z ASCII zamknięciem `„Indywidualne").` dawał 6 różnic w grupie bm. Globalna zamiana `"` → `&quot;` dała natomiast 4 różnice w grupie emp (wpisy z atrybutami HTML), dlatego zostawiono obie postacie zamiast zamiany globalnej. Po poprawce: bm 0, emp 0, ui3c różnic=0.
- `tools/i18n-overlay.mjs` NIE zmieniano.

### 4.3. Czerwone bramki (do domknięcia w Operatorze r2)

(a) verify-pin-copies — src/ui/powerOverlayHud.ts i src/ui/cityCaptureNotice.ts są kopiami bajtowymi pinu edb8fb56 (tools/pin-manifest.json). Zmieniona kompozycja tekstu (`t('pow-your-power', {…})`, `t('ccn-show-all-resources', {…})`) nie jest odwracalna przez nakładkę i18n (overlay zgłasza „unused arguments”/„cannot be expanded”, wymagane przez manifest bajty weba). Decyzja: sekcja 7, pkt 1.

(b) verify-repin-ui2-copies — K-bloki (tools/repin-ui2g-kblocks-manifest.json), linie zmienione względem pinu:
- k06b-kolejki.ts (blok od linii 103; promote.title: zebrana + gdy scalone w jedną linię),
- k07a-fundament.ts (blok od linii 82; linia `? ` (wpływ do puli …)`),
- k07b-p1.ts:397 (blok, linia 108: `tx('k07b-p1-za-malo-zlota', {…})`),
- k08e-karty-b.ts (buildPorzadekDetailCard, linia 107: lub+palac scalone).
Wymagane: podstawienia LINE_SUBS w odpowiednich plikach `*-subs.mjs` (k06b/k07a/k07b/k08e) albo przebudowa bloków z zachowaniem struktury linii; k08d (buildHandelDetailCard) i k08e-karty-a przechodzą po zmianach (poza listą czerwonych w c8).

(c) verify-repin-ui3-copies (14 pozycji):
- kopia bajtowa (files, pin 9b019a7d8): src/ui/armyMergePanel.ts (sha i GIT) — przeniesienie do listy zmienionych portów (jak PD) albo cofnięcie zmian w armyMergePanel (w tym sytuacji zmiana `t('amg-*', {n})` nie jest odwracalna przez nakładkę).
- portDomUI3C (sha portu): src/ui/empireDetailPanel.ts (278554 B, sha d116fe2c…), src/ui/hexContextTooltip.ts (40100 B, sha 584af940…), src/ui/buildModeHud.ts (nakładka nie odwraca się: bmhd-zakres „unused arguments” — do zrobienia przez wpis webValue i prawdziwy wzorzec wywołania).
- portDomUI3B: src/ui/armyStackHud.ts (sha 6fec1358…, 2 rozbieżne linie, DELTA: zmiana portu ≠ zmiana weba).
- overlayDomPorts: src/ui/postBattleSummary.ts (2 wpisy bez ledgera), src/ui/saveLoadDialog.ts (2 wpisy), src/ui/unitCardStatus.ts (5 wpisów).

(d) verify-repin-r4-exclusions — 18 z 33 plików z różnicami sha lub wpisów (ledger `tools/repin-r4-exclusions.json`): buildModeHud.ts (7 wpisów brakujących), diplomacyAudience.ts (1 brak, 1 martwy), diplomacyNegotiationModal.ts (2), diplomacyPanel.ts (2), empireDetailPanel.ts (30), hexContextTooltip.ts (6), diplomacyAcceptanceBalance.ts (4), diplomacyTradeBasket.ts (18), preBattle.ts (2), oraz sha pozostałych zmienionych (armyStackHud, postBattleSummary, unitCardStatus, saveLoadDialog, unitRecruitCard, unitReplacePicker, empireDetailPanel: sha ledgera). Pełna lista z wyjścia verifiera: `scratchpad/nawiasy/c8/node_tools_verify-repin-r4-exclusions.mj.log`.

(e) node --test — 8 czerwonych z 703:
- 626 (r4 lista oczekiwana), 645 (--no-git: wszystkie klasy), 640 i 680/641 (kontrola sha kopii pinu: powerOverlayHud, cityCaptureNotice), 693 (M13: ledger portDomUI3B), 647 i 670 (mutacje K2 w diplomacyTradeBasket.ts: kotwica bramki zależy od ledgera r4 — do potwierdzenia po (d)).

## 5. Klucze: tabela PL → EN (N3, N5)

Zmienione: 47 kluczy, nowe: 1 (hctp-yield-detail), usunięte: 30. Tabela (klucze, status, PL po zmianie, EN po zmianie):

| Klucz | Status | PL (po zmianie) | EN (po zmianie) |
|---|---|---|---|
| ahd-base | ZMIENIONY | (baza { $n }) | (base { $n }) |
| amg-arriving-head | ZMIENIONY | Przybywa ({ $n }) | Arriving ({ $n }) |
| amg-on-tile-head | ZMIENIONY | Na polu ({ $n }) | On the tile ({ $n }) |
| bmhd-indywidualne-to-nie-jest | USUNIĘTY | — | — |
| bmhd-miedzy-budynki-a-pule | USUNIĘTY | — | — |
| bmhd-niezalezny-zakres-tego-pola | USUNIĘTY | — | — |
| bmhd-p-praca-ulepszenia-reczny | ZMIENIONY | (własny, niezależny zakres tego pola, także w trybie „Indywidualne"). To NIE jest podział Pracy między budynki a pulę imperium. | (its own, independent range for this field, also in “Individual” mode). This is NOT the Labor split between buildings and the empire pool. |
| bmhd-zakres-0-max-ulepszenia | ZMIENIONY | Zakres 0–{ $MAX_ULEPSZENIA_P }% (własny, niezależny zakres tego pola — NIE respektuje capu { $MAX_PROCENT_PULI }% podziału Pracy między budynki a pulę imperium, który ustawia się w panelu imperium i w panelu miasta). | Range 0–{ $MAX_ULEPSZENIA_P }% (its own, independent range for this field — it does NOT follow the { $MAX_PROCENT_PULI }% cap of the Labor split between buildings and the empire pool, which is set in the empire panel and in the city panel). |
| ccn-show-all-resources | ZMIENIONY | Pokaż wszystkie surowce ({ $n }) | Show all resources ({ $n }) |
| dabe-baza | ZMIENIONY | (baza { $basePw }{ $modHint }) | (base { $basePw }{ $modHint }) |
| dabe-ponizej-progu-fair-min | ZMIENIONY | Poniżej progu fair min ({ $fairMin } PW) — ryzyko odrzucenia | Below the fair minimum ({ $fairMin } PW) — risk of refusal |
| dabe-pw-ryzyko-odrzucenia | USUNIĘTY | — | — |
| dae-decyzja-dla-calego-pakietu | ZMIENIONY | Decyzja dla całego pakietu ({ $n }) | Decision for the whole package ({ $n }) |
| dnml-ilosc-max | ZMIENIONY | (ilość, max { $n } szt.) | (quantity, max { $n } pcs) |
| dnml-szt | USUNIĘTY | — | — |
| dpl-agresor | ZMIENIONY | Agresor ({ $n }) | Aggressor ({ $n }) |
| dtbt-1-pw | ZMIENIONY | (1 PW = { $hint }) | (1 PW = { $hint }) |
| dtbt-dost | ZMIENIONY | (dost. { $n } szt.) | (avail. { $n } pcs) |
| dtbt-fair-min-rel | ZMIENIONY | Fair min (Rel { $rel }): | Fair min (Rel { $rel }): |
| dtbt-krok | ZMIENIONY | (krok { $n } szt.) | (step { $n } pcs) |
| dtbt-limit | ZMIENIONY | (limit { $max }/turę, już +{ $gained }) | (limit { $max }/turn, already +{ $gained }) |
| dtbt-obecnie | ZMIENIONY | (obecnie: { $rel }) | (currently: { $rel }) |
| dtbt-szt | USUNIĘTY | — | — |
| dtbt-ture-juz | USUNIĘTY | — | — |
| edpl-bez-klamrowania-do-zapasu | USUNIĘTY | — | — |
| edpl-bez-zuzycia | USUNIĘTY | — | — |
| edpl-cywilizacja-to-zuzycie-calego | ZMIENIONY | CYWILIZACJA to zużycie całego imperium (silnik liczy je od sumy obywateli, nie miasto po mieście). Rozbicie per surowiec: zakładka Surowce → karta → „Zobacz szczegóły zużycia". | CIVILIZATION row is the consumption of the whole empire (the engine computes it from the sum of citizens, not city by city). Per-resource breakdown: Resources tab → card → "See consumption details". |
| edpl-doliczone-addytywnie-do-podatk | ZMIENIONY | doliczone addytywnie do Podatku tego miasta (nie wprost do skarbca — przechodzi jeszcze przez korupcję i podział suwakami Nauka/Skarb/Zamożność). | added to this city's Tax (not directly to the treasury — it still goes through corruption and the Science/Treasury/Wealth sliders). |
| edpl-dom-starszyzny-dwor-zarzadcy | USUNIĘTY | — | — |
| edpl-dyplomatycznych-liczba-calego | USUNIĘTY | — | — |
| edpl-koszt-0-100 | USUNIĘTY | — | — |
| edpl-koszt-celu-nieznany-dane | ZMIENIONY | Koszt celu nieznany (dane techu niedopasowane) · bank | Target cost unknown (tech data mismatched) · bank |
| edpl-miescie-rozbicie-per-surowiec | USUNIĘTY | — | — |
| edpl-niedopasowane-bank | USUNIĘTY | — | — |
| edpl-nizej-obywatele | USUNIĘTY | — | — |
| edpl-pasek-ukonczenie-pozycji-na | ZMIENIONY | Pasek = UKOŃCZENIE pozycji na froncie (zgromadzony postęp ÷ jej koszt, 0-100%) — | Bar = COMPLETION of the item at the front (accumulated progress ÷ its cost, 0-100%) — |
| edpl-patrz-budynki | ZMIENIONY | (patrz „Budynki" w rozbiciu źródeł niżej) i cap populacji miasta. | (see “Buildings” in the source breakdown below) and the city's population cap. |
| edpl-pelne-bez-klamrowania-do | ZMIENIONY | (pełne, bez klamrowania do zapasu) — przy niedoborze magazynu suma może przewyższać to, co realnie zeszło z magazynu. Obywatele pokazują | (full, not clamped to the stock) — with a storage shortage the total may exceed what actually left the storage. Citizens show |
| edpl-prawo-udzial-prawa-w | ZMIENIONY | PRAWO = udział Prawa w Porządku tego miasta (garnizon, Pałac, Dom Starszyzny/Dwór Zarządcy/Pretorium/Trybunał/Sąd — ta sama liczba co panel miasta). | LAW = the share of Law in this city's Order (garrison, Palace, Elders' House/Steward's Court/Praetorium/Tribunal/Court — the same number as the city panel). |
| edpl-procent-dotyczy-wylacznie-pozy | ZMIENIONY | Procent dotyczy WYŁĄCZNIE pozycji na froncie kolejki (postęp Pracy zgromadzony na tym budynku/jednostce). „W kolejce" | The percentage applies ONLY to the item at the front of the queue (Labour progress accumulated on that building/unit). “In queue” |
| edpl-produkcja-wlasna-ture-teren | ZMIENIONY | Produkcja WŁASNA / turę (teren + konwertery, bez umów dyplomatycznych) — liczba całego imperium: silnik nie rozbija produkcji surowców na | OWN production / turn (terrain + converters, without diplomatic agreements) — a figure for the whole empire: the engine does not split resource production by |
| edpl-przez-korupcje-i-podzial | USUNIĘTY | — | — |
| edpl-rozbicia-powyzej-rateperturn-t | ZMIENIONY | rozbicia powyżej („{ $ratePerTurn }/turę” widoczne na karcie to produkcja ± dyplomacja, BEZ zużycia). | the breakdown above (“{ $ratePerTurn }/turn” shown on the card is production ± diplomacy, WITHOUT consumption). |
| edpl-surowce-zapotrzebowanie-surowc | ZMIENIONY | SUROWCE = zapotrzebowanie surowcowe budynków wybudowanych W TYM mieście / turę (pełne, bez klamrowania do zapasu magazynu — patrz „Zobacz szczegóły zużycia" niżej) — obywatele | RESOURCES = resource demand of buildings built IN THIS city / turn (full, not clamped to the storage stock — see “See consumption details” below) — citizens |
| edpl-w-rozbiciu-zrodel-nizej | USUNIĘTY | — | — |
| edpl-zapasu-przy-niedoborze-magazyn | USUNIĘTY | — | — |
| edpl-zgromadzony-na-tym-budynku | USUNIĘTY | — | — |
| hctp-przy | USUNIĘTY | — | — |
| hctp-yield-detail | NOWY | ({ $icon } { $label }: { $base }{ $mods } · przy 👤) | ({ $icon } { $label }: { $base }{ $mods } · near 👤) |
| k04c-porzadek-lub-rozwijaj-administracje-lok | ZMIENIONY | lub rozwijaj administrację lokalną (Dom Starszyzny → Dwór Zarządcy → Pretorium; Pałac w stolicy), Trybunał albo Sąd. | or develop local administration (Elders' House → Steward's Court → Praetorium; Palace in the capital), Tribunal or Court. |
| k04c-porzadek-palac-w-stolicy-trybunal | USUNIĘTY | — | — |
| k06b-kolejki-gdy-ten-element-ponownie | USUNIĘTY | — | — |
| k06b-kolejki-zebrana-praca-nazwa-postep | ZMIENIONY | (zebrana Praca „{ $nazwa }": { $postep }/{ $koszt } — zostanie zachowana i wróci na front, gdy ten element ponownie stanie się aktualnie budowanym — czy to przez kolejną zamianę, czy przez naturalne dokończenie poprzedzającego elementu) | (accumulated Labour "{ $nazwa }": { $postep }/{ $koszt } — it is kept and returns to the front when this item becomes the one being built again — either by another swap or by naturally finishing the preceding item) |
| k07a-fundament-utrzymanie-ulepszen-surowcowyc | USUNIĘTY | — | — |
| k07a-fundament-wplyw-do-puli | ZMIENIONY | (wpływ do puli { $wplyw } − utrzymanie ulepszeń surowcowych { $pracaUpkeep } pkt Pracy/turę) | (contribution to pool { $wplyw } − resource improvement upkeep { $pracaUpkeep } Labour pts/turn) |
| k07b-p1-za-malo-zlota | ZMIENIONY | Za malo zlota ({ $skarb }/{ $koszt }) | Not enough gold ({ $skarb }/{ $koszt }) |
| k08d-handel-docelowo-dystans-miasta-cap | USUNIĘTY | — | — |
| k08d-handel-odejmij-korupcje-dzis-staly | ZMIENIONY | Odejmij korupcję (dziś: stały { $HANDEL_KORUPCJA_ }% brutto; docelowo: dystans, miasta, limit) → handel netto. | Subtract corruption (today: a fixed { $HANDEL_KORUPCJA_ }% of gross; eventually: distance, cities, limit) → net trade. |
| k08e-karty-a-regen-max-parametr-balansu | ZMIENIONY | Regen = % max (parametr balansu, patrz "Odnowa" wyżej) × modyfikator regeneracji z macierzy cywilizacji. | Regen = % of max (balance parameter, see "Replenishment" above) × the regeneration modifier from the civilization matrix. |
| k08e-karty-a-wyzej-modyfikator-regeneracji | USUNIĘTY | — | — |
| k08e-karty-b-lub-rozwijaj-administracje-lok | ZMIENIONY | lub rozwijaj administrację lokalną (Dom Starszyzny → Dwór Zarządcy → Pretorium; Pałac w stolicy), Trybunał albo Sąd. | or develop local administration (Elders' House → Steward's Court → Praetorium; Palace in the capital), Tribunal or Court. |
| k08e-karty-b-palac-w-stolicy-trybunal | USUNIĘTY | — | — |
| kcs-docelowo-dystans-miasta-cap | USUNIĘTY | — | — |
| kcs-odejmij-korupcje-dzis-staly | ZMIENIONY | Odejmij korupcję (dziś: stały { $HANDEL_KORUPCJA_ }% brutto; docelowo: dystans, miasta, limit) → handel netto. | Subtract corruption (today: a fixed { $HANDEL_KORUPCJA_ }% of gross; eventually: distance, cities, limit) → net trade. |
| kcs-regen-max-parametr-balansu | ZMIENIONY | Regen = % max (parametr balansu, patrz "Odnowa" wyżej) × modyfikator regeneracji z macierzy cywilizacji. | Regen = % of max (balance parameter, see "Replenishment" above) × the regeneration modifier from the civilization matrix. |
| kcs-wyzej-modyfikator-regeneracji | USUNIĘTY | — | — |
| pbe-zaleglych-zadan | ZMIENIONY | ({ $n } zaległych żądań) | ({ $n } pending requests) |
| pbsy-sklad | ZMIENIONY | Skład ({ $n }) | Composition ({ $n }) |
| pow-your-power | ZMIENIONY | % (Twoja moc { $mine } vs { $theirs }) | % (your power { $mine } vs { $theirs }) |
| sld-existing | ZMIENIONY | Istniejące sejwy ({ $count }): { $names } | Existing saves ({ $count }): { $names } |
| tile-improvement-none-label | ZMIENIONY | Ulepszenie: { $none } | Improvement: { $none } |
| tile-improvements-built | ZMIENIONY | Ulepszenia postawione: | Built improvements: |
| ucss-mnoznik | USUNIĘTY | — | — |
| ucss-parametr | ZMIENIONY | (parametr { $param }, ułamek maks. HP) | (parameter { $param }, fraction of max HP) |
| ucss-ubytekproc-wartosci-bojowej-be | ZMIENIONY | = −{ $ubytekProc }% wartości bojowej (bez Pancerza; parametr { $param }, mnożnik) | = −{ $ubytekProc }% combat value (without Armour; parameter { $param }, multiplier) |
| ucss-ulamek-maxhp | USUNIĘTY | — | — |
| urc-no-gold | ZMIENIONY | Za mało złota ({ $skarb }/{ $koszt }) | Not enough gold ({ $skarb }/{ $koszt }) |
| urp-no-money | ZMIENIONY | Za mało Pieniądza ({ $skarb }/{ $surcharge }) | Not enough Money ({ $skarb }/{ $surcharge }) |

Uwagi do EN: pisownia brytyjska (Labour, Armour, Replenishment, „Elders' House” zgodnie z istniejącym EN); cudzysłowy typograficzne „“…”” w nowych zdaniach zgodnie z resztą EN (decyzja A z cudzyslowy-SRC); ASCII `"` tylko tam, gdzie była w istniejącym EN (edpl-cywilizacja, k08e/kcs-regen, edpl-procent).

## 6. Odstępstwa (do potwierdzenia)

1. Stałe PW_EXCHANGE_TOOLTIP / RELATION_DEAL_TOOLTIP zostają literałami PL. Powód: nakładka i18n (tools/i18n-overlay.mjs, „constant … does not hold the PL text”) wymaga literału `const NAME = '<tekst PL>'` w pliku. Stałe nie są rysowane w grze: UI wyświetla `tx('dabe-exchange-tooltip')` i `tx('dabe-relation-tooltip')` (kompletne klucze PL/EN, ten sam tekst co stałe). Nie ma więc PL widocznego w EN. Gdyby właściciel chciał, by stałe też szły przez t(), potrzebna jest zmiana w nakładce (r2, decyzja).
2. sld-existing: wielokropek („…”, obcinanie listy do 3 nazw) przeniesiony z kodu do argumentu `names`. Powód: nakładka nie rozwija selektora Fluent (`element select cannot be expanded here`). Tekst PL/EN bez zmian.
3. hexContextTooltip.ts: zamiast łańcucha nawiasu otwieranego w kodzie, mods zbierane w `modsTxt` i całość idzie przez `hctp-yield-detail`. Ta zmiana nie zmienia tekstu (sprawdzone) i jest częścią rejestru repin-ui3/r4.
4. tools/dom-harness/k4-dom-expand.mjs — dodatkowa postać `&quot;` (sekcja 4.2).
5. Trailery commita: sesja wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` (atrybucja systemowa); dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano atrybucję systemową, `Claude-Session` jak w dispatchu.
6. Nie zmieniano gra/, WERSJE.md, Rust, workflow, tools/ w katalogu głównym repo.

## 7. Plan i decyzje dla Operatora r2 (ta sama gałąź, to samo ID)

1. Decyzja właściciela (pkt a w 4.3): kopie bajtowe pinu edb8fb56 — src/ui/powerOverlayHud.ts, src/ui/cityCaptureNotice.ts. Dwie drogi: (A) usunąć oba wpisy z tools/pin-manifest.json z uzasadnieniem (wzorzec P5-REPIN-UI-2 §11: wpisy przeniesione poza manifest, z opisem), co wymaga sprawdzenia, czy żaden inny weryfikator ich nie wymaga; (B) przywrócić dawną kompozycję w tych dwóch miejscach i zostawić dwa klucze z niedomkniętym nawiasem jako wyjątek w strażniku z uzasadnieniem — to wymaga decyzji właściciela, bo wyjątki strażnika są puste z założenia. Rekomendacja Operatora: A.
2. K-bloki (4.3 b): dodać podstawienia LINE_SUBS (k06b, k07a, k07b, k08e-karty-b) z powodami, zgodnie z konwencją istniejących plików *-subs.mjs; sprawdzić, czy k08d i k08e-karty-a przechodzą po zmianach.
3. Ledgery (4.3 c, d): przeliczyć sha/bytes portów (overlayDomPorts, portDomUI3B/C) i uzupełnić wpisy onlyPort/onlyPortCount w tools/repin-r4-exclusions.json i tools/repin-ui3-manifest.json wg wyjścia verifierów; każdy nowy wpis z klasą tekst_i18n i uzasadnieniem (ten sam wzorzec co w cudzysłowy-SRC, sekcja E). Uwaga: buildModeHud.ts ma w nakładce bmhd-zakres z `unused arguments` — przy zmianie wywołania (sprawdzić `MAX_PROCENT_PULI`) lub przez wpis webValue.
4. Po 1–3: `npm run check` = 0, node --test = 703/0 (lub z jawnie uzasadnionymi zmianami testów 626/645/647/670/693), repin-ui2c/ui3b/ui3c/ui3d = 0 (już są), harness:i18n PASS (już jest).
5. Przekazać Evaluatorowi r2 z listą zmienionych plików i wynikami bramek; push/PR/merge nadal zakazane.

## 8. Testy i dowody (ścieżki w scratchpadzie)

- Baza: `scratchpad/nawiasy/base/*.log`, `base/summary.txt`.
- Po zmianach: `scratchpad/nawiasy/after1/`, `after2/` (sprzed poprawek k4 i sld; po poprawkach pojedyncze wyniki w `c5-ui3c.log`, `c6-ui3c.log`, `c7-nodetest.log`, `c8/`).
- Skan nawiasów: `scratchpad/nawiasy/scan-parens.mjs`, `parens-base.tsv`.
- Weryfikacja PL: `scratchpad/nawiasy/verify.mjs`, `specs-a.mjs`, `specs-b1.mjs`, `specs-c.mjs`, `consts.mjs`.
- Mutacje strażnika: `scratchpad/nawiasy/mutacje/`.
- Tabela PL/EN: `scratchpad/nawiasy/tabela-pl-en.md`.

## 9. Ryzyka

- Zmiana struktury tekstu w plikach objętych kopiami pinu lub K-blokami wymaga ledgerów; do czasu ich uzupełnienia nie wolno deployować (bramka check czerwona).
- DOM w grze nie był porównywany dla wszystkich 47 zmienionych kluczy osobno; pokrycie bramkami repin-ui2c/ui3b/ui3c/ui3d i harness:i18n jest częściowe.
- Aplikacja Tauri nie była uruchamiana (zgodnie z dispatchem).

RUNDY: 1/5
NASTĘPNY KROK: Operator r2 — pkt 7.1 (decyzja właściciela o kopiach pinu; rekomendacja A), potem K-bloki i ledgery; następnie Evaluator r2.
DEPLOY/PUSH: NIE WYKONANO
