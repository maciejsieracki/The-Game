# 16-obrona-r2: R-CLAUDE-D5-I18N-LISTA-ARMII-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LISTA-ARMII-20261224
GOAL: W wersji angielskiej gracz widzi angielskie nazwy jednostek wszędzie tam, gdzie gra dziś je pokazuje; wersja polska się nie zmienia. Ta runda: odpowiedź Obrony na zarzuty 1–7 Evaluatora r2 (naprawa zarzutów 1 i 2; notatki 3–7 z dowodem, bez zmiany kodu).
ZMIANY/COMMIT:
- Gałąź `claude-wip/d5-lista-armii`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-lista-armii`, baza `672b28cbe`. Commit tej rundy: pełny SHA w polu commit wyniku (raport nie może zawierać własnego SHA).
- Zmienione pliki (`git add` po nazwie, bez `-A`):
  - `src-tauri/frontend-v2/tools/i18n-dto-text-fields.spoza-inwentarza.json` (pole `_opis`: 22 wpisy, siedem pól tej rundy, w tym `ArmyListEntry.unitTypeName`);
  - `src-tauri/frontend-v2/tools/i18n-dto-text-fields.mjs` (komentarz nagłówka, linie 41–44: 22 wpisy, siedem pól);
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-LISTA-ARMII-20261224/14-operator-r2.md` (korekta trybu domyślnego `check-new-code-en`: `warn`, linie 10 i 56);
  - ten raport `16-obrona-r2.md`.
