STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: W grze EN zamontowany panel miasta nie pokazuje polskich tekstów; pomiar znacznikiem PRZED i PO, przeniesienie tekstów frontendu na klucze, test PL/EN, mutacja, bramki zielone.

ZMIANY/COMMIT: brak zmian w kodzie (żadnego pliku poza raportem nie zmieniono). Commit zawiera wyłącznie ten raport. Baza tematu 45642ad8c9, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-panel-miasta, gałąź claude-wip/d5-panel-miasta (HEAD 38d01b85ea, dispatch).

Uwaga o dispatchu: plik 00-dispatch.md NIE istnieje na zdalnej gałęzi rust-port-wip/civ3-claude-20261220 (git show FETCH_HEAD → brak ścieżki). Istnieje tylko na lokalnej gałęzi claude-wip/d5-panel-miasta (commit 38d01b85ea). Treść odczytana stamtąd.

TESTY (K1, pomiar PRZED):
1. Spis paneli zamontowanych w main.ts (plik:linia):
   - Panel miasta gracza: ZAMONTOWANY. src/main.ts:34 (import createCityPanelHost), :365 (createCityPanelHost), :325/:389 (open), :438/:665 (refresh), :486 (redraw). Ładowany z pierwszym miastem: src/controller/cityPanelHost.ts, src/controller/cityPanelMount.ts. Sekcje malowane: src/controller/cityPanelSections.ts.
   - Lista miast (HUD): ZAMONTOWANA. src/main.ts:168 (createCityListPanel, controller/cityListMount.ts), :318.
   - Lista dyplomacji: ZAMONTOWANA. src/main.ts:167 (createDiploListPanel, controller/diploListMount.ts).
   - Panele imperium, dyplomacji (pełny), nauki: NIEZAMONTOWANE. Komentarz src/main.ts:161: „Other panels stay unmounted.” Brak wywołań ich montażu w main.ts.
2. Harness PRZED: npm run harness:i18n → WYNIK: PASS (exit 0), log: /tmp/claude-0/s/978716030049/scratchpad/pre-i18n.log.
   Dla scen panelu miasta (moduły ui/cityPanel/*, wiring „NIE” = app nie odświeża, sprawdzone statycznie):
   - city-exit-footer: teksty 3, zmienione EN 3, PL po EN 3
   - city-section-title: teksty 3, zmienione EN 2, PL po EN 2
   - city-build-list: teksty 4, zmienione EN 4, PL po EN 4
   - city-build-list-rival: teksty 4, zmienione EN 4, PL po EN 4
   - stock-resource-labels: 1 / 1 / 1
   - stock-cost-chips: 3 / 3 / 3
   - city-resource-strip: 8 / 4 / 4
   - recruit-resource-strip: 5 / 3 / 3
   - queue-missing-stock-title: 2 / 2 / 2
   - stock-resource-k05a: 1 / 1 / 1
   - stock-resource-building-card: 1 / 1 / 1
   - city-list (zamontowana, wiring tak): 26 / 16 / 0
   Wyjątki użyte: 64 (wszystkie „stale”). Klucze: en=5118, pl=4756; brak w en dla kluczy użytych w src/: 0.
   Ważne: harness mierzy moduły ui/cityPanel/* w izolacji, NIE sekcje malowane przez zamontowany panel (controller/cityPanelSections.ts). Te wpisy opisują więc moduły nieosiągalne dla gracza, a nie realny panel miasta.
3. Pomiar znacznikiem (tools/dom-harness/i18n-dto-marker.mjs, „narzędzie z poz. 43”): NIE WYKONANO dla panelu miasta. Narzędzie ma sceny runWizard, runHex, runUnits (tools/dom-harness/i18n-dto-marker-entry.ts); żadna nie uruchamia zamontowanego panelu miasta. Pomiar znacznikiem panelu wymaga nowej sceny (wejście: cityPanelSections/cityPanelMount z fixture), której jeszcze nie ma.
4. Zamontowany panel miasta w EN, tekst polski: NIE ZMIERZONO. Brak sceny z markerem i brak dumpu EN dla cityPanelSections. Dlatego nie podaję liczb dla realnego panelu.

Punkty znalezione przy przeglądzie (do zrobienia w K2, bez zmian w kodzie w tym runie):
- src/controller/cityPanelSections.ts:234 — `info.textContent = \`ℹ ${t('k07b-p1-szczegoly')}\`` (klucz już istnieje, ale tekst z prefiksem ℹ jest złożony w kodzie; sprawdzić, czy klucz en jest polski).
- Grep polskich znaków w cityPanelMount.ts i cityPanelHost.ts: 0 trafień w kodzie; komentarze po polsku są w cityPanelWiring.ts (dozwolone w komentarzach, reguła: komentarze po angielsku dotyczy nowych linii).

BLOKADY:
1. K1 niespełnione w całości: brak pomiaru znacznikiem zamontowanego panelu miasta (EN i PL) — wymaga nowej sceny w i18n-dto-marker-entry.ts albo dumpu EN z main.cityPanel.test.mjs (956 linii, fake Rust). To jest osobny krok roboczy, nie drobna poprawka.
2. K2 niespełnione: nie przeniesiono tekstów na klucze, bo lista realnych polskich tekstów widocznych w EN w zamontowanym panelu nie jest jeszcze znana (blokada 1). Przeniesienie bez pomiaru ryzykuje zmianę tekstów PL.
3. K3 niespełnione: brak zmian, więc brak testu PL/EN dla nowych kluczy, mutacji czerwieni i pełnego zestawu bramek (npm typecheck, check, harness:i18n, harness:newgame, node --test tools, KOD-EN, git diff --check). Harness:i18n uruchomiony tylko jako pomiar PRZED (PASS, exit 0).
4. Zakres: dispatch ma 10 rund (1–5 haiku, 6–10 sonnet). Jedna runda nie mieści K1+K2+K3. Propozycja orkiestratora: runda 2 = nowa scena znacznikowa dla cityPanelSections (K1 PRZED), runda 3 = klucze i testy (K2, K3).
5. Środowisko: npm ci w src-tauri/frontend-v2 wykonane w worktree (53 pakiety, OK). Cargo nie uruchamiano (brak zmian w Rust), więc CARGO_TARGET_DIR nie powstał.

RUNDY: 1/10 (BLOCK techniczny: brak narzędzia pomiaru dla zamontowanego panelu; nie jest to decyzja właściciela).

NASTĘPNY KROK: orkiestrator decyduje o rundzie 2 (nowa scena znacznikowa dla zamontowanego panelu miasta w i18n-dto-marker-entry.ts, pomiar PRZED w EN i PL). Pierwsze pytanie do orkiestratora: czy nowa scena w tools/dom-harness jest w zakresie allowlisty (tak według allowlisty: src-tauri/frontend-v2 tools/testy).

DEPLOY/PUSH: NIE WYKONANO
