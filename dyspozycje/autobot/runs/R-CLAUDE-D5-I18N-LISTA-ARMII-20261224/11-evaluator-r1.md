> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 11-evaluator-r1 — R-CLAUDE-D5-I18N-LISTA-ARMII-20261224 (runda 1/5)

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LISTA-ARMII-20261224
GOAL: W wersji angielskiej gracz widzi angielskie nazwy jednostek wszędzie tam, gdzie gra dziś je pokazuje; wersja polska się nie zmienia.
ZMIANY/COMMIT: oceniany commit d4576b9fbd1dbfa9c92089f198bb7de66048217c (kod: 8e7ca477b; raporty: b2aade075 dispatch, d4576b9fb operator r1). Baza ccc7fe6bcd212633027ace5abf2e7081d62fdab3. Diff: 21 plików kodu i testów oraz 2 pliki runs/. Allowlista zgodna: locales/en/data.ftl; src/ui/{engineTextKeys,hexInfoPanel,cityAttackChoice,armyListHud}.ts (armyListHud bez zmian); src/controller/{cameraFocusPanels,hexInfoPresenter}.ts; src/main.ts (jedna linia tryT); testy obok; tools/** (narzędzie, manifest, testy dom-harness). Brak zmian w Rust, workflow i gra/. Każda ścieżka mieści się w dispatchu.
TESTY (świeży worktree na d4576b9fb, npm ci w src-tauri/frontend-v2, worktree usunięty):
- typecheck rc=0; typecheck:harness rc=0; check rc=0 (verify-repin-ui3: niezgodnych=0; verify-port-completeness: bez_wpisu=0).
- test:i18n rc=0; harness:i18n rc=0 (klucze w src 4496, brak w en 0, brak w pl bez data-* 0, WYNIK PASS); harness:newgame rc=0; harness:mapa-duza rc=0.
- node --test po wszystkich *.test.mjs w src i tools (sposób jak CI, frontend-v2.yml:78-91): 627 testów, 626 pass, 0 fail, 1 skipped (wcześniej istniejący, SKIP na żądanie).
- harness:repin-ui2c: 752 wektory, różnic=0; harness:repin-ui3c: 696 przypadków, PIX_różnych=0, różnic=0; harness:repin-ui3d: 282 kroki, PIX_różnych=0, różnic=0. Web: git archive 9b019a7d8 gra/src gra/data.
- git diff --check ccc7fe6bc..d4576b9fb: rc=0 (czysto).
- tools/i18n/check-new-code-en.mjs --base ccc7fe6bc: tryb domyślny to warn (LANG_LINT_MODE ?? 'warn'), rc=0, 24 ostrzeżeń (literały PL w testach i fixturach). --mode error: rc=1, 24 trafień (operator podał 25, rozbieżność nit). CI (code-language.yml:65) używa --mode warn, więc bramka CI jest zielona. Literały PL w testach są potrzebne do asercji PL znak w znak (A3).
- tools/i18n-dto-text-fields.mjs: poza inwentarzem 100 (zgodnie z raportem operatora).
- Nie uruchamiano: Cargo (brak zmian w Rust), natywnej aplikacji Tauri (zgodnie z dispatchem).

Pomiar kryteriów:
- A1 SPEŁNIONE: unitTypeKey/unitTypeDisplay w src/ui/engineTextKeys.ts; 75 kluczy data-unit-* zgodnych z dataSlug (test A5 i A1 zielone).
- A2 NIE SPEŁNIONE: sortowanie OK (cameraFocusPanels.ts:153 sortuje po przetłumaczonej nazwie), ×N i metaLine OK, hex-units i hex-field-power OK, cityAttackChoice OK. Brakuje aria-label w armyListHud.ts:230 (wada 1).
- A3 SPEŁNIONE: PL znak w znak; unitTypeId, ikony i onOpenUnitCard zostają typeId (testy A3 zielone).
- A4 SPEŁNIONE wg testów: brytyjska pisownia, brak duplikatów nazw, zgodność z data-civ-unit-* i uic-*. Tabela PL→EN z raportu zgadza się z data.ftl (sprawdzone wyrywkowo).
- A5 SPEŁNIONE: test unit-type-names.test.mjs:21 czerwieni brakujący klucz (nity 3).
- A6 CZĘŚCIOWO: EN/PL/nieznany typ, przełączanie języka i mutacje dla listy, panelu pola i okna ataku są pokryte. Asercje nie obejmują aria-label przycisku karty.
- A7 SPEŁNIONE: F3 (OwnerLabel klasa d, rivalsPanel.ts:150 localizeOwnerLabel), F4 (startNotice ustawiane w main.ts:585; startBlockedReason nigdzie nie ustawiane, newGameFlow.ts:557 i odczyty 2469-2479), F5 (nazwa testu zmieniona w rivalsPanel.test.mjs) — zgodnie z raportem operatora.
- A8 SPEŁNIONE: powyższe bramki zielone, repin bez różnic.
- A9: nie oceniane (CI po pushu, poza zakresem agenta).

Zasięg osiągalności (własny BFS importów od src/main.ts): osiągalne są armyListHud, cameraFocusPanels, hexInfoPanel, cityAttackChoice, hexInfoPresenter, rivalsPanel, newGameFlow. Nieosiągalne są siegeMapPanel, postBattleSummary, armyStackLabel, unitReplacePicker, cityPanel/k06b-jednostki i cityPanel/k05a-fundament (k05a używa typeId tylko do kosztu rekrutacji). Lista operatora (§2, poza zakresem) jest zgodna z tym pomiarem. Jedyne osiągalne miejsce pokazujące typeId poza zmienionymi to armyListHud.ts:230.

Różnice między raportem operatora a stanem kodu:
- §2 tabela i §6/§1 twierdzą, że armyListHud nie wymagał zmiany kodu. To nieprawda, bo aria-label w linii 230 używa a.unitTypeId (wada 1).
- §5 podaje 25 trafień check-new-code-en w trybie error. Zmierzone: 24 (nit).
- Dowód w tools/i18n-dto-text-fields.spoza-inwentarza.json cytuje src/ui/unitTypeNames.test.mjs, którego nie ma (wada 2).
- Manifest repin-ui3 zmieniony (sha256, onlyPortCount 2→6, nowa klasa nazwa_typu_jednostki) oraz asercja wyłączeń=287→291 (wada 4). Zgodne z allowlistą, ale do potwierdzenia przez Obronę.

Ustalenia (numerowane, plik:linia, poprawka):
1. src-tauri/frontend-v2/src/ui/armyListHud.ts:230 — aria-label przycisku karty to `t('alhd-otworz-karte-jednostki') + ' ' + a.unitTypeId` (surowy typeId PL także w EN). Poprawka: w src/controller/cameraFocusPanels.ts armyEntries (linia 140, obok unitTypeId: lead.typeId) dodać pole nazwy pokazywanej (np. unitTypeName = typeName(lead.typeId)), dopisać je do ArmyListEntry w armyListHud.ts i użyć w linii 230. a.unitTypeId zostaje jako argument onOpenUnitCard (linia 234) i jako klucz. Dodać asercję aria-label w tools/dom-harness/unit-names.test.mjs (EN nazwa angielska, PL typeId) z mutacją czerwieniącą. Operator poprawia raport (§2, §6).
2. src-tauri/frontend-v2/tools/i18n-dto-text-fields.spoza-inwentarza.json:146 i :164 — dowód cytuje nieistniejący src/ui/unitTypeNames.test.mjs. Poprawka: ścieżka tools/dom-harness/unit-type-names.test.mjs. (nit)
3. src-tauri/frontend-v2/tools/dom-harness/unit-type-names.test.mjs:27 — test 'A5: a unit type added ... reported as missing' sprawdza tylko fallback dla zmyślonego tekstu i nie czyta units.json. Kryterium spełnia test z linii 21, który przypina typeIds.length === 75 (linia 22). Poprawka: przepisać test z linii 27 na pętlę po units.json albo usunąć; rozważyć usunięcie przypięcia 75. (nit)
4. src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs:102 — asercja wyłączeń=291 przypina liczbę, a dispatch zakazuje takich przypięć. Zmiana tools/repin-ui3-manifest.json:4857-4897 jest zgodna z mechanizmem (klasy z uzasadnieniem, suma = onlyPortCount = 6, check zielony). Obrona/Final Control ma potwierdzić, że to adaptacja portu, a nie poluzowanie bramki. Poprawka: usunąć przypięcie liczby w linii 102. (nit)

BLOKADY: brak blokad wykonawczych. Wada 1 blokuje PASS (A2).
RUNDY: 1/5
NASTĘPNY KROK: Operator r2 na tej samej gałęzi i z tym samym ID: naprawić wadę 1 wraz z asercją aria-label i mutacją, opcjonalnie nity 2–4, poprawić raport (§2, §6, liczba 25 vs 24). Następnie Evaluator r2 na nowym commicie. Plik raportu nie został zapisany w worktree (zasada roli); treść jest tutaj.
DEPLOY/PUSH: NIE WYKONANO
