STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224 — harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6).
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hcz, gałąź claude-wip/d5-hcz, baza 2eb058a2ce. Commit operatora r2: fd3513ef951ff06d370561efde927bf2bc38b2bb (przodek HEAD claude-wip/d5-hcz; korekta FC r2 zarzut 3). Sprostowanie: SHA a8a1a48be4 z pierwotnej wersji tej sekcji nie jest przodkiem 5a6cb1e838 i nie jest właściwym SHA; poprawny SHA to fd3513ef951ff06d370561efde927bf2bc38b2bb.
  Allowlista (src-tauri/frontend-v2/tools/dom-harness/**, katalog runu). Zmienione pliki:
  - tools/dom-harness/run-level2.mjs, run-c4.mjs, run-cycles.mjs, run-hud-empire.mjs — pkt 4 FC: linia podsumowania i pole `pin` w JSON biorą `PIN_DIR` (zamiast sztywnego `edb8fb56`), jak w run-level1a.mjs. Linia podsumowania po angielsku (bramka języka; parsery mutate-*.mjs szukają prefiksu `dom-harness-<nazwa>:` oraz linii per-moduł `różnice=`, nie pól podsumowania — sprawdzone).
  - tools/dom-harness/run-repin-ui2b.mjs — pkt 5 FC (COVER-FAIL „picker dostępna: Enter wybiera”): fixture opcji pickera dla strony web dostaje `moneyCost: o.surcharge` (web 07d2fbd72 `gra/src/ui/unitReplacePicker.ts:181-183` liczy dostępność z `o.moneyCost`; fixture podawał tylko `surcharge`, więc web wyszarzał wszystkie pozycje). Port bez zmian (dostępność z `affordable` jak dotąd). Przyczyna: HARNESS (dryf pinu: 86d510c czytał `surcharge`).
  - Nie zmieniano: src/** (port Rust), gra/, .github/, WERSJE, parity-v2, tools/i18n-web-divergence.json (P3 nie ma wpisu; patrz niżej).
  - Plik 11-evaluator-r1.md pozostaje nieśledzony i NIE wchodzi do commita.
  - Poza zakresem tej rundy nie zastosowano ekspansji liczebnika H5 w harnessach (zadanie rundy: zliczyć, nie naprawić).
TESTY:
  Pkt 1 (FC) — liczba odtwarzalna dla H5 (zatwierdzona odmiana hex→heks, wpis hex-liczba, kind plural). Metoda: tymczasowe kopie harnessów (zz-probe-*.mjs, usunięte po pomiarze) z sondą w record(): rekord liczony, gdy a !== b oraz `expandHexPl(a) === b` (`N hex` → `N heks/heksy/heksów` wg reguły pl dla liczebnika całkowitego). To są rekordy, których JEDYNĄ różnicą jest ta odmiana. Wynik identyczny na obu pinach:
  | harness | rekordy czysto H5 (edb8fb56) | rekordy czysto H5 (07d2fbd72) |
  | level1a | 1 (culture#1, empireOverlayHud.ts; „3 hex”/„3 heksy”, „2 hex”/„2 heksy”) | 1 |
  | c4 | 0 | 0 |
  | level2 | 0 | 0 |
  | cycles | 0 | 0 |
  | hud-empire | 0 | 0 |
  | ui2b / ui2d / ui2e-cycles | nie liczono (nie używają record() z isApprovedText) | nie liczono |
  Korekta: poprzednie „≥5” dla level2, cycles, hud-empire było błędne (liczone z listy consoleErrors, nie z rekordów różnic). Trafienia ` hex` w logu cycles (4, wskazane przez FC) nie są rekordami czystej H5: ich skład nieustalony (prawdopodobnie rekordy z dodatkową różnicą) — oznaczone jako NIEUSTALONE.
  Pkt 2 (FC) — K1 na pinie 07d2fbd72 (wszystkie 8 harnessów), komenda: `node tools/dom-harness/run-<h>.mjs --pin-dir <pin-07d2fbd72>` (ui2*: `--web-dir`):
  | harness | 07d2fbd72 (różnic / przypadków) | uwagi |
  | level1a | 153 / 3618 | po H2 (z r1) |
  | c4 | 1005 / 1670 | |
  | level2 | 682 / 1798 | |
  | cycles | 1408 / 6448 | |
  | hud-empire | 825 / 925 | |
  | ui2b | 1006 / asercje pokrycia 55/55 | przed poprawką pkt 5: 1071, 54/55 |
  | ui2d | 357 | 5 modułów, 8 grup, 797 przypadków, png 6 |
  | ui2e-cycles | 1412 | 3 moduły, 9335 przypadków |
  Pin edb8fb56 (stan obecny, po H2 z r1, bez zmian liczb): level1a 210; c4 22; level2 473; cycles 2731; hud-empire 842; ui2b — BŁĄD: `BRAK modułu …/pin-edb8fb56/gra/src/ui/aiOwnerProgressFrame.ts` (brak pliku w pinie, przerwanie przed pomiarem); ui2d — BŁĄD harnessu: `page.evaluate: TypeError: CB.civCombatUnitShapeFromCategory is not a function` (stack: run-repin-ui2d.mjs:634); ui2e-cycles — BŁĄD: `VC.MIASTO_AKCJE_DOZWOLONE is not iterable` (run-repin-ui2e-cycles.mjs:184:36).
  Pkt 4 (FC) — sprawdzone w uruchomieniach: level2 i c4 na 07d2fbd72 drukują `pin-dir=…/pin-07d2fbd72` (ta sama liczba 682 / 1005); cycles i hud-empire sprawdzone kopią zmienionego pliku (zz-probe) — drukują `pin-dir=…pin-07d2fbd72`. Po kopiowaniu i usunięciu sond pliki są w stanie zmienionym (git diff).
  Pkt 5 (FC) — po poprawce fixture: `run-repin-ui2b --kinds picker`: asercje pokrycia 4/4; pełny ui2b na 07d2fbd72: `asercji_pokrycia=55/55 ... różnic=1006`.
  Bramki:
  - `node --test tools/dom-harness/*.test.mjs` (w src-tauri/frontend-v2): pass 119, fail 0.
  - `node tools/check-dom-harness-ci.mjs` (w src-tauri/frontend-v2): ok; harness files reached from CI: 67; run-*.mjs outside CI with an entry: 17; exit 0.
  - `git diff --check` (w worktree): czysto.
  - `node tools/i18n/check-new-code-en.mjs --base 2eb058a2ce4a555fb11b36bd77206b93ed2634a3` (przed commitem): 0 trafień; 89 linii dodanych w 9 plikach; mode=error. Po commicie (commit fd3513ef951ff06d370561efde927bf2bc38b2bb, po poprawce komentarza w run-repin-ui2b.mjs na angielski): 0 trafień — ta wartość była błędna, patrz sprostowanie w 18-operator-r3.md (w c5c73d7f5f/ae299924f3 bramka zgłaszała 2 trafienia; naprawiono w ae299924f3).
  - cargo: nie uruchamiano (brak zmian w Rust); CARGO_TARGET_DIR nie utworzony.
  - Natywnej aplikacji Tauri nie uruchamiano.
BLOKADY / WERDYKTY PRZYCZYN (K1):
  HARNESS (naprawione w tej rundzie):
  - H6 (pkt 5): fixture pickera dla strony web bez `moneyCost` (dryf pinu 86d510c→07d2fbd72; web `unitReplacePicker.ts:181-183`). Naprawiono w run-repin-ui2b.mjs. Efekt: COVER 54/55 → 55/55.
  - H3/pkt 4: etykiety i pole `pin` na sztywno `edb8fb56` w 4 harnessach. Naprawiono.
  HARNESS (zidentyfikowane, NIE naprawiane w tej rundzie):
  - H5 (plural hex-liczba): zatwierdzone odstępstwo liczebnika nie jest stosowane w harnessach DOM (k4DomText filtruje kind plural). Liczby czyste w tabeli powyżej (łącznie 1 rekord na level1a; pozostałe 0). Właściciel słownika: D6. Zastosowanie ekspansji w harnessach — następna runda.
  - H7 (nit, nie naprawiono): run-repin-ui2b.mjs drukuje w nagłówku „source: web origin/main 86d510c66” niezależnie od --web-dir.
  - H4: pin 86d510c jest starszy niż port (Spichlerz II vs Spichlerz Królewski, empireDetailTypes.ts:36 / hud.ts:1098 na 07d2fbd72). Dotyczy pinu 86d510c, nie 07d2fbd72.
  PORT (luki do spisania z właścicielem):
  - P1 ukryte karty budynków: pin 07d2fbd72 gra/src/ui/entityCards/registry.ts:30–57 (HIDDEN_BUILDING_CARDS; resolveBuildingRow zwraca null, linia 55); port src-tauri/frontend-v2/src/ui/entityCards/registry.ts:34 nie filtruje. Właściciel: D3, potwierdzenie D6.
  - P2 sekcja „Top 5 korzyści” kart odkryć: pin 07d2fbd72 gra/src/ui/entityCards/renderer.ts:1096–1101 i technologyAdapter.ts:33,67; port bez data-section-key="top5". Właściciel: D3.
  - P3 etykieta pieniądza budynku (ZAKLASYFIKOWANA JAKO PORT, nie HARNESS i nie odstępstwo zatwierdzone): web 07d2fbd72 gra/src/ui/entityCards/buildingAdapter.ts:179 `{ key: 'pieniadz', label: 'Podatek' }` (R-WEB-CARDS-RESOURCE-PURPOSE-Q1); port src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:146 `{ key: 'pieniadz', get label() { return tx('bar-pieniadz'); } }` → locales/pl/ui-cards2.ftl:6 `bar-pieniadz = Pieniądz`. Brak wpisu w tools/i18n-web-divergence.json dla klucza bar-pieniadz ani pary Pieniądz/Podatek dla tej etykiety (3 trafienia „Podatek” w innych wpisach, nie tej etykiety). „Handel” usunięto z tezy (nie występuje w buildingAdapter.ts; w src/ui/entityCards tylko iar-handel/war-handel w innych adapterach). Właściciel: D3 (etykieta), D6 (słownik).
  - P4 (level2 budowa(podstawowy) klik#7 „44 P” vs „22 P”): PRZYCZYNA NIEUSTALONA (możliwy inny stan budowy/mnożnik w harnessie).
  NIEUSTALONE (jawnie oznaczone, nie zgadywane):
  - U1 level1a 153 na 07d2 (unitCardStatus, unitRecruitCard, siegeMapPanel 114, armyListHud 23, cityListHud 7 — część to układ/CSS; przyczyny nieanalizowane).
  - U2 level2 682 na 07d2 (techTreeView, buildModeHud, unitInfoCard, armyStackHud, diploListHud, wikiHubHud) — nieanalizowane poza P2/P3/P4.
  - U3 cycles 1408 na 07d2 / 2731 na edb8; w tym 4 trafienia ` hex` w logu (skład nieustalony, patrz wyżej).
  - U4 hud-empire 825 na 07d2 / 842 na edb8. Nowe w logu: jsdomErrors „Uncaught TypeError: e.target?.closest is not a function @hud.ts” (10 na 07d2, 0 na edb8) — nieanalizowane.
  - U5 ui2b: 1006 różnic na 07d2 po poprawce H6 (picker: PIX_różnych=2 w kroku picker; reszta nieanalizowana). Na edb8 nie mierzono (BRAK modułu aiOwnerProgressFrame.ts).
  - U6 ui2d: 357 na 07d2 — nieanalizowane; na edb8 BŁĄD (CB.civCombatUnitShapeFromCategory is not a function) — przyczyna: do ustalenia (harness vs brak eksportu w pinie).
  - U7 ui2e-cycles: 1412 na 07d2 — nieanalizowane (diplomacyAudience: zmiana webu między 86d510c a 07d2, nieprzeanalizowana); na edb8 BŁĄD (VC.MIASTO_AKCJE_DOZWOLONE is not iterable, run-repin-ui2e-cycles.mjs:184) — do ustalenia.
  - U8 c4 edb8: 22 różnice — nie zbadane.
  DECISION_REQUIRED: brak. Żadna pozycja nie wymaga decyzji właściciela z powodu „web nie rozstrzyga”: H6 rozstrzygnięty z webu 07d2 (unitReplacePicker.ts:181-183); P3 rozstrzygnięty z webu (buildingAdapter.ts:179) i portu (buildingAdapter.ts:146, ui-cards2.ftl:6).
RUNDY: 2/10
NASTĘPNY KROK: (1) Operator r3: zastosować ekspansję liczebnika H5 w harnessach DOM (wzór run-repin-ui2c.mjs:766-769) i policzyć różnice po niej; (2) klasyfikacja U1–U7 (najpierw ui2d edb8 „CB.civCombatUnitShapeFromCategory” i ui2e-cycles edb8 „VC.MIASTO_AKCJE_DOZWOLONE”, oba BŁĄD harnessu/pinu); (3) D3/D6: zgłosić P1–P3 i H5 do właściciela; (4) wpięcie w CI dopiero po zerowych różnicach na przypiętym pinie (K2), bez zmian w .github/ w tej rundzie; (5) ustalić pin harnessów ui2b/ui2d/ui2e (86d510c jest nieaktualny wobec portu).
DEPLOY/PUSH: NIE WYKONANO
