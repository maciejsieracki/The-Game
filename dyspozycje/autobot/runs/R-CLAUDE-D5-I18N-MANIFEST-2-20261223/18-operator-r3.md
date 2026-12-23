# 18-operator-r3 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: Każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę bajtową względem weba, a linie wyłączone z tej bramki są policzone, uzasadnione i nie mogą rosnąć po cichu.
BAZA: c80a2445e (obrona r2, gałąź claude-wip/d5-i18n-manifest-2); baza tematu 5e86f9b; ustalenia Final Control r2 pkt 1–6 z dispatchu r3.

ZMIANY/COMMIT: commit tej rundy na gałęzi claude-wip/d5-i18n-manifest-2 (pełny SHA w polu `commit` wyniku). Allowlista (dodane konkretnymi ścieżkami, bez git add -A):
- src-tauri/frontend-v2/tools/repin-ui3-manifest.json: overlayDomPorts.ograniczenieBramki — dopisane ograniczenie na poziomie pliku (zarzut 2) oraz zakres bramki (sekcja overlayDomPorts; portDomUI3B ma własną bramkę DELTA względem portBase).
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/16-obrona-r2.md: linia 8 — usunięta spacja na końcu (zarzut 1, K5 git diff --check).
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/18-operator-r3.md: ten raport.
Nie zmieniano: src/, locales/, gra/, package.json, tools/*.mjs, testy, sha256 i liczby onlyPortCount. Pliki 13-final-control-r1.md i 15-evaluator-r2.md pozostają nieśledzone (cudze artefakty, nie dodawane do commita).

## Odpowiedzi na ustalenia Final Control r2

1. PRZYJMUJĘ, naprawione (K5, git diff --check). 16-obrona-r2.md:8 — usunięta spacja na końcu linii ZMIANY/COMMIT. Dowód: `git diff --check -- dyspozycje/.../16-obrona-r2.md` rc=0 przed commitem; pełny zakres `git diff --check 5e86f9b9484c86486a0246e4ef2dfdc02740c215..HEAD` sprawdzony po commicie (wynik w odpowiedzi orkiestratora).

2. PRZYJMUJĘ, naprawione (fałszywe odniesienie). Ograniczenie „podział wyłączeń na poziomie pliku, nie per linia” zostało dopisane do overlayDomPorts.ograniczenieBramki w tools/repin-ui3-manifest.json. Dopisano też, że ograniczenie dotyczy wyłącznie sekcji overlayDomPorts. Przy tej okazji skorygowano własne zdanie: portDomUI3B ma bramkę DELTA względem portBase (nie względem weba), więc nie wolno pisać, że „nie ma bramki”. Dowód: `npm run check` rc=0, verify-repin-ui3-copies: overlayDomPorts plików=14 wyłączeń=287 (bez zmian).

3. PRZYJMUJĘ, tabela K1 uzupełniona. Poprawka metody: tabela z r1 (109 plików) pomijała wywołania przez alias importu (`t as tx`, `t as i18nT`). Poprawiona lista to 139 plików src/** (bez testów) z wywołaniem t() lub alias t z importu i18n. Dla 103 plików objętych manifestami podano onlyPort, dla pozostałych 36 — klasyfikację. Szczegóły w sekcji K1 niżej. Wszystkie 11 plików z zarzutu są w tabeli i mają klasyfikację.

4. PRZYJMUJĘ, liczba testów zmierzona (nie wyliczona). PRZED (baza 5e86f9b, zmierzone): 218 testów, 218 pass, 0 fail, 0 skipped. Pomiar: git archive 5e86f9b do katalogu roboczego poza repo, node_modules dowiązany z worktree, polecenie `node --test $(find src tools -name '*.test.mjs')`. PO (c80a2445e + ta runda): 231 testów, 231 pass, 0 fail, 0 skipped. Różnica 13 = verify-repin-ui3-copies.test.mjs (nowy plik, 296 linii dodane względem bazy). Uwaga: pierwszy pomiar w archiwum bez src-tauri/ dał 215 z 4 błędami środowiskowymi (brak plików Rust); pomiar miarodajny jest powyżej.

5. PRZYJMUJĘ, klasyfikacja 29 literałów rozszerzona (sekcja K7). Sześć literałów GEN_STATUS: grep po src/ potwierdza, że tablica GEN_STATUS (newGameFlow.ts:2334–2341) ma jedyne wystąpienie w definicji — w porcie jest nieużywana. Klasa: nieużywana w porcie (martwa tablica). Jednocześnie web czyta GEN_STATUS[0] (gra/src/ui/newGameFlow.ts:2218, element gen-status) — więc to nie jest czyste (a): tekst widoczny w webie nie pojawia się w porcie. Zapisane jako różnica zachowania RZ (zgłoszenie z 12-obrona-r1 pkt 6), nie jako wpis bez znaczenia.

6. NIE NAPRAWIANO — DO DECYZJI CZŁOWIEKA (zgodnie z dispatchem). K4 wymaga, by wzrost liczby wyłączeń czerwienił npm run check. Obecna bramka porównuje onlyPortCount tylko z wartością zapisaną w manifeście, więc podniesienie licznika razem z nową klasą z uzasadnieniem przechodzi na zielono. Zmiana na porównanie z poziomem bazowym (np. zatwierdzona mapa liczb w osobnym pliku) to zmiana bramki/progu — wg dispatchu DECISION_REQUIRED. Ten temat nie jest zamknięty do czasu decyzji. Dodatkowo wykryto lukę K4 (sekcja K4 niżej): 12 plików z różnicą do weba nie ma żadnej liczby wyłączeń w bramce.

## Weryfikacja (K5) — PRZED / PO

Zmiany tej rundy nie dotykają kodu wykonawczego (src/, locales/). Porównanie: PRZED = c80a2445e, PO = ta runda. `git diff --stat c80a2445e -- src locales gra` — puste.

- npm run typecheck: PO rc=0 (PRZED wg obrony r2: rc=0, bez zmian).
- npm run check: PO rc=0. verify-pin-copies: plików=426 niezgodnych=0. verify-repin-ui2-copies: plików=4, niezgodnych=0. verify-repin-ui3-copies: kopii=12, adapterów=1, overlayDomPorts plików=14 wyłączeń=287, niezgodnych=0.
- npm run test:i18n: PO rc=0.
- npm run harness:i18n: PO rc=0, WYNIK PASS.
- npm run harness:newgame: PO rc=0, WYNIK PASS, oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0 (PRZED wg obrony r2: te same wartości).
- node --test (wszystkie *.test.mjs w src i tools): PRZED 218/218 (zmierzone, pkt 4), PO 231/231, fail 0, skipped 0. Czas PO: real 1m08s, user 42s. Czas PRZED nie jest porównywalny (pomiar w archiwum przy obciążeniu CPU przez inne tematy).
- node --test tools/verify-repin-ui3-copies.test.mjs: 13/13 (bez zmian względem r2).
- Cargo: nie uruchamiano (brak zmian w Rust, brak CARGO_TARGET_DIR, brak katalogu .target w worktree).
- Natywna aplikacja Tauri: nie uruchamiano (zakaz z dispatchu).

## K1 — rozpoznanie PRZED (tabela plików z t() w src/)

Metoda (pomiar odtwarzalny, skrypty poza repo: /tmp/claude-0/s/978716030049/scratchpad/k1r3/): zbiór = pliki src/** (.ts, .tsx, .mjs) bez testów, w których występuje wywołanie t( albo alias t z importu i18n. Znacznik = obecność `// i18n-overlay`. Manifest = sekcja, w której ścieżka występuje (pin-manifest, repin-ui2, repin-ui2g-kblocks, repin-ui3). Źródło weba: pin z manifestu (edb8fb56 dla pin-manifest, 86d510c6 dla repin-ui2, 9b019a7d8 dla repin-ui3); dla plików bez wpisu — gra/<ta sama ścieżka> w 9b019a7d8. Po odwróceniu nakładki: reverseI18n z tools/i18n-overlay.mjs. onlyPort = liczba wpisów z manifestu (– = brak liczby w manifeście). Kolumna „po odwróceniu vs web” = miara multizbioru jak onlyPort: suma |licznik_port(l) − licznik_web(l)| po liniach (−: linie weba, +: linie portu). Miara zgadza się z onlyPortCount we wszystkich 14 plikach overlayDomPorts (sprawdzone co do liczby).

Podsumowanie:
- Pliki z t() (alias uwzględniony): 139 (w tym 127 ze znacznikiem, 12 bez). Z tego 103 w manifestach, 36 ŻADEN.
- 103 w manifestach:
  - 37 bajtowo równe weba po odwróceniu (28 pin-manifest, 8 repin-ui3, 1 repin-ui2) — 0 wyłączeń.
  - 35 partycji bloków K (repin-ui2g-kblocks) — brak pliku 1:1 w webie; bramka blokowa (markery), bez liczby onlyPort.
  - 31 różnych od weba: 14 overlayDomPorts (liczba w manifeście, suma 287, zgodne z miarą); 5 portDomUI3B (onlyPortCount liczony względem portBase: armyStackHud 0, siegeMapPanel 5, unitRecruitCard 0, newGameFlow 467, empireDetailTypes 0; miara względem weba inna, bo bramka DELTA jest względem portBase); 12 bez liczby w manifeście (luka K4, sekcja K4).
- 36 ŻADEN: 11 plików z web i różnicą po odwróceniu (tabela klasyfikacji niżej); 14 plików cityPanel/k0* ze znacznikiem, bez źródła weba (podział portu, bez 1:1); 11 plików bez znacznika i bez źródła weba (localizedError, i18n/core, formatPlI18n, foundFirstCityPanel, hexInfoPanel, hexTileYieldSection, i18nValues, languageSwitch, mapViewToggle, rivalsPanel, saveLoadPanel). Bajtowych kopii bez manifestu: 0.

Klasyfikacja 11 plików z zarzutu (ŻADEN, web istnieje, po odwróceniu nakładki różne od weba):

| plik | miara po odwróceniu (−/+) | klasyfikacja | powód |
|---|---|---|---|
| src/main.ts | −45103 / +441 | poza zakresem GOAL (nie pinowana kopia; NIE jest kopią) | gra/src/main.ts w 9b019a7d8 to inny program (45168 linii weba, 506 linii portu). Bramka bajtowa nie ma tu zastosowania z definicji. |
| src/ui/diplomacyAcceptanceBalance.ts | −389 / +69 | poza zakresem GOAL (nie pinowana kopia) — luka K1 | brak wpisu w manifeście. Różnice to adaptacje importów (reguły usunięte do Rust, DTO), nie tylko tekst. |
| src/ui/diplomacyTradeBasket.ts | −148 / +139 | poza zakresem GOAL (nie pinowana kopia) — luka K1 | brak wpisu w manifeście. Adaptacje: importy game/* zastąpione DTO i kontrolerem. |
| src/ui/entityCards/improvementAdapter.ts | −4 / +25 | poza zakresem GOAL (nie pinowana kopia) — luka K1 | brak wpisu. Import terrain-improvements.json zastąpiony staticCatalog() (StaticCatalogDto), dodany komentarz P5.4. |
| src/ui/entityCards/technologyAdapter.ts | −8 / +6 | poza zakresem GOAL (nie pinowana kopia) — luka K1 | brak wpisu. Cztery importy gra/data/*.json zastąpione staticCatalog(). |
| src/ui/entityCards/unitAdapter.ts | −10 / +9 | poza zakresem GOAL (nie pinowana kopia) — luka K1 | brak wpisu. Importy counters.json, units/setup zastąpione DTO i unitCategoryFromCatalog. |
| src/ui/preBattle.ts | −35 / +21 | poza zakresem GOAL (nie pinowana kopia) — luka K1 | brak wpisu. Bonusy cywilizacji z Rust (PreBattleSide.bonusChips), import PB_SVG z ./battleHudTheme, muzyka przez kontroler. |
| src/ui/scienceHubHud.ts | −4 / +6 | poza zakresem GOAL (nie pinowana kopia) — luka K1 | brak wpisu. Typy BuildingDef i EraGateInfo zastąpione DTO, RESEARCH_QUEUE_MAX z StaticCatalogDto. |
| src/ui/sciencePicker.ts | −42 / +24 | poza zakresem GOAL (nie pinowana kopia) — luka K1 | brak wpisu. tech.json/buildings.json, scaledResearchCost i buildHubTechEntries zastąpione StaticCatalogDto i ResearchViewDto. |
| src/ui/techDiscoveryNotice.ts | −10 / +9 | poza zakresem GOAL (nie pinowana kopia) — luka K1 | brak wpisu. Cztery importy gra/data/*.json zastąpione staticCatalog(), ImprovementKey z katalogu. |
| src/ui/techTreeView.ts | −12 / +26 | poza zakresem GOAL (nie pinowana kopia) — luka K1 | brak wpisu. tech.json, terrainUnlockLabelsForTech, TEMPO_GRY zastąpione StaticCatalogDto i ResearchViewDto. |

Wniosek dla 10 plików (poza main.ts): są kopiami weba z tekstami przeniesionymi do Fluent, ale nie są pinowane i nie są bajtowo równe po odwróceniu nakładki, bo adaptacja portu zmienia importy danych na katalog/DTO. Formalnie są poza GOAL (GOAL obejmuje pinowane kopie). To jest jednak luka: nie są objęte żadną bramką. Objęcie wymaga wpisu w manifeście (klasy per plik z liczbami linii, jak overlayDomPorts), czyli zmiany zakresu tematu — nie zrobiono w tej rundzie. Do rozstrzygnięcia z ustaleniem pkt 6 albo jako osobny temat.

Tabela wszystkich 139 plików (onlyPort z manifestu; „–” = brak liczby w manifeście; znacznik = obecność // i18n-overlay):

| # | plik | znacznik | manifest (sekcja) | onlyPort (manifest) | po odwróceniu nakładki vs web (multizbiór −/+) |
|---:|---|:-:|---|---:|---|
| 1 | src/controller/localizedError.ts | nie | ŻADEN | – | brak źródła weba |
| 2 | src/i18n/core.ts | nie | ŻADEN | – | brak źródła weba |
| 3 | src/main.ts | nie | ŻADEN | – | różne: −45103 / +441 (suma 45544) |
| 4 | src/ui/armyListHud.ts | tak | ui3:overlayDomPorts | 20 | różne: −2 / +18 (suma 20) |
| 5 | src/ui/armyMergePanel.ts | tak | ui3:files | – | równe, 0 |
| 6 | src/ui/armyMergePickPanel.ts | tak | ui3:files | – | równe, 0 |
| 7 | src/ui/armySplitPanel.ts | tak | ui3:files | – | równe, 0 |
| 8 | src/ui/armyStackHud.ts | tak | ui3:portDomUI3B | 0 | różne: −1 / +4 (suma 5) |
| 9 | src/ui/armyStackPrompt.ts | tak | pin:files | – | równe, 0 |
| 10 | src/ui/battleHudTheme.ts | tak | pin:files | – | równe, 0 |
| 11 | src/ui/bottomBarHud.ts | tak | pin:files | – | równe, 0 |
| 12 | src/ui/buildModeHud.ts | tak | ui3:portDomUI3C | – | różne: −8 / +23 (suma 31) |
| 13 | src/ui/buildStampToggle.ts | tak | pin:files | – | równe, 0 |
| 14 | src/ui/cityAttackChoice.ts | tak | ui3:overlayDomPorts | 2 | różne: −1 / +1 (suma 2) |
| 15 | src/ui/cityCaptureNotice.ts | tak | pin:files | – | równe, 0 |
| 16 | src/ui/cityForeignPick.ts | tak | pin:files | – | równe, 0 |
| 17 | src/ui/cityListHud.ts | tak | pin:files | – | równe, 0 |
| 18 | src/ui/cityPanel/k01a-fundament.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 19 | src/ui/cityPanel/k01b-f.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 20 | src/ui/cityPanel/k01b-r.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 21 | src/ui/cityPanel/k01b-t.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 22 | src/ui/cityPanel/k02-breakdown.ts | tak | ŻADEN | – | brak źródła weba |
| 23 | src/ui/cityPanel/k02-units.ts | tak | ŻADEN | – | brak źródła weba |
| 24 | src/ui/cityPanel/k03-cards.ts | tak | ŻADEN | – | brak źródła weba |
| 25 | src/ui/cityPanel/k04-stock.ts | tak | ŻADEN | – | brak źródła weba |
| 26 | src/ui/cityPanel/k04b-queue.ts | tak | ŻADEN | – | brak źródła weba |
| 27 | src/ui/cityPanel/k04b-stock.ts | tak | ŻADEN | – | brak źródła weba |
| 28 | src/ui/cityPanel/k04b-surowce.ts | tak | ŻADEN | – | brak źródła weba |
| 29 | src/ui/cityPanel/k04c-kultura.ts | tak | ŻADEN | – | brak źródła weba |
| 30 | src/ui/cityPanel/k04c-porzadek.ts | tak | ŻADEN | – | brak źródła weba |
| 31 | src/ui/cityPanel/k04c-wyzywienie.ts | tak | ŻADEN | – | brak źródła weba |
| 32 | src/ui/cityPanel/k04c-zamoznosc.ts | tak | ŻADEN | – | brak źródła weba |
| 33 | src/ui/cityPanel/k04d-gospodarka.ts | tak | ŻADEN | – | brak źródła weba |
| 34 | src/ui/cityPanel/k04d-kultura.ts | tak | ŻADEN | – | brak źródła weba |
| 35 | src/ui/cityPanel/k04d-zycie.ts | tak | ŻADEN | – | brak źródła weba |
| 36 | src/ui/cityPanel/k05a-fundament.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 37 | src/ui/cityPanel/k05b-chipy.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 38 | src/ui/cityPanel/k05b-jednostki.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 39 | src/ui/cityPanel/k05b-karty.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 40 | src/ui/cityPanel/k05b-podzial.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 41 | src/ui/cityPanel/k05b-widgety.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 42 | src/ui/cityPanel/k06a-fundament.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 43 | src/ui/cityPanel/k06b-garnizon.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 44 | src/ui/cityPanel/k06b-jednostki.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 45 | src/ui/cityPanel/k06b-kolejki.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 46 | src/ui/cityPanel/k07a-fundament.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 47 | src/ui/cityPanel/k07b-p1.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 48 | src/ui/cityPanel/k07b-p2.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 49 | src/ui/cityPanel/k08a-fundament.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 50 | src/ui/cityPanel/k08b-owned.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 51 | src/ui/cityPanel/k08b-purchase.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 52 | src/ui/cityPanel/k08b-rail.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 53 | src/ui/cityPanel/k08b-title.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 54 | src/ui/cityPanel/k08c-podzial.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 55 | src/ui/cityPanel/k08c-praca.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 56 | src/ui/cityPanel/k08d-handel.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 57 | src/ui/cityPanel/k08d-religia.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 58 | src/ui/cityPanel/k08d-slider.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 59 | src/ui/cityPanel/k08d-wealth-pasek.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 60 | src/ui/cityPanel/k08d-wealth.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 61 | src/ui/cityPanel/k08e-karty-a.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 62 | src/ui/cityPanel/k08e-karty-b.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 63 | src/ui/cityPanel/k08e-magazyn.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 64 | src/ui/cityPanel/k08e-topbar.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 65 | src/ui/cityPanel/k09a-rerender.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 66 | src/ui/cityPanel/k09a-tabs.ts | tak | kblocks:files | – | partycja bloków, bez 1:1 (bramka blokowa) |
| 67 | src/ui/cityUnitPick.ts | tak | pin:files | – | równe, 0 |
| 68 | src/ui/civElimNotice.ts | tak | pin:files | – | równe, 0 |
| 69 | src/ui/diploListHud.ts | tak | ui2:overlayPd | – | różne: −11 / +4 (suma 15) |
| 70 | src/ui/diploUiSkin.ts | tak | pin:files | – | różne: −4 / +7 (suma 11) |
| 71 | src/ui/diplomacyAcceptanceBalance.ts | tak | ŻADEN | – | różne: −389 / +69 (suma 458) |
| 72 | src/ui/diplomacyAudience.ts | tak | ui2:overlayPd | – | różne: −61 / +134 (suma 195) |
| 73 | src/ui/diplomacyDealDisplay.ts | tak | ui3:overlayDomPorts | 57 | różne: −33 / +24 (suma 57) |
| 74 | src/ui/diplomacyNegotiationModal.ts | tak | ui2:overlayPd | – | różne: −13 / +12 (suma 25) |
| 75 | src/ui/diplomacyPanel.ts | tak | ui2:overlayPd | – | różne: −2 / +1 (suma 3) |
| 76 | src/ui/diplomacyPendingHud.ts | tak | pin:files | – | równe, 0 |
| 77 | src/ui/diplomacyProposalBanner.ts | tak | pin:files | – | równe, 0 |
| 78 | src/ui/diplomacyTradeBasket.ts | tak | ŻADEN | – | różne: −148 / +139 (suma 287) |
| 79 | src/ui/empireBalance.ts | tak | pin:files | – | równe, 0 |
| 80 | src/ui/empireDetailPanel.ts | tak | ui3:portDomUI3C | – | różne: −58 / +88 (suma 146) |
| 81 | src/ui/empireDetailTypes.ts | tak | ui3:portDomUI3B | 0 | różne: −34 / +38 (suma 72) |
| 82 | src/ui/empireMiastaTable.ts | tak | pin:files | – | równe, 0 |
| 83 | src/ui/empireOverlayHud.ts | tak | pin:files | – | równe, 0 |
| 84 | src/ui/empireRecruitPanel.ts | tak | ui3:files | – | równe, 0 |
| 85 | src/ui/entityCards/buildingAdapter.ts | tak | ui2:overlayPortsUI2D | – | różne: −34 / +48 (suma 82) |
| 86 | src/ui/entityCards/improvementAdapter.ts | tak | ŻADEN | – | różne: −4 / +25 (suma 29) |
| 87 | src/ui/entityCards/renderer.ts | tak | pin:files | – | równe, 0 |
| 88 | src/ui/entityCards/technologyAdapter.ts | tak | ŻADEN | – | różne: −8 / +6 (suma 14) |
| 89 | src/ui/entityCards/unitAdapter.ts | tak | ŻADEN | – | różne: −10 / +9 (suma 19) |
| 90 | src/ui/entityCards/wonderAdapter.ts | tak | pin:files | – | równe, 0 |
| 91 | src/ui/formatCompactNumber.ts | tak | ui2:files | – | równe, 0 |
| 92 | src/ui/formatPlI18n.ts | nie | ŻADEN | – | brak źródła weba |
| 93 | src/ui/foundFirstCityPanel.ts | nie | ŻADEN | – | brak źródła weba |
| 94 | src/ui/gamePauseMenu.ts | tak | ui3:files | – | równe, 0 |
| 95 | src/ui/hexContextTooltip.ts | tak | ui3:portDomUI3C | – | różne: −268 / +118 (suma 386) |
| 96 | src/ui/hexInfoPanel.ts | nie | ŻADEN | – | brak źródła weba |
| 97 | src/ui/hexTileYieldSection.ts | nie | ŻADEN | – | brak źródła weba |
| 98 | src/ui/hotSeatHandoff.ts | tak | pin:files | – | równe, 0 |
| 99 | src/ui/hud.ts | tak | ui3:ui3d.portDom | – | różne: −1 / +38 (suma 39) |
| 100 | src/ui/hudChip6c.ts | tak | ui3:files | – | równe, 0 |
| 101 | src/ui/i18nValues.ts | nie | ŻADEN | – | brak źródła weba |
| 102 | src/ui/improvementBuildConfirm.ts | tak | ui3:overlayDomPorts | 13 | różne: −7 / +6 (suma 13) |
| 103 | src/ui/interHumanDiplomacyHud.ts | tak | pin:files | – | równe, 0 |
| 104 | src/ui/languageSwitch.ts | nie | ŻADEN | – | brak źródła weba |
| 105 | src/ui/mainMenu.ts | tak | pin:files | – | równe, 0 |
| 106 | src/ui/mapLoadingOverlay.ts | tak | ui3:overlayDomPorts | 6 | różne: −4 / +2 (suma 6) |
| 107 | src/ui/mapToolbarHud.ts | tak | pin:files | – | równe, 0 |
| 108 | src/ui/mapUnitHudSkin.ts | tak | pin:files | – | równe, 0 |
| 109 | src/ui/mapViewToggle.ts | nie | ŻADEN | – | brak źródła weba |
| 110 | src/ui/minimapHud.ts | tak | ui3:ui3d.portDom | – | różne: −2 / +2 (suma 4) |
| 111 | src/ui/naukaLabel.ts | tak | pin:files | – | równe, 0 |
| 112 | src/ui/newGameFlow.ts | tak | ui3:portDomUI3B | 467 | różne: −192 / +428 (suma 620) |
| 113 | src/ui/orderPanel.ts | tak | ui3:overlayDomPorts | 25 | różne: −13 / +12 (suma 25) |
| 114 | src/ui/postBattleSummary.ts | tak | ui3:overlayDomPorts | 11 | różne: −4 / +7 (suma 11) |
| 115 | src/ui/powerOverlayHud.ts | tak | pin:files | – | równe, 0 |
| 116 | src/ui/preBattle.ts | tak | ŻADEN | – | różne: −35 / +21 (suma 56) |
| 117 | src/ui/resourceColors.ts | tak | pin:files | – | równe, 0 |
| 118 | src/ui/rivalsPanel.ts | nie | ŻADEN | – | brak źródła weba |
| 119 | src/ui/saveLoadDialog.ts | tak | ui3:overlayDomPorts | 82 | różne: −48 / +34 (suma 82) |
| 120 | src/ui/saveLoadPanel.ts | nie | ŻADEN | – | brak źródła weba |
| 121 | src/ui/scienceHubHud.ts | tak | ŻADEN | – | różne: −4 / +6 (suma 10) |
| 122 | src/ui/sciencePicker.ts | tak | ŻADEN | – | różne: −42 / +24 (suma 66) |
| 123 | src/ui/sidePanelEventTabs.ts | tak | ui3:files | – | równe, 0 |
| 124 | src/ui/sidePanelHud.ts | tak | ui3:files | – | równe, 0 |
| 125 | src/ui/siegeMapPanel.ts | tak | ui3:portDomUI3B | 5 | różne: −42 / +28 (suma 70) |
| 126 | src/ui/techDiscoveryNotice.ts | tak | ŻADEN | – | różne: −10 / +9 (suma 19) |
| 127 | src/ui/techTreeView.ts | tak | ŻADEN | – | różne: −12 / +26 (suma 38) |
| 128 | src/ui/triumphCityStateNotice.ts | tak | pin:files | – | równe, 0 |
| 129 | src/ui/turnTransitionOverlay.ts | tak | pin:files | – | równe, 0 |
| 130 | src/ui/unitCardStatus.ts | tak | ui3:overlayDomPorts | 31 | różne: −16 / +15 (suma 31) |
| 131 | src/ui/unitForeignPick.ts | tak | pin:files | – | równe, 0 |
| 132 | src/ui/unitInfoCard.ts | tak | ui3:overlayDomPorts | 19 | różne: −8 / +11 (suma 19) |
| 133 | src/ui/unitInfographic.ts | tak | ui3:overlayDomPorts | 7 | różne: −4 / +3 (suma 7) |
| 134 | src/ui/unitPanelHud.ts | tak | ui3:overlayDomPorts | 4 | różne: −0 / +4 (suma 4) |
| 135 | src/ui/unitRecruitCard.ts | tak | ui3:portDomUI3B | 0 | różne: −9 / +33 (suma 42) |
| 136 | src/ui/unitReplacePicker.ts | tak | ui2:portDomRefs | – | różne: −1 / +8 (suma 9) |
| 137 | src/ui/victoryScreen.ts | tak | ui3:overlayDomPorts | 6 | różne: −3 / +3 (suma 6) |
| 138 | src/ui/wikiHubHud.ts | tak | ui3:overlayDomPorts | 4 | różne: −1 / +3 (suma 4) |
| 139 | src/ui/wonderCompletedNotice.ts | tak | pin:files | – | równe, 0 |

## K4 — bramka wzrostu (stan faktyczny, bez zmiany bramki)

- Bramka wzrostu działa wyłącznie dla sekcji overlayDomPorts (14 plików, suma 287; każda klasa z uzasadnieniem; sumy klas = onlyPortCount) i dla sekcji portDomUI3B (onlyPortCount = liczba wpisów, DELTA względem portBase). Obie porównują wartość z manifestem, nie z poziomem bazowym (pkt 6, DECISION).
- Luka: 12 plików różni się od weba po odwróceniu nakładki i nie ma liczby wyłączeń sprawdzanej przez bramkę (sekcje portDomUI3C, ui3d.portDom, overlayPd, portDomRefs, overlayPortsUI2D oraz pin-manifest/diploUiSkin z notatką odstępstwa). Miara multizbioru: buildModeHud 31, diploListHud 15, diploUiSkin 11, diplomacyAudience 195, diplomacyNegotiationModal 25, diplomacyPanel 3, empireDetailPanel 146, buildingAdapter 82, hexContextTooltip 386, hud 39, minimapHud 4, unitReplacePicker 9. Wzrost tych liczb nie czerwieni npm run check. Naprawa to zakres pkt 6 (decyzja) — nie wykonano.
- Ograniczenie wpisane do manifestu w tej rundzie (pkt 2) opisuje to, co bramka faktycznie robi.

## K7 — klasyfikacja 29 literałów newGameFlow.ts (i18n-visible-text.allow.json)

Potwierdzone: w allow.json klucz src/ui/newGameFlow.ts ma 29 wpisów. Szczegóły miejsc użycia i dowody: 12-obrona-r1.md (sekcja K7). Podsumowanie:
- (a) identyfikator, wartość wewnętrzna lub pole nieczytane: 25 (pozycje 1–9 i 14–29).
- (b) tłumaczone przy rysowaniu przez settingOptionText, EN istnieje: 4 (Niska, Średnia, Wysoka, Normalnie).
- (c) widoczne po polsku także w EN: 0 (lista dla I18N-TEKSTY-UI-B pusta).

Sześć literałów GEN_STATUS (pozycje 24–29; newGameFlow.ts:2335–2340, tablica :2334–2341):
- Grep po src/: jedyne wystąpienie GEN_STATUS to definicja (:2334). Tablica nie jest czytana w porcie.
- Web: GEN_STATUS[0] jest rysowany (gra/src/ui/newGameFlow.ts:2218, wrap.appendChild(el('div', 'gen-status', GEN_STATUS[0]))).
- Klasa: nieużywane w porcie (martwa tablica), ale NIE czyste (a) — tekst widoczny w webie znika z UI portu. Zapisane jako różnica zachowania RZ (12-obrona-r1 pkt 6). Tłumaczeń nie dodawano (zakaz z dispatchu).

## BLOKADY

- DECYZJA WŁAŚCICIELA (pkt 6): zmiana bramki K4 z porównania z manifestem na porównanie z poziomem bazowym. Bez decyzji K4 nie jest spełnione.
- Luka K4: 12 plików bez liczby wyłączeń (sekcja K4). Nowy wpis do decyzji razem z pkt 6.
- Luka K1: 10 niepinowanych kopii weba z adaptacjami portu (sekcja K1). Objęcie wymaga zmiany zakresu.
- Różnica zachowania GEN_STATUS (RZ): do rejestru, nie naprawiane w tym temacie.
- Atrybucja commita: dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>`, a atrybucja systemowa sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz linii Claude-Session. Zastosowano wersję systemową (Haiku 5.5) plus linię Claude-Session; wersji bez „Haiku 5.5” nie dodano. Do potwierdzenia przez orkiestrator.

## RUNDY

3/5. Ostatni werdykt: Final Control r2 (ustalenia 1–6). Runda 3 naprawia pkt 1–5, pkt 6 przekazany do decyzji.

## NASTĘPNY KROK

Evaluator r3: weryfikacja pkt 1–5 (K1 tabela i klasyfikacja 11 plików, liczby onlyPort i miary, liczba testów 218/231, klasyfikacja GEN_STATUS, ograniczenieBramki). Równolegle decyzja właściciela w sprawie pkt 6 (K4) i decyzji o zakresie luk K1/K4. Bez deployu i pushu.

DEPLOY/PUSH: NIE WYKONANO
