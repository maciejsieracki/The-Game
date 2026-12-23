# 12-obrona-r1 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: Każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę bajtową względem weba, a linie wyłączone z tej bramki są policzone, uzasadnione i nie mogą rosnąć po cichu.
RUNDA: 1/5 (obrona zarzutów Evaluatora 1–6)
BAZA: b8866985d37f20cf4e9c4f2e3ed0a9906f7cf854 (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-i18n-manifest-2, gałąź claude-wip/d5-i18n-manifest-2)
ROLA: Obrona. Poprawki kodu i testów, pomiary, odpowiedzi na zarzuty. Bez push, merge, PR, deployu i zmian w gra/. Źródło weba tylko przez git show.

Legenda klas: (a) identyfikator lub wartość wewnętrzna (także nieczytana), (b) tłumaczony przy rysowaniu, (c) widoczny po polsku także w EN = dług.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — brak testu uruchamianego przez node --test dla bramki wzrostu. Dodano `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs` (8 testów: kontrola kopii bez zmian + 7 psuć M1–M7). Każde psucie działa na kopii drzewa w katalogu tymczasowym (`os.tmpdir()`), repo nie jest zmieniane. Wynik: `node --test tools/verify-repin-ui3-copies.test.mjs` → tests 8, pass 8, fail 0. Przy okazji test wykrył realną lukę, którą naprawiono: w `verify-repin-ui3-copies.mjs` kontrola `WYŁĄCZENIA` dla `portDomUI3B` stała PO gałęzi `if (!web86 || !base) continue;` (DELTA wymaga git), więc przy `--no-git` podniesienie onlyPortCount przechodziło z exit 0. Przed poprawką: `not ok 5 - M4 … Expected "actual" to be strictly unequal to: 0 … actual: 0`. Poprawka: kontrola przeniesiona przed gałąź git, `verify-repin-ui3-copies.mjs:311` (`if (f.onlyPortCount !== (f.onlyPort ?? []).length) fail(\`WYŁĄCZENIA …\`)`). Po poprawce: 8/8. Pokryte mutacje (dispatch wymaga co najmniej 3): M1 linia dopisana bez uzasadnienia (`WYŁĄCZENIA-DIFF src/ui/orderPanel.ts (overlayDomPorts): port−web 26 linii, zapisano 25; bez wpisu 1`); M2 zmieniony polski tekst w `locales/pl/newgame.ftl` (`SHA src/ui/newGameFlow.ts (portDomUI3B) oczekiwano …`); M3 obcy kod za `// i18n-overlay` (`WYŁĄCZENIA-DIFF src/ui/unitPanelHud.ts …: port−web 5 linii, zapisano 4; bez wpisu 1`); M4 onlyPortCount portDomUI3B +1 (`onlyPortCount=468 ≠ wpisów onlyPort 467`); M5 onlyPortCount overlayDomPorts +1; M6 klasa uzasadnienia +1 (`suma klas 26 ≠ onlyPortCount 25`); M7 brak uzasadnienia pliku. M1 i M3 przeliczają SHA/bytes portu i wpisu manifestu w kopii, więc czerwieni się tylko badana bramka (WYŁĄCZENIA-DIFF); M2 celowo zmienia postać pliku (czerwień SHA); M4–M7 zmieniają wyłącznie manifest w kopii. Test sprawdza też, że kopia bez zmian daje exit 0 i `wyłączeń=287`.

2. PRZYJMUJĘ — tabela K7 dopisana (sekcja K7 niżej, 29 wierszy z plik:linia i klasą). Opis w 10-operator-r1.md „6 wpisów z emoji = etykiety/teksty etapów startu” jest BŁĘDNY i jest tu skorygowany:
   - `GEN_STATUS` (`src-tauri/frontend-v2/src/ui/newGameFlow.ts:2334-2341`): jedyne wystąpienie `GEN_STATUS` w pliku to definicja (`grep -n GEN_STATUS` → 1 trafienie, linia 2334). Sześć emoji to tablica nieczytana w porcie. W webie tę tablicę czyta `renderGenStep` (`gra/src/ui/newGameFlow.ts:2203-2218 @9b019a7d8`, `GEN_STATUS[0]` w `gen-status`). Patrz pkt 6.
   - `EpochOption.flavor` (`newGameFlow.ts:695-699`): pole nieczytane. Jedyne trafienia słowa `flavor` w pliku to linie 695-716; odczyt tekstu opisu idzie przez `epochFlavor()` (`:714-716`) → `t(keys.flavor)`, a nie przez pole literału.
   - Grupa (c) jest pusta. Dowody w sekcji K7 (162 klucze `t('ng-…')` w pliku mają tłumaczenie EN; 9 par katalog-wartość używanych w `settingOptionText` ma tłumaczenie EN; etykiety `ng-distance-*` mają EN).
   - Wariant A z DECYZJI-1 jest zgodny z dispatchem po uzupełnieniu tabeli. Wpisy `i18n-visible-text.allow.json` NIE zmieniano (zakaz podnoszenia wyłączeń nie jest naruszony, bo ta runda nic nie dopisuje).

3. PRZYJMUJĘ (korekta r2: patrz K3) — 467 wpisów onlyPort `newGameFlow.ts` zliczono skryptem (klasyfikacja regułowa, priorytet reguł, każdy wpis = dokładnie jedna klasa). Suma 467 = 467 (`wejście 467`). Wynik w sekcji K3. W r2 każda z 122 linii LOGIKA ma klasę z konkretnym uzasadnieniem (K3); pozycja otwarta z r1 jest zamknięta.

4. PRZYJMUJĘ — `tools/repin-ui3-manifest.json` → `overlayDomPorts.files[].reason` = `{tekst, klasy}` dla każdego z 14 plików; `klasy` = liczby linii per klasa, suma = `onlyPortCount` (łącznie 287). Bramka: `verify-repin-ui3-copies.mjs:386-394` — UZASADNIENIE (brak pola, klasy nieujemne całkowite, suma klas = onlyPortCount); testy M6 i M7. Tabela per plik w sekcji K4.

