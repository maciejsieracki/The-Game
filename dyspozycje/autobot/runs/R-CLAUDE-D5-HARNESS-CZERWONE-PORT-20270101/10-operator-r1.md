STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224 — harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6).
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hcz, gałąź claude-wip/d5-hcz, commit: patrz pole commit w StructuredOutput (SHA końcowy po commicie).
  Allowlista (src-tauri/frontend-v2/tools/**, katalog runu):
  - tools/dom-harness/build.mjs — `walk()` zwraca pusty zbiór dla nieistniejącego katalogu (emulacja `import.meta.glob` Vite). Bez tego pin 07d2fbd72 wywracał cycles, hud-empire, ui2d, ui2e-cycles (brak gra/src/audio/utwory/zelazo: katalog nieśledzony w git, glob w gra/src/audio/filePlayer.ts:625).
  - tools/dom-harness/run-level1a.mjs, run-c4.mjs, run-level2.mjs, run-cycles.mjs, run-hud-empire.mjs, run-repin-ui2e-cycles.mjs — w `record()` dodany odpowiednik `k4DomText` (k4-dom-expand.mjs, jak run-repin-ui2c/ui2e): różnica jest liczona jako zatwierdzona tylko wtedy, gdy `a === k4DomText(b)` (po zamianie zatwierdzonych par z tools/i18n-web-divergence.json na webValue port równa się odniesieniu bajt w bajt). Asercje nie są osłabiane; licznik `approvedText` nie wchodzi do `różnic`.
  - tools/dom-harness/k4-dom-expand.test.mjs (nowy) — kontrola negatywna: zatwierdzona para przechodzi, ta sama para z dodatkową różnicą w ciągu i niezatwierdzona zmiana liczby NIE przechodzą.
  - Nie zmieniano: src/** (port Rust), gra/, .github/ (żaden harness nie jest zielony na przypiętym pinie, więc nic nie wpięto w CI), WERSJE, parity-v2.
  - Worktree: node_modules w src-tauri/frontend-v2 (npm ci, gitignore). Cargo nie uruchamiano (brak zmian w Rust), .target nie powstał.
TESTY:
  PRZED (bez poprawek, „różnic” z nagłówków harnessów; pin = katalog git archive):
  | harness | pin edb8fb56 (obecny) | pin 07d2fbd72 | pin 86d510c (pin z poz. 224) |
  | level1a | 496 | 450 | 429 |
  | c4 | 22 | 1005 | 58 |
  | level2 | 485 | 734 | 264 |
  | cycles | 2735 | BŁĄD BUILD (exit 2) | 740 |
  | hud-empire | 842 | BŁĄD BUILD (exit 2) | 676 |
  | repin-ui2b | n/d (wymaga 86d510c) | 1071 | 703 |
  | repin-ui2d | n/d | BŁĄD BUILD (exit 2) | 326 |
  | repin-ui2e-cycles | n/d | BŁĄD BUILD (exit 2) | 396 |
  PO (po poprawkach harnessu):
  | harness | pin edb8fb56 | pin 07d2fbd72 | pin 86d510c |
  | level1a | 210 | 153 | 132 |
  | c4 | 22 | 1005 | 58 |
  | level2 | 473 | 682 | 145 |
  | cycles | 2731 | 1408 | 623 |
  | hud-empire | 842 | 825 | 649 |
  | repin-ui2b | n/d | 1071 (bez zmiany: inny model porównania) | 703 (bez zmiany) |
  | repin-ui2d | n/d | 357 | 326 (bez zmiany) |
  | repin-ui2e-cycles | n/d | 1412 | 78 |
  Czasy (real, ta sama współbieżność): level1a ~8–10 s, c4 ~17–21 s, level2 ~75–94 s, cycles ~190–260 s, hud-empire ~135–190 s, ui2b ~225 s, ui2e-cycles ~210–290 s. Czasy CPU (user) nie mierzone osobno.
  Testy węzłowe: `node --test tools/dom-harness/*.test.mjs` → 112/112 zielone (w tym nowy k4-dom-expand.test.mjs, 3/3). `node tools/check-dom-harness-ci.mjs` → ok (67 plików z CI, 17 run-*.mjs poza CI). `git diff --check` czysto. Bramka języka: patrz sekcja poniżej (po commicie).
  Uwaga: bramki wymagające ponownego pomiaru z ui2b/ui2d nie zmieniono (porównanie stanu JSON/PNG, nie tekstu DOM).

BLOKADY / WERDYKTY PRZYCZYN (K1):
  Harnessy nie są zielone na żadnym z trzech pinów; wszystkie pozostałe różnice poniżej to różnice przypisane do przyczyny albo jawnie nieustalone.

  HARNESS (naprawione w tej rundzie):
  H1. build.mjs: brak katalogu glob → wywrot buildu (pin 07d2fbd72). Naprawiono.
  H2. Zatwierdzone odstępstwa tekstu (rejestr K4, tools/i18n-web-divergence.json) nie były stosowane w 6 harnessach DOM. Przykład: level1a/unitCardStatus.ts, „−5% maxHP na turę” (pin) vs „−5% maks. HP na turę” (port); wpis ucss-procmaxhp-maxhp-na-ture. Naprawiono (k4DomText). Efekt: level1a 450→153 (07d2), 429→132 (86d5), 496→210 (edb8); ui2e-cycles 396→78 (86d5).
  H3. Nagłówki logów harnessów mają na sztywno „pin=edb8fb56”, także przy --pin-dir innego pinu. Niewpływające na wynik, nie naprawiono (myląca etykieta).
  H4. Pin 86d510c jest starszy niż port: „Spichlerz II” (pin, gra/src/ui/empireDetailTypes.ts na 86d510c) vs „Spichlerz Królewski” (port i pin 07d2fbd72, gra/src/ui/empireDetailTypes.ts:36, hud.ts:1098). Przyczyna: HARNESS (przypięty pin 86d510c z poz. 224 jest nieaktualny wobec portu). Różnice z tym wpływają na hud-empire i cycles na 86d510c; na 07d2fbd72 znikają.

  PORT (luki do spisania z właścicielem, D3/D6):
  P1. Ukryte karty budynków (decyzja właściciela (4), R-WEB-BUILDING-CARDS-TOP5-IMPLEMENT-Q1): pin 07d2fbd72 gra/src/ui/entityCards/registry.ts:30–57 (HIDDEN_BUILDING_CARDS z data/building-cards-top5.json „ukryty”; resolveBuildingRow zwraca null, linia 55). Port src-tauri/frontend-v2/src/ui/entityCards/registry.ts:34 nie filtruje. Objawy: c4 buildingAdapter/registry (wielka_odlewnia, wielka_kuznia, teatr) — pin null, port dane. Dotyczy c4 (225 przypadków buildingAdapter, wszystkie różne), technologyAdapter (linki do ukrytych budynków). Właściciel: D3 (most/karty), potwierdzenie D6.
  P2. Sekcja „Top 5 korzyści” kart odkryć (R-WEB-TECH-CARDS-TOP5-IMPLEMENT-Q1): pin 07d2fbd72 gra/src/ui/entityCards/renderer.ts:1096–1101 i technologyAdapter.ts:33,67 (data/tech-cards-top5.json); port nie ma sekcji data-section-key="top5" w kartach odkryć. Objawy: c4 techDiscoveryNotice (67), technologyAdapter (33), renderer (527 przypadków), level2 klik(bez-haków) show(Obróbka drewna). Właściciel: D3.
  P3. Etykieta wiersza „pieniądz” budynku: pin 07d2fbd72 gra/src/ui/entityCards/buildingAdapter.ts:179 = „Podatek” (R-WEB-CARDS-RESOURCE-PURPOSE-Q1, DODATEK 3); port buildingAdapter.ts:139 bierze tx('bar-pieniadz') i pokazuje „Handel”. Objaw: level2 budowa(podstawowy) klik#1/3/5/9 (pin „Podatek” vs v2 „Handel”, ta sama wartość). Właściciel: D3 (etykieta), D6 (tłumaczenie/słownik).
  P4. Efekt ubocznie widoczny: level2 budowa(podstawowy) klik#7 — „Koszt (Praca)” pin „44 P” vs port „22 P”. PRZYCZYNA NIEUSTALONA (możliwe: inny stan budowy/mnożnik w harnessie; nie rozstrzygnięto, patrz niżej).
  PINY/ZMIANY W WEBIE (nie przypisywane do portu bez dowodu): ui2e-cycles diplomacyAudience (186 różnic na 07d2fbd72; 1 na 86d510c) — zmiana webu między 86d510c a 07d2 (nieprzeanalizowana).

  NIEUSTALONE (oznaczone, nie zgadywane):
  U1. level1a: pozostałe 153 różnice na 07d2fbd72 (unitCardStatus 282→ część po H2, unitRecruitCard 79, siegeMapPanel 114, armyMergePanel 12, karty „show”/„card”, CSS .unit-recruit-compact-row — wygląd/układ, przyczyna nieustalona; część to różnice układu CSS/struktury DOM, nie tekstu).
  U2. level2: 682 na 07d2fbd72 (techTreeView 180, buildModeHud 62, unitInfoCard 57, armyStackHud 237, armySplitPanel 35, diploListHud 49, wikiHubHud 44, unitReplacePicker 18) — nieanalizowane poza P2/P3/P4.
  U3. cycles: 1408 na 07d2fbd72; 623 na 86d510c (hexContextTooltip 565 na 86d510c, empireDetailPanel 554, sidePanelHud 56, diplomacyTradeBasket 113). Nieanalizowane.
  U4. hud-empire: 825 na 07d2fbd72, 649 na 86d510c (empireDetailPanel/hud.ts; przykłady „Spichlerz” = H4, reszta nieanalizowana).
  U5. repin-ui2b: 1071 (07d2), 703 (86d5). Porównanie VEC = stan JSON web === port; nie wykonano analizy przyczyn; harness nie był zmieniany (brak wzorca record()/k4 w tym porównaniu).
  U6. repin-ui2d: 357 (07d2), 326 (86d5). Nieanalizowane.
  U7. repin-ui2e-cycles: 1412 (07d2), 78 (86d5). Przyczyny nieanalizowane poza diplomacyAudience (U-webowa, patrz wyżej).
  U8. c4 edb8fb56: 22 różnice (brak zmian po H2 — nie zbadane).
  Pinów 07d2 i 86d5 ui2b/ui2d/ui2e nie mieściły się w czasie rundy na pełną klasyfikację.

  DECISION_REQUIRED: brak. Żaden punkt nie wymaga decyzji właściciela z przyczyn „web nie rozstrzyga”; P1–P3 są lukami portu do zgłoszenia, nie pytaniami.

RUNDY: 1/10
NASTĘPNY KROK: (1) D3/D6: zgłosić P1–P3 jako luki portu (ukryte karty budynków, sekcja top5 kart odkryć, etykieta „Podatek”). (2) Kolejna runda Operatora: klasyfikacja U1–U7 (przede wszystkim level2 budowa klik#7 i cycles hexContextTooltip) oraz decyzja, czy harnessy ui2b/ui2d dostają porównanie tekstowe z k4. (3) Dopiero po zerowych różnicach na przypiętym pinie wpinać harnessy w CI (K2). (4) Ustalić pin dla harnessów (86d510c jest nieaktualny; poz. 224 zakłada 07d2fbd72).
  Bramka języka: tools/i18n/check-new-code-en.mjs na zakresie commit bazy 2eb058a2ce..HEAD (wynik w sekcji poniżej po commicie).
DEPLOY/PUSH: NIE WYKONANO
