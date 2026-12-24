# 23-evaluator-r4 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę względem weba, a linie wyłączone z bramki są policzone, uzasadnione i nie mogą rosnąć po cichu. Runda 4 = DECYZJA-4 (12 plików DOM).
OCENIANY COMMIT: 2ba4dfb214c711adda6830950370d145a0b4e8c5 (claude-wip/d5-i18n-manifest-2; poprzedni c844ac2bf; baza tematu 5e86f9b). Świeży worktree `eval-I18N-MANIFEST-2-20261223-r4` @ 2ba4dfb, usunięty po ocenie.

## ZMIANY/COMMIT (weryfikacja zakresu)

- Diff 5e86f9b..2ba4dfb: 20 plików. Wszystkie w allowliście: `runs/` tematu, `src-tauri/frontend-v2/tools/**` (bez dom-harness i i18n-panels*), `package.json` (zmiana wyłącznie w skrypcie `check`), `src/ui/newGameFlow.ts` (wyłącznie import i znacznik `// i18n-overlay`).
- Poza allowlistą: 0. Brak zmian w `gra/`, `src/` (poza newGameFlow.ts), `locales/`, `tools/dom-harness/`, `tools/i18n-panels*`.
- Diff r4 (c844ac2bf..2ba4dfb): 6 plików: `repin-r4-exclusions.json` (nowy, 946 wyłączeń), `verify-repin-r4-exclusions.mjs` (nowy), `verify-repin-r4-exclusions.test.mjs` (nowy), `package.json` (tylko `check`), `repin-ui3-manifest.json` (jedna linia: tekst `ograniczenieBramki`, bez zmian sha/liczb), raport 22.
- `git diff --check` 5e86f9b..2ba4dfb: rc 0.
- Commit message: trailer `Co-Authored-By: Claude Haiku 5.5` oraz `Claude-Session` (zgodnie z atrybucją sesji; DECYZJA-6 nie jest podstawą do FAIL).

## TESTY (własne, świeży worktree @ 2ba4dfb, node_modules z npm ci)

| bramka | wynik |
|---|---|
| `npm run typecheck` | rc 0 |
| `npm run check` | rc 0: self-test 33 poz./15 neg.; verify-pin-copies 426 plików, 0 niezgodnych; ui2 4/0; ui3 kopii 12/0; overlayDomPorts 14 plików, 287 wyłączeń; verify-repin-r4-exclusions: 12 plików, 946 wyłączeń, web 12/12, niezgodnych 0 |
| `npm run test:i18n` | rc 0, 7 pass / 0 fail |
| `npm run harness:i18n` | rc 0, WYNIK PASS, klucze en 4707 / pl 4603, użyte w src 4463, brak w en 0, brak w pl 0 |
| `npm run harness:newgame` | rc 0, oczekiwane=124, known_bug=6, nieoczekiwane=0, nieaktualne=0 |
| `node --test $(find src tools -name '*.test.mjs')` | rc 0, 246 pass / 0 fail / 0 skipped |
| `node --test tools/verify-repin-r4-exclusions.test.mjs` | 15 pass / 0 fail |

Wszystkie liczby zgodne z PRZED/PO w raporcie 22 (różnica tylko: +15 testów nowej bramki).

## POMIARY I MUTACJE (własne)

- Liczby DECYZJA-4 w ledgerze: buildModeHud 31, diploListHud 15, diploUiSkin 11, diplomacyAudience 195, diplomacyNegotiationModal 25, diplomacyPanel 3, empireDetailPanel 146, buildingAdapter 82, hexContextTooltip 386, hud 39, minimapHud 4, unitReplacePicker 9; suma 946 (zgodne z DECYZJA-4 i raportem 22). Każdy wpis ma klasę (3 elementy), suma klas = onlyPortCount.
- M-A (CLI, nie tylko test): dopisana linia `const mutacjaEvalR4 = 1;` do src/ui/diplomacyPanel.ts → `verify-repin-r4-exclusions.mjs` rc=1, komunikaty `SHA src/ui/diplomacyPanel.ts ...` oraz `WYŁĄCZENIA-DIFF src/ui/diplomacyPanel.ts: port−web 5 linii, zapisano 3; bez wpisu 2`. Plik przywrócony (cmp OK).
- M-B (plik .ftl, wymagany przez K4): dopisany `!` do `locales/pl/ui-panels2.ftl:4` (klucz `bmhd-wlacz-automatyzacje-budowy-w`) → `verify-repin-r4-exclusions.mjs` rc=1 (`SHA src/ui/buildModeHud.ts: nakładka i18n nie odwraca się`); `verify-repin-ui3-copies.mjs` rc=1 przez niezłapany wyjątek (patrz ustalenie 2); `verify-repin-ui2-copies.mjs` i `verify-pin-copies.mjs` rc 0. Plik przywrócony (0 różnic).
- DECYZJA-2 (newGameFlow.ts): względem 5e86f9b bajty różnią się tylko w linii importu (`import { t, tryT }` rozdzielone na dwie linie, dopisany komentarz `// i18n-overlay`), 2 dodane / 1 usunięta linia. Sha w `repin-ui3-manifest.json` portDomUI3B zmieniona z 4e72c2d8da08 (134240 B, surowy plik bazowy) na f64dfe62148a (137554 B, postać po `pinnedBytes`). Warunek DECYZJA-2 spełniony.
- K3 (pomiar uzupełniający, raport 22 nie podaje pary): port minus web (`9b019a7d8:gra/src/ui/newGameFlow.ts`, wielozbiór linii): PRZED (surowy port 5e86f9b, bez odwrócenia nakładki) 848 linii, PO (pinnedBytes) 620 linii, zgodnie z sumą 620 z raportu 18. Wartość onlyPort 467 w portDomUI3B jest miarą DELTA względem portBase, nie względem weba.
- Kopie funkcji (klasa `kopia_funkcji_z_pinu`): formatObywateleLabel i taxForWorkAmount (empireDetailPanel), audienceActionStatusNote i audienceActionBarLockNote (diplomacyAudience) po odwróceniu nakładki różnią się od pinu tylko słowem `export` oraz nazwą typu w `Pick<…>` (AudienceAction zamiast AudienceActionBuilt). Zgodne z uzasadnieniem.
- Próbka klas: w liniach wyłączeń widoczny polski tekst (np. `Łąka`, `Decyzja dla całego pakietu`) pochodzi z odwróconych wywołań `t()`/`tx()`; w źródle są klucze (np. `src/ui/hexContextTooltip.ts:90` `get [TerenBazowy.Laka]() { return t('hctp-laka'); }`). Nie znaleziono w próbce literału PL bez klucza, więc wyłączenia nie ukrywają nieprzetłumaczonego tekstu.
- K1 (uzupełnienie metody): 131 plików src/ importuje i18n wprost; 139 plików zawiera wywołania `t(`/`tryT(`/`tx(` (dodatkowe pliki używają wstrzykniętego `t()`, np. `src/controller/localizedError.ts`, `src/ui/rivalsPanel.ts`, `src/ui/saveLoadPanel.ts`). Liczba 139 z raportu 18 i 22 jest zgodna z metodą tekstową; metoda nie jest opisana w raporcie.