5. PRZYJMUJĘ — tabela K1 per plik (109 plików z `t(` w `src/**`, bez testów; sekcja K1). Poprawione liczby: pomiar z dispatchu/operatora używał filtra importu `from '[./]+i18n'` i pominął 9 plików (import przez `../i18n/core.ts` albo wstrzyknięte `t()`). PRZED (e311a87da): znacznik 96 / bez znacznika 13 / ŻADEN 37 (operator podał 96 / 4 / 28). PO (b8866985d): znacznik 97 / bez znacznika 12 / ŻADEN 23 (operator podał 97 / 3 / 14). Dwanaście plików bez znacznika to dokładnie zestaw z zarzutu (rivalsPanel, saveLoadPanel, hexInfoPanel, hexTileYieldSection, foundFirstCityPanel, languageSwitch, mapViewToggle, localizedError, i18n/core, formatPlI18n, i18nValues, main.ts). Dowód braku źródła weba: `git cat-file -e 9b019a7d8:gra/src/ui/<nazwa>` dla wszystkich ŻADEN poza main.ts → brak pliku o tej nazwie (22 pliki „nie”). `src/main.ts`: opis poprawiony — `gra/src/main.ts` ISTNIEJE w 9b019a7d8 (45168 linii, inny program, `git show 9b019a7d8:gra/src/main.ts | wc -l`), więc port nie jest kopią 1:1 i nie ma bramki bajtowej; wcześniejsze „bez 1:1 źródła weba” było nieprecyzyjne.

6. PRZYJMUJĘ — różnica zachowania w `renderGenStep` oznaczona jako RÓŻNICA ZACHOWANIA (pre-existing), a NIE jako zwykły powód wyłączenia. Dowody: web `gra/src/ui/newGameFlow.ts:2212-2218 @9b019a7d8` dodaje `el('div','ring')`, tytuł `'Generowanie świata…'` i `el('div','gen-status', GEN_STATUS[0])`; port `src-tauri/frontend-v2/src/ui/newGameFlow.ts:2343-2346` nie dodaje ani ringu, ani gen-status, ani tytułu; w porcie `GEN_STATUS` tylko definicja (`:2334`). Istnieje przed tematem: w `e311a87da` manifest ma te same cztery wpisy onlyPort (`grep -c 'Generowanie świata'` = 1; w porcie 0 trafień). W manifeście wpisy to indeksy 149–152 listy onlyPort (1-based), indeks 151 = `−  wrap.appendChild(el('div', 'gt', 'Generowanie świata…'))`. Usunięcie martwego kodu i wpisów allow to OSOBNA DECYZJA — nie wykonano. Zgłoszenie do rejestru: patrz „Pozostałości”.

## ZMIANY/COMMIT

