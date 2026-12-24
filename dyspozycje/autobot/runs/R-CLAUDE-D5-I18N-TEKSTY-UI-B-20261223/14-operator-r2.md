# 14-operator-r2 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na sprawdzonych ekranach nie ma widocznych polskich tekstów interfejsu poza jawną, uzasadnioną listą; w trybie PL każdy tekst jest bajt w bajt taki jak przed zmianą.

Baza: gałąź `claude-wip/d5-teksty-ui-b`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-teksty-ui-b`, HEAD przed tą rundą `a9bfe7f83` (dopisek 14:15 UTC). Wykonano kroki 1–5 dopisku w całości. Commit: patrz pole `commit` w wyniku (SHA końcowego commita tej rundy).

## Kroki dopisku

1. **Skaner (wykonano).** Nowe moduły: `tools/i18n-visible-text-lib.mjs` (reguły przeniesione bez zmian z testu bramki) i `tools/i18n-visible-text-scan.mjs` (AST przez `typescript`, nie grep). Wypisuje każdy literał poza pozycjami technicznymi z powodem kandydata: `diakryt`, `slowo-pl`, `spojnik`, `zgodny-z-PL`, `bez-znakow`. Test `tools/i18n-visible-text.test.mjs` importuje teraz tę bibliotekę (4/4 testów oryginalnych zielone).
2. **Klasyfikacja (wykonano).** `runs/…/11-inwentaryzacja-r2.tsv` (plik, linia, tekst, powody, miejsce użycia, klasa, uzasadnienie, czy w allow.json). Surowy skan: `runs/…/12-skan-surowy-r2.tsv` (561 wierszy; allow.json: 237/237 wpisów widzianych przez skaner).
3. **Klasa c → Fluent (wykonano częściowo, patrz BLOKADY).** Przeniesione: 8 tekstów (4 w `diplomacyPanel.ts`, 4 w `sideListHud.css.ts`). Klucze PL i EN dodane do `locales/{pl,en}/ui-b4.ftl`.
4. **Bramka rozszerzona (wykonano).** Reguła `bez-znakow` w oznaczonych plikach (`current()` w teście): 11 unikalnych tekstów dopisanych do allow.json z klasą (fill low/warn, top left, Multiplayer, Dostepna, Standardowy, nb back/next, casus belli, pokoj zawarty, wypowiada wojn). Dodany test jednostkowy klasyfikatora (5/5 zielonych).
5. **K3, K4, K5, K6 (wykonano, z wyjątkami opisanymi niżej).**

## Zmiany (allowlista)

- `locales/pl/ui-b4.ftl`, `locales/en/ui-b4.ftl`: +4 klucze `dpl-*` (diplomacyPanel) i +4 klucze `slh-*` (sideListHud). PL bajt w bajt jak przed zmianą (łącznie en=4717, pl=4613; +8 w każdym).
- `src-tauri/frontend-v2/src/ui/diplomacyPanel.ts`: `PLACEHOLDER_RELATIONS` — cztery nazwy zastępcze jako `get civ() { return tx('dpl-…'); }` (ten sam wzorzec co Sparta; odwracalny przez i18n-overlay, `verify-pin-copies` 426/426 bez zmian sha).
- `src-tauri/frontend-v2/src/ui/sideListHud.css.ts`: `armyStatusBadge` — 4 teksty przez `tx('slh-…')`, dodany import `// i18n-overlay` (plik przypięty w pin-manifest; pin zgodny).
- `tools/i18n-visible-text.allow.json`: −`Chińczycy`, −`Grecy` (diplomacyPanel); +11 wpisów z reguły `bez-znakow` (patrz krok 4).
- `tools/dom-harness/i18n-panels-entry.ts`: +2 sceny: `diplomacy-placeholder` (showDiplomacyPanel, podgląd bez haka) i `army-status-badges` (armyStatusBadge + sideListBadgeHtml).
- `tools/dom-harness/i18n-panels.exceptions.json`: stale 43 → 63. Nowe wyjątki (20) z uzasadnieniem: 17 tekstów panelu dyplomacji i 3 plakietki armii, bo main.ts nie odświeża tych widoków po zmianie języka (refreshTranslatedViews); wiersz 23 listy, nie naprawiane w tym temacie.
- `tools/dom-harness/mutate-i18n-panels.mjs`: +M8 (cofnięta nazwa nacji), +M9 (cofnięta „uśpiona”).
- `tools/i18n-visible-text-lib.mjs`, `tools/i18n-visible-text-scan.mjs`: nowe pliki (tools/i18n-*).