## ODPOWIEDŹ NA KRYTERIA

- K1: liczby zgodne z r3 (103 w manifestach, 36 bez). Metoda do opisania (ustalenie 4).
- K2: brak drugiego mechanizmu dla plików objętych już bramką; ledger tylko dla 12 plików DECYZJA-4. Spełnione.
- K3: spełnione co do treści (newGameFlow, 29 literałów z r1/r3); brak pary PRZED/PO w raporcie 22 (ustalenie 3, nit).
- K4: bramka wzrostu czerwieni z nazwą pliku i liczbami (M-A, M-B), test node --test 15/15. Brakuje mutacji .ftl w teście (ustalenie 1).
- K5: spełnione (patrz TESTY).
- K6: gra/ nietknięte; web tylko przez `git show` pinów w manifestach. Spełnione.
- K7: poza zakresem r4 (klasyfikacja z r1/r3, bez zmian w r4). Nie ponownie audytowano w tej ocenie.

## USTALENIA

1. [wymagane przed FC] `src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs` (brak testu): K4 z dispatchu wymaga co najmniej trzech mutacji w `node --test`, w tym „zmieniony polski tekst w .ftl". Obecny test M2 zmienia literał w `src/ui/buildModeHud.ts:30`, nie plik `.ftl`; raport 22 przyznaje to w notatce 3. Bramka na mutację .ftl działa (M-B, rc=1), ale nie jest tym testem sprawdzana. Oczekiwana poprawka: w `tools/i18n-overlay.mjs:104` `pinnedBytes` używa stałej ścieżki `locales/` i globalnego cache `polish ??=`; dodać opcjonalny parametr `localesDir` (`loadMessages` już go przyjmuje) z cache per katalog, a w `verify-repin-r4-exclusions.test.mjs` dodać test: kopia `locales/pl` w katalogu tymczasowym, zmiana jednej linii `.ftl`, oczekiwana czerwień `SHA ...: nakładka i18n nie odwraca się` z nazwą pliku. Plik `tools/i18n-overlay.mjs` i test są w allowliście.
2. [nit, pre-existing, nie blokuje] `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs:84,144,205,252,307,400`: wywołania `pinnedBytes` bez `try/catch`. Przy zepsutym odwróceniu nakładki (M-B) gate kończy się niezłapanym wyjątkiem (stos z `tools/i18n-overlay.mjs:190`) zamiast `fail()` z nazwą pliku, a kolejne sekcje nie są sprawdzane. Rc jest niezerowy. Oczekiwana poprawka: owinąć w `try/catch` i wywołać `fail(\`SHA ${f.path} (...): nakładka i18n nie odwraca się (${e.message})\`)`, jak w `checkEntry` w `verify-repin-r4-exclusions.mjs`.
3. [nit, dokumentacja] `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/22-operator-r4.md`, K3: brak pary PRZED/PO dla newGameFlow.ts. Oczekiwane dopisanie: port minus web (@9b019a7d8) 848 przed, 620 po; 467 w portDomUI3B to miara DELTA względem portBase.
4. [nit, dokumentacja] `22-operator-r4.md`, K1: dopisać metodę liczenia (wywołania t/tryT/tx w src, 139) i rozróżnienie od plików z importem wprost (131) oraz wstrzykniętym `t()`.

Uwaga informacyjna (nie ustalenie): trailer commitu zgodny z atrybucją sesji (Haiku 5.5); DECYZJA-6 nie wymaga zmiany.

RUNDY: 4/5 (ocena r4). Limit 5/5 nie osiągnięty.
NASTĘPNY KROK: Obrona r4 (ustalenie 1 obowiązkowe, 2–4 opcjonalne), następnie Final Control r4 i integracja przez orkiestratora. Bez deployu i pushu.
DEPLOY/PUSH: NIE WYKONANO
