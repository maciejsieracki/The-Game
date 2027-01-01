STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K05B-20270101
GOAL: Poz. 171: naprawić czerwone harnessy k05b-dto i k05b-units (pozostałość D5-144) wg pinu referencyjnego 07d2fbd72 (K2), bez osłabiania asercji; zatwierdzone odstępstwa zostają; mutanty czerwienieją; bramka języka 0 trafień.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k05b, gałąź claude-wip/d5-k05b, commit: SHA końcowego commita (patrz pole commit w wyniku StructuredOutput). Baza: f93ccb4774.
  Zmienione pliki (allowlista: locales/pl+en/ui-city2.ftl z dopisku r2; src-tauri/frontend-v2/src/ui/cityPanel/k05b-*.ts; src-tauri/frontend-v2/tools/**; katalog runu):
  - locales/pl/ui-city2.ftl:172 `k05b-podzial-podzial-handlu` = „Podział podatku” (B-2→B2: 1:1 z pinem 07d2 gra/src/ui/cityPanel.ts:4953 `<span>Podział podatku</span>`).
  - locales/en/ui-city2.ftl:170 = „Tax split”.
  - src/ui/cityPanel/k05b-podzial.ts:111 (B1): `makeSlider('procentNauka', …, 'slider-nauka')` bez MAX_PROCENT_NAUKA, 1:1 z pinem 07d2 gra/src/ui/cityPanel.ts:4890; usunięty import stałej.
  - src/ui/cityPanel/k05b-host.ts: usunięta martwa stała MAX_PROCENT_NAUKA (po B1 nie ma konsumenta w kopiach K05B; pin 07d2 game/cities.ts:557 zostaje w pinie).
  - src/ui/cityPanel/k05b-chipy.ts (B3): `findBuildingDef(data, id)?.nazwa ?? humanizeId(id)` (pin 07d2 cityPanel.ts:7073); lokalna kopia humanizeId z pinu gra/src/game/text-names.ts:62-67 (port nie ma modułu text-names), poza blokami markera.
  - Markery `// pin 07d2fbd72 gra/src/ui/cityPanel.ts:A-B` we wszystkich 23 blokach k05b-*.ts (k05b-chipy, -jednostki, -karty, -podzial, -widgety): nowe zakresy wyznaczone przez dopasowanie treści bloku w pinie 07d2 (dokładne dopasowanie 22/23; B-2 → 7610-7676).
  - tools/dom-harness/verify-k05b-copies.mjs: MARK na 07d2fbd72; BATCHES/SUPPORT na zakresy 07d2; CONST HANDEL_PCT_STEP → cities.ts:554 (MAX_PROCENT_NAUKA usunięte z CONST razem z martwą stałą); NEG na nowy zakres appendPodzialHandlu (4836-4916); NOWY wyjątek B-2 (patrz niżej) + NEG „nowa różnica w appendTechDetailBlock → FAIL”.
  - tools/dom-harness/k05b-b2-expected-diff.json (NOWY): zapisana DOKŁADNA różnica LCS pin 07d2 7610-7675 (66 linii) vs port k05b-karty.ts appendTechDetailBlock (67 linii): pinOnly 12 linii, portOnly 13 linii, z odnośnikiem do przekazanego D3 (filterDeadEffectText, gra/src/ui/entityCards/techDeadEffects.ts:54). Kopia bloku B-2 NIE zmieniona treściowo (BL-1). Rejestr w osobnym pliku, nie w i18n-web-divergence.json (ten zostaje bez zmian).
  - tools/dom-harness/k05b-diff-lib.mjs (NOWY): deterministyczny LCS diff używany tylko przez wyjątek B-2.
  - tools/dom-harness/mutate-k05b-units.mjs: usunięty mutant host-max-nauki (dotyczył martwej stałej); pin w komunikacie → 07d2.
  - tools/verify-repin-ui2-copies.mjs + tools/repin-ui2g-kblocks-manifest.json (BL-2, konsumenci pinu 9b): pola per-plik `rev`/`revFull` (K05B na 07d2fbd72; pozostałe K-bloki zostają na 9b019a7d8) i per-bramka `revFull` dla contentGates k05b (archiwum git 07d2). Liczby markerów w manifeście bez zmian (5 plików, 23 markery).
  Nie zmieniano: gra/, src-tauri/src (Rust), src/controller, .github/**, tools/i18n-web-divergence.json, dyspozycje poza katalogiem runu. Nieśledzony 11-evaluator-r1.md (cudzy plik) NIE został dodany do commita.

TESTY:
  PRZED (baza f93ccb4774, pin 07d2fbd72, katalog pinu k05b-pin-07d2):
    - run-k05b-units.mjs --pin-dir 07d2: EXIT 1, comparisons 384, differences 131 (B3 120, B1 7, B2 4), trivial 0, registry folds 40; czas real 4.6 s, user 4.0 s.
    - verify-k05b-copies.mjs --pin-dir 07d2: VERIFY K05B: FAIL (26) (markery na zakresach 9b; CONST 552/555 do pinu 07d2 nieaktualne).
    - run-k05b-dto.mjs: EXIT 0, DTO K05A sprawdzeń 16, błędów 0.
    - node --test (dom-harness-ci-exceptions, check-dom-harness-ci, i18n-overlay, i18n-resztki-46, i18n-visible-text): zielone.
  PO (ten commit):
    - run-k05b-units.mjs --pin-dir 07d2: EXIT 0, comparisons 384, differences 0, trivial 0, registry folds 40; czas real 2.8 s, user 3.5 s (te same warunki: współbieżne tematy na 4 rdzeniach, czas user podany obok real).
    - verify-k05b-copies.mjs --pin-dir 07d2: VERIFY K05B: OK (TEXT 23/23 wg zakresów 07d2 + wyjątek B-2 zapisany, COVER, ORPHAN, LICZBA 23+0, DANINA-Z6, CONST HANDEL, NEG 4 + NEG B-2 → FAIL/OK zgodnie z oczekiwaniem).
    - mutate-k05b-units.mjs --pin-dir 07d2 (baza zielona, warunek EXIT 2 spełniony): mutantów 91, zabitych 91, przeżytych 0, błędów 0, EXIT 0 (przed: 92 mutanty, 1 przeżyty host-max-nauki - martwa stała; usunięty).
    - run-k05b-dto.mjs: EXIT 0, DTO K05A sprawdzeń 16, błędów 0.
    - node --test (kolejno, 0 fail): dom-harness-ci-exceptions + check-dom-harness-ci + i18n-overlay + i18n-resztki-46 + i18n-visible-text: pass 65; i18nValues + i18n-plural-odmiana + i18n-overlay + i18n-era-forma + i18n-resztki-46 + dom-harness-run-helpers + i18n-parity + i18n-keys: pass 68; i18n-visible-text + i18n-nazwy-z-kodu + i18n-data-coverage: pass 9.
    - check-dom-harness-ci.mjs: ok (harness files reached from CI: 65).
    - verify-repin-ui2-copies.mjs (z git archive rewizji 9b i 07d2, bez --no-git): EXIT 0, kblocks zakresów_sprawdzonych=323, treść_bramek=21 (w tym k05b na 07d2).
    - verify-repin-ui3-copies.mjs: niezgodnych=0.
    - npx tsc --noEmit -p src-tauri/frontend-v2: bez błędów.
    - git diff --check: czysto.
    - tools/i18n/check-new-code-en.mjs --mode error --base d868fea602 (na 3a7b454): EXIT 1, 5 trafień (errors), 7 ostrzeżeń. KOREKTA raportu operatora (poprzednio błędnie: „0 trafień, EXIT 0”). Po poprawkach obrony r3 (commit 475b7c5e16): 0 trafień, 7 ostrzeżeń (nie blokują), EXIT 0. Szczegóły: 20-obrona-r3.md.
  Cargo: NIE uruchamiano (brak zmian w Rust); katalog CARGO_TARGET_DIR nie powstał, nic do usunięcia.

BLOKADY:
  - Brak blokad wykonania. Decyzja BL-1 (dopisek r3) zastosowana: B-2 zostaje jako zapisany wyjątek z dokładną różnicą (k05b-b2-expected-diff.json); każda inna lub dodatkowa różnica czerwieni (NEG B-2 i mutanty).
  - Do rozstrzygnięcia przez Evaluatora (nie blokada): wybór formy rejestru B-2 (osobny JSON zamiast tools/i18n-web-divergence.json) — odstępstwo od sugestii „rejestr”, jest to decyzja operatora dla zgodności z BL-1; oraz usunięcie martwej stałej MAX_PROCENT_NAUKA w k05b-host.ts (zmiana w src/ui/cityPanel, mieści się w allowliście src/ui/**).
  - Poza tym tematem (nie ruszane): B-2 ma dalszą pracę w D3 (filterDeadEffectText, dane tech-cards) — przekazane D3.

RUNDY: 3/10 (runda 3 zużyta; werdykt do Evaluatora).
NASTĘPNY KROK: Evaluator r3 (weryfikacja pomiarów PRZED/PO, zakresów markerów, wyjątku B-2 i rozszerzenia verify-repin-ui2-copies), następnie Obrona/Final Control; integracja i deploy poza tym krokiem.
DEPLOY/PUSH: NIE WYKONANO
