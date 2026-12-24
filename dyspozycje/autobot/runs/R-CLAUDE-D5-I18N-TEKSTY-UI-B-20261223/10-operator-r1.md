# 10-operator-r1 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na sprawdzonych ekranach brak widocznych polskich tekstów interfejsu poza jawną, uzasadnioną listą; w trybie PL każdy tekst bajt w bajt jak przed zmianą.
ZMIANY/COMMIT: brak zmian w kodzie, locales ani allow.json. Commit obejmuje wyłącznie ten raport (`runs/R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223/10-operator-r1.md`). Bez zmian w gra/, Rust i workflow.
Baza: worktree `claude-wip/d5-teksty-ui-b`, HEAD przed raportem `951a3def7` (dispatch), czyste drzewo. `npm ci` w `src-tauri/frontend-v2` wykonane (53 pakiety, node_modules git-ignored).

TESTY

PRZED (pomiar na stanie dispatchu, przed jakąkolwiek zmianą):
- `npm run typecheck`: rc 0.
- `npm run test:i18n`: rc 0.
- `npm run harness:i18n`: WYNIK PASS, rc 0, wall 3030 ms / CPU 1661 ms (wewnętrzny budżet 60000 ms). Pomiar w warunkach współbieżnych z innymi tematami na 4 rdzeniach.
- `npm run harness:newgame`: rc 0, oczekiwane=124 (known_bug=6), nieoczekiwane=0, nieaktualne=0.
- Pominięte w tej rundzie: `npm run check`, `node --test`, harnessy mutacji, `git diff --check`. Bez zmian w kodzie PO = PRZED, więc nie były potrzebne do oceny stanu.

INWENTARYZACJA (K1, wynik częściowy)

Źródło (a) — `src-tauri/frontend-v2/tools/i18n-visible-text.allow.json`: 46 plików, 237 wpisów.
Klasyfikacja wykonana dla wszystkich plików, pełna tabela plik:linia dla każdego z 237 wpisów NIE została wykonana. Poniżej kategorie z dowodem miejsca użycia.

- Klasa a (identyfikator, klucz danych, wartość wewnętrzna, komentarz, wzorzec regex, nazwa w `t()`): zdecydowana większość. Przykłady: `armyStackLabel.ts:11` (Set identyfikatorów typów jednostek), `cityPanel/k05b-chipy.ts:125-127` (mapa nazw zasobów → id), `sidePanelEventTabs.ts:50-71` (wzorce dopasowania komunikatów silnika), `diplomacyTradeBasket.ts:644` (wartość `<option value="defensywny">`), `siegeMapPanel.ts:237` (id kolejki `taran`), `techDiscoveryNotice.ts:516-517` (komunikat do konsoli, nie UI), `cityPanel/k03-cards.ts:509-510` (powód w metadanych pinu).
- Klasa b (tłumaczone w chwili rysowania, miejsce użycia podane):
  - `buildModeHud.ts:30` — stała `AUTO_BUILD_DISABLED_HINT`; widoczny tekst to `tx('bmhd-wlacz-automatyzacje-budowy-w')` w linii 581.
  - `diplomacyAcceptanceBalance.ts:26,33` — `PW_EXCHANGE_TOOLTIP` i `RELATION_DEAL_TOOLTIP`; rysowane przez `tx('dabe-exchange-tooltip')` (linia 117) i `tx('dabe-relation-tooltip')` (linia 90).
  - `diplomacyAudience.ts:632` — `RESPEKT_TOOLTIP_PL`; rysowane przez `tx('dae-respekt-jak-duza-jest')` w linii 1502.
  - `cityPanel/k01a-fundament.ts:142,668,721` oraz `entityCards/buildingAdapter.ts:87` — `HANDEL_ZAMOZNOSC_LABEL`, `BUILDING_UPKEEP_ZERO_LABEL`, `EPOCH_LABEL`; rysowane przez `valueLabel()` (`k05b-podzial.ts:82,113`, `k05b-karty.ts:179`, `k01b-f.ts:94,111,130`).
  - `cityPanel/k06b-jednostki.ts:27` — `PULA_LBL`; rysowane przez `t('k06b-jednostki-ulepszenia-pula')` w linii 108.
  - `sciencePicker.ts:506` — `EPOCH_ORDER`; rysowane przez `valueLabel(ep)` (okolice linii 1385).
  - `techTreeView.ts:143` — `ZONES.epoka`; w nagłówku stref używane `i18nT('ttvw-kamienia' | 'ttvw-brazu' | 'ttvw-zelaza')` (linia 615).
  - `newGameFlow.ts:697-699` — `EPOCHS` (name/flavor); nadpisywane kluczami `ng-epoch-*` przez `EPOCH_TEXT_KEYS` (linie 703-716).
