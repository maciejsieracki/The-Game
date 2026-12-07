STATUS: PASS-WITH-NOTES
DOMAIN: GAME (teksty UI kreatora; opis trudności)
TEMAT: R-WEB-UI-DIFFICULTY-DESC-NO-UNIT-COST-Q1
GOAL: Opisy poziomu trudności w kreatorze nie wymieniają jednostek (decyzja właściciela 2026-11-19: trudność nie wpływa na koszt jednostek). Kod zweryfikowany: trudność mnoży koszt budynków (buildingWorkCost → applyDifficultyCostMultiplier, production.ts) i badań (scaledResearchCost, difficulty-cost.ts); koszt rekrutacji jednostki w Pieniądzu (unitMoneyCost) i utrzymanie jednostek NIE zależą od trudności (kontrola: gra/tools/unit-cost-difficulty-removed-test.cjs, 9 ok / 0 FAIL). Warunek (2) z dispatchu zachodzi, nie (3): kodu logiki nie zmieniano.
ZMIANY/COMMIT: baza 032cc1cc5084c91d902ad5e943fb74f57e6dbb18 (origin/main). Allowlista:
  - gra/data/ui-params.json: descs trudności (klucz "difficulty"). Łatwy: "Gracz: standardowe koszty · AI i państwa miast: ×2 budynki i badania"; Trudny: "Gracz: ×2 budynki i badania · AI i państwa miast: standard". Usunięto „jednostki”; mnożniki budynków i badań bez zmian.
  - gra/tools/menu-trudnosc-tooltip-real-render-test.cjs: KOTWICA tekstu (EXPECTED Łatwy) dopasowana do nowego opisu. Poza wymienioną allowlistą, wymuszone: stara kotwica „jednostki i badania” przestałaby pasować. Nowa: /AI.*×2 za budynki|×2 budynki i badania/i.
  - gra/tools/difficulty-desc-no-unit-cost-test.cjs: NOWY strażnik. Opisy trudności bez „jednostk”; każdy opis (poza „Symetryczne”) wymienia budynki i badania.
  Przegląd innych kopii (git grep „budynki, jednostki”, „×2 budynki”, „standardowe koszty”): poza ui-params.json brak kopii tego opisu w wikiBundle.json, poradniku, encyklopedii, docs/, gra/src. Pozostałe wystąpienia „budynki, jednostki” dotyczą odblokowań technologii i utrzymania, nie kosztu trudności, i nie były zmieniane. gra-robocza/ (ZAKAZ) nie zmieniana. Pliki Gra-*.html to artefakty builda, nie zmieniane.
  Brak zmian w logice gry, gra-robocza/, WERSJE.md, rust-port/. Brak npm run build/dev/export-data.
TESTY (wyniki z surowego wyjścia, worktree po npm ci --ignore-scripts):
  - node tools/difficulty-desc-no-unit-cost-test.cjs (po zmianie): WYNIK 7 ok, 0 FAIL, exit 0
  - MUTACJA: ta sama asercja na stanie bazowym (git show 032cc1cc5:gra/data/ui-params.json): WYNIK 5 ok, 2 FAIL (opis 0 i opis 2 zawierają „jednostki”), exit 1. Czerwony na bazie, zielony po zmianie.
  - node tools/unit-cost-difficulty-removed-test.cjs: WYNIK 9 ok, 0 FAIL, exit 0
  - node tools/difficulty-cost-test.cjs: exit 0
  - node tools/wiki-rules-text-guard-test.cjs: GREEN 18 fraz PASS, 3 zakazane nieobecne PASS, 0 FAIL
  - node tools/tech-tree-test.cjs, research-test.cjs (ALL GREEN), unit-replace-test.cjs, combat-test.cjs, logic-test.cjs: exit 0
  - npx tsc --noEmit: exit 0, brak wyjścia
  - menu-trudnosc-tooltip-real-render-test.cjs: NIE_ZMIERZONO. Wymaga Playwright, którego nie ma w node_modules (npm ci --ignore-scripts). Regex kotwicy sprawdzony w node na nowym opisie: dopasowanie tak.
  - Pomiar w przeglądarce (opis w kreatorze na poziomie Trudny): NIE_ZMIERZONO w tej rundzie. Zmiana jest czysto tekstowa; zweryfikowano treść źródła.
BLOKADY: brak. Uwaga: plik DODATEK-claude.md wskazany w dispatchu NIE istnieje ani w origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0, ani w origin/main. Pracowano wg 00-dispatch.md i jego GOAL.
RUNDY: 1/5 (Operator, Haiku 5.5)
NASTĘPNY KROK: Evaluator (Sonnet): weryfikacja mutacji i kotwicy renderu; Final Control po PASS.
DEPLOY/PUSH: NIE WYKONANO
