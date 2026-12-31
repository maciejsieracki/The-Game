STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (D3-39), runda 3, rola Evaluator
GOAL: Karta budynku we froncie pokazuje wartości (koszty, utrzymanie, efekt poziomu, obrona) z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.
ZMIANY/COMMIT: ocenione 7a9faaea13e1b389ed8e65a2438318ec5097c3bf (gałąź claude-wip/d3-karta-budynku); kod rundy 3 = commit 5489303888 (pełny SHA 54893038889613c2c1ad68eeaa76cc9ff5334c75). Baza tematu fcd22e8bea. Świeży worktree oceny (detached 7a9faaea13) usunięty; .target usunięty.
  Diff rundy 3 (960c935708..7a9faaea13): 10 plików, 527+/97-. Diff całego tematu (fcd22e8bea..7a9faaea13): 30 plików, 26852+/96-. Zakres poza allowlistą, patrz ustalenie 4.

TESTY (wykonane przez Evaluatora w świeżym worktree):
  - npm ci (src-tauri/frontend-v2): OK.
  - npx tsc --noEmit: exit 0.
  - npm run check: exit 0 (verify-repin-r4-exclusions: wyłączeń=2337, niezgodnych=0; verify-port-completeness: bez_wpisu=0; verify-pin-copies niezgodnych=0).
  - node --test wszystkich *.test.mjs (git ls-files): 867 testów, 861 pass, 0 fail, 6 skipped (zgodnie z raportem Operatora).
  - src/controller/buildingCardRules.test.mjs: 5/5 pass.
  - cargo test --test bridge_contract: 67 passed, 0 failed.
  - cargo test --test building_card_web_vectors: 4 passed, 0 failed.
  - Bundle tools/dom-harness/i18n-panels-entry.ts (bundler repo tools/dom-harness/build.mjs): BŁĄD (patrz ustalenie 1).
  - NIE uruchomiono przez Evaluatora: cargo fmt, cargo clippy -D warnings (cargo +1.100.1), cargo +1.88.0 check --locked, cargo test --no-fail-fast całego engine, tools/bramki-przed-push.mjs, harness:i18n (wykonany tylko bundle, patrz 1), harness:c4 i mutacje. Operator też ich nie uruchomił (zapisane w jego raporcie jako NIE uruchomiono); kryterium 5 z dispatchu wymaga ich zielonych.

BLOKADY: brak blokad środowiskowych. Ustalenia 1-2 są wadami w zakresie tematu.

USTALENIA (plik:linia, oczekiwana poprawka):

1. Harness i18n jest zepsuty przez usunięcie MOCK_BUILDING_CARD_RULES (wada, kryterium 3 i gate).
   src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:37 importuje MOCK_BUILDING_CARD_RULES z ../../src/controller/entityCardRules.ts, a ten eksport został usunięty w src/controller/entityCardRules.ts (diff rundy 1/2). Ponadto linia 575 używa `...MOCK_BUILDING_CARD_RULES` i linia 589 przywraca nim provider. Bundler harnessu zgłasza: "No matching export in src/controller/entityCardRules.ts for import MOCK_BUILDING_CARD_RULES" (tools/dom-harness/i18n-panels-entry.ts:37:43). Skutek: `npm run harness:i18n` nie zbuduje sceny, więc harness przestaje działać. tsc tego nie łapie, bo tsconfig ma include tylko "src".
   Oczekiwana poprawka: w scenie stock-resource-building-card zastąpić MOCK lokalnym, jawnym obiektem testowym (np. stała `HARNESS_RULES` w samym pliku harnessu, z polami wymaganymi przez BuildingCardRulesDto), a destroy przywracać `installBuildingCardRulesProvider(() => null)` albo odpowiednik zgodny z nowym kontraktem (null = brak wartości). Następnie uruchomić harness:i18n i harness:i18n:mutate. Nie przywracać MOCK w src/.

2. Wartość „zadowolenie” w karcie nie jest wartością z silnika zgodną z webem (kryterium 2: wartości równe webowi; mutacja czerwieni). Pole w DTO jest, ale front go nie czyta.
   src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:274-279 (pętla YIELD_BRAND, linia 144 wpisuje klucz 'zadowolenie') bierze `rules.yieldAtDisplayLevel['zadowolenie']`, czyli surowy plon zadowolenia z baza/przyrost. Silnik liczy osobno `zadowolenieAtDisplayLevel` i `zadowolenieScale` (rust-port/engine/src/domain/building_card_view.rs:307-318, view-model/src/building_card.rs:93-95, typy w src/viewmodel/types.ts:1566-1568), zgodnie z web formatHappinessDetailValue/formatHappinessScaleRow (ryczałt dajeSzczescie). Front tych pól nie używa: wiersz „Zadowolenie” i jego skala pokazują wartość z reguły plonu. Operator (raport rundy 3, blokada 1) potwierdza rozjazd i odłożył go do decyzji FC; Evaluator ocenia, że to nie jest luka nazwana w karcie (kryterium 1 wymaga „albo z silnika, albo jawnie luka”, a tu jest wartość z innego źródła), tylko niezgodność wartości z webem.
   Oczekiwana poprawka: w buildingAdapter.ts dla klucza zadowolenie użyć rules.zadowolenieAtDisplayLevel (wartość lub „—” gdy null) i rules.zadowolenieScale do skali; dopisać test w buildingCardRules.test.mjs, który ustawia zadowolenieAtDisplayLevel ≠ yieldAtDisplayLevel.zadowolenie i sprawdza wiersz; mutacja (powrót do yieldAtDisplayLevel) ma czerwienić. Konsekwencja dla parytetu c4 z pinem edb8fb56 (operator: zmiana łamie c4) wymaga decyzji FC: zmiana pinu albo jawne wyłączenie z uzasadnieniem w ledgerze. Bez tej decyzji kryterium 2 nie jest spełnione.