- Klasa c (widoczny polski tekst w EN, bez tłumaczenia) — potwierdzona:
  - `diplomacyPanel.ts:207-210`, tablica `PLACEHOLDER_RELATIONS`, używana gdy brak haka (`isPlaceholder`, linia 288); nazwa civ rysowana jako `esc(rel.civ)` w linii 266:
    - `'Hunowie'` (linia 207) — NIE występuje w allowlist; skaner go nie łapie.
    - `'Chińczycy'` (linia 208) — wpis w allowlist.
    - `'Grecy'` (linia 209) — wpis w allowlist.
    - `'Egipcjanie'` (linia 210) — NIE występuje w allowlist; skaner go nie łapie.
    - Dla porównania `Sparta` w linii 206 jest już tłumaczona (`tx('dpl-sparta-miasto-panstwo')`), więc wzorzec tłumaczenia istnieje.

Do weryfikacji w kolejnej rundzie (nie zamykane tutaj):
- `newGameFlow.ts:105-108` — `qualityTierToLabel` zwraca 'Niska' / 'Średnia' / 'Wysoka'; wynik idzie do `mapQualityLabel` (linia 2235) i `bundledLabel` (linia 2237). Prawdopodobnie wartość ustawienia (a), ale nie sprawdzono, czy któryś odczyt trafia do UI bez `valueLabel`.
- `newGameFlow.ts:2334-2340` — `GEN_STATUS` z komunikatami postępu (z emoji). Stała wygląda na nieużywaną (w raporcie UI-A opisana jako nieużywana); nie zmieniano.
- Domyślne wartości `'Normalnie'` w `newGameFlow.ts:2239-2243` i `2502-2506` — prawdopodobnie wartości ustawień (a); nie sprawdzono.

Źródło (b) — szerszy skan `src/**/*.ts` (grep: literał z polskim znakiem poza `t(`, `tx(`, `i18nT(`, `tryT(`, `valueLabel(`, bez linii komentarzy): 283 linii w 244 plikach. To górne oszacowanie, nie klasyfikacja; zawiera komentarze w cudzysłowach, identyfikatory i wartości wewnętrzne. Klasy nie przypisano.

Liczby per klasa (wymagane przez K1): NIE WYLICZONE w pełni. Dla allowlisty: klasa c = 4 napisy potwierdzone (patrz wyżej), reszta niesklasyfikowana wpis po wpisie.

OCENA KRYTERIÓW
- K1 (tabela inwentaryzacji kompletna, liczby per klasa): NIE SPEŁNIONE — wynik częściowy.
- K2 (klasa c przeniesiona do Fluent, PL bajt w bajt, EN dodane, usunięcie wpisów): NIE WYKONANO. Zakres potwierdzony: 4 napisy z `diplomacyPanel.ts`.
- K3 (teksty z silnika): NIE WYKONANO.
- K4 (lista 23 „stale”): NIE WYKONANO.
- K5 (bramki bajtowe i liczniki wyłączeń): PRZED zielone (typecheck, test:i18n, harness:i18n, harness:newgame). PO: brak zmian, więc nie dotyczy.
- K6 (przypadki harnessu EN/PL i mutacja dla każdego ekranu z przeniesieniem): NIE WYKONANO (brak przeniesień).
- K7 (CI na gałęzi): NIE WYKONANO — NIE WYKONANO (push wyłącznie przez dział).

BLOKADY
1. Zakres rundy: K2–K7 wymagają przeniesienia tekstów do Fluent (PL i EN), zmian w kodzie, rozszerzenia harnessu i mutacji. Nie zrobione; nie zostawiono częściowych zmian w kodzie.
2. Luka skanera: `tools/i18n-visible-text.test.mjs` nie łapie polskich napisów bez diakrytyków, które nie występują w `locales/pl/*.ftl` (`Hunowie`, `Egipcjanie`). Poprawka skanera to zmiana w `tools/` poza tą rundą (dozwolone przez allowlistę, ale wymaga osobnego przebiegu z oceną fałszywych trafień).
3. Pełna klasyfikacja 237 wpisów i 283 linii ze skanu (b) to osobna praca.

PROPOZYCJA PODZIAŁU DLA KOLEJNEJ RUNDY (decyzja właściciela)
- R2a: 4 napisy z `diplomacyPanel.ts:207-210` (klucze Fluent pl/en; PL bez zmian; EN: Huns, Chinese, Greeks, Egyptians), usunięcie wpisów z allowlist, rozszerzenie skanera o te przypadki, przypadek harnessu EN/PL i mutacja.
- R2b: pełna tabela K1 (237 wpisów plik:linia z klasą a/b/c) oraz rozstrzygnięcie 283 linii skanu (b).
- R2c: przeniesienie pozostałych ekranów klasy c, każdy w całości; lista z liczbami dla reszty (wg dispatchu, gdy klasy c jest więcej niż ok. 80).

RUNDY: 1/5

NASTĘPNY KROK: zwrot do Operatora z podziałem zakresu (R2a/R2b/R2c) albo decyzja właściciela o podziale tematu. Evaluator nie powinien oceniać tej rundy jako PASS: K1 i K2–K7 są niezamknięte.

DEPLOY/PUSH: NIE WYKONANO
