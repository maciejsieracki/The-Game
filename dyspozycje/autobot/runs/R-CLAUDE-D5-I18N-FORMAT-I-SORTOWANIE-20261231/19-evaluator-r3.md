STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231
GOAL: Przy języku EN liczby, daty i sortowanie nazw w interfejsie frontend-v2 stosują angielskie ustawienia regionalne; przy PL zachowanie bez zmian.
ZMIANY/COMMIT: ocena commita 8176d21df3c1c07b1ab3f0c70baed67e53f7a548 (gałąź claude-wip/d5-i18n-format, baza 5ee88d8276375edcd247918c80e75b96c36d6f67). Diff względem bazy mieści się w allowliście: src-tauri/frontend-v2/src/** (i18n/index.ts, i18n/locale.ts nowy, ui/*.ts, ui/cityPanel/k06a-fundament.ts, k07b-p2.ts), src-tauri/frontend-v2/tools/i18n-overlay.mjs, tools/i18n/locale-format.test.mjs nowy, katalog runu. Brak zmian w gra/, package.json, bramki-przed-push.map.json, manifestach pinów i progach. Oceniany worktree: eval-AT-I-SORTOWANIE-20261231-r3 (detached, usunięty po ocenie). Nie commitowano, nie pushowano, nie zmieniano kodu.
TESTY (wykonane przeze mnie w świeżym worktree na 8176d21df3):
  - npm ci w src-tauri/frontend-v2: exit 0.
  - npm run check: exit 0 (verify-pin-copies niezgodnych=0; verify-repin-ui3-copies niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0; verify-port-completeness bez_wpisu=0).
  - npm run typecheck (tsc --noEmit): exit 0.
  - node --test tools/i18n/locale-format.test.mjs: 8/8 pass (PL/EN/unknown -> locale; sortowanie PL vs EN; data PL dd.mm.yyyy vs EN dd/mm/yyyy zgodnie z Intl; liczby; currentLocale czyta język przy każdym wywołaniu; K1 na listowanych miejscach bez literału pl/pl-PL; nakładka odwraca wyłącznie wywołania locale; znacznik // i18n-locale nie wpada do skanu widocznego tekstu).
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: tests 215, pass 210, fail 0, skipped 5 (zgodnie z raportem operatora).
  - node tools/i18n/check-new-code-en.mjs --mode error --base 5ee88d8: 0 trafień, 226 linii w zakresie w 12 plikach, exit 0. check-new-code-en.test.mjs: 122 pass, 0 fail.
  - git diff --check 5ee88d8..8176d21: exit 0.
  - Mutacje (wykonane przeze mnie, przywracane z kopii, worktree czysty po przywróceniu):
    M-A: src/ui/cityPanel/k06a-fundament.ts:310 localeCompare(b.name, currentLocale()) -> 'pl' => locale-format.test.mjs: fail 1 (czerwień).
    M-B: perfReport.ts:84 toLocaleString(currentLocale()) -> 'pl-PL' => fail 1 (czerwień).
  - run-c4 (tools/dom-harness/run-c4.mjs, pin edb8fb56 wyekstrahowany przez git archive poza repo): exit 1, 22 różnic w 2 modułach (entityCards/buildingAdapter.ts 10, entityCards/renderer.ts 12), wszystkie na danych budynku wielka_odlewnia (data(building/wielka_odlewnia)) i w renderze tego budynku. Moduły dotknięte zmianą (scienceHubSnapshotLogic buildHubTechEntries, research view) nie mają różnic. Lista zgodna z raportem operatora r3. Bazowego przebiegu sprzed zmiany nie powtarzałem; przyjmuję zgodność listy z raportem operatora i brak wywołań locale w tych dwóch modułach (grep).
  - grep zakresu K1 (src): brak pozostałych literałów 'pl'/'pl-PL' w wywołaniach toLocale*/localeCompare/Intl poza i18n/locale.ts (definicja PL_LOCALE i domyślne źródło języka). Jedyne localeCompare bez helpera: saveLoadDialog.ts:167 (porównanie ISO-stringów, nie locale) i controller/cameraFocusPanels.ts:159 (patrz uwaga 1).
BLOKADY:
  1. K2 w przeglądarce nie zmierzony (zgodnie z dispatchem: bez natywnej aplikacji Tauri). Pokryte testem pomocnika i analizą kodu: currentLocale() czyta i18n.language przy każdym wywołaniu, więc odświeżenie przy następnym renderze wynika z kodu. Oznaczone jako niesprawdzone w UI.
  2. perfReport.ts napisy polskie (poz. 132) poza zakresem, zgodnie z dispatchem.
  3. run-c4: 22 różnice sprzed zmiany, nie naprawiane (poza zakresem).
RUNDY: 3/10 (ocena rundy 3, ewaluator).
NASTĘPNY KROK: Final Control dla 8176d21df3 (uwagi 1 nit; K2 w przeglądarce jako niesprawdzone, zgodnie z dispatchem). Bez integracji i bez READY_FOR_DEPLOY w tej roli.
DEPLOY/PUSH: NIE WYKONANO

ZESTAW USTALEŃ
1. Nit (nie blokuje, bez defenseNeeded): src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts:159 `a.name.localeCompare(b.name, getLanguage())` sortuje nazwy po surowym kodzie języka zamiast przez currentLocale(). Zachowanie jest dynamiczne (nie ma literału pl) i dla 'en' zbliżone do en-GB, więc cel tematu jest spełniony. Miejsce nie jest na liście K1 (spis dotyczy stałych 'pl-PL'/'pl'). Opcjonalnie w osobnym temacie: ujednolicić przez helper, jeśli właściciel chce jednego źródła locale.
2. Brak wad w zakresie tematu. K1, K3 i K4 zweryfikowane samodzielnie; K2 zweryfikowane testem pomocnika, nie w przeglądarce (akceptowane przez dispatch).
