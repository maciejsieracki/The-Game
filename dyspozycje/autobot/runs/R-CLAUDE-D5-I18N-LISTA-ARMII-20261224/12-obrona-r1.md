# 12-obrona-r1: R-CLAUDE-D5-I18N-LISTA-ARMII-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LISTA-ARMII-20261224
GOAL: W wersji angielskiej gracz widzi angielskie nazwy jednostek wszędzie tam, gdzie gra dziś je pokazuje; wersja polska się nie zmienia. Ta runda: naprawa zarzutów 1–4 Evaluatora r1 (odpowiedź Obrony).
ZMIANY/COMMIT:
- Commit kodu: `954fbcb24559748d8ef00ff211965a225e3eecf8` (gałąź `claude-wip/d5-lista-armii`, worktree `wt-lista-armii`). Commit tego raportu: pełny SHA w polu commit wyniku.
- Allowlista (8 plików kodu i testów + raport): `src-tauri/frontend-v2/src/ui/armyListHud.ts`, `src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts`, `src-tauri/frontend-v2/tools/dom-harness/unit-names-entry.ts`, `src-tauri/frontend-v2/tools/dom-harness/unit-names.test.mjs`, `src-tauri/frontend-v2/tools/dom-harness/unit-type-names.test.mjs`, `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs`, `src-tauri/frontend-v2/tools/repin-ui3-manifest.json`, `src-tauri/frontend-v2/tools/i18n-dto-text-fields.spoza-inwentarza.json`.
- Poza zakresem: `gra/` (0 zmian), Rust, workflow, skrypt bramki `tools/verify-repin-ui3-copies.mjs` (`git diff ccc7fe6bc --` na tym pliku: 0 linii).

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Zarzut trafny: aria-label przycisku ⓘ wstawiał surowy `a.unitTypeId`.
   - `src/ui/armyListHud.ts:232`: `cardBtn.setAttribute('aria-label', /*q'*/`${t('alhd-otworz-karte-jednostki')} ` + (a.unitTypeName ?? a.unitTypeId));`
   - `src/ui/armyListHud.ts:42`: nowe pole `unitTypeName?: string;` w `ArmyListEntry`.
   - `src/controller/cameraFocusPanels.ts:141`: `unitTypeName: typeName(lead.typeId),` (`typeName` = `unitTypeDisplay(tryT, …)`).
   - `src/ui/armyListHud.ts:236`: `config.onOpenUnitCard?.(a.id, a.unitTypeId!);` zostaje bez zmian (argument karty to typeId).
   - Test: `tools/dom-harness/unit-names.test.mjs`, test EN asertuje etykiety `Open unit card Archer`, `Open unit card Chinese horseman`, `Open unit card Tajemnicza jednostka`; test PL asertuje `Otwórz kartę jednostki Łucznik` i `Otwórz kartę jednostki Jeździec chiński`. Scena `unit-names-entry.ts` przekazuje `onOpenUnitCard` (bez tego przyciski nie są renderowane) i zbiera `aria-label`.
   - Mutacja czerwieniąca: w kopii `armyListHud.ts` `(a.unitTypeName ?? a.unitTypeId)` zamienione na `a.unitTypeId`. Wynik: test EN czerwony (`ⓘ labels: Open unit card Łucznik | … | Open unit card Jeździec chiński | Open unit card Tajemnicza jednostka`). Plik przywrócony z kopii, `sha256` wrócił do `d6739226…`, 4/4 testów zielone.
   - Korekta raportu Operatora (§2 i §6): `armyListHud.ts` jednak wymagał zmiany i jego wpis w `overlayDomPorts` został re-pinowany (patrz odp. 4). Obrona nie zmienia `10-operator-r1.md`; korekta należy do Operatora w rundzie 2.

2. PRZYJMUJĘ. Zarzut trafny (nit): ścieżka `src/ui/unitTypeNames.test.mjs` nie istnieje.
   - `tools/i18n-dto-text-fields.spoza-inwentarza.json`: `grep -c "src/ui/unitTypeNames"` = 0; `grep -c "tools/dom-harness/unit-type-names.test.mjs"` = 2 (pozycje `ArmyListEntry.name` i `FrameUnit.typeId`). JSON poprawny; `node tools/i18n-dto-text-fields.mjs` exit 0.
   - Dodany wpis `ArmyListEntry.unitTypeName` (klasa d, wzorzec `  unitTypeName?: string;`, dowód `tools/dom-harness/unit-names.test.mjs`), bo pole niesie tekst widoczny w aria-label.

3. PRZYJMUJĘ. Zarzut trafny (nit): test z linii 27 sprawdzał tylko zmyślony tekst, a test z przypięciem 75 nie był potrzebny.
   - `tools/dom-harness/unit-type-names.test.mjs:22` `missingEnKeys(ids)` działa na dowolnej liście; `:25` `assert.ok(typeIds.length > 0, …)`; `:26` `missingEnKeys(typeIds)` na realnej liście z `units.json` (musi być `[]`).
   - Drugi test A5 sprawdza mechanizm na realnej liście: `missingEnKeys([...typeIds, 'Nowa jednostka testowa'])` musi dać dokładnie `[added]` (`:32`); dodatkowo fallback K4 (`unitTypeDisplay` zwraca tekst silnika).
   - Przypięcie `typeIds.length === 75` usunięte.

