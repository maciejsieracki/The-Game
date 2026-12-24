STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224
GOAL: Ustalić, które teksty silnika pokazują się po polsku w wersji EN, przetłumaczyć te, które da się przetłumaczyć po stronie UI, i potwierdzić to pomiarem (runda 4 = zarzut 1 + Q1–Q4).
ZMIANY/COMMIT: Stan badany: bcf5bc67464ce3a137413c6ce0957f1827c3bba9 (gałąź claude-wip/d5-teksty-silnik), merge-base z bazą 8db48a40c5a2de63f953cc5d46dc8e952f5bee38 = baza. Zakres 34 pliki, wszystkie w allowliście (locales/en/data.ftl; src-tauri/frontend-v2/src/**; src-tauri/frontend-v2/tools/**; dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224/**). Zero zmian w Rust, gra/, locales/pl, WERSJE.md, sld-overwrite-1, bmhd-technologia. FC nie zmienił kodu; jedyny zapis to ten raport. Pomiary na kopii (mutacje) przywrócone, git status czysty.
TESTY: patrz tabela poniżej (sekcja „Kryteria końca” i „Bramki”).
BLOKADY: K7 (przebieg CI po pushu) nie jest mierzalny lokalnie, poza tabelą; nie jest powodem DECISION_REQUIRED. Pełna lista osiągalnych miejsc `any` (P7) nie została zmierzona w całości (patrz tabela). Katalog raportów nie był czytany (zgodnie z zleceniem).
RUNDY: 4/5; ostatni werdykt: brak (pierwsza ocena FC tej rundy); decyzja wymagana: nie.
NASTĘPNY KROK: Obrona (runda 5/5, ostatnia) naprawia ustalenia 1–2 poniżej (bez zmian funkcjonalnych). Ustalenie 1 wymaga zmiany kodu; orkiestrator może je też przyjąć jako NIT, jeśli nie chce użyć ostatniej rundy.
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenie per zarzut

1. NAPRAW. Zarzut trafny: pola `from` i `to` wpisu M22 (tools/dom-harness/mutate-i18n-panels.mjs:243–244) miały stary import bez `tryT`, a src/main.ts:36 importuje `setLanguage, t, tryT`. Poprawka jest w bcf5bc674 (oba pola zgodne z main.ts:36). Zmierzone: `npm run harness:i18n:mutate` = exit 0, 29 mutacji CZERWONE, M22 CZERWONY z komunikatem „hud-bottom-bar: main.ts osiąga src/ui/bottomBarHud.ts … widok jest montowany”. Stan „przed poprawką exit 2” nie był przemierzany (wymagałby cofnięcia commita), ale wynika z kodu: stary `from` nie trafia w main.ts.

## Tezy z odpowiedzi
- Teza „29 mutacji CZERWONE, M22 CZERWONY” — zgodna z pomiarem.
- Teza „zweryfikowane na kopii” — nie kwestionowana; pomiar powtórzony na świeżym worktree.

## Kryteria końca (K1 — wszystkie kryteria z dispatchu i dopisków rund 1–4)

Uwaga: rozdział 2 zastąpił K1–K3 i K5 (L1–L5); K4, K6, K7 pozostały. Mierzone są wszystkie kryteria, także zastąpione (oznaczone).

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 (zastąpione przez L2; mierzone pomocniczo) tabela z klasą a–e, zero bez klasy | `node tools/i18n-dto-text-fields.mjs --tsv …` → exit 0; 296 wierszy; awk: wiersze bez klasy a–f = 0; a=25 b=4 c=7 d=13 e=0 f=247 (w tym 3 poza inwentarzem) | spełnione |
| K2 (zastąpione przez L4) klasa d przetłumaczona, PL bez zmian | `git diff 8db48a40 bcf5bc67 -- locales/pl` = pusty; node --test 501/501 zielone (testy PL w rivalsPanel.test.mjs, i18n-engine-values.test.mjs) | spełnione |
| K3 (zastąpione przez L4) lista dla D3/D6 | W kodzie: tools/i18n-engine-values.json `matrix_reason_szablon_k3` (2 szablony z {parametr}). Literówka „obleczenie” (Q1) nie figuruje na tej liście; katalog raportów nie czytany | częściowo — patrz ustalenie 2 |
| K4 wartość bez tłumaczenia pokazuje tekst z danych; test | src/ui/dataText.test.mjs:28 (tryT nieznany klucz = undefined) i :34; rivalsPanel.test.mjs (nieznana cywilizacja, etykieta bez separatora); node --test zielone | spełnione |
| K5 (zastąpione przez L5) test regresji + mutacja | harness:i18n:mutate exit 0, 29/29 CZERWONE; mutacja city-state w rivalsPanel.ts (`return part;`) → node --test rivalsPanel.test.mjs exit 1, 3 fail; mutacja redraw w main.ts (bez tryT) → harness:i18n exit 1 (appWiring rivals-redraw) | spełnione |
| K6 bramki zielone | patrz sekcja „Bramki” | spełnione (ui2c: patrz niżej) |
| K7 CI po pushu | nie mierzalne lokalnie: wymaga pusha (zakazanego agentom) | NIE MIERZALNE — poza tabelą, bez wpływu na DECISION_REQUIRED |
| L1 osiągalność z main.ts, klasa f przypisywana przez narzędzie; mutacja importu | tool: reachable 72 pliki; kopia z dołożonym `import … empireDetailPanel` → reachable 84, 6 wierszy f→e (StaticCatalogLabelsDto: podzialPracyPula*, powerHudLabelPl, stockResourceLabels, daninaGenitive) | spełnione |
| L2 każde czytane pole klasa a–d, e dopuszczalne z przyczyną, cel zero | tool: 46 czytanych wierszy + 3 poza inwentarzem = 49 w a–d; e=0 | spełnione |
| L3 wartości z prawdziwych danych gry | spot-check: „Kult Słońca Inti” występuje w gra/data/civs.json; nagłówek i18n-engine-values.json deklaruje pomiar z dumpu Rust; pełnego przeliczenia wartości nie wykonano | częściowo zmierzone |
| L4 klasa d przetłumaczona; PL bez zmian; lista składanych tekstów dla D3/D6 | locales/pl bez zmian; data-matrix-param-* = 93, data-matrix-status-* = 8, data-menu-desc-* = 9, data-civ-style/unit-* = 30, data-civ-religion-* = 15; lista składanych: matrix_reason_szablon_k3 | spełnione (lista jak K3) |
| L5 test czerwieni się przy zniknięciu tłumaczenia; mutacja ≥3 pól z różnych paneli | harness:i18n:mutate 29 czerwonych (w tym armyListHud M28/M29, rivals M22 wiring); city-state (rivalsPanel) i redraw (main.ts) jak wyżej | spełnione |
| P1 wartości z silnika; brak zmian w Rust | git diff bez plików Rust; i18n-engine-values.json (nagłówek: pomiar z dumpu) — wartości nie przeliczono ponownie | spełnione (brak Rust); wartości częściowo |
| P2 paramLabel itd. przez dataText; składane teksty na liście | en data: 93 klucze paramLabel, 8 statusów, 9 menu-desc, 30 styl/jednostka; składane: matrix_reason_szablon_k3 | spełnione |
| P3 test zupełności (wartość z pliku danych ma klucz EN) | i18n-engine-values.test.mjs w node --test (zielony) | spełnione |
| P4 klasa e wyjaśniona lub zmierzona; zapytania = klasa a z dowodem | tool e=0; wiersze …Input/…QueryDto/…Request w klasie a z dowodem kierunku | spełnione |
| P5 CivOption.religia (15) przetłumaczone; „zywnosc” tylko jeśli może przyjść z silnika | data-civ-religion-* = 15 w en; „zywnosc” jest kluczem surowca w silniku (rust-port/engine/src/domain/state.rs), ale panel pola (hexTileYieldSection.ts:32, TERRAIN_RESOURCES) renderuje tylko drewno/kamien/glina, więc nie dochodzi do tile-resource-zywnosc; klucz nie dodany — uzasadnione | spełnione |
| P6 L5 dla dwóch paneli, trzeci nieosiągalny (dowód narzędziem); rivalsPanel i armyListHud sprawdzone | narzędzie: osiągalność jak w L1; mutacje rivalsPanel i armyListHud czerwone | częściowo — dowód „trzeci panel nieosiągalny” nie odtworzony (wymaga wskazania panelu w raporcie działu) |
| P7 klasa f a dostępy przez `any` wypisane i potwierdzone | grep `as any`/`: any`/`<any>` w src (bez testów): 11 plików, m.in. cityPanel/k06b-*, k07b-* (osiągalność nie sprawdzona), controller/k07bWiring.ts (sygnatury adapterów), ui/postBattleSummary.ts (style, window debug); pełna lista osiągalnych miejsc nie została zmierzona | NIE ZMIERZONE W PEŁNI (powód: lista `any` żyje w raporcie; osiągalność cityPanel nie sprawdzona) |
| repin-ui3b: zbiór 37 różnic = baza | r4: różnic=37; baza 8db48a40 (ten sam web pin 9b019a7d8): różnic=37; `--out` JSON: cmp identyczne | spełnione |
| Q1 tłumaczenia EN: obleczenie → „Combat · attack/defence · siege”, kult_slonca_inti → „Cult of the Sun (Inti)”; PL literówki nietknięte; wpis na listę K3 | locales/en/data.ftl:231, 250, 301 zgodne; locales/pl bez zmian; wpis K3 — patrz ustalenie 2 | częściowo (tłumaczenia spełnione; wpis K3 niepotwierdzony) |
| Q2 rivalsPanel: część cywilizacji → klucz data-civ-name, „miasto-państwo” tylko przy isCityState → data-city-state, miasta i nieznane części bez zmian; aiOwners.displayName; wspólny helper; PL bez zmian; opis pliku poprawiony | rivalsPanel.ts localizeOwnerLabel (isCityState i cityNames obsłużone); civNameDisplay wspólny z newGameFlow.ts (import z engineTextKeys.ts, bez kopii); en data.ftl:316 `data-city-state = city-state`; testy rivalsPanel.test.mjs:66–117 zielone | spełnione |
| Q3 testy node --test (EN/PL/nieznana/bez separatora/przerysowanie) i mutacja czerwieni | 7 testów w rivalsPanel.test.mjs zielone; mutacja city-state → exit 1; mutacja redraw → harness:i18n exit 1 (nazwa testu „main.ts redraw path” nie wywołuje main.ts; pokrycie redraw daje harness) | spełnione |
| Q4 rivalsPanel i CivOption.religia w tabeli spoza inwentarza z klasą | tools/i18n-dto-text-fields.spoza-inwentarza.json; w tabeli 3 wiersze „[poza inwentarzem]”, klasa d | spełnione |

## Bramki (K6 i zlecone komendy)

| polecenie | wynik |
|---|---|
| node --test (src-tauri/frontend-v2) | exit 0; 501 testów, 501 zielonych, 0 fail |
| npm run check | exit 0 (verify-repin-ui2/ui3/r4-exclusions, port-completeness OK) |
| npm run test:i18n | exit 0 |
| npm run typecheck / typecheck:harness | exit 0 / exit 0 |
| npm run harness:i18n | exit 0; WYNIK: PASS |
| npm run harness:i18n:mutate | exit 0; 29 CZERWONE (M22 w tym) |
| npm run harness:newgame | exit 0 |
| npm run harness:mapa-duza | exit 0 (rc 0, consoleErrors 0) |
| harness:repin-ui2c (--web-dir pin 9b019a7d8) | exit 0; różnic=0 |
| harness:repin-ui2c (--web-dir lokalny origin/main) | exit 2 (błąd buildu: brak loadera .webp, brak katalogu audio); identycznie w bazie 8db48a40 → problem środowiska/pinu, nie tej rundy |
| harness:repin-ui3b | exit 1 (37 różnic) w r4 i w bazie; fixture identyczny |
| harness:repin-ui3c | exit 0 (różnic=0) w r4 i w bazie |
| harness:repin-ui3d | exit 0 (różnic=0) w r4 i w bazie |
| tools/i18n/check-new-code-en.mjs --base 8db48a40 | exit 0 (mode=warn); 63 ostrzeżenia: 49 literałów PL (testy/dane, akceptowalne), 14 komentarzy PL w nowym kodzie — ustalenie 1 |
| git diff --check 8db48a40 bcf5bc67 | exit 0, brak wyjścia |
| zakres plików | wszystkie w allowliście; zero Rust/gra/locales-pl |

## Ustalenia do naprawy

1. Komentarze w nowym kodzie po polsku, wbrew BRAMCE dispatchu („Komentarze w nowym kodzie po angielsku”). check-new-code-en w trybie warn daje exit 0, ale zgłasza 14 linii: src-tauri/frontend-v2/src/ui/engineTextKeys.ts:2,3,4,5,13,16,23,27; src-tauri/frontend-v2/src/ui/newGameFlow.ts:729,736; src-tauri/frontend-v2/tools/dom-harness/i18n-dto-marker-entry.ts:27,28. Poprawka: przetłumaczyć te komentarze na angielski. Cytaty danych PL (np. rivalsPanel.ts:10, rivalsPanel.test.mjs:3) mogą zostać. Bez wpływu na zachowanie.
2. Wpis literówki „obleczenie” (oblężenie) na listę K3 dla D3/D6 (Q1) nie występuje w kodzie: matrix_reason_szablon_k3 w tools/i18n-engine-values.json zawiera tylko dwa szablony. Jeśli lista K3 żyje w raporcie działu, FC tego nie potwierdził (katalog raportów poza zakresem). Poprawka: dopisać wpis (kod albo raport), bez zmiany literówki w PL danych.

## Uwagi niewymagające poprawki przed integracją

- NIT: test „language switch: the panel is redrawn … (main.ts redraw path)” w src/ui/rivalsPanel.test.mjs:100 nie wywołuje main.ts. Pokrycie wiringu daje harness:i18n (appWiring rivals-redraw), więc nazwę można skorygować.
- Pre-existing: harness:repin-ui2c nie buduje się z lokalnym origin/main (brak loadera .webp i katalogu audio). Ta sama awaria w bazie; na pinie 9b019a7d8 harness przechodzi.
- Ostrzeżenie w src/ui/rivalsPanel.ts:10 i rivalsPanel.test.mjs:3 to cytaty danych PL; dopuszczalne.

## Werdykt

PASS-WITH-NOTES. Funkcjonalnie zakres rundy 4 działa: pomiary zielone, mutacje czerwone (Q3 i M22), wszystkie zmienione pliki w allowliście, zero zmian w Rust i gra/. Dwa ustalenia (komentarze PL, wpis K3) są drobne, ale wymagają kolejnej rundy lub decyzji orkiestratora. Nie ma podstaw do FAIL.