3. Ledger wyłączeń wzrósł o 41 wpisów buildingAdapter (83 -> 124) i oczekiwana liczba w teście zmieniona 2296 -> 2337, aby przejść verify-repin-r4-exclusions.
   src-tauri/frontend-v2/tools/repin-r4-exclusions.json (+263/-), src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs:52. Nowe wpisy to m.in. kod_portu_lokalny i komentarze nowego kodu. Zmiana jest jawnie uzasadniona w komentarzu, ale to zmiana verifiera (liczba wyjątków), poza listą allowlisty tematu (katalog tools/ nie jest na allowliście). Oczekiwana poprawka: FC ma zaakceptować to jako świadomy wyjątek albo zmniejszyć zakres ledgeru (np. po ustaleniu 2). Nie wolno dopisywać wyłączeń bez uzasadnienia per linia.

4. Pliki poza allowlistą tematu (dispatch r1, sekcja ALLOWLISTA).
   - rust-port/engine/Cargo.toml:40-41 (+[[test]] building_card_web_vectors): potrzebne dla nowego targetu testu; nie ma go na allowliście wprost, ale mieści się w „testy silnika”. Do akceptacji FC.
   - src-tauri/frontend-v2/tools/dom-harness/mutate-c4.mjs (wzorce C4, C7, C9): potrzebne, bo wzorce przestały pasować; C9 etykieta zmieniona na angielską (zgodnie z regułą języka). Do akceptacji FC.
   - src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs: patrz 3.
   - src-tauri/src/lib.rs (wymieniony na allowliście jako „komenda”): nie zmieniony. Bridge jest jednym wejściem EngineCommand, więc brak zmiany w lib.rs jest zgodny z kodem (nie weryfikowano pełnej ścieżki Tauri). Nota, nie wada.
   - tests/bridge_contract.cjs: nie zmieniony zgodnie z dispatchem r3 pkt 2. Zgodne.

5. Gates nie uruchomione przez Operatora ani Evaluatora (kryterium 5): cargo fmt, clippy -D warnings (1.100.1), MSRV 1.88.0 check --locked, pełny cargo test --no-fail-fast engine, tools/bramki-przed-push.mjs. Oczekiwana poprawka: uruchomić przed FC lub przed READY_FOR_DEPLOY. Przy okazji ustalenia 1 harness:i18n był pominięty, mimo że jest częścią bramek frontu w praktyce projektu.

6. Test jednostkowy nie pokrywa wiersza zadowolenia: buildingCardRules.test.mjs ENGINE_RULES ma zadowolenieAtDisplayLevel: 1, ale żaden przypadek nie sprawdza wiersza „Zadowolenie”, więc ustalenie 2 przechodzi zielono. Poprawka: wraz z ustaleniem 2.

7. Koszt prefetchu nie zmierzony (raport, blokada 5): primeBuildingCards w src-tauri/frontend-v2/src/controller/cityPanelMount.ts (ok. linii 236-260) wysyła 107 zapytań przy każdym otwarciu i odświeżeniu panelu, a `end` czyści cache (linia ok. 268). Między wyczyszczeniem a dociągnięciem cache karta pokazuje „—”. Oczekiwana poprawka: pomiar czasu z zapisem w raporcie albo zawężenie do budynków widocznych w panelu; nota dla FC.

8. Pre-existing: harness:repin-ui2d kończy się exit 1 (318 różnic) także na bazie fcd22e8bea wg Operatora; nie wynika z tej rundy. Nota, nie wada tematu.

9. Kryterium 1 (civBonusy): luka jest nazwana w engine (KNOWN_BUILDING_CARD_GAPS = ["civBonusy"], view-model/src/building_card.rs:20-23) i w odpowiedzi (gaps), ale karta jej nie pokazuje; operator wskazuje to jako zadanie na Rust. Ocena: nazwana luka w odpowiedzi jest zgodna z kryterium 1 tylko jeśli FC uzna brak wiersza za jawną lukę. Decyzja FC.

WERDYKT EVALUATORA: FAIL. Podstawy: ustalenie 1 (zepsuty harness, czyli bramka frontu nie przechodzi) i ustalenie 2 (kryterium 2 nie spełnione dla wiersza zadowolenia). Ustalenia 3-7 wymagają decyzji lub uzupełnienia dowodów przed FC. Wszystkie testy, które Evaluator uruchomił (tsc, npm run check, 867 node testów, cargo bridge_contract i building_card_web_vectors), przechodzą.

RUNDY: 3/10 (runda 3 oceniona; werdykt FAIL wraca do Operatora z tym samym ID, zgodnie z obiegiem).
NASTĘPNY KROK: Operator rundy 4 usuwa ustalenie 1 (harness), wykonuje ustalenie 2 (zadowolenie z pola silnika + test + mutacja), uzupełnia gates z ustaleniem 5 i ustala z FC decyzje dla 3, 4, 9. Dopiero potem Evaluator r4, Final Control, integracja. Bez integracji, deployu i pushu.
DEPLOY/PUSH: NIE WYKONANO