4. PRZYJMUJĘ (pin) z dowodem, że to adaptacja portu, a nie poluzowanie bramki.
   - Pin usunięty: `tools/verify-repin-ui3-copies.test.mjs:103` to `wyłączeń=\d+` (dawniej `=291`); `niezgodnych=0` pozostaje w asercji pod spodem. Test M5 nie ma już wpisanej liczby 20/21: oczekiwane wartości są czytane z manifestu.
   - Skrypt bramki nie zmieniony (0 linii diffu względem `ccc7fe6bc`).
   - Dowód mechaniczny (weryfikator z `pinnedBytes` i `portMinusWeb`):
     a. Baza (HEAD d4576b9fb) jest zielona: po podmianie pliku na wersję z HEAD `niezgodnych=0`. Wpis `armyListHud.ts` z manifestu (`c965…/14503`) zgadza się z bajtami po odwróceniu nakładki i18n; diff port−web daje dokładnie 20 wpisów `onlyPort`. Manifest zapisuje różnice, nie je omija.
     b. Po zmianie `armyListHud.ts` diff port−web = 24 (dopisane: JSDoc pola, deklaracja `unitTypeName`, nowy aria-label `+`, stary aria-label `−`). Re-pin: sha256 `78302cee…`, bytes 14655, `onlyPortCount` 20→24, klasy `pole_nazwy_typu` 2 + `nazwa_typu_jednostki` 2 (suma 24 = onlyPortCount). Uzasadnienia ≥40 znaków.
     c. `cityAttackChoice.ts` (plik portu niezmieniony w tej rundzie): w poprzedniej wersji klasa `importy_dto_uslugi` została poszerzona o dwa importy `tryT` i `unitTypeDisplay`, które nie zastępują modułu `game/*` z weba. Rozdzielono je: `importy_dto_uslugi` 2 (oryginalna definicja i oryginalne uzasadnienie przywrócone), `importy_i18n_nazwy` 2 (osobne uzasadnienie). Suma nadal 6.
     d. Liczba wyłączeń w bramce: 287 (`ccc7fe6bc`) → 291 (`8e7ca477b`) → 295 (ta runda). Weryfikator: `overlayDomPorts plików=14 web_sprawdzone=14 wyłączeń=295`, `niezgodnych=0`, exit 0.
   - Wniosek: nowe linie to realna różnica port−web (nakładka EN po stronie portu; web pokazuje typeId), każda wpisana w manifest z klasą i uzasadnieniem. Merytoryczna treść uzasadnień zostaje do oceny Final Control.

## Testy (wyniki dokładne)

- `node --test` na plikach z zarzutów (`unit-type-names`, `unit-names`, `verify-repin-ui3-copies`, `i18n-dto-text-fields`): 40/40 zielone.
- `node --test` na plikach z commitu implementacyjnego i powyższych (`src/controller/languageSetting.test.mjs`, `src/main.cameraFocus.test.mjs`, `src/ui/hexInfoPanel.test.mjs`, `src/ui/hexTileYield.test.mjs`, `src/ui/rivalsPanel.test.mjs`, `src/ui/viewErrors.test.mjs` oraz 3 testy z tools): 91/91 zielone.
- `npm run check`: exit 0 (`verify-repin-ui3-copies` niezgodnych=0, wyłączeń=295; `verify-repin-r4-exclusions` 33 pliki niezgodnych=0; `verify-port-completeness` bez_wpisu=0).
- `npm run test:i18n`: exit 0. `npm run typecheck`: exit 0. `npm run typecheck:harness`: exit 0. `git diff --check`: exit 0.
- `npm run harness:i18n`: exit 0 (real 3,7 s, user 3,2 s). `npm run harness:newgame`: exit 0 (real 92,8 s, user 24,0 s, sys 12,0 s). `npm run harness:mapa-duza`: exit 0 (real 6,8 s, user 2,7 s).
- `npm run harness:repin-ui2c`: różnic=0, exit 0 (real 38 s, user 4,6 s). `harness:repin-ui3c`: różnic=0, PIX_różnych=0, asercji 14/14, exit 0 (real 47 s, user 7,8 s). `harness:repin-ui3d`: różnic=0, PIX_różnych=0, asercji_pokrycia 40/40, exit 0 (real 81 s, user 8,5 s). Web do tych harnessów: `git archive 9b019a7d8 gra` rozpakowany do katalogu roboczego poza repo, po biegach usunięty.
- Mutacja A2 (aria-label na typeId): czerwona, przywrócenie z kopii, 4/4 zielone (opis w odp. 1).
- `tools/i18n/check-new-code-en.mjs --base ccc7fe6bc`: exit 0, tryb `warn`, 27 trafień. Trafienia to polskie literały w testach (`typeId` i oczekiwane polskie napisy, potrzebne testom A3/K4 i do sprawdzenia PL), w 25 plikach tematu i 2 w `src/ui/hexInfoPanel.test.mjs` z wcześniejszego commitu. Komentarze w nowym kodzie są po angielsku.
- A9 (przebieg CI po pushu): NIE WYKONANO, zgodnie z dispatchem.
- Cargo: nie użyto (brak zmian w Rust), nie powstał katalog `CARGO_TARGET_DIR` do usunięcia.

## BLOKADY

Brak blokad Obrony. Uwagi dla kolejnych etapów:
1. Operator r2 musi skorygować §2 i §6 raportu `10-operator-r1.md` (armyListHud zmieniony, re-pin wpisu overlayDomPorts).
2. Atrybucja commitów: zgodnie z instrukcją systemową użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zamiast `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu; linia `Claude-Session` identyczna.

RUNDY: 1/5. Zarzuty Evaluatora r1: 4. PRZYJMUJĘ: 4 (z dowodami). ODRZUCAM: 0. DO DECYZJI CZŁOWIEKA: 0.
NASTĘPNY KROK: Evaluator r2 weryfikuje poprawki zarzutów 1–4 (ten sam ID), następnie Final Control r1. Integracja dopiero po Final Control.
DEPLOY/PUSH: NIE WYKONANO
