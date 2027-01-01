STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K05B-20270101
GOAL: Poz. 171: naprawić czerwone harnessy k05b-units (pin referencyjny 07d2fbd72, K2) bez osłabiania asercji. Obrona runda 1: odpowiedź na zarzuty 1-5 Evaluatora.
ZMIANY/COMMIT: gałąź claude-wip/d5-k05b, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k05b. Baza 9086e6ae19.
  Pliki zmienione (allowlista tools/**):
  - src-tauri/frontend-v2/tools/dom-harness/run-k05b-units.mjs
  - src-tauri/frontend-v2/tools/dom-harness/mutate-k05b-units.mjs
  - dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K05B-20270101/12-obrona-r1.md
  Kod portu (src/ui/**) NIE zmieniony: każda poprawka portu zmieniłaby bajty kopii pinu 9b019a7d8 (bramka verify-k05b-copies) i wymaga plików poza allowlistą (patrz BLOKADY). Commit: SHA w polu commit.

TESTY:
  PRZED (baza 9086e6ae19, units, pin 07d2fbd72): 167 porównań z różnicą, 148 wektorów trywialnych (THROW po stronie pinu).
  PO (units, pin 07d2fbd72): comparisons 384, differences 131, trivial 0, registry folds 40, EXIT 1.
  PO (units, pin 9b019a7d8 = pin kopii portu): comparisons 384, differences 0, trivial 0, registry folds 40, EXIT 0.
  Copy gate verify-k05b-copies.mjs --pin-dir <9b019a7d8>: VERIFY K05B: OK (31 linii OK), EXIT 0 (port nietknięty).
  mutate-k05b-units.mjs --pin-dir <9b019a7d8>: baza zielona; mutantów 92, zabitych 92, przeżytych 0, błędów 0, EXIT 0.
  mutate-k05b-units.mjs --pin-dir <07d2fbd72>: RED BASE, EXIT 2 (brak zaliczenia; patrz odpowiedź 4).
  node --test tools/dom-harness-ci-exceptions.test.mjs tools/check-dom-harness-ci.test.mjs: pass 22, fail 0.
  git diff --check: czysto.
  Bramka języka (tools/i18n/check-new-code-en.mjs --base 9086e6ae19): patrz wynik po commicie w polu summary.

ODPOWIEDZI NA ZARZUTY:
  1. PRZYJMUJĘ. run-k05b-units.mjs:157-167: humanizeId (gra/src/game/text-names.ts:62) i filterDeadEffectText (gra/src/ui/entityCards/techDeadEffects.ts:54) są importowane z modułów pinu, nie przez extractTop. Powód: filterDeadEffectText korzysta z hiddenTechEffectNames/deadBuildingNames i danych JSON; wycinek jednej deklaracji dałby ReferenceError. Dowód: przy 07d2fbd72 bez cichych zastępstw: „bez treści (trywialnych) 0” (było 148 THROW). Dla pinu bez modułu (9b) import jest zastępowany stubem (warunek existsSync), a odwołanie do stuba w ciele jednostki dałoby THROW i zostałoby wykryte przez kontrolę trywialnych.
  2. PRZYJMUJĘ (diagnoza i harness); POPRAWKA PORTU ZABLOKOWANA — patrz BLOKADY. Rozbicie per scena przy 07d2fbd72 po zwinięciu odstępstw z rejestru (131 różnic, 33 sceny × 4 warianty):
     - B3 (120 różnic): etykiety wymagań „W mieście: …” — pin 07d2 `findBuildingDef(data, id)?.nazwa ?? humanizeId(id)` (gra/src/ui/cityPanel.ts ~7077); port k05b-chipy.ts:79 `?? id` (bez humanizacji): „mur_bazowy”, „tartak”, „koszary lub ratusz” zamiast „Mur bazowy”, „Tartak”, „Koszary lub Ratusz”. Sceny: buildingRequirementChips ×6, appendBuildingRequirementsBlock ×6, buildBuildingInfocard ×6, buildBuildingBuildTabDetailCard ×12 (wall/port/farm_x, 4 warianty).
     - B1 (7 różnic): suwak „Nauka” — pin 07d2 bez limitu (domyślne max 100, cityPanel.ts makeSlider('procentNauka'…) bez MAX_PROCENT_NAUKA); port k05b-podzial.ts:112 podaje MAX_PROCENT_NAUKA (60). Sceny: appendPodzialHandlu ×4, renderEkonomiaStrip ×3.
     - B2 (4 różnice): tytuł „Podział podatku” (pin 07d2, renderPodzialHandlu) vs port „Podział Handlu” (k05b-podzial.ts:179 → locales/pl/ui-city2.ftl:172). Dotyczy wrappera @deprecated bez wywołań produkcyjnych w porcie (grep src/: tylko definicja).
     Weryfikacja efektu (mutanty w pamięci, K05B_MUTANT, nie na dysku): sama poprawka B3 → 11 różnic (B1 7 + B2 4); sama B1 → 124 różnice (B3 120 + B2 4). Zgodnie z tym 131 = 120 + 7 + 4.
     Dodatkowa luka kopii (NIE widoczna w harnessie — fixture nie ma martwych efektów): appendTechDetailBlock w pinie 07d2 (cityPanel.ts ~7637-7650) filtruje wiersze przez filterDeadEffectText (R-WEB-CITYPANEL-TECH-TILE-DEAD-EFFECTS-Q1); port nie ma tego modułu ani danych (tech-cards-top5 „ukryte”, budynki suppressed/epoka). Wykryte porównaniem bloków kopii z pinem 07d2 (skrypt pomocniczy poza repo).
     Odstępstwa zatwierdzone (rejestr) nie są błędem portu: zwijane po stronie portu (odpowiedź 5).
  3. PRZYJMUJĘ. Harness units: pin referencyjny = 07d2fbd72 wszędzie (nagłówek run-k05b-units.mjs:5-10, komunikat użycia :39, kontrola cities.ts wg nazwy stałej). Odwołania do 9b w komentarzach sondy (RIVER_ONLY/formatManpowerCompact, stałe cities) są opisem adaptera k-ui3e-web i zostają jako fakty historyczne. Pin kopii: bramka verify-k05b-copies czyta markery `// pin 9b019a7d8` (wszystkie 23 bloki); jej komunikat użycia i nagłówek nadal mówią „edb8fb56” — nieaktualne, nie zmieniane w tej rundzie (zgłaszam jako rozbieżność dokumentacji; zmiana tego pinu to osobna decyzja, patrz BLOKADY).
  4. PRZYJMUJĘ. Przyczyny błędu 1 i „zabitych” przy 07d2fbd72:
     (a) harness: mutant jedn-rekrut-pula-kolejnosc miał stary wzorzec `formatManpower(...)`; port i web używają `formatManpowerCompact` (k05b-jednostki.ts:192). Naprawiony wzorzec (mutate-k05b-units.mjs:119). Błędów: 0.
     (b) czerwona baza: przy 07d2fbd72 harness bez mutanta daje EXIT 1, więc KAŻDY mutant daje EXIT 1 i jest liczony jako zabity (92 „zabitych” bez dowodu). Dodano warunek wstępny: mutate bez zielonej bazy kończy się EXIT 2 „RED BASE” (opcja --pomin-baze tylko do diagnostyki). Dowód: przy 07d2 EXIT 2; z --pomin-baze 93/93 „zabitych” — puste.
     (c) przy zielonej bazie 9b: przeżył host-formatManpower (k05b-host.ts `formatManpower`) — funkcja nieosiągalna: nieużywana ani w pinie 9b, ani w porcie (jednostki używają formatManpowerCompact; formatManpower tylko jako import k05b-jednostki.ts:20). Mutant usunięty z listy z uzasadnieniem (mutate-k05b-units.mjs:106-108), nie przez zmianę asercji.
     Wynik: przy zielonej bazie 9b: 92/92 zabitych, 0 przeżytych, 0 błędów, EXIT 0. Przy 07d2: EXIT 2 do czasu naprawy portu (BLOCK).
  5. PRZYJMUJĘ. Analiza 12 różnic przy 9b019a7d8 (przed zwinięciem odstępstw): (i) buildTopBarZlotoDetailCard v0..v3 (4) — pin „pieniadzNetto = podatki + handel_netto + budynki − utrzymanie” i „Skarbiec += Σ pieniadzNetto_miast − wydatki” vs port „Pieniądz netto = …” i „Skarbiec rośnie o: Σ pieniądz netto miast − wydatki” — wpisy rejestru tools/i18n-web-divergence.json (klucze k05b-podzial-pieniadznetto-podatki-handel-n, k05b-podzial-skarbiec-pieniadznetto-miast-w; kind nazwa-z-kodu, zatwierdzone decyzją właściciela 2026-12-23). (ii) _legacyBuildUnitDetailCard:lucznik/woz v0..v3 (8) — pin „N hex” (cityPanel.ts:8153-8154) vs port „N heks/heksy/heksów” — wpis rejestru hex-liczba (kind plural). Oba są zatwierdzonymi odstępstwami; harness ich nie zwijał (luka harnessu). Po zwinięciu: 9b → 0 różnic (EXIT 0). Pin 9b nie jest referencją harnessu (K2: 07d2); jest pinem kopii portu.

BLOKADY:
  B-1 (poza allowlistą): locales/pl/ui-city2.ftl:172 i locales/en/ui-city2.ftl:170 — klucz k05b-podzial-podzial-handlu: tekst wymaga „Podział podatku” (web 07d2) zamiast „Podział Handlu” (pl) i odpowiednika EN. Bez tego renderPodzialHandlu (B2) pozostaje czerwone. Brak dopuszczalnej zmiany w src/ui: tekst hardkodowany w TS naruszyłby bramkę i18n.
  B-2 (plik poza allowlistą / nowe dane): appendTechDetailBlock 07d2 wymaga modułu techDeadEffects (filtr efektów martwych, R-WEB-CITYPANEL-TECH-TILE-DEAD-EFFECTS-Q1) i danych „ukryte” z tech-cards-top5 oraz flag budynków suppressed/epoka; port nie ma tych źródeł w allowlist (dane web w gra/data, silnik w rust-port/engine). Wymaga osobnego tematu lub zgody na zakres.
  B-3 (decyzja, zależna od B-1 i B-2): kopie K05B są bajtowo przypięte do 9b019a7d8 (verify-k05b-copies). Poprawki B1 (k05b-podzial.ts:112) i B3 (k05b-chipy.ts:79, dodanie lokalnej kopii humanizeId z pin 07d2 gra/src/game/text-names.ts:62) są w allowlist, ale ich wprowadzenie zerwie zieloną bramkę kopii 9b. Spójny stan wymaga re-pinu WSZYSTKICH 23 bloków do 07d2 (+ zakresy BATCHES/SUPPORT, stałe cities.ts, markery), a ten re-pin nie może być kompletny bez B-1 i B-2. Decyzja: re-pin kopii do 07d2 w jednym kroku po usunięciu B-1/B-2, czy osobny temat.
  Nie wykonano: zmian w src/controller, Rust, gra/, locales/, naruszeń granic R-PROC-AUTOBOT §9.

RUNDY: 1/10 (Obrona r1; poprzedni werdykt Operatora r1: FAIL; decyzja wymagana: TAK — B-1/B-2 (zakres poza allowlistą) oraz B-3 (kolejność re-pinu kopii)).
NASTĘPNY KROK: decyzja orkiestratora w sprawie B-1/B-2/B-3. Po decyzji: Operator r2 (port B1/B3 + re-pin kopii do 07d2 + locales) → Evaluator. Bramka units przy 07d2 musi dać 0 różnic, mutate przy zielonej bazie 0 przeżytych. Bramka języka: wynik w raporcie po commicie.
DEPLOY/PUSH: NIE WYKONANO
