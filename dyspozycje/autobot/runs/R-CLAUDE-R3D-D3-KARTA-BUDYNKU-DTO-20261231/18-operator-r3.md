STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (D3-39)
GOAL: Karta budynku we froncie pokazuje wartości (koszty, utrzymanie, efekt poziomu, obrona) z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.
ZMIANY/COMMIT:
  - 54893038889613c2c1ad68eeaa76cc9ff5334c75 — runda 3, krok (c): front podpięty wariantem prefetch (dispatch r3 pkt 1). Gałąź claude-wip/d3-karta-budynku, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-karta. Commit przed poprawką języka był 5489303888 (poprawiony przez --amend, ten sam temat).
  - Pliki (allowlista tematu: src-tauri/frontend-v2/src, runs/ tego ID; poza nią tylko tools/ opisane niżej): src/controller/cityPanelMount.ts (prefetch i unieważnienie), src/controller/entityCardRules.ts (dostawca czyta pamięć podręczną; brak wpisu = null; MOCK usunięty), src/controller/index.ts (eksporty), src/controller/buildingCardRules.test.mjs (nowy), src/ui/entityCards/buildingAdapter.ts (stan „brak wartości” = „—”), tools/repin-r4-exclusions.json (ledger buildingAdapter: 83 → 124 wyłączeń, aktualizacja wymagana przez verify-repin-r4-exclusions), tools/verify-repin-r4-exclusions.test.mjs (oczekiwana liczba wyłączeń 2296 → 2337), tools/dom-harness/mutate-c4.mjs (wzorce mutacji C4, C7, C9 dopasowane do nowego tekstu adaptera; C9 etykieta po angielsku).
  - Nie zmieniono rust-port/ ani src-tauri/src (0 plików). Nie zmieniono gra/, WERSJE.md, playbook.json, reguł D6. Nie użyto git add -A.
  - Stopka commitu: Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> oraz Claude-Session, zgodnie z regułą atrybucji sesji (dispatch podawał „Claude <noreply@anthropic.com>"; przyjęto regułę sesji).
  - Ten raport: commit osobny po nim (raport jest zapisany w runs/ tego ID).

MECHANIZM (prefetch):
  - cityPanelMount.ts, przy każdym otwarciu, zmianie miasta i odświeżeniu panelu: unieważnienie pamięci, następnie get_building_card_rules dla każdego budynku katalogu (42 budynki): każdy poziom wyświetlany w mieście gracza (65 zapytań) oraz podgląd bez miasta (42). Razem 107 zapytań na otwarcie/odświeżenie. Odpowiedź z innej sesji (sessionGeneration) lub błąd = brak wpisu. Po zmianie sesji panel się zamyka.
  - Zamknięcie panelu (end) czyści pamięć. Pamięć jest zastępowana w całości po każdym prefetchu.
  - entityCardRules.ts: klucz = (buildingId, hasCity, displayLevel, ownerId), te same pola co w zapytaniu. Brak wpisu → null.
  - buildingAdapter.ts: rules === null → jedyny wiersz Efekty = „—”; Praca, Koszt utrzymania i Surowce = „—”. Brak liczb zastępczych i brak zer z mocka.

TESTY:
  - npx tsc --noEmit: OK (exit 0).
  - npm run check: OK (verify-repin-r4-exclusions: wyłączeń=2337, niezgodnych=0; verify-port-completeness: bez_wpisu=0).
  - node --test wszystkich 90 plików *.test.mjs (src i tools): 867 testów, 861 pass, 0 fail, 6 skipped (skipped jak przed zmianą).
  - src/controller/buildingCardRules.test.mjs: 5/5 (pusta pamięć → brak wartości; wpis z odpowiedzi silnika → liczby „7 …”, „2 …”, „3 …” w karcie; inny poziom, właściciel albo brak miasta → brak wpisu; czyszczenie; zastąpienie całości).
  - Mutacja podłączenia (dostawca zwraca zera zamiast null): 4 z 5 przypadków czerwone (1, 3, 4, 5). Plik przywrócony z kopii, cmp identyczny.
  - tools/verify-repin-r4-exclusions.test.mjs: 54/54 po aktualizacji oczekiwanej liczby.
  - harness:c4 (pin edb8fb56): 1649 przypadków, różnic 0; buildingAdapter 215 przypadków, różnic 0.
  - harness:c4:mutate: mutacji 20, niewykrytych 0. Przed poprawką wzorców: 3 niewykryte (C4, C7, C9); C7 był nieaktualny już na HEAD (wzorzec zawierał tekst sprzed rundy 2).
  - harness:repin-ui2d (pin 86d510c6): 318 różnic, exit 1. Ten sam wynik na HEAD przed zmianą (sprawdzone przez tymczasowe przywrócenie plików HEAD i przywrócenie kopii; cmp OK). Problem istniał wcześniej i nie wynika z tej rundy.
  - tools/i18n/check-new-code-en.mjs --base 4f96e0f71b: 0 trafień, exit 0 (po zmianie etykiety C9 na angielską).
  - git diff --check: OK.
  - NIE uruchomiono: bramki cargo (cargo test/clippy/fmt/MSRV). Runda 3 nie zmieniła Rust, więc wyniki rundy 2 dla tego samego drzewa Rust pozostają aktualne; CARGO_TARGET_DIR nie był tworzony, nie ma .target do usunięcia. NIE uruchomiono tools/bramki-przed-push.mjs --pelne (wymaga CI, GPU i Chromium). NIE uruchomiono natywnej aplikacji Tauri (zgodnie z dispatchem).

BLOKADY (jawna lista; pkt 1 i 2 to decyzje dla Final Control):
  1. ZADOWOLENIE (Szczęście) — NIE zrobione w tej rundzie. Wiersz nadal liczy się z reguły plonu (rules.yieldAtDisplayLevel.zadowolenie). Web 07d2fbd72 (źródło prawdy z dispatchu) używa buildingHappinessAtLevel (ryczałt +1 dla dajeSzczescie) i daje to w zadowolenieAtDisplayLevel/zadowolenieScale z DTO. Piny portu (86d510c6, edb8fb56) nie mają tej logiki. Zmiana wartości łamie parytet c4 z edb8fb56 (zrobiono i cofnięto: wiersz przestał być zgodny z pinem), a tekst web ma rozbicie (ryczałt/zadowolenie), którego DTO nie niesie. Kryterium 1/2 dla tego pola: NIE w pełni spełnione. Decyzja FC: osobny temat (zmiana pinu adaptera albo akceptacja rozjazdu).
  2. civBonusy — luka nazwana (GAP_CIV_BONUSY), bez zmiany. Stan sesji niesie cywilizację właściciela (players[].civilization) i silnik ma civ_matrix oraz owner_cost_markers (domain/player_production.rs). Web civBonusyForOwnerId (gra/src/main.ts @07d2fbd72, ok. linii 9842) = civMatrixBonusyForCivKey + civProductionCostBonusyForCivKey. W silniku nie ma mapowania do CivBonusLite, a building_card_view nie ma funkcji, która by je podała. Brakuje: port tej funkcji do Rust, przekazanie do building_work_cost_web i wektory z weba dla cywilizacji (generator z pinem). To zmiana Rust, poza tą rundą. Kandydat D6 albo kolejna runda.
  3. Tekst braku wartości — „—” (istniejąca konwencja karty dla braku wartości). Nie dodano osobnego napisu, bo nowy klucz i18n wymagałby wpisu w katalogu Fluent (locales/*.ftl), którego nie zweryfikowano w tej rundzie. Decyzja FC, czy „—” spełnia kryterium „jawny stan”.
  4. Pliki poza literą allowlisty tematu: tools/repin-r4-exclusions.json, tools/verify-repin-r4-exclusions.test.mjs, tools/dom-harness/mutate-c4.mjs. Wymagane przez bramki (ledger i wzorce mutacji) albo wynikające ze zmiany adaptera. Do akceptacji FC.
  5. Koszt wydajności prefetchu (107 zapytań przy każdym odświeżeniu panelu) nie został zmierzony. Jeśli FC uzna to za zbyt dużo, można zawęzić zapytania do budynków widocznych w panelu.
  6. Poza tematem, ale znane: harness:repin-ui2d kończy się exit 1 z 318 różnicami także na HEAD (pkt w TESTY).

RUNDY: 3/10. Zużyte: 3 (runda 1 BLOCK, runda 2 BLOCK: front nie podpięty, runda 3: ten raport). Ostatni werdykt: runda 2 BLOCK (krok c nie wykonany). Teraz krok c wykonany. Decyzja wymagana: TAK w pkt 1 (zadowolenie: osobny temat albo akceptacja rozjazdu) i pkt 2 (akceptacja luki civBonusy jako nazwanej, z zadaniem na Rust).

NASTĘPNY KROK: Evaluator, potem Final Control na tym samym ID (commit 54893038889613c2c1ad68eeaa76cc9ff5334c75 + commit raportu). Bez integracji, deployu i pushu. Przed push: pełne bramki cargo i tools/bramki-przed-push.mjs --pelne w środowisku CI.

DEPLOY/PUSH: NIE WYKONANO