Pliki w commicie (allowlista: `src-tauri/frontend-v2/tools/**` i katalog runs/ tematu; `git add` tylko wskazanych plików):
- `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs`: kontrola WYŁĄCZENIA portDomUI3B przeniesiona przed gałąź git (linia 311); blok UZASADNIENIE dla overlayDomPorts (linie 386-394); komentarze nagłówka.
- `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs` (NOWY): 8 testów node:test (kopia bez zmian + M1–M7); kopie w katalogu tymczasowym; źródła weba z `git show <pin>`; bez obiektu pina test jest pomijany z komunikatem.
- `src-tauri/frontend-v2/tools/repin-ui3-manifest.json`: `overlayDomPorts.files[].reason` (14 plików). Formatowanie JSON zachowane (`JSON.stringify(…, null, 2) + "\n"`); diff pliku = 134 wstawienia, 14 usunięć (14 domknięć tablic `]` → `],` przy dopisanym polu `reason`).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/12-obrona-r1.md` (ten raport).

Nietknięte (zgodnie z dispatchem): `src/ui/newGameFlow.ts` (bez zmian w tej rundzie), `tools/i18n-visible-text.allow.json` (bez zmian), `locales/`, `gra/`, `tools/dom-harness/i18n-panels*`. `10-operator-r1.md` NIE jest edytowany; jego twierdzenia wymienione w odpowiedziach 2, 5 i 3 są tu skorygowane.

## K1 — rozpoznanie PRZED / PO (tabela per plik)

Pomiar: skrypt `k1-table.mjs` (w scratchpadzie poza repo) na wszystkich `src/**/*.{ts,tsx,mjs}` bez testów, które zawierają wywołanie `t(` (109 plików). Kolumny: znacznik `// i18n-overlay`; manifest = sekcja, w której ścieżka występuje (pin-manifest / repin-ui2 / repin-ui2g-kblocks / repin-ui3, z nazwą sekcji); web = źródło w pinie manifestu (dla wpisów z `src`/`pin`) albo ta sama ścieżka `gra/<ścieżka>` w 9b019a7d8 / edb8fb56 / 86d510c6 (dla ŻADEN); onlyPort = liczba wpisów onlyPort w manifeście („–” = brak listy wyłączeń, kopia bajtowa lub port-only).

Podsumowanie:
- PRZED (e311a87da): znacznik 96 (manifest 71 + ŻADEN 25); bez znacznika 13 (manifest 1 = newGameFlow + ŻADEN 12); ŻADEN razem 37 (14 portów DOM z nakładką bez manifestu + 11 k0* + 12 bez znacznika).
- PO (b8866985d): znacznik 97 (manifest 86 + ŻADEN 11 = k02…k04d); bez znacznika 12 (wszystkie ŻADEN); ŻADEN razem 23.
- Zmiany PRZED→PO (15 plików): 14 portów DOM z nakładką dołączono do `overlayDomPorts`; `newGameFlow.ts` dostał znacznik i jest w `portDomUI3B`.
- ŻADEN PO = 23: 11 × `cityPanel/k0*` (podział portu, brak 1:1 źródła weba, bez bramki bajtowej z definicji), 9 plików z wstrzykniętym `t()` lub importem przez `../i18n/core.ts` i brakiem źródła weba, `formatPlI18n.ts`, `i18nValues.ts`, `controller/localizedError.ts`, `src/i18n/core.ts` (port-only), oraz `src/main.ts` (web istnieje, port nie jest kopią).

| plik | znacznik | manifest (sekcja) | źródło weba | web | onlyPort |
|---|:-:|---|---|:-:|---:|
| src/controller/localizedError.ts | nie | ŻADEN | — | nie | – |
| src/i18n/core.ts | nie | ŻADEN | — | nie | – |
| src/main.ts | nie | ŻADEN | — | tak (ta sama ścieżka, 9b019a7d) | – |
| src/ui/armyListHud.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/armyListHud.ts | tak | 20 |
| src/ui/armyMergePanel.ts | tak | repin-ui3-manifest.json:files | src=gra/src/ui/armyMergePanel.ts | tak | – |
| src/ui/armySplitPanel.ts | tak | repin-ui3-manifest.json:files | src=gra/src/ui/armySplitPanel.ts | tak | – |
| src/ui/armyStackHud.ts | tak | repin-ui3-manifest.json:portDomUI3B | src=gra/src/ui/armyStackHud.ts | tak | – |
| src/ui/armyStackPrompt.ts | tak | pin-manifest.json:files | pin=gra/src/ui/armyStackPrompt.ts | tak | – |
| src/ui/battleHudTheme.ts | tak | pin-manifest.json:files | pin=gra/src/battle/battleHudTheme.ts | tak | – |
| src/ui/bottomBarHud.ts | tak | pin-manifest.json:files | pin=gra/src/ui/bottomBarHud.ts | tak | – |
| src/ui/buildStampToggle.ts | tak | pin-manifest.json:files | pin=gra/src/ui/buildStampToggle.ts | tak | – |
| src/ui/cityAttackChoice.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/cityAttackChoice.ts | tak | 2 |
| src/ui/cityCaptureNotice.ts | tak | pin-manifest.json:files | pin=gra/src/ui/cityCaptureNotice.ts | tak | – |
| src/ui/cityForeignPick.ts | tak | pin-manifest.json:files | pin=gra/src/ui/cityForeignPick.ts | tak | – |
| src/ui/cityListHud.ts | tak | pin-manifest.json:files | pin=gra/src/ui/cityListHud.ts | tak | – |
| src/ui/cityPanel/k01b-f.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (6) | tak (bloki) | – |
| src/ui/cityPanel/k01b-r.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (15) | tak (bloki) | – |
| src/ui/cityPanel/k01b-t.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (27) | tak (bloki) | – |
| src/ui/cityPanel/k02-breakdown.ts | tak | ŻADEN | — | nie | – |
| src/ui/cityPanel/k04-stock.ts | tak | ŻADEN | — | nie | – |
| src/ui/cityPanel/k04b-queue.ts | tak | ŻADEN | — | nie | – |
| src/ui/cityPanel/k04b-stock.ts | tak | ŻADEN | — | nie | – |
| src/ui/cityPanel/k04b-surowce.ts | tak | ŻADEN | — | nie | – |
| src/ui/cityPanel/k04c-porzadek.ts | tak | ŻADEN | — | nie | – |
| src/ui/cityPanel/k04c-wyzywienie.ts | tak | ŻADEN | — | nie | – |
| src/ui/cityPanel/k04c-zamoznosc.ts | tak | ŻADEN | — | nie | – |
| src/ui/cityPanel/k04d-gospodarka.ts | tak | ŻADEN | — | nie | – |
| src/ui/cityPanel/k04d-kultura.ts | tak | ŻADEN | — | nie | – |
| src/ui/cityPanel/k04d-zycie.ts | tak | ŻADEN | — | nie | – |
| src/ui/cityPanel/k05b-jednostki.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (3) | tak (bloki) | – |
| src/ui/cityPanel/k05b-podzial.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (5) | tak (bloki) | – |
| src/ui/cityPanel/k05b-widgety.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (3) | tak (bloki) | – |
| src/ui/cityPanel/k06b-garnizon.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (9) | tak (bloki) | – |
| src/ui/cityPanel/k06b-jednostki.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (8) | tak (bloki) | – |
| src/ui/cityPanel/k06b-kolejki.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (5) | tak (bloki) | – |
| src/ui/cityPanel/k07a-fundament.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (8) | tak (bloki) | – |
| src/ui/cityPanel/k07b-p2.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (15) | tak (bloki) | – |
| src/ui/cityPanel/k08a-fundament.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (15) | tak (bloki) | – |
| src/ui/cityPanel/k08b-owned.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (2) | tak (bloki) | – |
| src/ui/cityPanel/k08b-purchase.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (1) | tak (bloki) | – |
| src/ui/cityPanel/k08b-rail.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (6) | tak (bloki) | – |
| src/ui/cityPanel/k08b-title.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (2) | tak (bloki) | – |
| src/ui/cityPanel/k08c-podzial.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (1) | tak (bloki) | – |
| src/ui/cityPanel/k08c-praca.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (2) | tak (bloki) | – |
| src/ui/cityPanel/k08d-handel.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (3) | tak (bloki) | – |
| src/ui/cityPanel/k08d-religia.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (3) | tak (bloki) | – |
| src/ui/cityPanel/k08d-slider.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (1) | tak (bloki) | – |
| src/ui/cityPanel/k08d-wealth-pasek.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (2) | tak (bloki) | – |
| src/ui/cityPanel/k08d-wealth.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (2) | tak (bloki) | – |
| src/ui/cityPanel/k08e-karty-a.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (3) | tak (bloki) | – |
| src/ui/cityPanel/k08e-karty-b.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (3) | tak (bloki) | – |
| src/ui/cityPanel/k08e-magazyn.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (3) | tak (bloki) | – |
| src/ui/cityPanel/k08e-topbar.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (3) | tak (bloki) | – |
| src/ui/cityPanel/k09a-rerender.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (3) | tak (bloki) | – |
| src/ui/cityPanel/k09a-tabs.ts | tak | repin-ui2g-kblocks-manifest.json:files | bloki pin-adapter (3) | tak (bloki) | – |
| src/ui/cityUnitPick.ts | tak | pin-manifest.json:files | pin=gra/src/ui/cityUnitPick.ts | tak | – |
| src/ui/civElimNotice.ts | tak | pin-manifest.json:files | pin=gra/src/ui/civElimNotice.ts | tak | – |
| src/ui/diploListHud.ts | tak | repin-ui2-manifest.json:overlayPd | pin=gra/src/ui/diploListHud.ts | tak | – |
| src/ui/diplomacyDealDisplay.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/diplomacyDealDisplay.ts | tak | 57 |
| src/ui/diplomacyPendingHud.ts | tak | pin-manifest.json:files | pin=gra/src/ui/diplomacyPendingHud.ts | tak | – |
| src/ui/diplomacyProposalBanner.ts | tak | pin-manifest.json:files | pin=gra/src/ui/diplomacyProposalBanner.ts | tak | – |
| src/ui/empireBalance.ts | tak | pin-manifest.json:files | pin=gra/src/ui/empireBalance.ts | tak | – |
| src/ui/empireDetailTypes.ts | tak | repin-ui3-manifest.json:portDomUI3B | src=gra/src/ui/empireDetailTypes.ts | tak | – |
| src/ui/empireMiastaTable.ts | tak | pin-manifest.json:files | pin=gra/src/ui/empireMiastaTable.ts | tak | – |
| src/ui/empireOverlayHud.ts | tak | pin-manifest.json:files | pin=gra/src/ui/empireOverlayHud.ts | tak | – |
| src/ui/empireRecruitPanel.ts | tak | repin-ui3-manifest.json:files | src=gra/src/ui/empireRecruitPanel.ts | tak | – |
| src/ui/entityCards/renderer.ts | tak | pin-manifest.json:files | pin=gra/src/ui/entityCards/renderer.ts | tak | – |
| src/ui/formatCompactNumber.ts | tak | repin-ui2-manifest.json:files | pin=gra/src/ui/formatCompactNumber.ts | tak | – |
| src/ui/formatPlI18n.ts | nie | ŻADEN | — | nie | – |
| src/ui/foundFirstCityPanel.ts | nie | ŻADEN | — | nie | – |
| src/ui/gamePauseMenu.ts | tak | repin-ui3-manifest.json:files | src=gra/src/ui/gamePauseMenu.ts | tak | – |
| src/ui/hexContextTooltip.ts | tak | repin-ui3-manifest.json:files | src=gra/src/ui/hexContextTooltip.ts | tak | – |
| src/ui/hexInfoPanel.ts | nie | ŻADEN | — | nie | – |
| src/ui/hexTileYieldSection.ts | nie | ŻADEN | — | nie | – |
| src/ui/hotSeatHandoff.ts | tak | pin-manifest.json:files | pin=gra/src/ui/hotSeatHandoff.ts | tak | – |
| src/ui/hudChip6c.ts | tak | repin-ui3-manifest.json:files | src=gra/src/ui/hudChip6c.ts | tak | – |
| src/ui/i18nValues.ts | nie | ŻADEN | — | nie | – |
| src/ui/improvementBuildConfirm.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/improvementBuildConfirm.ts | tak | 13 |
| src/ui/interHumanDiplomacyHud.ts | tak | pin-manifest.json:files | pin=gra/src/ui/interHumanDiplomacyHud.ts | tak | – |
| src/ui/languageSwitch.ts | nie | ŻADEN | — | nie | – |
| src/ui/mainMenu.ts | tak | pin-manifest.json:files | pin=gra/src/ui/mainMenu.ts | tak | – |
| src/ui/mapLoadingOverlay.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/mapLoadingOverlay.ts | tak | 6 |
| src/ui/mapToolbarHud.ts | tak | pin-manifest.json:files | pin=gra/src/ui/mapToolbarHud.ts | tak | – |
| src/ui/mapUnitHudSkin.ts | tak | pin-manifest.json:files | pin=gra/src/ui/mapUnitHudSkin.ts | tak | – |
| src/ui/mapViewToggle.ts | nie | ŻADEN | — | nie | – |
| src/ui/minimapHud.ts | tak | repin-ui3-manifest.json:portDom | src=gra/src/ui/minimapHud.ts | tak | – |
| src/ui/naukaLabel.ts | tak | pin-manifest.json:files | pin=gra/src/ui/naukaLabel.ts | tak | – |
| src/ui/newGameFlow.ts | tak | repin-ui3-manifest.json:portDomUI3B | src=gra/src/ui/newGameFlow.ts | tak | 467 |
| src/ui/orderPanel.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/orderPanel.ts | tak | 25 |
| src/ui/postBattleSummary.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/postBattleSummary.ts | tak | 11 |
| src/ui/powerOverlayHud.ts | tak | pin-manifest.json:files | pin=gra/src/ui/powerOverlayHud.ts | tak | – |
| src/ui/resourceColors.ts | tak | pin-manifest.json:files | pin=gra/src/ui/resourceColors.ts | tak | – |
| src/ui/rivalsPanel.ts | nie | ŻADEN | — | nie | – |
| src/ui/saveLoadDialog.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/saveLoadDialog.ts | tak | 82 |
| src/ui/saveLoadPanel.ts | nie | ŻADEN | — | nie | – |
| src/ui/sidePanelEventTabs.ts | tak | repin-ui3-manifest.json:files | src=gra/src/ui/sidePanelEventTabs.ts | tak | – |
| src/ui/sidePanelHud.ts | tak | repin-ui3-manifest.json:files | src=gra/src/ui/sidePanelHud.ts | tak | – |
| src/ui/siegeMapPanel.ts | tak | repin-ui3-manifest.json:portDomUI3B | src=gra/src/ui/siegeMapPanel.ts | tak | 5 |
| src/ui/triumphCityStateNotice.ts | tak | pin-manifest.json:files | pin=gra/src/ui/triumphCityStateNotice.ts | tak | – |
| src/ui/turnTransitionOverlay.ts | tak | pin-manifest.json:files | pin=gra/src/ui/turnTransitionOverlay.ts | tak | – |
| src/ui/unitCardStatus.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/unitCardStatus.ts | tak | 31 |
| src/ui/unitForeignPick.ts | tak | pin-manifest.json:files | pin=gra/src/ui/unitForeignPick.ts | tak | – |
| src/ui/unitInfoCard.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/unitInfoCard.ts | tak | 19 |
| src/ui/unitInfographic.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/unitInfographic.ts | tak | 7 |
| src/ui/unitPanelHud.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/unitPanelHud.ts | tak | 4 |
| src/ui/unitReplacePicker.ts | tak | repin-ui2-manifest.json:portDomRefs | pin=gra/src/ui/unitReplacePicker.ts | tak | – |
| src/ui/victoryScreen.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/victoryScreen.ts | tak | 6 |
| src/ui/wikiHubHud.ts | tak | repin-ui3-manifest.json:overlayDomPorts | src=gra/src/ui/wikiHubHud.ts | tak | 4 |
| src/ui/wonderCompletedNotice.ts | tak | pin-manifest.json:files | pin=gra/src/ui/wonderCompletedNotice.ts | tak | – |

Uwaga do kolumny onlyPort: 287 = suma 14 plików overlayDomPorts (sekcja K4); 467 = newGameFlow; 5 = siegeMapPanel; pozostałe porty portDomUI3B mają 0.

## K3 — newGameFlow.ts: onlyPort przed i po (korekta r2)

- PRZED (e311a87da): onlyPort = 697 (+445, −252), onlyWeb = 0.
- PO (b8866985d, liczba bez zmian w r2): onlyPort = 467 (+330, −137), onlyWeb = 0, `onlyPortCount` = 467.
- Korekta r2 (ustalenia FC 1 i 2): wpis `newGameFlow` w `tools/repin-ui3-manifest.json` ma teraz `onlyPortKlasa` (467 klas, ta sama kolejność co `onlyPort`) i `onlyPortUzasadnienia` (konkretny powód dla każdej użytej klasy). Bramka `verify-repin-ui3-copies.mjs` (portDomUI3B) wymaga pokrycia wszystkich linii i odrzuca etykietę „pozostałość”; testy M8 i M9 w `verify-repin-ui3-copies.test.mjs` to sprawdzają.
- Zarzut 3 z r1 („PRZYJMUJĘ”, „zarzuty 1–6 zamknięte”) był za mocny: r1 nie domknęła K3, bo 122 linie LOGIKA miały tylko etykietę „pozostałość”. Ten stan jest skorygowany niniejszą sekcją; w r1 nie było zgodne z K3.

Klasyfikacja 467 wpisów (wynik linia po linii: `ngf-classes.tsv` w scratchpadzie poza repo; przypisanie klas w manifeście, `apply_k3.py` w scratchpadzie). Klasy `RZ-*` to kandydaci do rejestru, nie uzasadnienia.

| klasa | + | − | razem | uzasadnienie (skrót; pełny tekst w manifeście) |
|---|---:|---:|---:|---|
| RZ-renderGenStep | 0 | 4 | 4 | RÓŻNICA ZACHOWANIA (pkt 6): web renderGenStep @2212-2218 dodaje ring, tytuł „Generowanie świata…” i gen-status; port (@2342-2346) nie. Przed tematem. |
| RZ-migracja-legacy-kandydat | 0 | 6 | 6 | KANDYDAT RZ (ustalenie 2): web `migrateAdvLandFractionFromLegacy` (wywołanie @453, definicja @476-481) bez odpowiednika w porcie. Po migracji web wywołuje `syncAdvLandFromWorldType` bezwarunkowo (@454), więc wynik prawdopodobnie bez zmian; do potwierdzenia przez Evaluatora. Linie `syncAdvLandFromWorldType` (wcięcie 4, @454 i @479) są w jednej klasie, bo identyczny tekst nie rozstrzyga, które wystąpienie czyje. |
| RZ-latentny-fallback-epok | 3 | 1 | 4 | RÓŻNICA LATENTNA: web wraca do `['kamien','braz','zelazo']` / `'kamien'` (@548-552), port do `[]` / `''`. W `gra/data/civs.json` @9b019a7d8 wszystkie 15 cywilizacji ma niepusty `epokiStartowe`, więc różnica nieosiągalna dla obecnych danych; katalog Rust nie sprawdzony. |
| RZ-kolejnosc-zapisu-prefs | 0 | 3 | 3 | RÓŻNICA ZAPISU (stan po load() zgodny): web resetuje `landFractionPercent` od razu (@469-473), port po snapshot Rust; web koryguje `selCiv` przed zapisem prefs w epoch click (@1619-1620), port po zapisie. Zapisany plik może być nieaktualny do następnego zapisu. |
| ADAPT-async-load-web | 0 | 7 | 7 | Wywołania ensure/sync (@42, @70, @98-99, @122, @136, @183) przeniesione do `load()` po `installNewGameQueries`; każdy `render()` idzie przez `load()`. Produkcja zawsze podaje `prepareQueries` (`src/main.ts:450`). |
| ADAPT-async-flow-port | 15 | 0 | 15 | Nowy przepływ async (port-only, CIV3-08 / P5.7 r2): `render()` → zapytanie Rust → `installNewGameQueries` → ensure/sync → `renderReady`. |
| ADAPT-async-wyscig-guard | 4 | 0 | 4 | Strażnik generacji po `await` (port-only). |
| ADAPT-async-blad-ui | 9 | 0 | 9 | Ekran błędu odczytu z Rust z „Ponów” i „Wróć” (port-only). |
| ADAPT-zapytanie-wejscie | 16 | 0 | 16 | `currentQueryInput` buduje wejście do `newGameQueries` zamiast lokalnych reguł (P5.7-Z4); w tym dodatkowe `return {`. |
| KONTRAKT-rust-start | 9 | 4 | 13 | ZAMIERZONA adaptacja kontraktu Rust, udokumentowana w komentarzach: podgląd startu niedostępny, hot-seat niedostępny, 3 ustawienia nieobecne w `StartGameParams` (wyłączone w UI), start async z blokadą podwójnego wysłania. |
| TR-para-klucz-i18n | 0 | 10 | 10 | Ta sama treść PL; web trzyma tekst w tablicy/zmiennej, port klucz `ng-*` tłumaczony przy rysowaniu. Nakładka nie odwraca kluczy w tablicach. |
| FORM-zapis-ta-sama-wartosc | 7 | 7 | 14 | Ta sama wartość, inny zapis (konkatenacja ↔ template literal); dla liczb i napisów wynik identyczny. |
| ADAPT-dto-tlumaczenie-wartosci | 1 | 11 | 12 | Przepisane na DTO / `dataText` / `settingOptionText` / `epochName` (wartości PL w danych zostają). |
| BEZP-dom-helper | 7 | 0 | 7 | Nowe helpery `elText` (textContent) i `escHtml` (escapowanie danych z Rust); wynik tekstowy identyczny dla zwykłego tekstu. |
| WALIDACJA-kolorHex | 1 | 0 | 1 | ZAMIERZONA walidacja (R-CLAUDE-KOLORHEX-B): różnica tylko dla niepoprawnego `kolorHex`. |
| GUARD-multizbior-return | 1 | 0 | 1 | Identyczna linia `return;`; port ma o jedno wystąpienie więcej, semantyka bez zmian. |
| DOM-adapt-konstrukcja | 92 | 57 | 149 | Reguła klasyfikatora (bez zmiany względem r1): konstrukcja DOM. |
| DTO-typ-kontrakt | 28 | 6 | 34 | Reguła klasyfikatora (bez zmiany): typy i pola kontraktu Rust. |
| DTO-dane-odczyt | 29 | 5 | 34 | Reguła klasyfikatora (bez zmiany): odczyt danych DTO / Rust. |
| TR-dyn-tlumaczenie | 28 | 0 | 28 | Reguła klasyfikatora (bez zmiany): tłumaczenie przy rysowaniu. |
| KLUCZE-ng-klucze | 17 | 0 | 17 | Reguła klasyfikatora (bez zmiany): klucze `ng-*`. |
| KOMENT-komentarze | 18 | 1 | 19 | Reguła klasyfikatora (bez zmiany): komentarze. |
| STRUKT-nawiasy-puste | 37 | 1 | 38 | Reguła klasyfikatora (bez zmiany): nawiasy, puste linie. |
| IMP-importy | 5 | 1 | 6 | Reguła klasyfikatora (bez zmiany): importy. |
| WRAP-lamanie-literalow | 3 | 13 | 16 | Reguła klasyfikatora (bez zmiany): łamanie literałów. |
| SUMA | 330 | 137 | 467 | = onlyPort (`onlyPortKlasa`: 467 wpisów) |

Stan: klasy RZ-* razem 17 linii (w tym 4 istniejące `RZ-renderGenStep`); pozostałe 450 linii ma klasę z uzasadnieniem. Liczby `+`/`−` odpowiadają wpisom `onlyPort` (zgodność tabeli z manifestem sprawdzona skryptem).

Ustalenie 2 (FC): `ensureSelCivForEpoch` (web 7 trafień, port 3) i `syncMapScaleOptions` (web 5, port 3) sprawdzone w kodzie. Wywołania web w handlerach (epoka, ustawienia, Dalej, reset) są w porcie pokryte przez `load()` (produkcja z `prepareQueries`). Jedyna różnica kolejności to epoch click (`RZ-kolejnosc-zapisu-prefs`). `migrateAdvLandFractionFromLegacy` jest oznaczona jako kandydat RZ, zgodnie z ustaleniem, z analizą wskazującą brak zmiany wyniku. Kod web i port nie zmieniony; `i18n-visible-text.allow.json` nie zmieniony w tym temacie.

Zgłoszenia rejestru (poza K3, z manifestu `portDomUI3B` @ siegeMapPanel.ts): `RZ-zalozenie-U3B-Z2` (ułamek głodu z DTO, zamknąć przy P6; latentne, bo w `gra/src` nie ma wywołania providera).

## K4 — bramka wzrostu

- Jawne wyłączenia w manifestach: portDomUI3B 472 (newGameFlow 467 + siegeMapPanel 5 + armyStackHud 0 + unitRecruitCard 0 + empireDetailTypes 0) + overlayDomPorts 287 = 759 linii.
- Każda zmiana liczby lub listy → czerwień z nazwą pliku: WYŁĄCZENIA (portDomUI3B, linia 311; overlayDomPorts, linia 385), WYŁĄCZENIA-DIFF (overlayDomPorts), UZASADNIENIE (overlayDomPorts, linie 386-394).
- Uzasadnienie na poziomie pliku i klasy (DECYZJA-2): suma klas = onlyPortCount (sprawdzane przez verifier):

| plik | onlyPortCount | importy DTO/usługi | komentarze adaptacji | struktura (nawiasy/puste) | typy DTO | logika przepisana na DTO (pozostałość) |
|---|---:|---:|---:|---:|---:|---:|
| src/ui/armyListHud.ts | 20 | 1 | 8 | 2 | 1 | 8 |
| src/ui/cityAttackChoice.ts | 2 | 2 | 0 | 0 | 0 | 0 |
| src/ui/diplomacyDealDisplay.ts | 57 | 4 | 3 | 2 | 4 | 44 |
| src/ui/improvementBuildConfirm.ts | 13 | 4 | 3 | 0 | 0 | 6 |
| src/ui/mapLoadingOverlay.ts | 6 | 2 | 0 | 1 | 0 | 3 |
| src/ui/orderPanel.ts | 25 | 3 | 5 | 1 | 1 | 15 |
| src/ui/postBattleSummary.ts | 11 | 3 | 1 | 0 | 0 | 7 |
| src/ui/saveLoadDialog.ts | 82 | 4 | 10 | 3 | 1 | 64 |
| src/ui/unitCardStatus.ts | 31 | 4 | 1 | 0 | 2 | 24 |
| src/ui/unitInfoCard.ts | 19 | 4 | 4 | 3 | 2 | 6 |
| src/ui/unitInfographic.ts | 7 | 4 | 0 | 0 | 0 | 3 |
| src/ui/unitPanelHud.ts | 4 | 1 | 1 | 0 | 1 | 1 |
| src/ui/victoryScreen.ts | 6 | 4 | 0 | 0 | 0 | 2 |
| src/ui/wikiHubHud.ts | 4 | 2 | 1 | 0 | 0 | 1 |
| RAZEM | 287 | 42 | 37 | 12 | 12 | 184 |

Sumy wierszy: armyListHud 1+8+2+1+8=20; cityAttackChoice 2; diplomacyDealDisplay 4+3+2+4+44=57; improvementBuildConfirm 4+3+6=13; mapLoadingOverlay 2+1+3=6; orderPanel 3+5+1+1+15=25; postBattleSummary 3+1+7=11; saveLoadDialog 4+10+3+1+64=82; unitCardStatus 4+1+2+24=31; unitInfoCard 4+4+3+2+6=19; unitInfographic 4+3=7; unitPanelHud 1+1+1+1=4; victoryScreen 4+2=6; wikiHubHud 2+1+1=4. Suma 287.

Klasy zdefiniowane w `reason.tekst` (manifest). Klasa „logika przepisana na DTO” zawiera linie, których klasyfikator regułowy nie rozdziela dalej; jest opisana jako pozostałość, a nie jako zweryfikowane uzasadnienie linia po linii (zgodnie z DECYZJA-2, uzasadnienie na poziomie pliku i klasy z liczbami jest wystarczające).

## K5 — bez zmiany zachowania (PRZED → PO)

| Bramka | PRZED (operator, b8866985d-1 raport) | PO (ta runda) |
|---|---|---|
| `npm run typecheck` | EXIT 0 | EXIT 0 |
| `npm run check` | EXIT 0 | EXIT 0; overlayDomPorts 14 plików, web 14/14, wyłączeń 287; portDomUI3B 5 plików, delta 5/5; niezgodnych=0 |
| `npm run test:i18n` | 7/7 | 7/7 |
| `npm run harness:i18n` | PASS, wall 2183 ms, CPU 1660 ms | PASS, wall 2455 ms, CPU 1656 ms |
| `npm run harness:newgame` | EXIT 0, `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0` | EXIT 0, `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0` |
| `node --test $(find src tools -name '*.test.mjs')` | 218/218 | 226/226 (218 + 8 nowych w verify-repin-ui3-copies.test.mjs) |
| `git diff --check` | czysto | czysto (śledzone); plik nowy bez białych znaków |

Czasy: obciążenie na 4 rdzeniach z innymi tematami; czasy wall nie są porównywalne, CPU podano dla harness:i18n. Cargo: nie uruchamiano (brak zmian w Rust; `CARGO_TARGET_DIR` nie powstał). `src/` i `locales/` bez zmian w tej rundzie.

## K6 — granice

- `gra/` nie zmieniano; web tylko przez `git show` / `git cat-file`.
- Bez push, merge, PR, deployu, zmian WERSJE.md, bez `git add -A`.
- Worktree tematu nie usunięto.

## K7 — klasyfikacja 29 literałów `newGameFlow.ts` (i18n-visible-text.allow.json)

Pomiar: AST (`typescript`), dokładne wartości literałów (skrypt `k7-find.mjs`), wartości katalogu z `rust-port/engine/data/ui-params.json` i tłumaczenia EN przez `createI18n(localeSources(), 'en')` (skrypty `k7-data.mjs`, `k7-keys.mjs`, `k7-dist.mjs`, `k7-en2.mjs`).

| # | literał | miejsce użycia (src-tauri/frontend-v2/src/ui/newGameFlow.ts) | klasa | dowód |
|---|---|---|---|---|
| 1 | `Epoka Kamienia` | :697 `name` (wartość `params.epoch`, :2287); wyświetlane przez `epochName` :709-712 → `t('ng-epoch-kamien')` | (a) (wartość przekazywana do Rust; tekst widoczny = (b) przez t()) | EN „Stone Age” |
| 2 | `Epoka Brazu` | :698 `name`; jw. `t('ng-epoch-braz')` | (a) | EN „Bronze Age” |
| 3 | `Epoka Zelaza` | :699 `name`; jw. `t('ng-epoch-zelazo')` | (a) | EN „Iron Age” |
| 4 | `Pierwsze osady, kamienne narzedzia. Fundamenty imperium.` | :697 `flavor` — pole nieczytane; tekst widoczny: `epochFlavor` :714-716 → `t('ng-epoch-kamien-flavor')`, użyte :1717 | (a) (pole martwe) | EN „First settlements, stone tools…” |
| 5 | `Metalurgia i pierwsze armie. Rydwany, mury, wczesna dyplomacja.` | :698 `flavor`; jw. `ng-epoch-braz-flavor` | (a) (pole martwe) | EN „Metallurgy and the first armies…” |
| 6 | `Hartowane ostrza, potezne legiony, szlaki handlowe. Start: cale Kamien + caly Braz juz zbadane.` | :699 `flavor`; jw. `ng-epoch-zelazo-flavor` | (a) (pole martwe) | EN „Tempered blades…” |
| 7 | `kamien` | :697 `id`; :926 domyślne `selEpoch`; :1703 porównanie `epochId` | (a) | id wewnętrzne |
| 8 | `braz` | :698 `id`; :1704 porównanie | (a) | id wewnętrzne |
| 9 | `Kontynenty` | :518 fallback udziału lądu (`syncAdvLandFromWorldType`); :1739 `typSwiataFromMenuLabel` fallback; :2500 `worldTypeLabel` (pole nieczytane). Wyświetlana jest wartość KATALOGU (:2234 → :2293 → :2352 `settingOptionText('world_type')`), nie ten literał | (a) | katalog `world_type` „Kontynenty” → EN „Continents” (`data-setting-world_type-opt-kontynenty`) |
| 10 | `Niska` | :106 wynik `qualityTierToLabel`; fallback :2235 → `mapQualityLabel` → :2362 `settingOptionText('map_quality')` | (b) | `data-setting-map_quality-opt-niska` → EN „Low” |
| 11 | `Średnia` | :108; jw. :2362 | (b) | `…-opt-srednia` → EN „Medium” |
| 12 | `Wysoka` | :107; jw. :2362 | (b) | `…-opt-wysoka` → EN „High” |
| 13 | `Normalnie` | :2239-2243 fallback gęstości → :2356, :2361 `settingOptionText` (resources, rivers, desert, forest, relief); :2502-2506 `get(…, 'Normalnie')` (wartości `worldDensityLabels`) | (b) | `data-setting-{resources,rivers,desert,forest,relief}_density-opt-normalnie` → EN „Normal” (5 par zweryfikowanych) |
| 14 | `brak` | :260 typ; :411, :427, :429, :1898, :1902, :2374 wartość `barbariansLevel`; etykieta z `t('ng-level-none')` (:1893-1904) | (a) | EN „None” |
| 15 | `latwy` | :260, :410, :1896, :1902, :2370; etykieta `t('ng-level-easy')` | (a) | EN „Easy” |
| 16 | `trudny` | :260, :411, :425, :1897, :1902, :2372; etykieta `t('ng-level-hard')` | (a) | EN „Hard” |
| 17 | `normalny` | :260 (typ), :311, :314-317 (domyślne `advOpts`), :410, :426, :442, :445, :448, :451, :1902, :1916, :1921, :1957, :1962, :1971, :1976, :1985, :1990, :2377, :2382, :2387, :2392 (wartości `advOpts`/paców); etykiety `t('ng-level-normal')` w opts wierszy | (a) | EN „Normal” |
| 18 | `wolny` | :448, :1958, :1962, :2389 (wartość `wzrostLudnosciPace`); etykieta `t('ng-growth-slow')` (opts wiersza wzrostu, ok. :1955) | (a) | EN „Slow” |
| 19 | `wysoki` | :442, :445, :448, :1962, :1972, :1976, :1986, :1990, :2379, :2384 (wartość paców); etykiety `t('ng-growth-high')`, `t('ng-cost-high')` w opts | (a) | EN „High” |
| 20 | `niski` | :442, :445, :1976, :1990 (wartość paców); etykieta `t('ng-cost-low')` (opts wiersza buildingCostPace) | (a) | EN „Low” |
| 21 | `dominacja` | :261 (typ), :433, :438, :1865, :1869, :2367 (wartość `victoryMode`); etykieta `t('ng-victory-domination')` w opts wiersza victory_mode | (a) | EN „Domination only” |
| 22 | `moc` | :261 (typ), :432, :1864, :1869, :2365 (wartość `victoryMode`); etykieta `t('ng-victory-power')` w opts wiersza victory_mode | (a) | EN „Power only” |
| 23 | `losowo` | :268 (typ), :923, :2204, :2725 (wartość `humanDistanceMode`); klucz `losowo:` w `DISTANCE_MODE_LABELS` :1606 to identyfikator właściwości, nie literał; rysowane `t(DISTANCE_MODE_LABELS[mode])` :1691 | (a) | EN „Random” |
| 24 | `✓ Finalizowanie parametrów…` | :2340, tablica `GEN_STATUS` :2334-2341; JEDYNE wystąpienie w pliku to definicja | (a) — nieczytany, RÓŻNICA ZACHOWANIA (pkt 6) | web czyta `GEN_STATUS[0]` (`gra/src/ui/newGameFlow.ts:2218`) |
| 25 | `🌫 Ustawianie mgły wojennej…` | :2339 w `GEN_STATUS` | (a) nieczytany, RZ | jw. |
| 26 | `🌳 Rozmieszczanie terenu i lasów…` | :2336 w `GEN_STATUS` | (a) nieczytany, RZ | jw. |
| 27 | `🏛 Rozmieszczanie cywilizacji…` | :2338 w `GEN_STATUS` | (a) nieczytany, RZ | jw. |
| 28 | `🗺 Generowanie heksów mapy…` | :2335 w `GEN_STATUS` | (a) nieczytany, RZ | jw. |
| 29 | `🤖 Inicjalizacja frakcji AI…` | :2337 w `GEN_STATUS` | (a) nieczytany, RZ | jw. |

Wynik grupy (c) — widoczny po polsku także w EN: PUSTA (lista do pozycji 12 I18N-TEKSTY-UI-B: brak). Podstawa:
- każdy literał z klasą (b) trafia do rysowania wyłącznie przez `settingOptionText`/`dataText` (`dataText.ts:24` → `tryT(id) ?? source`) i ma tłumaczenie EN dla odpowiedniego id (cztery wartości: Niska, Średnia, Wysoka, Normalnie; katalog `ui-params.json` → 9 par key/wartość zweryfikowanych EN, patrz wiersze 10-13);
- wszystkie 162 klucze `t('ng-…')` występujące w pliku mają tłumaczenie EN (`k7-keys.mjs`: „missing in EN: none”);
- etykiety `ng-distance-blisko/daleko/losowo` mają tłumaczenie EN („Close”, „Far”, „Random”);
- literały klasy (a) nie są rysowane dosłownie (wartości porównań lub pola nieczytane), więc PL-fallback nie może się pojawić.

Korekta do 10-operator-r1.md, DECYZJA-1: „29 literałów: nazwy epok, poziomy trudności, teksty etapów startu, 6 wpisów z emoji” jest nieprecyzyjne. Rzeczywisty stan: 25 literałów klasy (a) (w tym 6 emoji nieczytanych w porcie, 3 flavory nieczytane, 3 nazwy epok przekazywane do Rust, pozostałe wartości wewnętrzne), 4 literały klasy (b), 0 klasy (c). Wariant A z DECYZJI-1 zostaje zachowany; warunek dispatchu („literały istniały przed tematem”) jest spełniony, bo wpisy istnieją w allow od commita 00fe085e0 bez zmian w tej rundzie. Usunięcie martwego kodu (`GEN_STATUS`, `EpochOption.flavor`) i odpowiadających wpisów allow to osobna decyzja, nie wykonano.

## TESTY (podsumowanie)

- `node --test tools/verify-repin-ui3-copies.test.mjs`: tests 8, pass 8, fail 0 (po poprawce; przed poprawką M4 — red, patrz odpowiedź 1).
- `npm run check`: EXIT 0.
- `npm run typecheck`: EXIT 0.
- `npm run test:i18n`: 7/7.
- `npm run harness:i18n`: PASS.
- `npm run harness:newgame`: EXIT 0, `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0`.
- `node --test $(find src tools -name '*.test.mjs')`: 226/226.
- `git diff --check`: czysto.

## BLOKADY

Brak blokad technicznych. Jawne pozostałości (nie blokują PASS, ale wymagają decyzji lub kolejnej pracy):
1. LOGIKA (122 linie newGameFlow: 73 port + 49 web) — klasa regułowa bez uzasadnienia linia po linii (odpowiedź 3).
2. RZ — różnica zachowania renderGenStep (4 wpisy onlyPort, indeksy 149–152) i martwy kod `GEN_STATUS` / `EpochOption.flavor` — osobne zgłoszenie (odpowiedź 6, K7).
3. Klasy `reason` w manifeście są stałymi liczbami; weryfikator sprawdza sumę, nie ich zgodność z kodem (taką zgodność dają wyłącznie reguły klasyfikatora poza repo). Zmiana kodu bez zmiany `reason` daje czerwień WYŁĄCZENIA-DIFF, zmiana `reason` bez zmiany kodu daje czerwień UZASADNIENIE tylko przy niezgodnej sumie.

## RUNDY

1/5 — obrona r1. Zarzuty 1–6 zamknięte (PRZYJMUJĘ), jedna luka wykryta przez nowy test i naprawiona (WYŁĄCZENIA portDomUI3B przy --no-git).

## NASTĘPNY KROK

Evaluator: weryfikacja tabel K1, K3, K4, K7 i testu `verify-repin-ui3-copies.test.mjs`. Następnie Final Control. Orkiestrator: założyć w rejestrze zgłoszenie RÓŻNICA ZACHOWANIA renderGenStep (pkt 6) i ewentualnie zgłoszenie `migrateAdvLandFractionFromLegacy` (obecne w webie `gra/src/ui/newGameFlow.ts` @9b019a7d8, brak w porcie; do weryfikacji zachowania, nie potwierdzone w tej rundzie). Bez deployu i pushu.

Uwaga do atrybucji commita: dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>`, a aktywna reguła atrybucji w sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano regułę sesji (Haiku 5.5) i ten sam wiersz `Claude-Session`.

DEPLOY/PUSH: NIE WYKONANO