- Brak zmian kodu produkcyjnego i testów w tej rundzie. Brak zmian w `gra/`, Rust, workflow, `src/ui/newGameFlow.ts`, manifeście repin i `tools/verify-repin-ui3-copies.mjs`.
- Atrybucja commitu: zgodnie z instrukcją systemową (Haiku 5.5) użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zamiast `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu; linia `Claude-Session` identyczna.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Zarzut trafny: plik ma 22 wpisy, a opis podawał 21.
   - Liczba wpisów: `node -e` na `tools/i18n-dto-text-fields.spoza-inwentarza.json` daje `wpisy: 22` (pozycje 16–22 to siedem pól tematu: `ArmyListEntry.name`, `ArmyListEntry.metaLine`, `ArmyListEntry.unitTypeName`, `FrameUnit.typeId`, `OwnerLabel.label`, `NewGameFlowConfig.startNotice`, `NewGameFlowConfig.startBlockedReason`).
   - `tools/i18n-dto-text-fields.spoza-inwentarza.json:2` (`_opis`): „Liczba wpisów w tabeli: 22.”; w tym samym `_opis` dopisano `ArmyListEntry.unitTypeName` (F1; dodany w obronie r1 tematu, bo niesie tekst aria-label przycisku ⓘ).
   - `tools/i18n-dto-text-fields.mjs:41–44`: „Seven fields are listed in section 5 by the temat (… unitTypeName …), 22 entries in section 5 in total; the tool printed 100 on the round-2 tree.” Zarzut podawał „six more fields” i „21 entries” — oba zastąpione.
   - Dowód: `node tools/i18n-dto-text-fields.mjs` rc=0; stderr: `classes: … (sum 323, of which out of inventory: 22)`, `poza inwentarzem … : 100` (zgodne z liczbą 100 w komentarzu); `node --check` obu plików OK; `node --test tools/i18n-dto-text-fields.test.mjs`: pass 4, fail 0.

2. PRZYJMUJĘ. Zarzut trafny: raport Operatora r2 podawał tryb domyślny `error`.
   - `tools/i18n/check-new-code-en.mjs:708`: `mode: env.LANG_LINT_MODE || 'warn'`. Domyślny tryb to `warn`.
   - Poprawka: `14-operator-r2.md:10` (BLOKADY pkt 1) — „w trybie domyślnym (`warn`, `tools/i18n/check-new-code-en.mjs:708`) zwraca rc=0 na 27 trafieniach … Rc=1 daje dopiero jawne `--mode error`”; `14-operator-r2.md:56` — „`--mode error` (nie domyślny, wymagany do rc=1): rc=1”.
   - Dowód (uruchomione z katalogu głównego repo, bo skrypt leży w `tools/i18n/`, nie w `src-tauri/frontend-v2/tools/i18n/`): `node tools/i18n/check-new-code-en.mjs --base ccc7fe6bc` → rc=0; `--mode warn` → rc=0; `--mode error` → rc=1; wszystkie z „27 hit(s)”, `mode=` zgodnie z wyborem. Wynik 27 trafień bez zmian.

3. PRZYJMUJĘ jako notatkę (ustalenie faktyczne zgodne z zarzutem; bez zmiany kodu w tej rundzie).
   - `src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts:374–378`: jedyne wywołanie produkcyjne `createArmyListHud({ getArmies, onSelectArmy, onClose })`, bez `onOpenUnitCard`.
   - `src-tauri/frontend-v2/src/ui/armyListHud.ts:197` i `:227`: `if (a.unitTypeId && config.onOpenUnitCard)` — bez callbacku przycisk ⓘ nie jest renderowany. Aria-label w `:232`/`:43` wycinku (`cardBtn.setAttribute('aria-label', …(a.unitTypeName ?? a.unitTypeId))`) jest więc osiągalny tylko, gdy callback jest podany.
   - Callback podają wyłącznie sceny harnessu: `tools/dom-harness/unit-names-entry.ts:44` i `tools/dom-harness/run-level1a.mjs:705`. Pozostałe wywołania `createArmyListHud` w `src/` to `cameraFocus.test.mjs:81` i `i18n-panels-entry.ts` (harness).
   - Korekta: opis w `12-obrona-r1.md` §1 (scena harnessu „przekazuje onOpenUnitCard”) był prawdziwy, ale nie zaznaczał, że w aplikacji przycisk ⓘ nie istnieje. Poprawka aria-label (A2 dla ⓘ) działa wyłącznie w scenie harnessu. Dla A2 w grze: przycisk ⓘ nie jest pokazany, więc „użyty we wszystkich miejscach” dotyczy wyłącznie tekstu widocznego w liście i panelu pola, nie ⓘ.
   - Wpięcie karty jednostki (`onOpenUnitCard` w `cameraFocusPanels.ts`) to osobna decyzja (otwarcie karty z listy armii to zmiana zachowania gry), poza zakresem A1–A8. DO DECYZJI CZŁOWIEKA, czy wpinać w tym tematu czy w osobnym.

4. PRZYJMUJĘ jako notatkę (ustalenie faktyczne zgodne z zarzutem; dokumentacja harness-only już w `_opis` i w wpisie 22 JSON; bez zmiany kodu).
   - `grep -rn startBlockedReason src --include=*.ts` daje sześć trafień, wszystkie czytania lub typ w `src/ui/newGameFlow.ts:557, :2469, :2471, :2475, :2477, :2479`; producenta w `src/` nie ma.
   - Jedyne ustawienie: `tools/dom-harness/run-newgame-rust-path.mjs:214`.
   - `src/main.ts:585` ustawia `startNotice` (żywe pole, nie martwe), więc F4 w części dotyczącej `startNotice` jest nieaktualne; część o `startBlockedReason` pozostaje otwarta.
   - Usunięcie pola albo wpięcie producenta: `newGameFlow.ts` nie jest na allowliście tematu, zmiana wymaga re-pinu `tools/repin-ui3-manifest.json` (wpisy 1744, 2388–2424), a wpięcie to decyzja produktowa (warunek blokady startu). DO DECYZJI CZŁOWIEKA / osobny temat; Final Control decyduje, czy F4 uznać za zamknięte udokumentowaniem.

5. PRZYJMUJĘ jako notatkę (ryzyko niskie; bez zmiany kodu w tej rundzie).
   - `src-tauri/frontend-v2/src/ui/cityAttackChoice.ts:175–205`: `showCityAttackChoice` buduje okno przy każdym wywołaniu (`box.innerHTML` z `t(...)`); jedyne wywołanie: `src/controller/cityAttack.ts:173`.
   - `grep -ln registerRedraw src/controller/cityAttack.ts src/ui/cityAttackChoice.ts` → brak trafień: okno nie jest rejestrowane do odświeżenia.
   - `src/main.ts:201–209`: `refreshTranslatedViews` odświeża `startRedraws`, przełącznik startu, `mapViewToggle` i `refreshSessionView`; nie dociera do okna ataku.
   - `src/ui/cityAttackChoice.ts:39–40`: `.civ-cac-overlay` ma `pointer-events:none`, więc przełączenie języka może być wykonane przy otwartym oknie; wtedy okno pozostaje w starym języku do zamknięcia i ponownego otwarcia.
   - Test `src/controller/languageSetting.test.mjs` nie sprawdza odświeżenia otwartego okna. Poprawka (`registerRedraw` w kontrolerze) to zmiana poza allowlistą (`src/controller/cityAttack.ts`) — osobny temat.

6. DO DECYZJI CZŁOWIEKA (notatka; zarzut dotyczy decyzji działu, nie wytworu).
   - `node tools/i18n/check-new-code-en.mjs --base ccc7fe6bc`: tryb `warn` rc=0; tryb `error` rc=1; 27 trafień (`new-code-en: 27 hit(s); 370 in-scope added line(s) in 19 file(s) checked … mode=warn/error`).
   - Trafienia to polskie literały danych w nowych testach i fixturach tematu (`tools/dom-harness/unit-names.test.mjs`, `unit-type-names.test.mjs`, `unit-names-entry.ts`, `tools/verify-repin-ui3-copies.test.mjs:103, :180`) oraz 2 trafienia w `src/ui/hexInfoPanel.test.mjs` z wcześniejszego commitu (sprzed tematu).
   - Wyjątek dla literałów danych w testach albo pozostawienie `warn` w CI: decyzja działu. Obrona nie zmienia trybu ani nie dodaje wyjątku.

7. PRZYJMUJĘ jako notatkę (zgodne z dispatchem; każde nowe wyłączenie osłabia bramkę port−web — ocenia Final Control).
   - `tools/repin-ui3-manifest.json`, `overlayDomPorts.files`: `src/ui/armyListHud.ts` `onlyPortCount: 24`, `onlyPort.length: 24`; `src/ui/cityAttackChoice.ts` `onlyPortCount: 6`, `onlyPort.length: 6`.
   - `tools/verify-repin-ui3-copies.test.mjs:103`: `wyłączeń=\d+` (bez przypiętej liczby).
   - M5 (`tools/verify-repin-ui3-copies.test.mjs` ok. :170–180) czyta `n` z `committed.overlayDomPorts.files[…armyListHud.ts].onlyPort.length`, nie z przypiętej stałej.
   - Dowód: `node tools/verify-repin-ui3-copies.mjs` → `overlayDomPorts plików=14 web_sprawdzone=14 wyłączeń=295`, `niezgodnych=0`; `node --test tools/verify-repin-ui3-copies.test.mjs`: pass 25, fail 0.
   - Uzasadnienia nowych wyłączeń (klasy `pole_nazwy_typu`, `nazwa_typu_jednostki`, `importy_i18n_nazwy`) są w manifeście; ocena, czy są wystarczające, należy do Final Control.

## Testy i bramki (ta runda; po zmianach)

- `npm run check` (w `src-tauri/frontend-v2`): rc=0 (`verify-repin-r4-exclusions` 33 pliki niezgodnych=0; `verify-port-completeness` bez_wpisu=0; `verify-repin-ui3-copies` niezgodnych=0, wyłączeń=295).
- `node tools/i18n-dto-text-fields.mjs`: rc=0; 22 wpisy poza inwentarzem; `poza inwentarzem`=100.
- `node --test tools/i18n-dto-text-fields.test.mjs`: pass 4, fail 0.
- `node --test tools/verify-repin-ui3-copies.test.mjs`: pass 25, fail 0.
- `node tools/i18n/check-new-code-en.mjs --base ccc7fe6bc`: rc=0 (warn), `--mode error`: rc=1, 27 trafień (bez zmian).
- `git diff --check`: rc=0.
- Pełny zestaw A8 (`node --test`, `test:i18n`, `typecheck`, `typecheck:harness`, `harness:i18n`, `harness:newgame`, `harness:mapa-duza`, repin-ui2c/ui3c/ui3d) nie był ponownie uruchamiany w tej rundzie: zmiany dotyczą wyłącznie komentarza i danych w `tools/` oraz dokumentu w `runs/`, a wyniki rundy 1 i 2 Operatora pozostają przypisane do tego samego kodu produkcyjnego (commit `954fbcb24`, bez zmian kodu w rundzie 2).
- A9 (przebieg CI po pushu): NIE WYKONANO, zgodnie z dispatchem.
- Cargo: nie użyto (brak zmian w Rust), nie powstał katalog `CARGO_TARGET_DIR` do usunięcia.

## BLOKADY

Brak blokad technicznych Obrony. Decyzje poza zakresem Obrony (nie blokują tej rundy, ale wymagają właściciela lub działu):
1. Wpięcie karty jednostki (`onOpenUnitCard`) w grze — przycisk ⓘ nie jest pokazany w aplikacji (zarzut 3). DO DECYZJI CZŁOWIEKA.
2. Usunięcie lub wpięcie `NewGameFlowConfig.startBlockedReason` (zarzut 4). DO DECYZJI CZŁOWIEKA / osobny temat (re-pin `newGameFlow.ts`).
3. Odświeżanie okna ataku na miasto po zmianie języka (zarzut 5). Osobny temat (`src/controller/cityAttack.ts` poza allowlistą).
4. Tryb `check-new-code-en` dla literałów danych w testach (zarzut 6). DO DECYZJI CZŁOWIEKA (dział).
5. Ocena nowych wyłączeń port−web (zarzut 7). Final Control.
6. A9 (CI po pushu) i tabela PL→EN do przeglądu działu — bez zmian względem rundy 2 Operatora.

RUNDY: 2/5. Zarzuty Evaluatora r2: 7. PRZYJMUJĘ z naprawą: 2 (zarzuty 1, 2). PRZYJMUJĘ jako notatka: 4 (zarzuty 3, 4, 5, 7; przy 3 i 4 część decyzji zostaje DO DECYZJI CZŁOWIEKA). DO DECYZJI CZŁOWIEKA w całości: 1 (zarzut 6). ODRZUCAM: 0.
NASTĘPNY KROK: Evaluator r3 (ten sam ID) weryfikuje poprawki 1–2 na commicie tej rundy oraz notatki 3–7; potem Final Control. Integracja dopiero po Final Control.
DEPLOY/PUSH: NIE WYKONANO
