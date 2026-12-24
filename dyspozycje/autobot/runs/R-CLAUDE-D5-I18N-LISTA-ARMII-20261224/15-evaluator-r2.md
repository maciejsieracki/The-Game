> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 15-evaluator-r2 — R-CLAUDE-D5-I18N-LISTA-ARMII-20261224 (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LISTA-ARMII-20261224
GOAL: W wersji angielskiej gracz widzi angielskie nazwy jednostek wszędzie tam, gdzie gra dziś je pokazuje; wersja polska się nie zmienia.
ZMIANY/COMMIT: oceniany commit 672b28cbeff354a2e94d407be49ceb4acbc2fb39 (gałąź claude-wip/d5-lista-armii, baza ccc7fe6bcd212633027ace5abf2e7081d62fdab3). Evaluator nie zmienił kodu i nie commitował. Pomiary w świeżym worktree (detached, npm ci), worktree usunięty po ocenie.
TESTY: patrz §3. Wszystkie bramki A8 zielone; node --test 627 testów: 626 pass, 0 fail, 1 skipped (istniejący). Mutacja M1 (unitTypeDisplay zwraca typeId): 2 testy czerwone (EN scena, K4), plik przywrócony, worktree czysty.
BLOKADY: brak blokad wykonawczych. Ustalenia 1 i 2 to błędy w dokumentacji tematu do poprawy przez Obronę; 3–7 to notatki.
RUNDY: 2/5
NASTĘPNY KROK: Obrona r2 poprawia ustalenia 1–2 (ten sam ID, bez zmian kodu); Final Control r2 ocenia notatki 3–7. Integracja dopiero po Final Control.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zakres diffu względem bazy (allowlista)

Diff 672b28cbe vs ccc7fe6bc: 26 plików, 935 insercji, 54 usunięć. Wszystkie w allowlist dispatchu:
- locales/en/data.ftl (75 kluczy data-unit-*; units.json „Jednostka” = 75)
- src/ui/engineTextKeys.ts, armyListHud.ts, hexInfoPanel.ts, cityAttackChoice.ts
- src/controller/cameraFocusPanels.ts, hexInfoPresenter.ts (przekazanie tryT); src/main.ts (przekazanie tryT)
- testy obok: languageSetting.test.mjs, main.cameraFocus.test.mjs, hexInfoPanel.test.mjs, hexTileYield.test.mjs, rivalsPanel.test.mjs, viewErrors.test.mjs
- tools/**: dom-harness/unit-names.test.mjs, unit-names-entry.ts, unit-type-names.test.mjs, run-tile-yield.mjs; i18n-dto-text-fields.mjs (komentarz nagłówka); i18n-dto-text-fields.spoza-inwentarza.json; repin-ui3-manifest.json; verify-repin-ui3-copies.test.mjs
- runs/<ID>/ (raporty)
Poza allowlistą: brak. Brak zmian w gra/, Rust, workflow, newGameFlow.ts, siegeMapPanel.ts, postBattleSummary.ts.

## 2. Kryteria końca (pomiar Evaluatora)

- A1: spełnione. 75 kluczy = 75 typeId; helper unitTypeDisplay (engineTextKeys.ts:55) wzorem civNameDisplay; nieznany typ pokazuje typeId (test K4).
- A2: spełnione dla miejsc osiągalnych z main.ts. Statyczny graf importów z src/main.ts (91 modułów): cameraFocusPanels.ts (nazwa, ×N, metaLine, sortowanie localeCompare po nazwie wyświetlanej, :154), hexInfoPanel.ts (hex-units, hex-field-power), cityAttackChoice.ts:205. Nieosiągalne (tylko lista, zgodnie z dispatchem): siegeMapPanel.ts:272, postBattleSummary.ts:189/252, armyStackLabel.ts, unitReplacePicker.ts, cityPanel k06b/k08b/k08c. Aria-label ⓘ: patrz ustalenie 3.
- A3: spełnione. Testy PL znak w znak przechodzą; armyTypeIds (typeId do silnika i ikon) identyczne w en, pl i powrocie.
- A4: spełnione w testach (nazwy unikalne, pisownia brytyjska, zgodność z data-civ-unit-* i uic-* dla 11 slugów i 4 kart). Tłumaczenia historyczne nie są oceniane przez Evaluatora (tabela PL→EN w raporcie Operatora r1, §7, do przeglądu działu).
- A5: spełnione. Test czyta units.json i wymaga klucza EN dla każdego typeId.
- A6: spełnione. Scena EN → PL → EN dla listy armii, panelu pola i okna ataku; mutacja M1 czerwieni; main.cameraFocus (Scout) i languageSetting.test (redraw panelu pola) przechodzą. Okno ataku: patrz ustalenie 5.
- A7: F3 i F5 zrealizowane. F4: startNotice poprawnie opisany jako ustawiany (main.ts:585, potwierdzone); startBlockedReason udokumentowany jako harness-only (potwierdzone), patrz ustalenie 4.
- A8: spełnione (§3).
- A9: nie dotyczy agenta (NIE WYKONANO zgodnie z dispatchem).

## 3. Bramki (Evaluator, świeży worktree na 672b28cbe)

| Bramka | Wynik |
|---|---|
| npm ci (src-tauri/frontend-v2) | rc=0 |
| node --test (wszystkie *.test.mjs w src i tools) | 627 testów: 626 pass, 0 fail, 1 skipped (istniejący) |
| npm run typecheck / typecheck:harness | rc=0 / rc=0 |
| npm run check | rc=0 (repin-ui3 niezgodnych=0, wyłączeń=295; r4-exclusions niezgodnych=0; port-completeness bez_wpisu=0) |
| npm run test:i18n | rc=0 |
| npm run harness:i18n | rc=0, WYNIK PASS (wall 3076 ms, CPU 2711 ms, budżet 60000 ms) |
| npm run harness:newgame | rc=0; oczekiwane=141, known_bug=6, nieoczekiwane=0, nieaktualne=0 |
| npm run harness:mapa-duza | rc=0 |
| run-repin-ui2c --web-dir (git archive 9b019a7d8 gra/src gra/data) | rc=0; modułów=5, wektorów=752, różnic=0 |
| run-repin-ui3c | rc=0; przypadków=696, PIX_różnych=0, asercji 14/14, różnic=0 |
| run-repin-ui3d | rc=0; kroków=282, PIX_różnych=0, asercji_pokrycia 40/40, różnic=0 |
| tools/i18n-dto-text-fields.mjs | rc=0; poza inwentarzem=100; klasy a=30 b=10 c=7 d=18 e=10 f=248 (suma 323) |
| tools/i18n/check-new-code-en.mjs --base ccc7fe6bc (domyślnie warn) | rc=0; 27 trafień (PL literały danych w testach) |
| tools/i18n/check-new-code-en.mjs --mode error | rc=1; 27 trafień (ustalenie 6) |
| git diff --check ccc7fe6bc 672b28cbe | rc=0 |
| Cargo | nie uruchamiano (brak zmian w Rust) |
| Aplikacja natywna Tauri | nie uruchamiana |

Mutacja M1: src/ui/engineTextKeys.ts `unitTypeDisplay` → `typeId`. Wynik: „EN: army list, hex panel and attack window show the English unit names” czerwony; „K4: EN shows the English name…” czerwony; 9/11 zielone. Plik przywrócony z kopii; git status czysty.

## 4. Ustalenia

1. [do poprawy, dokumentacja] tools/i18n-dto-text-fields.spoza-inwentarza.json:2 (`_opis`: „Liczba wpisów w tabeli: 21”) oraz tools/i18n-dto-text-fields.mjs:43 („21 entries in section 5”, „six more fields”). Plik ma 22 wpisy (grep '"dto"' = 22; d=8, b=6, a=5, e=3); brakuje w liczbie ArmyListEntry.unitTypeName z Obrony r1. Poprawka: 22 wpisy i siedem pól dopisanych w rundzie 6 w obu miejscach.
2. [do poprawy, raport] runs/R-CLAUDE-D5-I18N-LISTA-ARMII-20261224/14-operator-r2.md (§2, §Ustalenie 4, BLOKADY pkt 1) podaje „--mode error (domyślny)”. Domyślny tryb tools/i18n/check-new-code-en.mjs:708 to warn. Poprawka: opisać tryb domyślny jako warn (wynik 27 trafień bez zmian).
3. [notatka, A2] src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts:374-378: createArmyListHud nie dostaje onOpenUnitCard. W armyListHud.ts:197 i :227 przycisk ⓘ powstaje tylko przy ustawionym onOpenUnitCard, więc w aplikacji nie jest renderowany; poprawka aria-label (armyListHud.ts:232) działa tylko w scenie harnessu (unit-names-entry.ts). Raporty Obrony r1 i Operatora r2 opisują ⓘ jako działający w grze. Poprawka: zapisać w raporcie; wpięcie karty jednostki to osobna decyzja.
4. [notatka, A7 F4] src-tauri/frontend-v2/src/ui/newGameFlow.ts:557 i :2469-2479: startBlockedReason nie ma producenta w src (jedyne ustawienie: tools/dom-harness/run-newgame-rust-path.mjs:214). Udokumentowanie jako harness-only jest zgodne z faktami; usunięcie odłożono (newGameFlow.ts poza allowlistą, wymaga re-pinu). F4 częściowo otwarte: Final Control przyjmuje wyjątek albo zgłasza osobny temat / decyzję produktową.
5. [notatka, A6] src-tauri/frontend-v2/src/ui/cityAttackChoice.ts:175-205: okno ataku budowane przy każdym otwarciu (controller/cityAttack.ts:173), bez registerRedraw; test języka nie sprawdza odświeżenia otwartego okna. Ryzyko niskie.
6. [notatka, bramka] tools/i18n/check-new-code-en.mjs w trybie error: rc=1, 27 trafień (PL literały danych w nowych testach: tools/dom-harness/unit-names.test.mjs:88-113, unit-type-names.test.mjs:39-76, tools/verify-repin-ui3-copies.test.mjs:103 i :180; 2 trafienia w src/ui/hexInfoPanel.test.mjs sprzed tematu). Tryb warn (domyślny, CI) daje rc=0, zgodnie z dispatchem. Decyzja działu.
7. [notatka, repin] tools/repin-ui3-manifest.json: armyListHud.ts onlyPortCount 20→24, cityAttackChoice.ts 2→6; suma wyłączeń 287→295; verify-repin-ui3-copies.test.mjs:103 pin zastąpiony `\d+`; M5 (:170-180) czyta liczbę z manifestu. Zgodne z dispatchem (nie przypinać liczb), uzasadnienia konkretne; każde nowe wyłączenie osłabia bramkę port−web, Final Control ocenia.

## 5. Zgodność z raportami Operatora r2 i Obrony r1

- Ustalenie 2 (startBlockedReason harness-only) i startNotice (main.ts:585): potwierdzone.
- Ustalenie 3 (tytuł testu A1, bez pinu liczby 75): potwierdzone.
- Korekta §0 raportu r1 (armyListHud zmieniony, re-pin 24): potwierdzona diffem i manifestem.
- Liczby z raportu Operatora r2 (node --test 627/626/0/1; harness:newgame 141/6/0/0; ui2c/ui3c/ui3d różnic=0) zgodne z pomiarem Evaluatora.
- Liczba wpisów spoza inwentarza: raport i nagłówek narzędzia mówią 21; faktycznie 22 (ustalenie 1).
- Obrona r1: 4 zarzuty Evaluatora r1 odnotowane jako przyjęte; poprawki obecne w kodzie i testach.

## 6. Sprzątanie

Worktree oceny /tmp/claude-0/s/978716030049/scratchpad/eval-18N-LISTA-ARMII-20261224-r2 usunięty (git worktree remove --force). Tymczasowe logi w /tmp/claude-0/s/978716030049/scratchpad/eval-logs-r2/. Brak zmian w gałęziach, brak push, brak PR, brak zmian w gra/.