Nie dotykano: `gra/`, Rust, workflow, `tools/pin-manifest.json` i `repin-*.json` (sha bez zmian), `WERSJE.md`, `git add -A` (pliki dodawane jawnie).

## Zmiany przejrzane i cofnięte w tej rundzie (świadomie)

- `controller/foundFirstCity.ts`, `controller/saveLoad.ts`: pierwotnie zamieniono literały na `t()`. Cofnięto: teksty te są już tłumaczone przy rysowaniu przez `LocalizedError` (`textKey = reasonKey`) i `errorMessage(error, t)` w `foundFirstCityPanel.ts:106` i `saveLoadPanel.ts:82`. Dodatkowo import `../i18n` w modułach testowanych przez `node --test` powodował `ERR_UNSUPPORTED_DIR_IMPORT` (7 plików testowych czerwonych). Klasa: b.
- `rendering/visibleMapSvg.ts` (aria-label): cofnięto, bo `main.ts` nadpisuje aria-label `t('session-map-aria')` zaraz po renderze (drawMapLabel). Klasa: b.
- `cameraFocusPanels.ts` (nazwy terenu Laka, Rownina, …): klasa a. Wartość jest kluczem koloru minimapy (`TEREN_KOLOR[hex.teren]` w `minimapHud.ts:269`), nie jest rysowana jako tekst.
- `data.ftl` (en): dopisanie kluczy dla etykiet newGame okazało się zbędne, bo klucze `data-setting-*-opt-*` już istnieją (cofnięte, plik = HEAD).

## Podział klas (K1; liczby = wiersze TSV, 562 = 561 ze skanu + 1 ręczny)

| klasa | wiersze | znaczenie |
|---|---|---|
| c-przeniesiona-r2 | 8 | przeniesione do Fluent w tej rundzie (diplomacyPanel 4, sideListHud 4 w tym „auto-eksploracja”) |
| b | 100 | tłumaczone przy rysowaniu (valueLabel / i18nValues KEYS, tx/t, LocalizedError, dane data-setting-*, formatPlI18n) |
| a | 319 | identyfikator, klucz, wartość wewnętrzna, kolor, wzorzec, komunikat deweloperski |
| a-nieosiagalne | 63 | perfReport.ts i sceneTimingReport.ts: nieimportowane przez aplikację (tylko harnessy dom-harness) |
| a-atrapa-MOCK | 25 | dane atrapy kontrolera (mock.ts, mockCatalog.ts, newGameQueries.ts, newGameCatalog.ts) — do potwierdzenia, patrz BLOKADY |
| nie-polski | 36 | angielskie lub skróty techniczne (HP, AI, Auto, Multiplayer, Power, City, Escape, top left, fill low/warn, nb next/back, i, z) |
| a-martwe | 9 | GEN_STATUS (newGameFlow.ts:2335–2340, nieużywana), badge „Dostepna” (pole nieczytane) |
| K3-silnik-lub-katalog | 2 | `Moc` (power-labels.ts:21, fallback katalogu silnika) i `Drewno` (cityPanelK05a.ts:53, stockLabels z kontrolera) |

Klasa a jest przypisywana na podstawie kontekstu każdego wiersza (miejsce użycia w TSV); nie jest to zgadywanie po treści.

Uwagi do klasy b, których miejsce rysowania NIE zostało potwierdzone w tej rundzie: `Buduj`/`Ulepsz` (potwierdzone miejsca w sąsiednich modułach: k02-units.ts:237 i k04b-queue.ts:126; ścieżka k05b-karty przez host rules nie była prześledzona); `Kamień/Brąz/Żelazo` w scienceHubSnapshotLogic.ts:53,69 (wartość zwracana, odbiorca nie potwierdzony); słowa `formatPl.ts` (zakładana wymiana przez formatPlI18n, potwierdzone tylko importy); flavory epok newGameFlow.ts:697–699 (wg notatki r1 nadpisywane przez EPOCH_TEXT_KEYS 703–716, nie odtwarzane tutaj).

## Testy (przed → po)

| bramka | przed | po |
|---|---|---|
| `npm run typecheck` | rc 0 | rc 0 |
| `npm run check` | rc 0 | rc 0 (check-no-logic-imports 300 plików, 0 trafień; verify-pin-copies 426, 0 niezgodnych; repin-ui2/ui3 OK; repin-r4-exclusions wyłączeń 946 bez zmian) |
| `npm run test:i18n` | rc 0 | rc 0 (7/7) |
| `npm run harness:i18n` | PASS, 43 stale, wall 2253 ms / CPU 1600 ms | PASS, 63 stale (+20 opisanych), wall 1707 ms / CPU 1515 ms; klucze użyte w src 4465 → 4473, brak w en: 0 |
| `npm run harness:newgame` | rc 0, oczekiwane=124, nieoczekiwane=0 | rc 0, oczekiwane=124, nieoczekiwane=0 |
| `node --test` (wszystkie 38 plików *.test.mjs/ts w src i tools) | 232 testów: 7 plików czerwonych (ERR_UNSUPPORTED_DIR_IMPORT po błędnym imporcie, usunięte) | 281/281 zielonych |
| `harness:i18n:mutate` (M1–M9) | — | M1–M9 CZERWONE (oczekiwane), w tym nowe M8 i M9 |
| `git diff --check` | — | czysty |

Czasy harnessu mierzone przy współbieżnych innych tematach na 4 rdzeniach; porównuj je z zastrzeżeniem.

## BLOKADY i decyzje dla Evaluatora

1. **K2 niepełne w klasie c:** `Moc` (fallback katalogu silnika `powerHudLabelPl`) i `Drewno` (stockLabels z kontrolera) to etykiety z DTO/katalogu. Zgodnie z K3 nie zmieniano; wymagają zmiany katalogu lub DTO (poza allowlistą). Oznaczone jako K3.
2. **Decyzja właściciela: atrapa MOCK (25 wierszy).** `controller/index.ts:6` mówi, że domyślny transport to atrapa MOCK. Nie zweryfikowano, czy atrapa jest w ścieżce produkcyjnej; jeśli tak, teksty `MOCK-…` i polskie słowa w mockCatalog są widoczne w EN i wchodzą do K2.
3. **Decyzja: diagnostyka perf (63 wiersze).** perfReport.ts i sceneTimingReport.ts nie są importowane przez aplikację (tylko przez harnessy). Klasa a-nieosiągalne; potwierdzenie należy do Evaluatora.
4. **Pozycja 23 powiększona o 20 wpisów stale** (diplomacy 17, armia 3). Każdy ma reason. Nie naprawiano odświeżania widoków (wymagałoby wpięcia w main.ts, poza allowlistą).
5. **Zakres harnessu K6:** sceny dla 2 przeniesionych ekranów (dyplomacja-podgląd, plakietki armii). Ekrany z wpisami b/a nie były przedmiotem przeniesienia, więc nie mają własnych scen.
6. **Luka skanera:** detektor opiera się na słowniku słów z locales/pl bez en; słowo spoza słownika z myślnikiem („auto-eksploracja”) nie zostało złapane i dodano je ręcznie. Ten sam brak dotyczy każdego polskiego słowa nieobecnego w locales/pl.
7. **K7 (CI na gałęzi):** NIE WYKONANO — push wyłącznie przez dział.

## Wynik K1–K7 (krótko)

- K1: tabela kompletna dla obu źródeł (allow.json 237/237 i wszystkie pliki src), liczby per klasa powyżej. ✔ z zastrzeżeniem o klasie b nie potwierdzonej w 6 miejscach.
- K2: 8 z 8 tekstów interfejsu zidentyfikowanych jako klasa c przeniesiono (PL bez zmian, EN dodane, brytyjska pisownia). Pozostałe klasy c: K3 (2) i pytania decyzyjne (atrapa MOCK, perf). Częściowo ✔.
- K3: teksty z silnika/katalogu nie zmieniane, wypisane (Moc, Drewno, wzorce sidePanelEventTabs). ✔
- K4: 43 stale bez zmian + 20 nowych, opisane w pliku wyjątków. ✔ (do decyzji Evaluatora)
- K5: wszystkie bramki bajtowe i liczniki zielone; podniesienia liczb (allow +11, stale +20, nowe klucze +8/+8) uzasadnione klasą i powodem. ✔
- K6: sceny dla 2 przeniesionych ekranów, EN bez polskiego tekstu po odświeżeniu, PL bez zmian; mutacje M8/M9 czerwone. ✔
- K7: NIE WYKONANO.

NASTĘPNY KROK: Evaluator ocenia klasę a-atrapa-MOCK (czy widoczna) i a-nieosiągalne (perf), zatwierdza 20 nowych wpisów stale (pozycja 23) i decyduje o K3 (Moc, Drewno). Po tym Operator ewentualnie przenosi K3 przez katalog silnika. Integracja i push po osobnej autoryzacji.

RUNDY: 2/5

DEPLOY/PUSH: NIE WYKONANO
